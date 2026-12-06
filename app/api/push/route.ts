import { NextResponse } from "next/server";
import { currentUser } from "@/lib/session";
import { getDb } from "@/lib/db/server";
import { pushToUser, removeSubscription, saveSubscription, vapid } from "@/lib/push";

/** Clé publique VAPID pour l'abonnement côté navigateur. */
export async function GET() {
  return NextResponse.json({ publicKey: vapid().publicKey });
}

/** Enregistre l'abonnement de cet appareil et envoie une notification de test. */
export async function POST(req: Request) {
  const u = await currentUser();
  if (!u) return new NextResponse(null, { status: 401 });
  const sub = (await req.json()) as { endpoint?: string; keys?: { p256dh: string; auth: string } };
  if (!sub.endpoint?.startsWith("https://") || !sub.keys?.p256dh || !sub.keys?.auth) return new NextResponse(null, { status: 400 });
  const db = getDb();
  saveSubscription(db, u.id, sub as { endpoint: string; keys: { p256dh: string; auth: string } }, req.headers.get("user-agent"));
  const fr = u.locale !== "ar";
  await pushToUser(db, u.id, {
    title: fr ? "Notifications activées" : "تم تفعيل الإشعارات",
    body: fr ? "Tu seras prévenu à chaque étape de tes colis." : "ستتوصل بإشعار في كل مرحلة من طرودك.",
    link: u.role === "CARRIER" ? "/espace/demandes" : "/espace/envois",
    tag: "welcome",
  });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const u = await currentUser();
  if (!u) return new NextResponse(null, { status: 401 });
  const { endpoint } = (await req.json()) as { endpoint?: string };
  if (endpoint) removeSubscription(getDb(), endpoint);
  return NextResponse.json({ ok: true });
}
