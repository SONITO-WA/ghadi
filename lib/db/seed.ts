import bcrypt from "bcryptjs";
import crypto from "node:crypto";
import { newId, run, tx, type DB } from "./index";
import { roadKm } from "@/lib/cities";
import { COMMISSION_RATE, dh } from "@/lib/money";
import { PLATFORM } from "@/lib/services/ledger";

/**
 * Base de départ (toujours) : formules d'abonnement + un compte administrateur.
 * Mot de passe admin : variable ADMIN_PASSWORD, sinon « ghadi2026 » (à changer avant toute mise en ligne).
 */
export function seed(db: DB) {
  tx(db, () => {
    run(db, "INSERT OR IGNORE INTO plans (code, name, price, duration_days, max_active_trips) VALUES ('STARTER','Essentiel',?,30,5)", dh(99));
    run(db, "INSERT OR IGNORE INTO plans (code, name, price, duration_days, max_active_trips) VALUES ('PRO','Pro Flotte',?,30,999)", dh(249));
    run(
      db,
      "INSERT OR IGNORE INTO users (id, role, name, email, phone, password_hash, phone_verified, status, locale, created_at) VALUES (?, 'ADMIN', 'Équipe GhaDi', 'admin@ghadi.ma', NULL, ?, 1, 'ACTIVE', 'fr', ?)",
      newId(),
      bcrypt.hashSync(process.env.ADMIN_PASSWORD || DEMO_PASSWORD, 10),
      new Date().toISOString(),
    );
  });
}

/**
 * Données de démonstration réalistes (Maroc) — uniquement avec `npm run db:demo`.
 * Comptes de test (mot de passe commun : ghadi2026) :
 *   admin@ghadi.ma · salma@ghadi.ma (cliente) · atlas@ghadi.ma (transporteur, Agadir)
 */
export const DEMO_PASSWORD = "ghadi2026";

let s = 20260707;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];

const CARRIERS = [
  { email: "atlas@ghadi.ma", name: "Brahim Ait Lahcen", company: "Atlas Trans Souss", city: "agadir", vehicle: "Isuzu NPR 7,5 t", phone: "+212661234501", rating: 4.9, bio: "Agadir ↔ Casablanca deux fois par semaine depuis 2014. Retour souvent à moitié vide." },
  { email: "nour@ghadi.ma", name: "Youssef Benjelloun", company: "Nour Logistique", city: "casablanca", vehicle: "Mercedes Sprinter 3,5 t", phone: "+212661234502", rating: 4.8, bio: "Utilitaire frigorifique disponible, idéal produits du terroir." },
  { email: "tanja@ghadi.ma", name: "Mohamed El Amrani", company: "Tanja Express", city: "tanger", vehicle: "Renault Master 3,5 t", phone: "+212661234503", rating: 4.7, bio: "Tanger Med ↔ Casablanca, chargements réguliers." },
  { email: "sahara@ghadi.ma", name: "Hassan Ouchen", company: "Sahara Cargo", city: "laayoune", vehicle: "Volvo FH 19 t", phone: "+212661234504", rating: 4.6, bio: "Grand sud : Laâyoune, Agadir, Marrakech." },
  { email: "fassia@ghadi.ma", name: "Khadija Tazi", company: "Fassia Transport", city: "fes", vehicle: "Iveco Daily 5 t", phone: "+212661234505", rating: 4.9, bio: "Fès, Meknès, Rabat. Soin particulier pour l'artisanat fragile." },
  { email: "argan@ghadi.ma", name: "Abdellah Idrissi", company: "Argan Route", city: "taroudant", vehicle: "Toyota Dyna 4 t", phone: "+212661234506", rating: 4.8, bio: "Taroudant ↔ Marrakech chaque semaine, retour libre." },
  { email: "oriental@ghadi.ma", name: "Rachid Berrada", company: "Oriental Fret", city: "oujda", vehicle: "MAN TGL 12 t", phone: "+212661234507", rating: 4.5, bio: "Oujda ↔ Fès ↔ Casablanca." },
  { email: "bahia@ghadi.ma", name: "Samira Lahlou", company: "Bahia Transports", city: "marrakech", vehicle: "Ford Transit 3,5 t", phone: "+212661234508", rating: 4.7, bio: "Marrakech ↔ Essaouira ↔ Agadir, livraisons soignées." },
];

