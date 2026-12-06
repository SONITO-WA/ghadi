import { describe, expect, it } from "vitest";
import { one } from "@/lib/db";
import { pushToUser, removeSubscription, saveSubscription } from "@/lib/push";
import { createBooking } from "@/lib/services/bookings";
import { freshDb, makeCarrier, makeClient, makeTrip } from "./helpers";

describe("Notifications", () => {
  it("une réservation notifie le transporteur, et l'abonnement push d'un appareil est enregistré puis retiré", async () => {
    const db = freshDb();
    const carrier = makeCarrier(db);
    const client = makeClient(db);
    const t = makeTrip(db, carrier.id);
    createBooking(db, client.id, { tripId: t.id, weightKg: 5, parcelType: "SMALL", recipientName: "Hamza", recipientPhone: "+212663112233", paymentMethod: "CASH" });
    expect(one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND title = 'Nouvelle demande'", carrier.id)!.n).toBe(1);

    const sub = { endpoint: "https://push.example.test/abc", keys: { p256dh: "x", auth: "y" } };
    saveSubscription(db, carrier.id, sub);
    saveSubscription(db, carrier.id, sub); // idempotent
    expect(one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM push_subscriptions")!.n).toBe(1);
    removeSubscription(db, sub.endpoint);
    expect(await pushToUser(db, carrier.id, { title: "t", body: "b" })).toBe(0);
  });
});
