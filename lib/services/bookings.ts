import crypto from "node:crypto";
import { all, newId, nowIso, one, run, tx, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { cityName } from "@/lib/cities";
import { COMMISSION_RATE, formatMAD } from "@/lib/money";
import { acceptedTypes, estimatePrice, getTrip } from "./trips";
import { balance, post, PLATFORM } from "./ledger";
import { notify } from "./notify";

export type BookingStatus = "PENDING" | "ACCEPTED" | "REFUSED" | "PICKED_UP" | "IN_TRANSIT" | "DELIVERED" | "CANCELLED";
export type PaymentMethod = "CASH" | "TRANSFER" | "WALLET";
export type PaymentStatus = "UNPAID" | "AWAITING" | "HELD" | "PAID" | "REFUNDED";

export type Booking = {
  id: string;
  reference: string;
  trip_id: string;
  client_id: string;
  weight_kg: number;
  parcel_type: string;
  description: string | null;
  photo: string | null;
  recipient_name: string;
  recipient_phone: string;
  price: number;
  commission: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  status: BookingStatus;
  delivery_code: string;
  pickup_address: string | null;
  dropoff_address: string | null;
  code_attempts: number;
  created_at: string;
  updated_at: string;
};

export type BookingView = Booking & {
  from_city: string;
  to_city: string;
  depart_at: string;
  arrive_at: string;
  carrier_id: string;
  carrier_name: string;
  company_name: string;
  carrier_phone: string | null;
  client_name: string;
  client_phone: string | null;
  rated: number;
};

const MAX_CODE_ATTEMPTS = 5;

const VIEW = `
  SELECT b.*, t.from_city, t.to_city, t.depart_at, t.arrive_at, t.carrier_id,
    cu.name AS carrier_name, cp.company_name, cu.phone AS carrier_phone,
    cl.name AS client_name, cl.phone AS client_phone,
    (SELECT COUNT(*) FROM reviews r WHERE r.booking_id = b.id) AS rated
  FROM bookings b
  JOIN trips t ON t.id = b.trip_id
  JOIN users cu ON cu.id = t.carrier_id
  JOIN carrier_profiles cp ON cp.user_id = t.carrier_id
  JOIN users cl ON cl.id = b.client_id`;

export const getBooking = (db: DB, id: string) => one<BookingView>(db, `${VIEW} WHERE b.id = ?`, id);
export const events = (db: DB, bookingId: string) =>
  all<{ status: string; note: string | null; at: string }>(db, "SELECT status, note, at FROM booking_events WHERE booking_id = ? ORDER BY id", bookingId);

function event(db: DB, bookingId: string, status: string, note?: string) {
  const at = nowIso();
  run(db, "INSERT INTO booking_events (booking_id, status, note, at) VALUES (?,?,?,?)", bookingId, status, note ?? null, at);
  run(db, "UPDATE bookings SET updated_at = ? WHERE id = ?", at, bookingId);
}

const reference = () => "GD-" + crypto.randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
const otp6 = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

export type BookInput = {
  tripId: string;
  weightKg: number;
  parcelType: string;
  description?: string;
  photo?: string | null;
  recipientName: string;
  recipientPhone: string;
  paymentMethod: PaymentMethod;
  pickupAddress?: string | null;
  dropoffAddress?: string | null;
};

/** US #11 — réservation. TS05 : créée « en attente », colis enregistré, capacité réservée. */
export function createBooking(db: DB, clientId: string, input: BookInput) {
  const client = one<{ role: string; status: string }>(db, "SELECT role, status FROM users WHERE id = ?", clientId);
  if (!client || client.role !== "CLIENT" || client.status !== "ACTIVE") throw new AppError("FORBIDDEN");
  if (!(input.weightKg > 0) || !input.recipientName?.trim() || !/^[+\d][\d\s-]{7,}$/.test(input.recipientPhone ?? "")) {
    throw new AppError("INVALID_INPUT");
  }
  return tx(db, () => {
    const trip = getTrip(db, input.tripId);
    if (!trip || trip.status !== "OPEN" || trip.depart_at <= nowIso()) throw new AppError("TRIP_UNAVAILABLE");
    if (input.weightKg > trip.remaining_kg) throw new AppError("CAPACITY_EXCEEDED");
    if (!acceptedTypes(trip).includes(input.parcelType as never)) throw new AppError("TYPE_NOT_ACCEPTED");

    const price = estimatePrice(trip, input.weightKg);
    const commission = Math.round(price * COMMISSION_RATE);
    const id = newId();
    const ref = reference();
    const at = nowIso();
    const paymentStatus: PaymentStatus = input.paymentMethod === "CASH" ? "UNPAID" : input.paymentMethod === "TRANSFER" ? "AWAITING" : "HELD";

    run(
      db,
      `INSERT INTO bookings (id, reference, trip_id, client_id, weight_kg, parcel_type, description, photo, recipient_name, recipient_phone,
        price, commission, payment_method, payment_status, status, delivery_code, pickup_address, dropoff_address, created_at, updated_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'PENDING', ?,?,?,?,?)`,
      id,
      ref,
      trip.id,
      clientId,
      input.weightKg,
      input.parcelType,
      input.description?.trim() || null,
      input.photo ?? null,
      input.recipientName.trim(),
      input.recipientPhone.trim(),
      price,
      commission,
      input.paymentMethod,
      paymentStatus,
      otp6(),
      input.pickupAddress?.trim() || null,
      input.dropoffAddress?.trim() || null,
      at,
      at,
    );
    const remaining = Math.round((trip.remaining_kg - input.weightKg) * 100) / 100;
    run(db, "UPDATE trips SET remaining_kg = ?, status = ? WHERE id = ?", remaining, remaining <= 0 ? "FULL" : "OPEN", trip.id);

    if (input.paymentMethod === "WALLET") {
      // Séquestre : les fonds quittent le solde disponible et sont bloqués jusqu'à la livraison.
      post(db, [
        { userId: clientId, account: "AVAILABLE", amount: -price, kind: "ESCROW_HOLD", refType: "booking", refId: id, memo: ref },
        { userId: clientId, account: "HELD", amount: price, kind: "ESCROW_HOLD", refType: "booking", refId: id, memo: ref },
      ]);
    }
    if (input.paymentMethod === "TRANSFER") {
      // Virement : le client paie vers le RIB de GhaDi avec la référence de réservation, l'admin valide.
      run(db, "INSERT INTO payments (id, user_id, purpose, ref_id, amount, reference, status, created_at) VALUES (?,?, 'BOOKING', ?,?,?, 'AWAITING', ?)", newId(), clientId, id, price, ref, at);
    }
    event(db, id, "PENDING");
    notify(
      db,
      trip.carrier_id,
      "bookingNew",
      { ref, kg: input.weightKg, route: `${cityName(trip.from_city)} → ${cityName(trip.to_city)}` },
      "/espace/demandes",
    );
    return getBooking(db, id)!;
  });
}

/** Virement validé par l'admin : les fonds entrent directement en séquestre. */
export function markTransferPaid(db: DB, bookingId: string) {
  tx(db, () => {
    const b = getBooking(db, bookingId);
    if (!b || b.payment_status !== "AWAITING") return;
    post(db, [{ userId: b.client_id, account: "HELD", amount: b.price, kind: "TRANSFER_IN", refType: "booking", refId: b.id, memo: b.reference }]);
    run(db, "UPDATE bookings SET payment_status = 'HELD' WHERE id = ?", b.id);
    event(db, b.id, "PAYMENT_HELD");
  });
}

function refundIfHeld(db: DB, b: Booking) {
  if (b.payment_status !== "HELD") return;
  post(db, [
    { userId: b.client_id, account: "HELD", amount: -b.price, kind: "ESCROW_REFUND", refType: "booking", refId: b.id, memo: b.reference },
    { userId: b.client_id, account: "AVAILABLE", amount: b.price, kind: "ESCROW_REFUND", refType: "booking", refId: b.id, memo: b.reference },
  ]);
  run(db, "UPDATE bookings SET payment_status = 'REFUNDED' WHERE id = ?", b.id);
}

function releaseCapacity(db: DB, b: Booking) {
  const t = one<{ remaining_kg: number; status: string }>(db, "SELECT remaining_kg, status FROM trips WHERE id = ?", b.trip_id)!;
  const remaining = Math.round((t.remaining_kg + b.weight_kg) * 100) / 100;
  run(db, "UPDATE trips SET remaining_kg = ?, status = CASE WHEN status = 'FULL' THEN 'OPEN' ELSE status END WHERE id = ?", remaining, b.trip_id);
}

function ownedByCarrier(db: DB, carrierId: string, bookingId: string) {
  const b = getBooking(db, bookingId);
  if (!b || b.carrier_id !== carrierId) throw new AppError("NOT_FOUND");
  return b;
}

/** US #2 — accepter / refuser une demande. */
export function respond(db: DB, carrierId: string, bookingId: string, accept: boolean) {
  tx(db, () => {
    const b = ownedByCarrier(db, carrierId, bookingId);
    if (b.status !== "PENDING") throw new AppError("INVALID_STATE");
    if (accept) {
      if (b.payment_status === "AWAITING") throw new AppError("AWAITING_PAYMENT");
      // Cash : la commission sera prélevée sur le solde prépayé. « Solde vide = plus de missions. »
      if (b.payment_method === "CASH" && balance(db, carrierId) < b.commission) throw new AppError("PREPAID_BALANCE_LOW");
      run(db, "UPDATE bookings SET status = 'ACCEPTED' WHERE id = ?", b.id);
      event(db, b.id, "ACCEPTED");
      notify(db, b.client_id, "bookingAccepted", { ref: b.reference }, `/espace/envois/${b.id}`);
    } else {
      run(db, "UPDATE bookings SET status = 'REFUSED' WHERE id = ?", b.id);
      releaseCapacity(db, b);
      refundIfHeld(db, b);
      if (b.payment_status === "AWAITING") run(db, "UPDATE payments SET status = 'CANCELLED' WHERE ref_id = ? AND status IN ('AWAITING','SUBMITTED')", b.id);
      event(db, b.id, "REFUSED");
      notify(db, b.client_id, "bookingRefused", { ref: b.reference }, `/espace/envois/${b.id}`);
    }
  });
}

/** US #12 — le transporteur fait avancer le statut : Acceptée → Prise en charge → En cours. */
export function advance(db: DB, carrierId: string, bookingId: string) {
  tx(db, () => {
    const b = ownedByCarrier(db, carrierId, bookingId);
    const next: Partial<Record<BookingStatus, BookingStatus>> = { ACCEPTED: "PICKED_UP", PICKED_UP: "IN_TRANSIT" };
    const to = next[b.status];
    if (!to) throw new AppError("INVALID_STATE");
    run(db, "UPDATE bookings SET status = ? WHERE id = ?", to, b.id);
    event(db, b.id, to);
    notify(db, b.client_id, to === "PICKED_UP" ? "bookingPicked" : "bookingTransit", { ref: b.reference, to: cityName(b.to_city) }, `/espace/envois/${b.id}`);
  });
}

/**
 * US #8 — confirmation de réception par code unique.
 * TS06 : mauvais code → refus, statut inchangé. TS07 : bon code → « Livrée » + libération des fonds.
 */
export function confirmDelivery(db: DB, carrierId: string, bookingId: string, code: string) {
  const result = tx(db, () => {
    const b = ownedByCarrier(db, carrierId, bookingId);
    if (b.status !== "PICKED_UP" && b.status !== "IN_TRANSIT") throw new AppError("INVALID_STATE");
    if (b.code_attempts >= MAX_CODE_ATTEMPTS) throw new AppError("CODE_LOCKED");
    const ok =
      code.trim().length === b.delivery_code.length &&
      crypto.timingSafeEqual(Buffer.from(code.trim()), Buffer.from(b.delivery_code));
    if (!ok) {
      run(db, "UPDATE bookings SET code_attempts = code_attempts + 1 WHERE id = ?", b.id);
      return false;
    }
    run(db, "UPDATE bookings SET status = 'DELIVERED', code_attempts = 0 WHERE id = ?", b.id);
    const payout = b.price - b.commission;
    if (b.payment_method === "CASH") {
      // Espèces encaissées par le transporteur : la commission est prélevée sur son solde prépayé.
      post(db, [
        { userId: carrierId, account: "AVAILABLE", amount: -b.commission, kind: "COMMISSION", refType: "booking", refId: b.id, memo: b.reference },
        { userId: PLATFORM, account: "AVAILABLE", amount: b.commission, kind: "COMMISSION", refType: "booking", refId: b.id },
      ]);
    } else {
      post(db, [
        { userId: b.client_id, account: "HELD", amount: -b.price, kind: "ESCROW_RELEASE", refType: "booking", refId: b.id, memo: b.reference },
        { userId: carrierId, account: "AVAILABLE", amount: payout, kind: "PAYOUT", refType: "booking", refId: b.id, memo: b.reference },
        { userId: PLATFORM, account: "AVAILABLE", amount: b.commission, kind: "COMMISSION", refType: "booking", refId: b.id },
      ]);
      schedulePayout(db, carrierId, b.id, b.reference, payout);
    }
    run(db, "UPDATE bookings SET payment_status = 'PAID' WHERE id = ?", b.id);
    event(db, b.id, "DELIVERED");
    notify(db, b.client_id, "bookingDelivered", { ref: b.reference }, `/espace/envois/${b.id}`);
    // Trajet terminé quand plus aucun colis n'est en cours.
    const open = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM bookings WHERE trip_id = ? AND status IN ('PENDING','ACCEPTED','PICKED_UP','IN_TRANSIT')", b.trip_id)!.n;
    if (open === 0) run(db, "UPDATE trips SET status = 'DONE' WHERE id = ? AND depart_at < ?", b.trip_id, nowIso());
    return true;
  });
  if (!result) throw new AppError("INVALID_CODE");
}

/**
 * Versement automatique de la part du transporteur (prix − marge GhaDi) dès la livraison confirmée :
 * un ordre de virement vers son RIB est créé dans « Virements à faire » (admin), et le montant quitte son solde.
 * Sans RIB enregistré, l'argent reste disponible dans son portefeuille et il est invité à ajouter son RIB.
 */
function schedulePayout(db: DB, carrierId: string, bookingId: string, reference: string, payout: number) {
  const rib = one<{ rib: string | null }>(db, "SELECT rib FROM carrier_profiles WHERE user_id = ?", carrierId)?.rib;
  if (!rib) {
    notify(db, carrierId, "payoutNoRib", { amount: formatMAD(payout), ref: reference }, "/espace/profil");
    return;
  }
  const id = newId();
  run(db, "INSERT INTO withdrawals (id, user_id, amount, rib, booking_id, status, created_at) VALUES (?,?,?,?,?, 'PENDING', ?)", id, carrierId, payout, rib, bookingId, nowIso());
  post(db, [{ userId: carrierId, account: "AVAILABLE", amount: -payout, kind: "WITHDRAWAL", refType: "withdrawal", refId: id, memo: reference }]);
  notify(db, carrierId, "payoutScheduled", { amount: formatMAD(payout), ref: reference }, "/espace/portefeuille");
}

/** US #7 / US14 — annulation avant prise en charge. TS09 : annulée + capacité actualisée (+ remboursement). */
export function cancelBooking(db: DB, clientId: string, bookingId: string) {
  tx(db, () => {
    const b = getBooking(db, bookingId);
    if (!b || b.client_id !== clientId) throw new AppError("NOT_FOUND");
    if (b.status !== "PENDING" && b.status !== "ACCEPTED") throw new AppError("CANNOT_CANCEL");
    run(db, "UPDATE bookings SET status = 'CANCELLED' WHERE id = ?", b.id);
    releaseCapacity(db, b);
    refundIfHeld(db, b);
    if (b.payment_status === "AWAITING") run(db, "UPDATE payments SET status = 'CANCELLED' WHERE ref_id = ? AND status IN ('AWAITING','SUBMITTED')", b.id);
    event(db, b.id, "CANCELLED");
    notify(db, b.carrier_id, "bookingCancelled", { ref: b.reference }, "/espace/demandes");
  });
}

/** US #3 — évaluation, uniquement après livraison, une seule fois. */
export function rateBooking(db: DB, clientId: string, bookingId: string, rating: number, comment?: string) {
  tx(db, () => {
    const b = getBooking(db, bookingId);
    if (!b || b.client_id !== clientId) throw new AppError("NOT_FOUND");
    if (b.status !== "DELIVERED") throw new AppError("NOT_DELIVERED");
    if (b.rated) throw new AppError("ALREADY_RATED");
    const r = Math.round(rating);
    if (r < 1 || r > 5) throw new AppError("INVALID_INPUT");
    run(db, "INSERT INTO reviews (id, booking_id, carrier_id, client_id, rating, comment, created_at) VALUES (?,?,?,?,?,?,?)", newId(), b.id, b.carrier_id, clientId, r, comment?.trim() || null, nowIso());
    recomputeRating(db, b.carrier_id);
  });
}

export function recomputeRating(db: DB, carrierId: string) {
  const s = one<{ avg: number | null; n: number }>(db, "SELECT AVG(rating) AS avg, COUNT(*) AS n FROM reviews WHERE carrier_id = ?", carrierId)!;
  run(db, "UPDATE carrier_profiles SET rating_avg = ?, rating_count = ? WHERE user_id = ?", Math.round((s.avg ?? 0) * 10) / 10, s.n, carrierId);
}

/** US13 (TP) — historique client, du plus récent au plus ancien. */
export const clientBookings = (db: DB, clientId: string) => all<BookingView>(db, `${VIEW} WHERE b.client_id = ? ORDER BY b.created_at DESC`, clientId);
export const carrierRequests = (db: DB, carrierId: string) =>
  all<BookingView>(
    db,
    `${VIEW} WHERE t.carrier_id = ? ORDER BY CASE b.status WHEN 'PENDING' THEN 0 WHEN 'ACCEPTED' THEN 1 WHEN 'PICKED_UP' THEN 2 WHEN 'IN_TRANSIT' THEN 3 ELSE 4 END, t.depart_at ASC`,
    carrierId,
  );

export function carrierReviews(db: DB, carrierId: string, limit = 10) {
  return all<{ rating: number; comment: string | null; created_at: string; client_name: string; from_city: string; to_city: string }>(
    db,
    `SELECT r.rating, r.comment, r.created_at, u.name AS client_name, t.from_city, t.to_city
     FROM reviews r JOIN users u ON u.id = r.client_id JOIN bookings b ON b.id = r.booking_id JOIN trips t ON t.id = b.trip_id
     WHERE r.carrier_id = ? ORDER BY r.created_at DESC LIMIT ?`,
    carrierId,
    limit,
  );
}
