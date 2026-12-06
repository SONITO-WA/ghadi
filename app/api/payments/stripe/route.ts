import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/server";
import { completePayment } from "@/lib/services/wallet";
import { verifyStripeSignature } from "@/lib/payments/stripe";

/** Webhook Stripe : checkout.session.completed → fonds en séquestre / abonnement activé / wallet crédité. */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const body = await req.text();
  if (!secret || !verifyStripeSignature(body, req.headers.get("stripe-signature"), secret)) return new NextResponse("invalid signature", { status: 400 });
  const evt = JSON.parse(body) as { type: string; data: { object: { id: string; payment_status?: string; metadata?: { payment_id?: string } } } };
  if (evt.type === "checkout.session.completed" && evt.data.object.payment_status === "paid" && evt.data.object.metadata?.payment_id) {
    completePayment(getDb(), evt.data.object.metadata.payment_id, evt.data.object.id);
  }
  return NextResponse.json({ received: true });
}
