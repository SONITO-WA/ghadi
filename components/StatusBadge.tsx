import type { Dict } from "@/lib/i18n/fr";

const STYLE: Record<string, string> = {
  PENDING: "bg-warn-50 text-warn",
  ACCEPTED: "bg-royal-50 text-royal",
  PICKED_UP: "bg-royal-50 text-royal",
  IN_TRANSIT: "bg-orange/15 text-orange-700",
  DELIVERED: "bg-ok-50 text-ok",
  REFUSED: "bg-bad-50 text-bad",
  CANCELLED: "bg-line/60 text-ink-soft",
};

export function StatusBadge({ status, t }: { status: string; t: Dict }) {
  return <span className={`chip ${STYLE[status] ?? "bg-line text-ink"}`}>{(t.status as Record<string, string>)[status] ?? status}</span>;
}

const PAY: Record<string, string> = {
  UNPAID: "bg-warn-50 text-warn",
  AWAITING: "bg-warn-50 text-warn",
  HELD: "bg-royal-50 text-royal",
  PAID: "bg-ok-50 text-ok",
  REFUNDED: "bg-line/60 text-ink-soft",
};
export function PaymentBadge({ status, t }: { status: string; t: Dict }) {
  return <span className={`chip ${PAY[status] ?? ""}`}>{(t.payment as Record<string, string>)[status] ?? status}</span>;
}
