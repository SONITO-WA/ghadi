import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/lib/db/server";
import { completePayment, failPayment, getPayment } from "@/lib/services/wallet";
import { stripeEnabled, stripeSessionPaid } from "@/lib/payments/stripe";

/** Retour du prestataire carte : vérifie le paiement côté serveur (le webhook reste la source de vérité). */
export async function GET(req: NextRequest) {
  const db = getDb();
  const id = req.nextUrl.searchParams.get("p") ?? "";
  const sessionId = req.nextUrl.searchParams.get("session_id");
  const pay = getPayment(db, id);
  if (!pay) return NextResponse.redirect(new URL("/espace", req.url));
  if (req.nextUrl.searchParams.get("cancelled")) failPayment(db, pay.id);
  else if (sessionId && stripeEnabled()) {
    const r = await stripeSessionPaid(sessionId);
    if (r.paid && r.paymentId === pay.id) completePayment(db, pay.id, sessionId);
  }
  const dest = pay.purpose === "BOOKING" ? `/espace/envois/${pay.ref_id}` : pay.purpose === "SUBSCRIPTION" ? "/espace/abonnement?ok=1" : "/espace/portefeuille";
  return NextResponse.redirect(new URL(dest, req.url));
}
