import { getDb } from "@/lib/db/server";
import { createPayment, type Purpose } from "@/lib/services/wallet";
import { createStripeCheckout, stripeEnabled } from "./stripe";

/**
 * Point d'entrée paiement carte. Choix du prestataire :
 *  - Stripe Checkout si STRIPE_SECRET_KEY est défini,
 *  - CMI (lib/payments/cmi.ts) prêt à activer,
 *  - sinon la passerelle de démonstration locale /paiement/sandbox.
 * Retourne l'URL vers laquelle rediriger l'utilisateur.
 */
export async function startCardPayment(p: { userId: string; purpose: Purpose; refId: string; amount: number; label: string; email: string }) {
  const db = getDb();
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  if (stripeEnabled()) {
    const paymentId = createPayment(db, p.userId, p.purpose, p.refId, p.amount, "stripe");
    return createStripeCheckout({ paymentId, amount: p.amount, label: p.label, email: p.email, appUrl });
  }
  const paymentId = createPayment(db, p.userId, p.purpose, p.refId, p.amount, "sandbox");
  return `/paiement/sandbox?p=${paymentId}`;
}

export const paymentProviderName = () => (stripeEnabled() ? "Stripe" : "sandbox");
