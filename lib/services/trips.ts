import { all, newId, nowIso, one, run, tx, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { findCity, PARCEL_TYPES, type ParcelType } from "@/lib/cities";
import { activeSubscription } from "./subscriptions";

export type Trip = {
  id: string;
  carrier_id: string;
  from_city: string;
  to_city: string;
  depart_at: string;
  arrive_at: string;
  capacity_kg: number;
  remaining_kg: number;
  volume_m3: number;
  price_per_kg: number;
  min_price: number;
  accepted_types: string;
  vehicle: string | null;
  notes: string | null;
  status: "OPEN" | "FULL" | "DONE" | "CANCELLED";
  created_at: string;
};

export type TripCard = Trip & {
  carrier_name: string;
  company_name: string;
  rating_avg: number;
  rating_count: number;
  deliveries: number;
};

export const acceptedTypes = (t: Pick<Trip, "accepted_types">) => t.accepted_types.split(",").filter(Boolean) as ParcelType[];

/** Prix d'un envoi : max(prix minimum, prix au kg × poids). */
export const estimatePrice = (t: Pick<Trip, "price_per_kg" | "min_price">, kg: number) =>
  Math.max(t.min_price, Math.round((t.price_per_kg * kg) / 100) * 100); // arrondi au dirham

export type PublishInput = {
  fromCity: string;
  toCity: string;
  departAt: string;
  arriveAt: string;
  capacityKg: number;
  volumeM3?: number;
  pricePerKg: number; // centimes
  minPrice: number; // centimes
  acceptedTypes: string[];
  vehicle?: string;
  notes?: string;
};

/** US #15 — publication d'un trajet retour. TS03 : refusée sans abonnement actif. */
export function publishTrip(db: DB, carrierId: string, input: PublishInput) {
  const u = one<{ role: string; status: string; verification: string | null }>(
    db,
    "SELECT u.role, u.status, c.verification FROM users u LEFT JOIN carrier_profiles c ON c.user_id = u.id WHERE u.id = ?",
    carrierId,
  );
  if (!u || u.role !== "CARRIER" || u.status !== "ACTIVE") throw new AppError("FORBIDDEN");
  const sub = activeSubscription(db, carrierId);
  if (!sub) throw new AppError("NO_SUBSCRIPTION");
  if (u.verification !== "VERIFIED") throw new AppError("CARRIER_NOT_VERIFIED");

  const from = findCity(input.fromCity);
  const to = findCity(input.toCity);
  if (!from || !to) throw new AppError("INVALID_INPUT");
  if (from.slug === to.slug) throw new AppError("SAME_CITY");
  const dep = new Date(input.departAt);
  const arr = new Date(input.arriveAt);
  if (isNaN(+dep) || isNaN(+arr) || dep.getTime() < Date.now() - 60_000 || arr <= dep) throw new AppError("BAD_DATES");
  if (!(input.capacityKg > 0) || !(input.pricePerKg > 0) || input.minPrice < 0) throw new AppError("INVALID_INPUT");
  const types = input.acceptedTypes.filter((t) => (PARCEL_TYPES as readonly string[]).includes(t));
  if (types.length === 0) throw new AppError("INVALID_INPUT");

  const active = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM trips WHERE carrier_id = ? AND status IN ('OPEN','FULL') AND depart_at > ?", carrierId, nowIso())!.n;
  if (active >= sub.max_active_trips) throw new AppError("PLAN_LIMIT");

  const id = newId();
  run(
    db,
    `INSERT INTO trips (id, carrier_id, from_city, to_city, depart_at, arrive_at, capacity_kg, remaining_kg, volume_m3,
      price_per_kg, min_price, accepted_types, vehicle, notes, status, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,'OPEN',?)`,
    id,
    carrierId,
    from.slug,
    to.slug,
    dep.toISOString(),
    arr.toISOString(),
    input.capacityKg,
    input.capacityKg,
    input.volumeM3 ?? 0,
    Math.round(input.pricePerKg),
    Math.round(input.minPrice),
    types.join(","),
    input.vehicle?.trim() || null,
    input.notes?.trim() || null,
    nowIso(),
  );
  return getTrip(db, id)!;
}

/** US #10 — modifier le prix / les notes d'un trajet publié. */
export function updateTrip(db: DB, carrierId: string, tripId: string, p: { pricePerKg: number; minPrice: number; notes?: string }) {
  const t = getTrip(db, tripId);
  if (!t || t.carrier_id !== carrierId) throw new AppError("NOT_FOUND");
  if (!(p.pricePerKg > 0) || p.minPrice < 0) throw new AppError("INVALID_INPUT");
  run(db, "UPDATE trips SET price_per_kg = ?, min_price = ?, notes = ? WHERE id = ?", Math.round(p.pricePerKg), Math.round(p.minPrice), p.notes?.trim() || null, tripId);
}

/** US #10 — supprimer (annuler) un trajet : impossible s'il a des colis acceptés ou en route. */
export function cancelTrip(db: DB, carrierId: string, tripId: string) {
  tx(db, () => {
    const t = getTrip(db, tripId);
    if (!t || t.carrier_id !== carrierId) throw new AppError("NOT_FOUND");
    const busy = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM bookings WHERE trip_id = ? AND status IN ('PENDING','ACCEPTED','PICKED_UP','IN_TRANSIT')", tripId)!.n;
    if (busy > 0) throw new AppError("TRIP_HAS_BOOKINGS");
    run(db, "UPDATE trips SET status = 'CANCELLED' WHERE id = ?", tripId);
  });
}

const CARD_SELECT = `
  SELECT t.*, u.name AS carrier_name, c.company_name, c.rating_avg, c.rating_count,
    (SELECT COUNT(*) FROM bookings b JOIN trips t2 ON t2.id = b.trip_id WHERE t2.carrier_id = t.carrier_id AND b.status = 'DELIVERED') AS deliveries
  FROM trips t
  JOIN users u ON u.id = t.carrier_id
  JOIN carrier_profiles c ON c.user_id = t.carrier_id`;

export function getTrip(db: DB, id: string) {
  return one<TripCard>(db, `${CARD_SELECT} WHERE t.id = ?`, id);
}

export type SearchInput = { from?: string; to?: string; date?: string; kg?: number; type?: string };

/**
 * US #16 — recherche. TS04 : un trajet existant apparaît dans les résultats.
 * Ne montre que les trajets ouverts, futurs, avec assez de place, de transporteurs vérifiés, actifs et abonnés.
 * Avec une date : trajets de ce jour puis des 3 jours suivants.
 */
export function searchTrips(db: DB, q: SearchInput): TripCard[] {
  const where = ["t.status = 'OPEN'", "t.depart_at > ?", "u.status = 'ACTIVE'", "c.verification = 'VERIFIED'"];
  const params: unknown[] = [nowIso()];
  where.push(
    "EXISTS (SELECT 1 FROM subscriptions s WHERE s.user_id = t.carrier_id AND s.status = 'ACTIVE' AND s.starts_at <= ? AND s.ends_at > ?)",
  );
  params.push(nowIso(), nowIso());
  const from = findCity(q.from);
  const to = findCity(q.to);
  if (q.from && !from) return [];
  if (q.to && !to) return [];
  if (from) (where.push("t.from_city = ?"), params.push(from.slug));
  if (to) (where.push("t.to_city = ?"), params.push(to.slug));
  if (q.date && /^\d{4}-\d{2}-\d{2}$/.test(q.date)) {
    const start = new Date(`${q.date}T00:00:00`);
    const end = new Date(start.getTime() + 4 * 86400_000);
    where.push("t.depart_at >= ? AND t.depart_at < ?");
    params.push(start.toISOString(), end.toISOString());
  }
  if (q.kg && q.kg > 0) (where.push("t.remaining_kg >= ?"), params.push(q.kg));
  if (q.type) (where.push("(',' || t.accepted_types || ',') LIKE ?"), params.push(`%,${q.type},%`));
  return all<TripCard>(db, `${CARD_SELECT} WHERE ${where.join(" AND ")} ORDER BY t.depart_at ASC LIMIT 100`, ...params);
}

export function carrierTrips(db: DB, carrierId: string) {
  return all<Trip & { bookings: number; pending: number }>(
    db,
    `SELECT t.*,
       (SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.status NOT IN ('CANCELLED','REFUSED')) AS bookings,
       (SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.status = 'PENDING') AS pending
     FROM trips t WHERE t.carrier_id = ? ORDER BY t.depart_at DESC`,
    carrierId,
  );
}

/** Routes populaires (accueil). */
export function popularRoutes(db: DB, limit = 6) {
  return all<{ from_city: string; to_city: string; trips: number; min_price_kg: number }>(
    db,
    `SELECT from_city, to_city, COUNT(*) AS trips, MIN(price_per_kg) AS min_price_kg
     FROM trips WHERE status = 'OPEN' AND depart_at > ? GROUP BY from_city, to_city ORDER BY trips DESC LIMIT ?`,
    nowIso(),
    limit,
  );
}