const CLIENTS = [
  { email: "salma@ghadi.ma", name: "Salma Bennani", city: "casablanca", phone: "+212662000101" },
  { email: "amine@ghadi.ma", name: "Amine Chraibi", city: "marrakech", phone: "+212662000102" },
  { email: "imane@ghadi.ma", name: "Imane Fassi", city: "fes", phone: "+212662000103" },
  { email: "karim@ghadi.ma", name: "Karim Alaoui", city: "agadir", phone: "+212662000104" },
  { email: "zineb@ghadi.ma", name: "Zineb Kettani", city: "tanger", phone: "+212662000105" },
  { email: "omar@ghadi.ma", name: "Omar Sefrioui", city: "rabat", phone: "+212662000106" },
];

const ROUTES: [string, string, string][] = [
  // [départ, arrivée, email transporteur]  — trajets retour
  ["casablanca", "agadir", "atlas@ghadi.ma"],
  ["agadir", "casablanca", "atlas@ghadi.ma"],
  ["marrakech", "agadir", "atlas@ghadi.ma"],
  ["casablanca", "marrakech", "nour@ghadi.ma"],
  ["marrakech", "casablanca", "nour@ghadi.ma"],
  ["casablanca", "rabat", "nour@ghadi.ma"],
  ["casablanca", "tanger", "tanja@ghadi.ma"],
  ["tanger", "casablanca", "tanja@ghadi.ma"],
  ["tanger", "fes", "tanja@ghadi.ma"],
  ["agadir", "laayoune", "sahara@ghadi.ma"],
  ["laayoune", "agadir", "sahara@ghadi.ma"],
  ["marrakech", "laayoune", "sahara@ghadi.ma"],
  ["fes", "casablanca", "fassia@ghadi.ma"],
  ["rabat", "fes", "fassia@ghadi.ma"],
  ["meknes", "rabat", "fassia@ghadi.ma"],
  ["marrakech", "taroudant", "argan@ghadi.ma"],
  ["taroudant", "marrakech", "argan@ghadi.ma"],
  ["agadir", "marrakech", "argan@ghadi.ma"],
  ["oujda", "fes", "oriental@ghadi.ma"],
  ["fes", "oujda", "oriental@ghadi.ma"],
  ["casablanca", "oujda", "oriental@ghadi.ma"],
  ["essaouira", "marrakech", "bahia@ghadi.ma"],
  ["marrakech", "essaouira", "bahia@ghadi.ma"],
  ["agadir", "essaouira", "bahia@ghadi.ma"],
];

const VEHICLE_KG: Record<string, number> = { "Isuzu NPR 7,5 t": 3000, "Mercedes Sprinter 3,5 t": 900, "Renault Master 3,5 t": 1000, "Volvo FH 19 t": 8000, "Iveco Daily 5 t": 1800, "Toyota Dyna 4 t": 1500, "MAN TGL 12 t": 5000, "Ford Transit 3,5 t": 950 };

const COMMENTS = [
  "Colis arrivé intact et en avance. Brahim m'a appelé avant la livraison, top.",
  "Très professionnel, prix imbattable comparé à la messagerie classique.",
  "Mes tapis de Fès sont arrivés impeccables à Casablanca. Je recommande.",
  "Communication fluide sur WhatsApp, livraison le jour prévu.",
  "Rapide et soigneux, le code de livraison rassure beaucoup.",
  "Deuxième envoi avec eux, toujours aussi sérieux.",
  "Huile d'argan bien emballée, rien de cassé. Merci !",
  "Un peu de retard à cause de la route, mais prévenu à l'avance.",
  "Bon rapport qualité-prix pour mon carton de 25 kg.",
  "Service humain et fiable, je n'enverrai plus autrement.",
];

const DESCRIPTIONS = [
  ["SMALL", "Carton de vêtements pour ma sœur"],
  ["MEDIUM", "Pièces détachées moto, bien emballées"],
  ["FRAGILE", "Service à thé en céramique de Safi"],
  ["FOOD", "Bidons d'huile d'argan (5 L)"],
  ["DOCUMENTS", "Dossier administratif original"],
  ["LARGE", "Machine à coudre professionnelle"],
  ["FURNITURE", "Table basse en cèdre"],
  ["MEDIUM", "Stock de caftans pour boutique"],
] as const;

const iso = (d: Date) => d.toISOString();
const day = (offset: number, hour: number) => {
  const d = new Date();
  d.setHours(hour, rnd() < 0.5 ? 0 : 30, 0, 0);
  d.setDate(d.getDate() + offset);
  return d;
};
const code6 = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");
const ref = () => "GD-" + crypto.randomBytes(3).toString("hex").toUpperCase();

