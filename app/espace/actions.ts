"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { guard, num, str, type ActionState } from "@/lib/action";
import { AppError } from "@/lib/errors";
import { getDb } from "@/lib/db/server";
import { run } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { dh } from "@/lib/money";
import { advance, cancelBooking, confirmDelivery, getBooking, rateBooking, respond } from "@/lib/services/bookings";
import { cancelTrip, publishTrip, updateTrip } from "@/lib/services/trips";
import { subscribe } from "@/lib/services/subscriptions";
import { requestTopUp, requestWithdrawal, submitTransferProof, type TopUpChannel } from "@/lib/services/wallet";
import { TRANSFER_CHANNELS } from "@/lib/bank";
import { updateProfile } from "@/lib/services/auth";
import { saveImage } from "@/lib/storage";

const done = (path: string) => revalidatePath(path, "layout");

/* ---------------- Client ---------------- */

export async function cancelBookingAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CLIENT");
  const r = await guard(() => cancelBooking(getDb(), u.id, str(f, "id")), "cancelled");
  done("/espace");
  return r;
}

export async function rateAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CLIENT");
  const r = await guard(() => rateBooking(getDb(), u.id, str(f, "id"), num(f, "rating"), str(f, "comment")), "rated");
  done("/espace");
  return r;
}

/** Le client (ou le transporteur pour un abonnement) déclare son virement avec la capture du reçu. */
export async function submitProofAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CLIENT", "CARRIER");
  const channel = str(f, "channel");
  const r = await guard(async () => {
    const proof = await saveImage(f.get("proof") as File | null, "proof");
    submitTransferProof(getDb(), u.id, str(f, "paymentId"), (TRANSFER_CHANNELS as readonly string[]).includes(channel) ? channel : "BANK_TRANSFER", proof);
  }, "submitted");
  done("/espace");
  return r;
}

/* ---------------- Transporteur ---------------- */

export async function publishTripAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(
    () =>
      publishTrip(getDb(), u.id, {
        fromCity: str(f, "fromCity"),
        toCity: str(f, "toCity"),
        departAt: new Date(str(f, "departAt")).toISOString(),
        arriveAt: new Date(str(f, "arriveAt")).toISOString(),
        capacityKg: num(f, "capacityKg"),
        volumeM3: num(f, "volumeM3") || 0,
        pricePerKg: dh(num(f, "pricePerKg")),
        minPrice: dh(num(f, "minPrice") || 0),
        acceptedTypes: f.getAll("acceptedTypes").map(String),
        vehicle: str(f, "vehicle"),
        notes: str(f, "notes"),
      }) && null,
    "published",
  );
  done("/espace/trajets");
  return r;
}

export async function updateTripAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(() => updateTrip(getDb(), u.id, str(f, "id"), { pricePerKg: dh(num(f, "pricePerKg")), minPrice: dh(num(f, "minPrice") || 0), notes: str(f, "notes") }), "saved");
  done("/espace/trajets");
  return r;
}

export async function cancelTripAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(() => cancelTrip(getDb(), u.id, str(f, "id")), "deleted");
  done("/espace/trajets");
  return r;
}

export async function respondAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(() => respond(getDb(), u.id, str(f, "id"), str(f, "decision") === "accept"));
  done("/espace");
  return r;
}

export async function advanceAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(() => advance(getDb(), u.id, str(f, "id")));
  done("/espace");
  return r;
}

export async function deliverAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(() => confirmDelivery(getDb(), u.id, str(f, "id"), str(f, "code")), "delivered");
  done("/espace");
  return r;
}

export async function subscribeAction(f: FormData) {
  const u = await requireUser("CARRIER");
  const method = str(f, "method") === "TRANSFER" ? "TRANSFER" : "WALLET";
  const db = getDb();
  const r = await guard(() => subscribe(db, u.id, str(f, "plan"), method));
  if (r?.error) redirect(`/espace/abonnement?error=${r.error}`);
  redirect(method === "TRANSFER" ? "/espace/abonnement?virement=1#virement" : "/espace/abonnement?ok=1");
}

export async function carrierDocsAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser("CARRIER");
  const r = await guard(async () => {
    const doc = await saveImage(f.get("cinDocument") as File | null, "cin");
    const rib = str(f, "rib").replace(/[\s-]/g, "");
    if (rib && !/^\d{24}$/.test(rib)) throw new AppError("INVALID_RIB");
    const db = getDb();
    run(
      db,
      `UPDATE carrier_profiles SET company_name = ?, cin_number = ?, vehicle = ?, bio = ?, rib = ?, cin_document = COALESCE(?, cin_document),
         verification = CASE WHEN verification = 'REJECTED' AND ? IS NOT NULL THEN 'PENDING' ELSE verification END
       WHERE user_id = ?`,
      str(f, "companyName") || u.name,
      str(f, "cinNumber") || null,
      str(f, "vehicle") || null,
      str(f, "bio") || null,
      rib || null,
      doc,
      doc,
      u.id,
    );
  }, "docs");
  done("/espace/profil");
  return r;
}

/* ---------------- Commun ---------------- */

export async function profileAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser();
  const r = await guard(() => updateProfile(getDb(), u.id, { name: str(f, "name"), phone: str(f, "phone"), city: str(f, "city"), locale: str(f, "locale") === "ar" ? "ar" : "fr" }), "saved");
  done("/espace/profil");
  return r;
}

export async function topupAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser();
  const channel = str(f, "channel") as TopUpChannel;
  const amount = dh(num(f, "amount"));
  const r = await guard(async () => {
    const receipt = await saveImage(f.get("receipt") as File | null, "receipt");
    const t = requestTopUp(getDb(), u.id, amount, (TRANSFER_CHANNELS as readonly string[]).includes(channel) ? channel : "BANK_TRANSFER", receipt);
    return { reference: t.reference };
  }, "topup");
  done("/espace/portefeuille");
  return r;
}

export async function withdrawAction(_: ActionState, f: FormData): Promise<ActionState> {
  const u = await requireUser();
  const r = await guard(() => requestWithdrawal(getDb(), u.id, dh(num(f, "amount")), str(f, "rib")) && null, "withdrawn");
  done("/espace/portefeuille");
  return r;
}
