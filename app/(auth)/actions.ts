"use server";

import { redirect } from "next/navigation";
import { guard, str, type ActionState } from "@/lib/action";
import { getDb } from "@/lib/db/server";
import { authenticate, issueOtp, registerUser, requestPasswordReset, resetPassword, verifyOtp } from "@/lib/services/auth";
import { currentUser, startSession } from "@/lib/session";
import { getLocale } from "@/lib/i18n";

const safeNext = (n: string) => (n.startsWith("/") && !n.startsWith("//") ? n : "");
const home = (role: string) => (role === "ADMIN" ? "/admin" : "/espace");

export async function loginAction(_: ActionState, f: FormData): Promise<ActionState> {
  let dest = "";
  const r = await guard(async () => {
    const u = authenticate(getDb(), str(f, "email"), String(f.get("password") ?? ""));
    await startSession(u.id);
    dest = safeNext(str(f, "next")) || home(u.role);
  });
  if (r?.error) return r;
  redirect(dest);
}

export async function signupAction(_: ActionState, f: FormData): Promise<ActionState> {
  let dest = "";
  const r = await guard(async () => {
    const role = str(f, "role") === "CARRIER" ? "CARRIER" : "CLIENT";
    const { user } = registerUser(getDb(), {
      role,
      name: str(f, "name"),
      email: str(f, "email"),
      phone: str(f, "phone"),
      password: String(f.get("password") ?? ""),
      companyName: str(f, "companyName"),
      city: str(f, "city"),
      locale: await getLocale(),
    });
    await startSession(user.id);
    const next = safeNext(str(f, "next"));
    dest = user.phone ? `/verification${next ? `?next=${encodeURIComponent(next)}` : ""}` : next || "/espace";
  });
  if (r?.error) return r;
  redirect(dest);
}

export async function verifyOtpAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await currentUser();
  if (!u) redirect("/connexion");
  const r = await guard(() => verifyOtp(getDb(), u.id, str(f, "code")));
  if (r?.error) return r;
  redirect(safeNext(str(f, "next")) || home(u.role));
}

export async function resendOtpAction(): Promise<ActionState> {
  const u = await currentUser();
  if (!u) redirect("/connexion");
  return guard(() => ({ code: process.env.NODE_ENV === "production" ? null : issueOtp(getDb(), u.id) }), "sent");
}

export async function forgotAction(_: ActionState, f: FormData): Promise<ActionState> {
  return guard(() => {
    const link = requestPasswordReset(getDb(), str(f, "email"), process.env.APP_URL ?? "http://localhost:3000");
    // En démo (pas de fournisseur e-mail branché), on expose le lien pour pouvoir tester le parcours.
    return { link: process.env.NODE_ENV === "production" ? null : link };
  }, "sent");
}

export async function resetAction(_: ActionState, f: FormData): Promise<ActionState> {
  return guard(() => resetPassword(getDb(), str(f, "token"), String(f.get("password") ?? "")), "done");
}
