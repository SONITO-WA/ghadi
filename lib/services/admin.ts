import { all, one, run, type DB } from "@/lib/db";
import { AppError } from "@/lib/errors";
import { balance, PLATFORM } from "./ledger";
import { notify } from "./notify";

/** US #1 / US9 — TS08 : suspension d'un compte (accès bloqué immédiatement, cf. lib/session.ts). */
export function setUserStatus(db: DB, adminId: string, userId: string, status: "ACTIVE" | "SUSPENDED") {
  const admin = one<{ role: string }>(db, "SELECT role FROM users WHERE id = ?", adminId);
  if (admin?.role !== "ADMIN") throw new AppError("FORBIDDEN");
  if (adminId === userId) throw new AppError("FORBIDDEN");
  const r = run(db, "UPDATE users SET status = ? WHERE id = ?", status, userId);
  if (r.changes === 0) throw new AppError("NOT_FOUND");
}

export function setCarrierVerification(db: DB, adminId: string, userId: string, v: "VERIFIED" | "REJECTED") {
  const admin = one<{ role: string }>(db, "SELECT role FROM users WHERE id = ?", adminId);
  if (admin?.role !== "ADMIN") throw new AppError("FORBIDDEN");
  run(db, "UPDATE carrier_profiles SET verification = ? WHERE user_id = ?", v, userId);
  notify(db, userId, v === "VERIFIED" ? "accountVerified" : "accountRejected", {}, "/espace/profil");
}

export function listUsers(db: DB, q?: string, role?: string) {
  const where: string[] = ["1=1"];
  const p: unknown[] = [];
  if (q) (where.push("(u.name LIKE ? OR u.email LIKE ? OR c.company_name LIKE ?)"), p.push(`%${q}%`, `%${q}%`, `%${q}%`));
  if (role) (where.push("u.role = ?"), p.push(role));
  return all<{
    id: string; role: string; name: string; email: string; phone: string | null; status: string; created_at: string;
    company_name: string | null; verification: string | null; cin_number: string | null; cin_document: string | null; vehicle: string | null;
    rating_avg: number | null; sub_until: string | null;
  }>(
    db,
    `SELECT u.id, u.role, u.name, u.email, u.phone, u.status, u.created_at,
       c.company_name, c.verification, c.cin_number, c.cin_document, c.vehicle, c.rating_avg,
       (SELECT MAX(ends_at) FROM subscriptions s WHERE s.user_id = u.id AND s.status = 'ACTIVE') AS sub_until
     FROM users u LEFT JOIN carrier_profiles c ON c.user_id = u.id
     WHERE ${where.join(" AND ")}
     ORDER BY CASE WHEN c.verification = 'PENDING' THEN 0 ELSE 1 END, u.created_at DESC LIMIT 200`,
    ...p,
  );
}

export function listAllTrips(db: DB) {
  return all<{ id: string; from_city: string; to_city: string; depart_at: string; capacity_kg: number; remaining_kg: number; status: string; company_name: string; bookings: number }>(
    db,
    `SELECT t.id, t.from_city, t.to_city, t.depart_at, t.capacity_kg, t.remaining_kg, t.status, c.company_name,
       (SELECT COUNT(*) FROM bookings b WHERE b.trip_id = t.id AND b.status NOT IN ('CANCELLED','REFUSED')) AS bookings
     FROM trips t JOIN carrier_profiles c ON c.user_id = t.carrier_id ORDER BY t.depart_at DESC LIMIT 200`,
  );
}

export function pendingFinance(db: DB) {
  return {
    topups: all<{ id: string; reference: string; amount: number; channel: string; created_at: string; name: string; email: string }>(
      db,
      "SELECT t.id, t.reference, t.amount, t.channel, t.created_at, u.name, u.email FROM topups t JOIN users u ON u.id = t.user_id WHERE t.status = 'PENDING' ORDER BY t.created_at",
    ),
    withdrawals: all<{ id: string; amount: number; rib: string; created_at: string; name: string; email: string; booking_ref: string | null }>(
      db,
      `SELECT w.id, w.amount, w.rib, w.created_at, u.name, u.email, b.reference AS booking_ref
       FROM withdrawals w JOIN users u ON u.id = w.user_id LEFT JOIN bookings b ON b.id = w.booking_id
       WHERE w.status = 'PENDING' ORDER BY w.created_at`,
    ),
    subscriptions: all<{ id: string; plan_name: string; status: string; ends_at: string; name: string; price: number }>(
      db,
      "SELECT s.id, p.name AS plan_name, s.status, s.ends_at, u.name, p.price FROM subscriptions s JOIN plans p ON p.code = s.plan_code JOIN users u ON u.id = s.user_id ORDER BY s.created_at DESC LIMIT 30",
    ),
  };
}

