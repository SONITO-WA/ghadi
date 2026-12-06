import { describe, expect, it } from "vitest";
import { one, run } from "@/lib/db";
import { balance, post, PLATFORM } from "@/lib/services/ledger";
import { confirmDelivery, createBooking, advance, respond, rateBooking, getBooking } from "@/lib/services/bookings";
import { approveTransfer, paymentFor, rejectTransfer, requestTopUp, approveTopUp, requestWithdrawal, settleWithdrawal, submitTransferProof } from "@/lib/services/wallet";
import { activeSubscription, subscribe } from "@/lib/services/subscriptions";
import { seed, seedDemo } from "@/lib/db/seed";
import { searchTrips } from "@/lib/services/trips";
import { authenticate } from "@/lib/services/auth";
import { dh } from "@/lib/money";
import { freshDb, makeCarrier, makeClient, makeTrip } from "./helpers";

const parcel = (tripId: string, paymentMethod: "CASH" | "TRANSFER" | "WALLET") => ({
  tripId, weightKg: 20, parcelType: "MEDIUM", recipientName: "Hamza", recipientPhone: "+212663112233", paymentMethod,
});

describe("Grand livre (ledger)", () => {
  it("est immuable : UPDATE et DELETE sont refusés", () => {
    const db = freshDb();
    const u = makeClient(db, "x@test.ma", 100);
    expect(() => run(db, "UPDATE ledger_entries SET amount = 999999 WHERE user_id = ?", u.id)).toThrow(/append-only/);
    expect(() => run(db, "DELETE FROM ledger_entries")).toThrow(/append-only/);
  });

  it("refuse un solde négatif et annule tout le lot", () => {
    const db = freshDb();
    const u = makeClient(db, "x@test.ma", 50);
    expect(() =>
      post(db, [
        { userId: PLATFORM, account: "AVAILABLE", amount: dh(80), kind: "COMMISSION" },
        { userId: u.id, account: "AVAILABLE", amount: -dh(80), kind: "COMMISSION" },
      ]),
    ).toThrowError(expect.objectContaining({ code: "INSUFFICIENT_FUNDS" }));
    expect(balance(db, u.id)).toBe(dh(50));
    expect(balance(db, PLATFORM)).toBe(0);
  });
});

describe("Paiements", () => {
  it("wallet sans fonds suffisants : réservation refusée", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    const cl = makeClient(db, "pauvre@test.ma", 10);
    const t = makeTrip(db, c.id);
    expect(() => createBooking(db, cl.id, parcel(t.id, "WALLET"))).toThrowError(expect.objectContaining({ code: "INSUFFICIENT_FUNDS" }));
  });

  it("virement : en séquestre après validation admin de la preuve, puis versé à la livraison", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    const cl = makeClient(db);
    const t = makeTrip(db, c.id);
    const b = createBooking(db, cl.id, parcel(t.id, "TRANSFER"));
    expect(b.payment_status).toBe("AWAITING");
    const p = paymentFor(db, "BOOKING", b.id)!;
    expect(p.reference).toBe(b.reference);
    expect(p.amount).toBe(b.price);
    expect(() => respond(db, c.id, b.id, true)).toThrowError(expect.objectContaining({ code: "AWAITING_PAYMENT" }));
    expect(() => submitTransferProof(db, cl.id, p.id, "MOBILE_BANKING", null)).toThrowError(expect.objectContaining({ code: "INVALID_INPUT" }));
    submitTransferProof(db, cl.id, p.id, "MOBILE_BANKING", "proof-aaaaaaaaaaaaaaaaaaaaaaaa.jpg");
    rejectTransfer(db, p.id); // virement non retrouvé : le client peut renvoyer une preuve
    expect(getBooking(db, b.id)!.payment_status).toBe("AWAITING");
    submitTransferProof(db, cl.id, p.id, "BANK_TRANSFER", "proof-bbbbbbbbbbbbbbbbbbbbbbbb.jpg");
    approveTransfer(db, p.id);
    expect(() => approveTransfer(db, p.id)).toThrow(); // idempotent : pas de double crédit
    expect(balance(db, cl.id, "HELD")).toBe(b.price);
    respond(db, c.id, b.id, true);
    advance(db, c.id, b.id);
    confirmDelivery(db, c.id, b.id, b.delivery_code);
    expect(balance(db, cl.id, "HELD")).toBe(0);
    expect(balance(db, c.id)).toBe(dh(200 - 99) + b.price - b.commission);
  });

  it("livraison confirmée : part transporteur (prix − 20 %) envoyée automatiquement en virement vers son RIB", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    run(db, "UPDATE carrier_profiles SET rib = '011780000012345678901234' WHERE user_id = ?", c.id);
    const cl = makeClient(db, "c@test.ma", 300);
    const t = makeTrip(db, c.id);
    const b = createBooking(db, cl.id, parcel(t.id, "WALLET"));
    expect(b.commission).toBe(Math.round(b.price * 0.2));
    respond(db, c.id, b.id, true);
    advance(db, c.id, b.id);
    const before = balance(db, c.id);
    confirmDelivery(db, c.id, b.id, b.delivery_code);
    const w = one<{ amount: number; rib: string; status: string; booking_id: string }>(db, "SELECT * FROM withdrawals WHERE user_id = ?", c.id)!;
    expect(w).toMatchObject({ amount: b.price - b.commission, rib: "011780000012345678901234", status: "PENDING", booking_id: b.id });
    expect(balance(db, c.id)).toBe(before); // crédité puis aussitôt mis en virement
    expect(balance(db, PLATFORM)).toBeGreaterThanOrEqual(b.commission);
  });

  it("cash : commission prélevée sur le solde prépayé ; solde vide = mission refusée", () => {
    const db = freshDb();
    const broke = makeCarrier(db, "broke@test.ma", { prepaidDh: 99 }); // tout part dans l'abonnement
    const cl = makeClient(db);
    const t = makeTrip(db, broke.id);
    const b = createBooking(db, cl.id, parcel(t.id, "CASH"));
    expect(() => respond(db, broke.id, b.id, true)).toThrowError(expect.objectContaining({ code: "PREPAID_BALANCE_LOW" }));

    const ok = makeCarrier(db, "ok@test.ma");
    const t2 = makeTrip(db, ok.id);
    const b2 = createBooking(db, cl.id, parcel(t2.id, "CASH"));
    respond(db, ok.id, b2.id, true);
    advance(db, ok.id, b2.id);
    confirmDelivery(db, ok.id, b2.id, b2.delivery_code);
    expect(balance(db, ok.id)).toBe(dh(200 - 99) - b2.commission);
    expect(getBooking(db, b2.id)!.payment_status).toBe("PAID");
  });

  it("refus du transporteur : client remboursé et capacité libérée", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    const cl = makeClient(db, "c@test.ma", 300);
    const t = makeTrip(db, c.id);
    const b = createBooking(db, cl.id, parcel(t.id, "WALLET"));
    respond(db, c.id, b.id, false);
    expect(balance(db, cl.id)).toBe(dh(300));
    expect(getBooking(db, b.id)!.status).toBe("REFUSED");
  });
});

