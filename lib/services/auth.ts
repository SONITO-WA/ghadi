import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { newId, nowIso, one, run, tx, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { sendEmail, sendSms } from "./notify";

export type Role = "CLIENT" | "CARRIER" | "ADMIN";
export type User = {
  id: string;
  role: Role;
  name: string;
  email: string;
  phone: string | null;
  password_hash: string | null;
  google_id: string | null;
  phone_verified: number;
  status: "ACTIVE" | "SUSPENDED";
  locale: "fr" | "ar";
  city: string | null;
  created_at: string;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const normEmail = (e: string) => e.trim().toLowerCase();
const sha = (s: string) => crypto.createHash("sha256").update(s).digest("hex");

export function getUser(db: DB, id: string) {
  return one<User>(db, "SELECT * FROM users WHERE id = ?", id);
}
export function getUserByEmail(db: DB, email: string) {
  return one<User>(db, "SELECT * FROM users WHERE email = ?", normEmail(email));
}

export type RegisterInput = {
  role: "CLIENT" | "CARRIER";
  name: string;
  email: string;
  phone?: string;
  password: string;
  companyName?: string;
  city?: string;
  locale?: "fr" | "ar";
};

/** US #13 — création de compte. TS01 : un e-mail déjà utilisé est refusé, rien n'est créé. */
export function registerUser(db: DB, input: RegisterInput, opts: { hashRounds?: number } = {}) {
  const email = normEmail(input.email);
  if (!input.name?.trim() || !EMAIL_RE.test(email)) throw new AppError("INVALID_INPUT");
  if ((input.password ?? "").length < 8) throw new AppError("WEAK_PASSWORD");
  return tx(db, () => {
    if (getUserByEmail(db, email)) throw new AppError("EMAIL_TAKEN");
    const id = newId();
    run(
      db,
      `INSERT INTO users (id, role, name, email, phone, password_hash, phone_verified, status, locale, city, created_at)
       VALUES (?,?,?,?,?,?,0,'ACTIVE',?,?,?)`,
      id,
      input.role,
      input.name.trim(),
      email,
      input.phone?.trim() || null,
      bcrypt.hashSync(input.password, opts.hashRounds ?? 10),
      input.locale ?? "fr",
      input.city ?? null,
      nowIso(),
    );
    if (input.role === "CARRIER") {
      run(
        db,
        "INSERT INTO carrier_profiles (user_id, company_name, verification) VALUES (?,?, 'PENDING')",
        id,
        input.companyName?.trim() || input.name.trim(),
      );
    }
    const otp = input.phone ? issueOtp(db, id) : null;
    return { user: getUser(db, id)!, otp };
  });
}

/** TS02 / TS08 — connexion : mot de passe vérifié, compte suspendu bloqué. */
export function authenticate(db: DB, email: string, password: string) {
  const u = getUserByEmail(db, email);
  if (!u || !u.password_hash || !bcrypt.compareSync(password, u.password_hash)) throw new AppError("INVALID_CREDENTIALS");
  if (u.status === "SUSPENDED") throw new AppError("ACCOUNT_SUSPENDED");
  return u;
}

/** OTP téléphone : 6 chiffres, valable 10 minutes, stocké haché. */
export function issueOtp(db: DB, userId: string) {
  const u = getUser(db, userId);
  if (!u?.phone) throw new AppError("INVALID_INPUT");
  const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
  run(db, "UPDATE otp_codes SET used = 1 WHERE user_id = ? AND used = 0", userId);
  run(
    db,
    "INSERT INTO otp_codes (id, user_id, code_hash, expires_at) VALUES (?,?,?,?)",
    newId(),
    userId,
    sha(code),
    new Date(Date.now() + 10 * 60_000).toISOString(),
  );
  sendSms(db, userId, u.phone, `GhaDi : ton code de vérification est ${code}. Il expire dans 10 minutes.`);
  return code;
}

export function verifyOtp(db: DB, userId: string, code: string) {
  const row = one<{ id: string; expires_at: string }>(
    db,
    "SELECT id, expires_at FROM otp_codes WHERE user_id = ? AND code_hash = ? AND used = 0",
    userId,
    sha(code.trim()),
  );
  if (!row || row.expires_at < nowIso()) throw new AppError("INVALID_OTP");
  run(db, "UPDATE otp_codes SET used = 1 WHERE id = ?", row.id);
  run(db, "UPDATE users SET phone_verified = 1 WHERE id = ?", userId);
}

/** Google OAuth : rattache le compte par google_id, sinon par e-mail, sinon le crée (rôle client). */
export function upsertGoogleUser(db: DB, p: { sub: string; email: string; name: string }) {
  const email = normEmail(p.email);
  return tx(db, () => {
    let u = one<User>(db, "SELECT * FROM users WHERE google_id = ?", p.sub) ?? getUserByEmail(db, email);
    if (u) {
      if (!u.google_id) run(db, "UPDATE users SET google_id = ? WHERE id = ?", p.sub, u.id);
    } else {
      const id = newId();
      run(
        db,
        `INSERT INTO users (id, role, name, email, google_id, phone_verified, status, locale, created_at)
         VALUES (?, 'CLIENT', ?, ?, ?, 0, 'ACTIVE', 'fr', ?)`,
        id,
        p.name || email.split("@")[0],
        email,
        p.sub,
        nowIso(),
      );
      u = getUser(db, id)!;
    }
    if (u.status === "SUSPENDED") throw new AppError("ACCOUNT_SUSPENDED");
    return getUser(db, u.id)!;
  });
}

/** US16 (TP1) — lien de réinitialisation valable 1 heure. */
export function requestPasswordReset(db: DB, email: string, appUrl: string) {
  const u = getUserByEmail(db, email);
  if (!u) return null; // ne révèle pas l'existence du compte
  const token = crypto.randomBytes(32).toString("base64url");
  run(
    db,
    "INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES (?,?,?)",
    sha(token),
    u.id,
    new Date(Date.now() + 3600_000).toISOString(),
  );
  const link = `${appUrl}/reinitialiser?token=${token}`;
  sendEmail(db, u.id, u.email, "GhaDi — Réinitialiser ton mot de passe", `Clique ici pour choisir un nouveau mot de passe : ${link}\nCe lien expire dans 1 heure.`);
  return link;
}

export function resetPassword(db: DB, token: string, password: string) {
  if (password.length < 8) throw new AppError("WEAK_PASSWORD");
  const row = one<{ user_id: string; expires_at: string; used: number }>(
    db,
    "SELECT user_id, expires_at, used FROM password_resets WHERE token_hash = ?",
    sha(token),
  );
  if (!row || row.used || row.expires_at < nowIso()) throw new AppError("INVALID_TOKEN");
  tx(db, () => {
    run(db, "UPDATE users SET password_hash = ? WHERE id = ?", bcrypt.hashSync(password, 10), row.user_id);
    run(db, "UPDATE password_resets SET used = 1 WHERE token_hash = ?", sha(token));
  });
}

/** US #4 — profil. */
export function updateProfile(db: DB, userId: string, p: { name: string; phone?: string; city?: string; locale?: "fr" | "ar" }) {
  if (!p.name?.trim()) throw new AppError("INVALID_INPUT");
  const u = getUser(db, userId);
  if (!u) throw new AppError("NOT_FOUND");
  const phone = p.phone?.trim() || null;
  run(
    db,
    "UPDATE users SET name = ?, phone = ?, city = ?, locale = ?, phone_verified = ? WHERE id = ?",
    p.name.trim(),
    phone,
    p.city || null,
    p.locale ?? u.locale,
    phone === u.phone ? u.phone_verified : 0,
    userId,
  );
}