export function seedDemo(db: DB) {
  s = 20260707;
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 8);
  const created = iso(day(-90, 9));
  const ids: Record<string, string> = {};

  tx(db, () => {
    run(db, "INSERT OR IGNORE INTO plans (code, name, price, duration_days, max_active_trips) VALUES ('STARTER','Essentiel',?,30,5)", dh(99));
    run(db, "INSERT OR IGNORE INTO plans (code, name, price, duration_days, max_active_trips) VALUES ('PRO','Pro Flotte',?,30,999)", dh(249));

    const addUser = (role: string, email: string, name: string, phone: string | null, city: string | null) => {
      const id = newId();
      ids[email] = id;
      run(
        db,
        "INSERT INTO users (id, role, name, email, phone, password_hash, phone_verified, status, locale, city, created_at) VALUES (?,?,?,?,?,?,1,'ACTIVE','fr',?,?)",
        id, role, name, email, phone, hash, city, created,
      );
      return id;
    };


    for (const c of CARRIERS) {
      const id = addUser("CARRIER", c.email, c.name, c.phone, c.city);
      run(
        db,
        "INSERT INTO carrier_profiles (user_id, company_name, cin_number, vehicle, verification, rating_avg, rating_count, bio) VALUES (?,?,?,?, 'VERIFIED', ?, 0, ?)",
        id, c.company, "J" + Math.floor(100000 + rnd() * 899999), c.vehicle, c.rating, c.bio,
      );
      const sid = newId();
      const plan = VEHICLE_KG[c.vehicle] >= 3000 ? "PRO" : "STARTER";
      run(
        db,
        "INSERT INTO subscriptions (id, user_id, plan_code, status, starts_at, ends_at, payment_method, created_at) VALUES (?,?,?, 'ACTIVE', ?,?, 'TRANSFER', ?)",
        sid, id, plan, iso(day(-10, 8)), iso(day(20, 8)), iso(day(-10, 8)),
      );
      const price = plan === "PRO" ? dh(249) : dh(99);
      run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, created_at) VALUES (?, 'AVAILABLE', ?, 'SUBSCRIPTION', 'subscription', ?, ?)", PLATFORM, price, sid, iso(day(-10, 8)));
      // Solde prépayé transporteur (commission sur les livraisons payées en espèces)
      run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, memo, created_at) VALUES (?, 'AVAILABLE', ?, 'TOPUP', 'Solde prépayé initial', ?)", id, dh(300 + Math.floor(rnd() * 4) * 100), created);
    }

    // Un transporteur en attente de validation (démo back-office) et un sans abonnement
    const pend = addUser("CARRIER", "atlasnord@ghadi.ma", "Said Mernissi", "+212661234599", "kenitra");
    run(db, "INSERT INTO carrier_profiles (user_id, company_name, cin_number, vehicle, verification) VALUES (?, 'Gharb Fret', 'G778812', 'Hyundai HD65 3,5 t', 'PENDING')", pend);
    const nosub = addUser("CARRIER", "rif@ghadi.ma", "Nabil Ziani", "+212661234598", "tetouan");
    run(db, "INSERT INTO carrier_profiles (user_id, company_name, cin_number, vehicle, verification) VALUES (?, 'Rif Transit', 'L556120', 'Peugeot Boxer 3,5 t', 'VERIFIED')", nosub);

    for (const c of CLIENTS) {
      const id = addUser("CLIENT", c.email, c.name, c.phone, c.city);
      run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, memo, created_at) VALUES (?, 'AVAILABLE', ?, 'TOPUP', 'Recharge CV-1000', ?)", id, dh(500 + Math.floor(rnd() * 6) * 100), created);
    }

    const clientIds = CLIENTS.map((c) => ids[c.email]);

    /* ---------- Trajets passés avec livraisons et avis ---------- */
    const reviewsBy: Record<string, number[]> = {};
    let commentIdx = 0;
    for (let i = 0; i < 30; i++) {
      const [from, to, email] = ROUTES[i % ROUTES.length];
      const carrier = CARRIERS.find((c) => c.email === email)!;
      const carrierId = ids[email];
      const dep = day(-(3 + Math.floor(rnd() * 60)), 6 + Math.floor(rnd() * 10));
      const km = roadKm(from, to);
      const hours = Math.max(2, Math.round(km / 70));
      const cap = VEHICLE_KG[carrier.vehicle];
      const ppk = Math.max(150, Math.round(((km / 100) * 60 + 100) / 10) * 10); // centimes / kg
      const tripId = newId();
      run(
        db,
        `INSERT INTO trips (id, carrier_id, from_city, to_city, depart_at, arrive_at, capacity_kg, remaining_kg, volume_m3, price_per_kg, min_price, accepted_types, vehicle, status, created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?, 'DONE', ?)`,
        tripId, carrierId, from, to, iso(dep), iso(new Date(dep.getTime() + hours * 3600_000)), cap, cap * 0.4, cap / 250,
        ppk, dh(40), "DOCUMENTS,SMALL,MEDIUM,LARGE,FRAGILE,FOOD", carrier.vehicle, iso(new Date(dep.getTime() - 4 * 86400_000)),
      );
      const nb = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < nb; k++) {
        const [type, desc] = pick([...DESCRIPTIONS]);
        const kg = Math.round(5 + rnd() * 60);
        const price = Math.max(dh(40), Math.round((ppk * kg) / 100) * 100);
        const commission = Math.round(price * COMMISSION_RATE);
        const clientId = pick(clientIds);
        const method = pick(["CASH", "CASH", "WALLET", "TRANSFER"]);
        const bid = newId();
        const bAt = new Date(dep.getTime() - (1 + rnd() * 3) * 86400_000);
        const dAt = new Date(dep.getTime() + hours * 3600_000);
        run(
          db,
          `INSERT INTO bookings (id, reference, trip_id, client_id, weight_kg, parcel_type, description, recipient_name, recipient_phone, price, commission, payment_method, payment_status, status, delivery_code, created_at, updated_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?, 'PAID', 'DELIVERED', ?,?,?)`,
          bid, ref(), tripId, clientId, kg, type, desc, pick(["Fatima Zahra", "Hamza", "Meryem", "Ayoub", "Nadia", "Yassine"]), "+2126" + Math.floor(10000000 + rnd() * 89999999),
          price, commission, method, code6(), iso(bAt), iso(dAt),
        );
        for (const [st, t] of [["PENDING", bAt], ["ACCEPTED", new Date(bAt.getTime() + 3600_000)], ["PICKED_UP", dep], ["IN_TRANSIT", new Date(dep.getTime() + 600_000)], ["DELIVERED", dAt]] as const) {
          run(db, "INSERT INTO booking_events (booking_id, status, at) VALUES (?,?,?)", bid, st, iso(t));
        }
        run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, created_at) VALUES (?, 'AVAILABLE', ?, 'COMMISSION', 'booking', ?, ?)", PLATFORM, commission, bid, iso(dAt));
        if (method !== "CASH") {
          run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, created_at) VALUES (?, 'AVAILABLE', ?, 'PAYOUT', 'booking', ?, ?)", carrierId, price - commission, bid, iso(dAt));
        }
        if (rnd() < 0.85) {
          const rating = rnd() < 0.75 ? 5 : 4;
          (reviewsBy[carrierId] ??= []).push(rating);
          run(db, "INSERT INTO reviews (id, booking_id, carrier_id, client_id, rating, comment, created_at) VALUES (?,?,?,?,?,?,?)", newId(), bid, carrierId, clientId, rating, COMMENTS[commentIdx++ % COMMENTS.length], iso(new Date(dAt.getTime() + 7200_000)));
        }
      }
    }
    for (const [cid, rs] of Object.entries(reviewsBy)) {
      const avg = Math.round((rs.reduce((a, b) => a + b, 0) / rs.length) * 10) / 10;
      run(db, "UPDATE carrier_profiles SET rating_avg = ?, rating_count = ? WHERE user_id = ?", avg, rs.length, cid);
    }

    /* ---------- Trajets à venir (14 prochains jours) ---------- */
    const upcoming: { id: string; carrierId: string; from: string; to: string; ppk: number; dep: Date }[] = [];
    for (let d = 0; d < 14; d++) {
      for (const [from, to, email] of ROUTES) {
        if (rnd() > 0.42) continue;
        const carrier = CARRIERS.find((c) => c.email === email)!;
        const dep = day(d === 0 ? 1 : d, 5 + Math.floor(rnd() * 14));
        const km = roadKm(from, to);
        const hours = Math.max(2, Math.round(km / 70));
        const cap = VEHICLE_KG[carrier.vehicle];
        const ppk = Math.max(150, Math.round(((km / 100) * 60 + 100) / 10) * 10);
        const id = newId();
        run(
          db,
          `INSERT INTO trips (id, carrier_id, from_city, to_city, depart_at, arrive_at, capacity_kg, remaining_kg, volume_m3, price_per_kg, min_price, accepted_types, vehicle, notes, status, created_at)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'OPEN', ?)`,
          id, ids[email], from, to, iso(dep), iso(new Date(dep.getTime() + hours * 3600_000)), cap, Math.round(cap * (0.35 + rnd() * 0.6)), cap / 250,
          ppk, dh(rnd() < 0.5 ? 35 : 50),
          rnd() < 0.3 ? "DOCUMENTS,SMALL,MEDIUM,FRAGILE" : "DOCUMENTS,SMALL,MEDIUM,LARGE,FURNITURE,FOOD,FRAGILE",
          carrier.vehicle,
          pick(["Départ depuis la gare routière.", "Remise possible au dépôt ou à domicile.", "Retour à vide, prix négociable pour gros volume.", null, null]),
          created,
        );
        upcoming.push({ id, carrierId: ids[email], from, to, ppk, dep });
      }
    }

    /* ---------- Envois en cours pour les comptes de démo ---------- */
    const salma = ids["salma@ghadi.ma"];
    const atlasTrips = upcoming.filter((t) => t.carrierId === ids["atlas@ghadi.ma"]);
    const live: [string, string, string, string][] = [
      ["PENDING", "WALLET", "MEDIUM", "Carton de livres scolaires"],
      ["ACCEPTED", "CASH", "FRAGILE", "Service à thé en céramique de Safi"],
      ["IN_TRANSIT", "TRANSFER", "FOOD", "Bidons d'huile d'argan (5 L)"],
    ];
    live.forEach(([status, method, type, desc], i) => {
      const t = atlasTrips[i % Math.max(1, atlasTrips.length)] ?? upcoming[i];
      const kg = [12, 6, 18][i];
      const price = Math.max(dh(35), Math.round((t.ppk * kg) / 100) * 100);
      const bid = newId();
      const at = iso(day(-1, 10 + i));
      run(
        db,
        `INSERT INTO bookings (id, reference, trip_id, client_id, weight_kg, parcel_type, description, recipient_name, recipient_phone, price, commission, payment_method, payment_status, status, delivery_code, created_at, updated_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        bid, ["GD-7Q4K2M", "GD-3H8PL1", "GD-9XA26C"][i], t.id, salma, kg, type, desc, ["Hamza Bennani", "Meryem Alami", "Fatima Zahra Bennani"][i], "+212663112233",
        price, Math.round(price * COMMISSION_RATE), method, method === "CASH" ? "UNPAID" : "HELD", status, ["482913", "175026", "903418"][i], at, at,
      );
      run(db, "UPDATE trips SET remaining_kg = remaining_kg - ? WHERE id = ?", kg, t.id);
      const steps = ["PENDING", "ACCEPTED", "PICKED_UP", "IN_TRANSIT"];
      steps.slice(0, steps.indexOf(status) + 1).forEach((st, k) => run(db, "INSERT INTO booking_events (booking_id, status, at) VALUES (?,?,?)", bid, st, iso(new Date(Date.parse(at) + k * 3600_000))));
      if (method === "WALLET") {
        run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, created_at) VALUES (?, 'AVAILABLE', ?, 'ESCROW_HOLD', 'booking', ?, ?)", salma, -price, bid, at);
        run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, created_at) VALUES (?, 'HELD', ?, 'ESCROW_HOLD', 'booking', ?, ?)", salma, price, bid, at);
      }
      if (method === "TRANSFER") {
        run(db, "INSERT INTO ledger_entries (user_id, account, amount, kind, ref_type, ref_id, created_at) VALUES (?, 'HELD', ?, 'TRANSFER_IN', 'booking', ?, ?)", salma, price, bid, at);
        run(db, "INSERT INTO payments (id, user_id, purpose, ref_id, amount, reference, channel, status, created_at, submitted_at) VALUES (?,?, 'BOOKING', ?,?,?, 'MOBILE_BANKING', 'SUCCEEDED', ?, ?)", newId(), salma, bid, price, "GD-9XA26C", at, at);
      }
    });

    // Recharge en attente pour le back-office
    run(db, "INSERT INTO topups (id, user_id, reference, amount, channel, status, created_at) VALUES (?,?, 'CV-48213', ?, 'CASH_AGENCY', 'PENDING', ?)", newId(), ids["amine@ghadi.ma"], dh(300), iso(day(0, 9)));
    run(db, "INSERT INTO notifications (id, user_id, title, body, link, read, created_at) VALUES (?,?,?,?,?,0,?)", newId(), salma, "Colis en route", "GD-9XA26C roule vers sa destination.", null, iso(day(0, 8)));
  });
}
