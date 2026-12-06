/**
 * Scénarios de test du rapport Taiga (§7.2, Table 10) — TS01 à TS09.
 */
import { describe, expect, it } from "vitest";
import { one } from "@/lib/db";
import { authenticate, registerUser } from "@/lib/services/auth";
import { publishTrip, searchTrips, getTrip } from "@/lib/services/trips";
import { advance, cancelBooking, confirmDelivery, createBooking, getBooking, respond } from "@/lib/services/bookings";
import { setUserStatus } from "@/lib/services/admin";
import { balance } from "@/lib/services/ledger";
import { dh } from "@/lib/money";
import { freshDb, inDays, makeAdmin, makeCarrier, makeClient, makeTrip } from "./helpers";

const parcel = (tripId: string, over = {}) => ({
  tripId,
  weightKg: 20,
  parcelType: "MEDIUM",
  description: "Carton de vêtements",
  recipientName: "Hamza",
  recipientPhone: "+212663112233",
  paymentMethod: "CASH" as const,
  ...over,
});

describe("US1 / #13 — Création de compte et authentification", () => {
  it("TS01 — inscription avec un e-mail déjà utilisé : erreur et aucun compte créé", () => {
    const db = freshDb();
    makeClient(db, "salma@test.ma");
    const before = one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users")!.n;
    expect(() =>
      registerUser(db, { role: "CLIENT", name: "Autre", email: "  SALMA@test.ma ", password: "motdepasse2" }, { hashRounds: 4 }),
    ).toThrowError(expect.objectContaining({ code: "EMAIL_TAKEN" }));
    expect(one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM users")!.n).toBe(before);
  });

  it("TS02 — connexion avec des identifiants valides : accès à l'espace utilisateur", () => {
    const db = freshDb();
    const u = makeClient(db, "salma@test.ma");
    expect(authenticate(db, "Salma@test.ma", "motdepasse1").id).toBe(u.id);
    expect(() => authenticate(db, "salma@test.ma", "mauvais-mdp")).toThrowError(expect.objectContaining({ code: "INVALID_CREDENTIALS" }));
  });
});

describe("US3 / #15 — Publication d'un trajet retour", () => {
  it("TS03 — publication sans abonnement actif : refusée", () => {
    const db = freshDb();
    const c = makeCarrier(db, "nosub@test.ma", { subscribed: false });
    expect(() => makeTrip(db, c.id)).toThrowError(expect.objectContaining({ code: "NO_SUBSCRIPTION" }));
    expect(one<{ n: number }>(db, "SELECT COUNT(*) AS n FROM trips")!.n).toBe(0);
  });

  it("publication avec abonnement : enregistrée avec départ, arrivée, date et capacité", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    const t = makeTrip(db, c.id);
    expect(t).toMatchObject({ from_city: "agadir", to_city: "casablanca", capacity_kg: 500, remaining_kg: 500, status: "OPEN" });
  });

  it("refuse un trajet vers la même ville ou dans le passé", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    expect(() => makeTrip(db, c.id, { toCity: "agadir" })).toThrowError(expect.objectContaining({ code: "SAME_CITY" }));
    expect(() => makeTrip(db, c.id, { departAt: inDays(-1), arriveAt: inDays(-1, 18) })).toThrowError(expect.objectContaining({ code: "BAD_DATES" }));
  });
});

describe("US4 / #16 — Recherche de trajets", () => {
  it("TS04 — recherche d'un trajet existant : il apparaît dans les résultats", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    const t = makeTrip(db, c.id);
    const date = inDays(2).slice(0, 10);
    const res = searchTrips(db, { from: "Agadir", to: "casablanca", date, kg: 10 });
    expect(res.map((r) => r.id)).toContain(t.id);
    // aucun résultat → liste vide (l'interface affiche un message)
    expect(searchTrips(db, { from: "Tanger", to: "Oujda" })).toHaveLength(0);
    // poids supérieur à la capacité restante → exclu
    expect(searchTrips(db, { from: "Agadir", to: "Casablanca", kg: 900 })).toHaveLength(0);
  });

  it("n'affiche pas les trajets d'un transporteur suspendu", () => {
    const db = freshDb();
    const c = makeCarrier(db);
    makeTrip(db, c.id);
    setUserStatus(db, makeAdmin(db), c.id, "SUSPENDED");
    expect(searchTrips(db, { from: "Agadir", to: "Casablanca" })).toHaveLength(0);
  });
});

describe("US5 / #11 — Réservation", () => {
  it("TS05 — réservation d'un trajet disponible : créée au statut « en attente »", () => {
    const db = freshDb();
    const carrier = makeCarrier(db);
    const client = makeClient(db);
    const t = makeTrip(db, carrier.id);
    const b = createBooking(db, client.id, parcel(t.id));
    expect(b.status).toBe("PENDING");
    expect(b).toMatchObject({ weight_kg: 20, parcel_type: "MEDIUM", recipient_name: "Hamza", description: "Carton de vêtements" });
    expect(b.delivery_code).toMatch(/^\d{6}$/);
    expect(b.price).toBe(dh(60)); // 3 DH/kg × 20 kg
    expect(getTrip(db, t.id)!.remaining_kg).toBe(480);
  });

  it("refuse un poids supérieur à la capacité restante", () => {
    const db = freshDb();
    const carrier = makeCarrier(db);
    const client = makeClient(db);
    const t = makeTrip(db, carrier.id, { capacityKg: 10 });
    expect(() => createBooking(db, client.id, parcel(t.id))).toThrowError(expect.objectContaining({ code: "CAPACITY_EXCEEDED" }));
  });
});

