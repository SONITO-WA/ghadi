import fs from "node:fs";
import path from "node:path";
import * as webpush from "web-push";
import { all, run, type DB } from "@/lib/db";

/**
 * Web Push (standard W3C, sans service tiers) : fonctionne sur Android, Windows, macOS,
 * et iPhone (iOS 16.4+) quand GhaDi est installé sur l'écran d'accueil. Exige HTTPS (ou localhost).
 * Clés VAPID : variables d'environnement, sinon générées une fois dans data/vapid.json.
 */
let configured: { publicKey: string } | null = null;

export function vapid() {
  if (configured) return configured;
  let publicKey = process.env.VAPID_PUBLIC_KEY;
  let privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) {
    const file = path.join(process.cwd(), "data", "vapid.json");
    if (fs.existsSync(file)) ({ publicKey, privateKey } = JSON.parse(fs.readFileSync(file, "utf8")));
    else {
      ({ publicKey, privateKey } = webpush.generateVAPIDKeys());
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ publicKey, privateKey }));
    }
  }
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:contact@ghadi.ma", publicKey!, privateKey!);
  configured = { publicKey: publicKey! };
  return configured;
}

export type PushPayload = { title: string; body: string; link?: string | null; tag?: string };

export function saveSubscription(db: DB, userId: string, sub: { endpoint: string; keys: { p256dh: string; auth: string } }, ua?: string | null) {
  run(
    db,
    `INSERT INTO push_subscriptions (endpoint, user_id, p256dh, auth, user_agent, created_at) VALUES (?,?,?,?,?,?)
     ON CONFLICT(endpoint) DO UPDATE SET user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth`,
    sub.endpoint,
    userId,
    sub.keys.p256dh,
    sub.keys.auth,
    ua ?? null,
    new Date().toISOString(),
  );
}

export function removeSubscription(db: DB, endpoint: string) {
  run(db, "DELETE FROM push_subscriptions WHERE endpoint = ?", endpoint);
}

/** Envoie à tous les appareils de l'utilisateur ; nettoie les abonnements expirés (404/410). */
export async function pushToUser(db: DB, userId: string, payload: PushPayload) {
  const subs = all<{ endpoint: string; p256dh: string; auth: string }>(db, "SELECT endpoint, p256dh, auth FROM push_subscriptions WHERE user_id = ?", userId);
  if (!subs.length) return 0;
  vapid();
  let sent = 0;
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 60 * 60 * 24, urgency: "high" });
        sent++;
      } catch (e) {
        const code = (e as { statusCode?: number }).statusCode;
        if (code === 404 || code === 410) removeSubscription(db, s.endpoint);
      }
    }),
  );
  return sent;
}
