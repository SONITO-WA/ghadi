import { openDb, run, newId, nowIso, type DB } from "@/lib/db";
import { registerUser } from "@/lib/services/auth";
import { post } from "@/lib/services/ledger";
import { subscribe } from "@/lib/services/subscriptions";
import { publishTrip } from "@/lib/services/trips";
import { dh } from "@/lib/money";

export function freshDb() {
  const db = openDb(":memory:");
  run(db, "INSERT INTO plans (code, name, price, duration_days, max_active_trips) VALUES ('STARTER','Essentiel',?,30,5)", dh(99));
  run(db, "INSERT INTO plans (code, name, price, duration_days, max_active_trips) VALUES ('PRO','Pro Flotte',?,30,999)", dh(249));
  return db;
}

export function makeAdmin(db: DB) {
  const id = newId();
  run(db, "INSERT INTO users (id, role, name, email, status, locale, created_at) VALUES (?, 'ADMIN', 'Admin', 'admin@test.ma', 'ACTIVE', 'fr', ?)", id, nowIso());
  return id;
}

export function makeClient(db: DB, email = "client@test.ma", walletDh = 0) {
  const { user } = registerUser(db, { role: "CLIENT", name: "Salma", email, phone: "+212600000001", password: "motdepasse1" }, { hashRounds: 4 });
  if (walletDh) post(db, [{ userId: user.id, account: "AVAILABLE", amount: dh(walletDh), kind: "TOPUP" }]);
  return user;
}

/** Transporteur vérifié, abonné, avec solde prépayé. */
export function makeCarrier(db: DB, email = "carrier@test.ma", opts: { subscribed?: boolean; verified?: boolean; prepaidDh?: number } = {}) {
  const { subscribed = true, verified = true, prepaidDh = 200 } = opts;
  const { user } = registerUser(db, { role: "CARRIER", name: "Brahim", email, phone: "+212600000002", password: "motdepasse1", companyName: "Atlas Trans" }, { hashRounds: 4 });
  if (verified) run(db, "UPDATE carrier_profiles SET verification = 'VERIFIED' WHERE user_id = ?", user.id);
  if (prepaidDh) post(db, [{ userId: user.id, account: "AVAILABLE", amount: dh(prepaidDh), kind: "TOPUP" }]);
  if (subscribed) subscribe(db, user.id, "STARTER", "WALLET");
  return user;
}

export const inDays = (d: number, h = 8) => {
  const x = new Date();
  x.setDate(x.getDate() + d);
  x.setHours(h, 0, 0, 0);
  return x.toISOString();
};

export function makeTrip(db: DB, carrierId: string, over: Partial<Parameters<typeof publishTrip>[2]> = {}) {
  return publishTrip(db, carrierId, {
    fromCity: "Agadir",
    toCity: "Casablanca",
    departAt: inDays(2, 7),
    arriveAt: inDays(2, 15),
    capacityKg: 500,
    pricePerKg: dh(3),
    minPrice: dh(40),
    acceptedTypes: ["SMALL", "MEDIUM", "FRAGILE"],
    ...over,
  });
}
