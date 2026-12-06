import crypto from "node:crypto";
import { all, newId, nowIso, one, run, tx, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { post, PLATFORM } from "./ledger";
import { notify } from "./notify";

export type Plan = { code: string; name: string; price: number; duration_days: number; max_active_trips: number };
export type Subscription = {
  id: string;
  user_id: string;
  plan_code: string;
  status: "PENDING" | "ACTIVE" | "EXPIRED" | "CANCELLED";
  starts_at: string;
  ends_at: string;
  payment_method: string;
  created_at: string;
};

export const listPlans = (db: DB) => all<Plan>(db, "SELECT * FROM plans ORDER BY price");

/** Abonnement actif = statut ACTIVE et date de fin future. */
export function activeSubscription(db: DB, userId: string) {
  return one<Subscription & { plan_name: string; max_active_trips: number }>(
    db,
    `SELECT s.*, p.name AS plan_name, p.max_active_trips FROM subscriptions s JOIN plans p ON p.code = s.plan_code
     WHERE s.user_id = ? AND s.status = 'ACTIVE' AND s.starts_at <= ? AND s.ends_at > ?
     ORDER BY s.ends_at DESC LIMIT 1`,
    userId,
    nowIso(),
    nowIso(),
  );
}

/** Crée la ligne d'abonnement. Portefeuille : immédiat. Virement : actif dès validation du virement par l'admin. */
export function subscribe(db: DB, userId: string, planCode: string, method: "WALLET" | "TRANSFER") {
  const plan = one<Plan>(db, "SELECT * FROM plans WHERE code = ?", planCode);
  if (!plan) throw new AppError("NOT_FOUND");
  const u = one<{ role: string }>(db, "SELECT role FROM users WHERE id = ?", userId);
  if (u?.role !== "CARRIER") throw new AppError("FORBIDDEN");
  return tx(db, () => {
    const id = newId();
    const cur = activeSubscription(db, userId);
    const start = cur ? cur.ends_at : nowIso();
    const end = new Date(new Date(start).getTime() + plan.duration_days * 86400_000).toISOString();
    run(
      db,
      "INSERT INTO subscriptions (id, user_id, plan_code, status, starts_at, ends_at, payment_method, created_at) VALUES (?,?,?,?,?,?,?,?)",
      id,
      userId,
      plan.code,
      "PENDING",
      start,
      end,
      method,
      nowIso(),
    );
    if (method === "WALLET") {
      post(db, [
        { userId, account: "AVAILABLE", amount: -plan.price, kind: "SUBSCRIPTION", refType: "subscription", refId: id, memo: plan.name },
        { userId: PLATFORM, account: "AVAILABLE", amount: plan.price, kind: "SUBSCRIPTION", refType: "subscription", refId: id },
      ]);
      activateSubscription(db, id);
    } else {
      // Une seule demande de virement en attente à la fois : on annule les précédentes non payées.
      run(db, "UPDATE subscriptions SET status = 'CANCELLED' WHERE user_id = ? AND status = 'PENDING' AND id <> ?", userId, id);
      run(db, "UPDATE payments SET status = 'CANCELLED' WHERE user_id = ? AND purpose = 'SUBSCRIPTION' AND status IN ('AWAITING','SUBMITTED') AND ref_id <> ?", userId, id);
      const reference = "AB-" + crypto.randomBytes(3).toString("hex").toUpperCase();
      run(db, "INSERT INTO payments (id, user_id, purpose, ref_id, amount, reference, status, created_at) VALUES (?,?, 'SUBSCRIPTION', ?,?,?, 'AWAITING', ?)", newId(), userId, id, plan.price, reference, nowIso());
    }
    return { id, plan };
  });
}

export function activateSubscription(db: DB, id: string) {
  const s = one<Subscription & { plan_name: string }>(
    db,
    "SELECT s.*, p.name AS plan_name FROM subscriptions s JOIN plans p ON p.code = s.plan_code WHERE s.id = ?",
    id,
  );
  if (!s || s.status !== "PENDING") return;
  run(db, "UPDATE subscriptions SET status = 'ACTIVE' WHERE id = ?", id);
  notify(db, s.user_id, "subscriptionActive", { plan: s.plan_name, date: s.ends_at.slice(0, 10) }, "/espace/abonnement");
}

export function cancelSubscription(db: DB, userId: string, id: string) {
  run(db, "UPDATE subscriptions SET status = 'CANCELLED' WHERE id = ? AND user_id = ?", id, userId);
}

export function subscriptionHistory(db: DB, userId: string) {
  return all<Subscription & { plan_name: string; price: number }>(
    db,
    "SELECT s.*, p.name AS plan_name, p.price FROM subscriptions s JOIN plans p ON p.code = s.plan_code WHERE s.user_id = ? ORDER BY s.created_at DESC",
    userId,
  );
}
