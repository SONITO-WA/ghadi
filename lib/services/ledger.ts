import { all, nowIso, one, run, tx, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";

/**
 * Grand livre (ledger) — ajout uniquement, jamais de modification.
 * Comptes par utilisateur : AVAILABLE (solde utilisable) et HELD (séquestre).
 * Le compte "platform" collecte les commissions et abonnements.
 */
export const PLATFORM = "platform";

export type Account = "AVAILABLE" | "HELD";
export type Kind =
  | "TOPUP"
  | "TRANSFER_IN"
  | "ESCROW_HOLD"
  | "ESCROW_RELEASE"
  | "ESCROW_REFUND"
  | "PAYOUT"
  | "COMMISSION"
  | "SUBSCRIPTION"
  | "WITHDRAWAL"
  | "WITHDRAWAL_REVERSAL"
  | "SEED";

export type Entry = {
  userId: string;
  account: Account;
  amount: number;
  kind: Kind;
  refType?: string;
  refId?: string;
  memo?: string;
};

export function balance(db: DB, userId: string, account: Account = "AVAILABLE"): number {
  const r = one<{ s: number | null }>(
    db,
    "SELECT SUM(amount) AS s FROM ledger_entries WHERE user_id = ? AND account = ?",
    userId,
    account,
  );
  return Number(r?.s ?? 0);
}

/** Inscrit un lot de mouvements de façon atomique. Aucun solde utilisateur ne peut devenir négatif. */
export function post(db: DB, entries: Entry[]) {
  tx(db, () => {
    const at = nowIso();
    for (const e of entries) {
      if (!Number.isInteger(e.amount) || e.amount === 0) throw new AppError("INVALID_INPUT", "amount");
      run(
        db,
        `INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, memo, created_at)
         VALUES (?,?,?,?,?,?,?,?)`,
        e.userId,
        e.account,
        e.amount,
        e.kind,
        e.refType ?? null,
        e.refId ?? null,
        e.memo ?? null,
        at,
      );
    }
    const touched = new Set(entries.filter((e) => e.userId !== PLATFORM).map((e) => `${e.userId}|${e.account}`));
    for (const key of touched) {
      const [u, a] = key.split("|");
      if (balance(db, u, a as Account) < 0) throw new AppError("INSUFFICIENT_FUNDS");
    }
  });
}

export function history(db: DB, userId: string, limit = 50) {
  return all<{
    id: number;
    account: Account;
    amount: number;
    kind: Kind;
    ref_type: string | null;
    ref_id: string | null;
    memo: string | null;
    created_at: string;
  }>(db, "SELECT * FROM ledger_entries WHERE user_id = ? ORDER BY id DESC LIMIT ?", userId, limit);
}
