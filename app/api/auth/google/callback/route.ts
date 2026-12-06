import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db/server";
import { upsertGoogleUser } from "@/lib/services/auth";
import { startSession } from "@/lib/session";
import { isAppError } from "@/lib/errors";

/** Étape 2 : échange du code contre les jetons, lecture du profil, ouverture de session. */
export async function GET(req: NextRequest) {
  const fail = (code = "UNKNOWN") => NextResponse.redirect(new URL(`/connexion?error=${code}`, req.url));
  const code = req.nextUrl.searchParams.get("code");
  const state = req.nextUrl.searchParams.get("state");
  if (!code || !state || state !== req.cookies.get("g_state")?.value) return fail();

  // Origine réelle de la requête : localhost, tunnel HTTPS ou domaine de production.
  const appUrl = req.nextUrl.origin;
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID ?? "",
      client_secret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      redirect_uri: `${appUrl}/api/auth/google/callback`,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return fail();
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${access_token}` } });
  if (!infoRes.ok) return fail();
  const info = (await infoRes.json()) as { sub: string; email: string; email_verified?: boolean; name?: string };
  if (!info.email || info.email_verified === false) return fail("INVALID_INPUT");

  try {
    const user = upsertGoogleUser(getDb(), { sub: info.sub, email: info.email, name: info.name ?? "" });
    await startSession(user.id);
    const next = req.cookies.get("g_next")?.value || (user.role === "ADMIN" ? "/admin" : "/espace");
    const res = NextResponse.redirect(new URL(next, req.url));
    res.cookies.delete("g_state");
    res.cookies.delete("g_next");
    return res;
  } catch (e) {
    return fail(isAppError(e) ? e.code : "UNKNOWN");
  }
}
