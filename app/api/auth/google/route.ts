import { NextResponse, type NextRequest } from "next/server";
import crypto from "node:crypto";

/** Étape 1 du flux OAuth 2.0 « authorization code » avec Google (anti-CSRF par `state`). */
export async function GET(req: NextRequest) {
  const next = req.nextUrl.searchParams.get("next") ?? "";
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId || !process.env.GOOGLE_CLIENT_SECRET) {
    if (process.env.NODE_ENV === "production") return NextResponse.redirect(new URL("/connexion?error=UNKNOWN", req.url));
    return NextResponse.redirect(new URL(`/connexion/google-demo${next ? `?next=${encodeURIComponent(next)}` : ""}`, req.url));
  }
  const state = crypto.randomBytes(24).toString("base64url");
  // Origine réelle de la requête : localhost, tunnel HTTPS ou domaine de production.
  const appUrl = req.nextUrl.origin;
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${appUrl}/api/auth/google/callback`,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  }).toString();
  const res = NextResponse.redirect(url);
  const opts = { httpOnly: true, sameSite: "lax" as const, secure: process.env.NODE_ENV === "production", path: "/", maxAge: 600 };
  res.cookies.set("g_state", state, opts);
  res.cookies.set("g_next", next.startsWith("/") && !next.startsWith("//") ? next : "", opts);
  return res;
}
