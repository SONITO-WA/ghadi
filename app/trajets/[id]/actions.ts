"use server";

import { redirect } from "next/navigation";
import { guard, num, str, type ActionState } from "@/lib/action";
import { getDb } from "@/lib/db/server";
import { currentUser } from "@/lib/session";
import { createBooking, type PaymentMethod } from "@/lib/services/bookings";
import { saveImage } from "@/lib/storage";
import { startCardPayment } from "@/lib/payments";
import { cityName } from "@/lib/cities";

export async function bookAction(_: ActionState, f: FormData): Promise<ActionState> {
  const user = await currentUser();
  if (!user) redirect(`/connexion?next=/trajets/${str(f, "tripId")}`);
  let target = "";
  const res = await guard(async () => {
    const photo = await saveImage(f.get("photo") as File | null, "parcel");
    const method = str(f, "paymentMethod") as PaymentMethod;
    const b = createBooking(getDb(), user.id, {
      tripId: str(f, "tripId"),
      weightKg: num(f, "weightKg"),
      parcelType: str(f, "parcelType"),
      description: str(f, "description"),
      photo,
      recipientName: str(f, "recipientName"),
      recipientPhone: str(f, "recipientPhone"),
      paymentMethod: ["CASH", "CARD", "WALLET"].includes(method) ? method : "CASH",
    });
    target =
      b.payment_method === "CARD"
        ? await startCardPayment({ userId: user.id, purpose: "BOOKING", refId: b.id, amount: b.price, label: `GhaDi ${b.reference} — ${cityName(b.from_city)} → ${cityName(b.to_city)}`, email: user.email })
        : `/espace/envois/${b.id}?nouveau=1`;
  });
  if (res?.error) return res;
  redirect(target);
}