/** US #9 / US15 — statistiques filtrables par période. */
export function stats(db: DB, fromIso: string, toIso: string) {
  const n = (sql: string, ...p: unknown[]) => Number(one<{ n: number }>(db, sql, ...p)?.n ?? 0);
  const bookingsIn = "created_at >= ? AND created_at < ?";
  const kpis = {
    users: n("SELECT COUNT(*) AS n FROM users WHERE role <> 'ADMIN'"),
    carriers: n("SELECT COUNT(*) AS n FROM carrier_profiles WHERE verification = 'VERIFIED'"),
    pendingCarriers: n("SELECT COUNT(*) AS n FROM carrier_profiles WHERE verification = 'PENDING'"),
    trips: n("SELECT COUNT(*) AS n FROM trips WHERE created_at >= ? AND created_at < ?", fromIso, toIso),
    bookings: n(`SELECT COUNT(*) AS n FROM bookings WHERE ${bookingsIn}`, fromIso, toIso),
    delivered: n(`SELECT COUNT(*) AS n FROM bookings WHERE status = 'DELIVERED' AND ${bookingsIn}`, fromIso, toIso),
    gmv: n(`SELECT COALESCE(SUM(price),0) AS n FROM bookings WHERE status NOT IN ('CANCELLED','REFUSED') AND ${bookingsIn}`, fromIso, toIso),
    commissions: n("SELECT COALESCE(SUM(amount),0) AS n FROM ledger_entries WHERE user_id = ? AND kind = 'COMMISSION' AND created_at >= ? AND created_at < ?", PLATFORM, fromIso, toIso),
    subscriptionRevenue: n("SELECT COALESCE(SUM(amount),0) AS n FROM ledger_entries WHERE user_id = ? AND kind = 'SUBSCRIPTION' AND created_at >= ? AND created_at < ?", PLATFORM, fromIso, toIso),
    escrow: n("SELECT COALESCE(SUM(amount),0) AS n FROM ledger_entries WHERE account = 'HELD'"),
    platformBalance: balance(db, PLATFORM),
    kgMoved: n(`SELECT COALESCE(SUM(weight_kg),0) AS n FROM bookings WHERE status = 'DELIVERED' AND ${bookingsIn}`, fromIso, toIso),
  };
  const perDay = all<{ day: string; bookings: number; gmv: number }>(
    db,
    `SELECT substr(created_at,1,10) AS day, COUNT(*) AS bookings, SUM(price) AS gmv FROM bookings WHERE ${bookingsIn} GROUP BY day ORDER BY day`,
    fromIso,
    toIso,
  );
  const routes = all<{ from_city: string; to_city: string; bookings: number }>(
    db,
    `SELECT t.from_city, t.to_city, COUNT(*) AS bookings FROM bookings b JOIN trips t ON t.id = b.trip_id
     WHERE b.created_at >= ? AND b.created_at < ? GROUP BY t.from_city, t.to_city ORDER BY bookings DESC LIMIT 6`,
    fromIso,
    toIso,
  );
  const byStatus = all<{ status: string; n: number }>(db, `SELECT status, COUNT(*) AS n FROM bookings WHERE ${bookingsIn} GROUP BY status`, fromIso, toIso);
  const byPayment = all<{ payment_method: string; n: number }>(db, `SELECT payment_method, COUNT(*) AS n FROM bookings WHERE ${bookingsIn} GROUP BY payment_method`, fromIso, toIso);
  return { kpis, perDay, routes, byStatus, byPayment };
}