describe("US8 / #8 — Confirmation de réception par code", () => {
  const setup = (paymentMethod: "CASH" | "WALLET" = "WALLET") => {
    const db = freshDb();
    const carrier = makeCarrier(db);
    const client = makeClient(db, "client@test.ma", 500);
    const t = makeTrip(db, carrier.id);
    const b = createBooking(db, client.id, parcel(t.id, { paymentMethod }));
    respond(db, carrier.id, b.id, true);
    advance(db, carrier.id, b.id); // prise en charge
    advance(db, carrier.id, b.id); // en cours
    return { db, carrier, client, b };
  };

  it("TS06 — code incorrect : livraison non validée et message d'erreur", () => {
    const { db, carrier, b } = setup();
    const wrong = b.delivery_code === "000000" ? "111111" : "000000";
    expect(() => confirmDelivery(db, carrier.id, b.id, wrong)).toThrowError(expect.objectContaining({ code: "INVALID_CODE" }));
    const after = getBooking(db, b.id)!;
    expect(after.status).toBe("IN_TRANSIT");
    expect(after.code_attempts).toBe(1);
    expect(balance(db, carrier.id)).toBe(dh(200 - 99)); // aucun versement
  });

  it("TS07 — bon code : livraison validée, statut mis à jour, fonds libérés moins la commission", () => {
    const { db, carrier, client, b } = setup("WALLET");
    expect(balance(db, client.id, "HELD")).toBe(dh(60));
    confirmDelivery(db, carrier.id, b.id, b.delivery_code);
    const after = getBooking(db, b.id)!;
    expect(after.status).toBe("DELIVERED");
    expect(after.payment_status).toBe("PAID");
    expect(balance(db, client.id, "HELD")).toBe(0);
    expect(balance(db, carrier.id)).toBe(dh(200 - 99) + dh(60) - dh(12)); // 20 % de marge, sans RIB : reste au portefeuille
  });

  it("bloque après 5 tentatives erronées", () => {
    const { db, carrier, b } = setup();
    const wrong = b.delivery_code === "000000" ? "111111" : "000000";
    for (let i = 0; i < 5; i++) expect(() => confirmDelivery(db, carrier.id, b.id, wrong)).toThrow();
    expect(() => confirmDelivery(db, carrier.id, b.id, b.delivery_code)).toThrowError(expect.objectContaining({ code: "CODE_LOCKED" }));
  });
});

describe("US9 / #1 — Administration", () => {
  it("TS08 — suspension d'un compte : compte suspendu et accès bloqué", () => {
    const db = freshDb();
    const admin = makeAdmin(db);
    const client = makeClient(db, "salma@test.ma");
    setUserStatus(db, admin, client.id, "SUSPENDED");
    expect(one<{ status: string }>(db, "SELECT status FROM users WHERE id = ?", client.id)!.status).toBe("SUSPENDED");
    expect(() => authenticate(db, "salma@test.ma", "motdepasse1")).toThrowError(expect.objectContaining({ code: "ACCOUNT_SUSPENDED" }));
  });

  it("seul un administrateur peut suspendre", () => {
    const db = freshDb();
    const a = makeClient(db, "a@test.ma");
    const b = makeClient(db, "b@test.ma");
    expect(() => setUserStatus(db, a.id, b.id, "SUSPENDED")).toThrowError(expect.objectContaining({ code: "FORBIDDEN" }));
  });
});

describe("US14 / #7 — Annulation", () => {
  it("TS09 — annulation autorisée : réservation annulée et capacité actualisée", () => {
    const db = freshDb();
    const carrier = makeCarrier(db);
    const client = makeClient(db, "client@test.ma", 500);
    const t = makeTrip(db, carrier.id);
    const b = createBooking(db, client.id, parcel(t.id, { paymentMethod: "WALLET" }));
    expect(getTrip(db, t.id)!.remaining_kg).toBe(480);
    cancelBooking(db, client.id, b.id);
    expect(getBooking(db, b.id)!.status).toBe("CANCELLED");
    expect(getTrip(db, t.id)!.remaining_kg).toBe(500);
    expect(balance(db, client.id)).toBe(dh(500)); // remboursé
    expect(getBooking(db, b.id)!.payment_status).toBe("REFUNDED");
  });

  it("annulation impossible après la prise en charge", () => {
    const db = freshDb();
    const carrier = makeCarrier(db);
    const client = makeClient(db);
    const t = makeTrip(db, carrier.id);
    const b = createBooking(db, client.id, parcel(t.id));
    respond(db, carrier.id, b.id, true);
    advance(db, carrier.id, b.id);
    expect(() => cancelBooking(db, client.id, b.id)).toThrowError(expect.objectContaining({ code: "CANNOT_CANCEL" }));
  });
});
