import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { jwtVerify, SignJWT } from "jose";
import { getDb } from "@/lib/db/server";
import { getUser, type Role, type User } from "@/lib/services/auth";

const COOKIE = "ghadi_session";
const MAX_AGE = 60 * 60 * 24 * 30;

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s && process.env.NODE_ENV === "production") throw new Error("SESSION_SECRET manquant");
  return new TextEncoder().encode(s ?? "ghadi-dev-secret-change-me-in-production-0123456789");
}

export async function startSession(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secret());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

/** Utilisateur courant. Un compte suspendu n'a plus aucun accès, même avec un cookie valide (TS08). */
export async function currentUser(): Promise<User | null> {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    const u = getUser(getDb(), String(payload.uid));
    if (!u || u.status !== "ACTIVE") return null;
    return u;
  } catch {
    return null;
  }
}

export async function requireUser(...roles: Role[]): Promise<User> {
  const u = await currentUser();
  if (!u) redirect("/connexion");
  if (roles.length && !roles.includes(u.role)) redirect(u.role === "ADMIN" ? "/admin" : "/espace");
  return u;
}