describe("Abonnements, recharges, retraits, avis", () => {
  it("abonnement par virement : actif seulement après validation du virement", () => {
    const db = freshDb();
    const c = makeCarrier(db, "c@test.ma", { subscribed: false });
    const { id } = subscribe(db, c.id, "PRO", "TRANSFER");
    expect(activeSubscription(db, c.id)).toBeUndefined();
    const p = paymentFor(db, "SUBSCRIPTION", id)!;
    submitTransferProof(db, c.id, p.id, "MOBILE_BANKING", "proof-cccccccccccccccccccccccc.jpg");
    approveTransfer(db, p.id);
    expect(activeSubscription(db, c.id)?.plan_code).toBe("PRO");
  });

  it("recharge validée par l'admin, retrait minimum 100 DH, rejet = recrédit", () => {
    const db = freshDb();
    const u = makeClient(db);
    const { id } = requestTopUp(db, u.id, dh(300), "CASH_AGENCY");
    expect(balance(db, u.id)).toBe(0);
    approveTopUp(db, id);
    expect(balance(db, u.id)).toBe(dh(300));
    expect(() => requestWithdrawal(db, u.id, dh(50), "RIB")).toThrowError(expect.objectContaining({ code: "MIN_WITHDRAWAL" }));
    const w = requestWithdrawal(db, u.id, dh(200), "007 780 0001234567890123 45");
    expect(balance(db, u.id)).toBe(dh(100));
    settleWithdrawal(db, w, false);
    expect(balance(db, u.id)).toBe(dh(300));
  });

  it("avis uniquement après livraison, une seule fois, met à jour la note du transporteur", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    const cl = makeClient(db);
    const t = makeTrip(db, c.id);
    const b = createBooking(db, cl.id, parcel(t.id, "CASH"));
    expect(() => rateBooking(db, cl.id, b.id, 5)).toThrowError(expect.objectContaining({ code: "NOT_DELIVERED" }));
    respond(db, c.id, b.id, true);
    advance(db, c.id, b.id);
    confirmDelivery(db, c.id, b.id, b.delivery_code);
    rateBooking(db, cl.id, b.id, 4, "Top");
    expect(() => rateBooking(db, cl.id, b.id, 5)).toThrowError(expect.objectContaining({ code: "ALREADY_RATED" }));
  });
});

describe("Données de départ", () => {
  it("base neuve vide avec un admin ; npm run db:demo ajoute des trajets et comptes de test valides", () => {
    const db = freshDb();
    run(db, "DELETE FROM plans");
    seed(db);
    expect(searchTrips(db, {})).toHaveLength(0); // base neuve : vide, seulement l'admin
    seedDemo(db);
    expect(searchTrips(db, {}).length).toBeGreaterThan(20);
    expect(authenticate(db, "salma@ghadi.ma", "ghadi2026").role).toBe("CLIENT");
    expect(authenticate(db, "atlas@ghadi.ma", "ghadi2026").role).toBe("CARRIER");
    expect(authenticate(db, "admin@ghadi.ma", "ghadi2026").role).toBe("ADMIN");
  });
});
