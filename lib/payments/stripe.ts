import crypto from "node:crypto";

/** Stripe Checkout via l'API REST (aucune dépendance SDK). Montants en centimes de MAD. */
export const stripeEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

export async function createStripeCheckout(p: { paymentId: string; amount: number; label: string; email: string; appUrl: string }) {
  const body = new URLSearchParams({
    mode: "payment",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "mad",
    "line_items[0][price_data][unit_amount]": String(p.amount),
    "line_items[0][price_data][product_data][name]": p.label,
    customer_email: p.email,
    client_reference_id: p.paymentId,
    "metadata[payment_id]": p.paymentId,
    success_url: `${p.appUrl}/paiement/retour?p=${p.paymentId}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${p.appUrl}/paiement/retour?p=${p.paymentId}&cancelled=1`,
  });
  const res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  const json = (await res.json()) as { url?: string; error?: { message: string } };
  if (!res.ok || !json.url) throw new Error(json.error?.message ?? "Stripe indisponible");
  return json.url;
}

/** Vérifie qu'une session Checkout est payée (utilisé au retour, en complément du webhook). */
export async function stripeSessionPaid(sessionId: string) {
  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
    headers: { Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}` },
  });
  const json = (await res.json()) as { payment_status?: string; metadata?: { payment_id?: string } };
  return { paid: json.payment_status === "paid", paymentId: json.metadata?.payment_id };
}

/** Vérification de signature des webhooks Stripe (en-tête Stripe-Signature, HMAC-SHA256). */
export function verifyStripeSignature(payload: string, header: string | null, secret: string, toleranceSec = 300) {
  if (!header) return false;
  const parts = Object.fromEntries(header.split(",").map((kv) => kv.split("=") as [string, string]));
  const t = Number(parts.t);
  if (!t || Math.abs(Date.now() / 1000 - t) > toleranceSec) return false;
  const expected = crypto.createHmac("sha256", secret).update(`${t}.${payload}`).digest("hex");
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  return sigs.some((s) => s.length === expected.length && crypto.timingSafeEqual(Buffer.from(s), Buffer.from(expected)));
}
