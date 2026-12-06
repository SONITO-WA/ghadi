import crypto from "node:crypto";
import { all, newId, nowIso, one, run, tx, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { formatMAD, MIN_WITHDRAWAL } from "@/lib/money";
import { balance, post } from "./ledger";
import { notify } from "./notify";
import { markCardPaid } from "./bookings";
import { activateSubscription } from "./subscriptions";

export type TopUpChannel = "CARD" | "BANK_TRANSFER" | "CASH_AGENCY" | "MOBILE_MONEY";

export function walletSummary(db: DB, userId: string) {
  return { available: balance(db, userId, "AVAILABLE"), held: balance(db, userId, "HELD") };
}

/** Recharge (synthèse §4.1) : référence unique CV-XXXXX ; carte = crédit après paiement, sinon validation admin. */
export function requestTopUp(db: DB, userId: string, amount: number, channel: TopUpChannel, receipt?: string | null) {
  if (!Number.isInteger(amount) || amount < 1000 || amount > 5_000_000) throw new AppError("INVALID_INPUT");
  const id = newId();
  const reference = "CV-" + String(crypto.randomInt(10000, 99999));
  run(
    db,
    "INSERT INTO topups (id, user_id, reference, amount, channel, receipt, status, created_at) VALUES (?,?,?,?,?,?, 'PENDING', ?)",
    id,
    userId,
    reference,
    amount,
    channel,
    receipt ?? null,
    nowIso(),
  );
  return { id, reference };
}

export function approveTopUp(db: DB, topupId: string) {
  tx(db, () => {
    const t = one<{ id: string; user_id: string; amount: number; reference: string; status: string }>(db, "SELECT * FROM topups WHERE id = ?", topupId);
    if (!t || t.status !== "PENDING") throw new AppError("INVALID_STATE");
    run(db, "UPDATE topups SET status = 'APPROVED' WHERE id = ?", t.id);
    post(db, [{ userId: t.user_id, account: "AVAILABLE", amount: t.amount, kind: "TOPUP", refType: "topup", refId: t.id, memo: t.reference }]);
    notify(db, t.user_id, "topupApproved", { amount: formatMAD(t.amount), ref: t.reference }, "/espace/portefeuille");
  });
}

export function rejectTopUp(db: DB, topupId: string) {
  const t = one<{ user_id: string; reference: string; status: string }>(db, "SELECT * FROM topups WHERE id = ?", topupId);
  if (!t || t.status !== "PENDING") throw new AppError("INVALID_STATE");
  run(db, "UPDATE topups SET status = 'REJECTED' WHERE id = ?", topupId);
  notify(db, t.user_id, "topupRejected", { ref: t.reference }, "/espace/portefeuille");
}

/** Retrait (synthèse §4.4) : minimum 100 DH, montant débité immédiatement puis viré par l'admin. */
export function requestWithdrawal(db: DB, userId: string, amount: number, rib: string) {
  if (!Number.isInteger(amount) || amount < MIN_WITHDRAWAL) throw new AppError("MIN_WITHDRAWAL");
  if (!rib?.trim()) throw new AppError("INVALID_INPUT");
  return tx(db, () => {
    const id = newId();
    run(db, "INSERT INTO withdrawals (id, user_id, amount, rib, status, created_at) VALUES (?,?,?,?, 'PENDING', ?)", id, userId, amount, rib.trim(), nowIso());
    post(db, [{ userId, account: "AVAILABLE", amount: -amount, kind: "WITHDRAWAL", refType: "withdrawal", refId: id }]);
    return id;
  });
}

export function settleWithdrawal(db: DB, id: string, paid: boolean) {
  tx(db, () => {
    const w = one<{ user_id: string; amount: number; status: string }>(db, "SELECT * FROM withdrawals WHERE id = ?", id);
    if (!w || w.status !== "PENDING") throw new AppError("INVALID_STATE");
    run(db, "UPDATE withdrawals SET status = ? WHERE id = ?", paid ? "PAID" : "REJECTED", id);
    if (!paid) post(db, [{ userId: w.user_id, account: "AVAILABLE", amount: w.amount, kind: "WITHDRAWAL_REVERSAL", refType: "withdrawal", refId: id }]);
    notify(db, w.user_id, paid ? "withdrawalPaid" : "withdrawalRejected", { amount: formatMAD(w.amount) }, "/espace/portefeuille");
  });
}

export const userTopUps = (db: DB, userId: string) =>
  all<{ id: string; reference: string; amount: number; channel: string; status: string; created_at: string }>(db, "SELECT * FROM topups WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", userId);
export const userWithdrawals = (db: DB, userId: string) =>
  all<{ id: string; amount: number; status: string; created_at: string }>(db, "SELECT * FROM withdrawals WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", userId);

/* ------------------------------------------------------------------ */
/* Paiements carte : une ligne `payments` par tentative, quel que soit le prestataire. */

export type Purpose = "BOOKING" | "SUBSCRIPTION" | "TOPUP";
export type Payment = { id: string; user_id: string; purpose: Purpose; ref_id: string; amount: number; provider: string; provider_id: string | null; status: string };

export function createPayment(db: DB, userId: string, purpose: Purpose, refId: string, amount: number, provider: string) {
  const id = newId();
  run(db, "INSERT INTO payments (id, user_id, purpose, ref_id, amount, provider, status, created_at) VALUES (?,?,?,?,?,?, 'PENDING', ?)", id, userId, purpose, refId, amount, provider, nowIso());
  return id;
}

export const getPayment = (db: DB, id: string) => one<Payment>(db, "SELECT * FROM payments WHERE id = ?", id);

/** Appelé par le webhook Stripe / le retour CMI / la passerelle de démonstration. Idempotent. */
export function completePayment(db: DB, paymentId: string, providerId?: string) {
  tx(db, () => {
    const p = getPayment(db, paymentId);
    if (!p || p.status !== "PENDING") return;
    run(db, "UPDATE payments SET status = 'SUCCEEDED', provider_id = ? WHERE id = ?", providerId ?? null, p.id);
    if (p.purpose === "BOOKING") markCardPaid(db, p.ref_id);
    if (p.purpose === "SUBSCRIPTION") activateSubscription(db, p.ref_id);
    if (p.purpose === "TOPUP") {
      const t = one<{ status: string }>(db, "SELECT status FROM topups WHERE id = ?", p.ref_id);
      if (t?.status === "PENDING") approveTopUp(db, p.ref_id);
    }
  });
}

export function failPayment(db: DB, paymentId: string) {
  run(db, "UPDATE payments SET status = 'FAILED' WHERE id = ? AND status = 'PENDING'", paymentId);
}
