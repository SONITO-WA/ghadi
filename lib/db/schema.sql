-- GhaDi — schéma relationnel (MLD). SQL standard, portable vers PostgreSQL.
-- Montants en centimes de dirham (INTEGER). Dates ISO-8601 (TEXT).

CREATE TABLE IF NOT EXISTS users (
  id              TEXT PRIMARY KEY,
  role            TEXT NOT NULL CHECK (role IN ('CLIENT','CARRIER','ADMIN')),
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  phone           TEXT,
  password_hash   TEXT,
  google_id       TEXT UNIQUE,
  phone_verified  INTEGER NOT NULL DEFAULT 0,
  status          TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','SUSPENDED')),
  locale          TEXT NOT NULL DEFAULT 'fr',
  city            TEXT,
  created_at      TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS carrier_profiles (
  user_id       TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  company_name  TEXT NOT NULL,
  cin_number    TEXT,
  cin_document  TEXT,
  vehicle       TEXT,
  verification  TEXT NOT NULL DEFAULT 'PENDING' CHECK (verification IN ('PENDING','VERIFIED','REJECTED')),
  rating_avg    REAL NOT NULL DEFAULT 0,
  rating_count  INTEGER NOT NULL DEFAULT 0,
  bio           TEXT,
  rib           TEXT
);

CREATE TABLE IF NOT EXISTS plans (
  code             TEXT PRIMARY KEY,
  name             TEXT NOT NULL,
  price            INTEGER NOT NULL,
  duration_days    INTEGER NOT NULL,
  max_active_trips INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS subscriptions (
  id             TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL REFERENCES users(id),
  plan_code      TEXT NOT NULL REFERENCES plans(code),
  status         TEXT NOT NULL CHECK (status IN ('PENDING','ACTIVE','EXPIRED','CANCELLED')),
  starts_at      TEXT NOT NULL,
  ends_at        TEXT NOT NULL,
  payment_method TEXT NOT NULL,
  created_at     TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS trips (
  id             TEXT PRIMARY KEY,
  carrier_id     TEXT NOT NULL REFERENCES users(id),
  from_city      TEXT NOT NULL,
  to_city        TEXT NOT NULL,
  depart_at      TEXT NOT NULL,
  arrive_at      TEXT NOT NULL,
  capacity_kg    REAL NOT NULL CHECK (capacity_kg > 0),
  remaining_kg   REAL NOT NULL CHECK (remaining_kg >= 0),
  volume_m3      REAL NOT NULL DEFAULT 0,
  price_per_kg   INTEGER NOT NULL,
  min_price      INTEGER NOT NULL,
  accepted_types TEXT NOT NULL,
  vehicle        TEXT,
  notes          TEXT,
  status         TEXT NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','FULL','DONE','CANCELLED')),
  created_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_trips_route ON trips(from_city, to_city, depart_at);

CREATE TABLE IF NOT EXISTS bookings (
  id              TEXT PRIMARY KEY,
  reference       TEXT NOT NULL UNIQUE,
  trip_id         TEXT NOT NULL REFERENCES trips(id),
  client_id       TEXT NOT NULL REFERENCES users(id),
  weight_kg       REAL NOT NULL CHECK (weight_kg > 0),
  parcel_type     TEXT NOT NULL,
  description     TEXT,
  photo           TEXT,
  recipient_name  TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  price           INTEGER NOT NULL,
  commission      INTEGER NOT NULL,
  payment_method  TEXT NOT NULL CHECK (payment_method IN ('CASH','TRANSFER','WALLET')),
  payment_status  TEXT NOT NULL CHECK (payment_status IN ('UNPAID','AWAITING','HELD','PAID','REFUNDED')),
  status          TEXT NOT NULL CHECK (status IN ('PENDING','ACCEPTED','REFUSED','PICKED_UP','IN_TRANSIT','DELIVERED','CANCELLED')),
  delivery_code   TEXT NOT NULL,
  pickup_address  TEXT,
  dropoff_address TEXT,
  code_attempts   INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL,
  updated_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON bookings(client_id, created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_trip ON bookings(trip_id);

CREATE TABLE IF NOT EXISTS booking_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  booking_id TEXT NOT NULL REFERENCES bookings(id),
  status     TEXT NOT NULL,
  note       TEXT,
  at         TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS reviews (
  id         TEXT PRIMARY KEY,
  booking_id TEXT NOT NULL UNIQUE REFERENCES bookings(id),
  carrier_id TEXT NOT NULL REFERENCES users(id),
  client_id  TEXT NOT NULL REFERENCES users(id),
  rating     INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment    TEXT,
  created_at TEXT NOT NULL
);

-- Grand livre immuable : chaque mouvement est une ligne. Le solde est toujours calculé.
CREATE TABLE IF NOT EXISTS ledger_entries (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT NOT NULL,
  account    TEXT NOT NULL CHECK (account IN ('AVAILABLE','HELD')),
  amount     INTEGER NOT NULL,
  kind       TEXT NOT NULL,
  ref_type   TEXT,
  ref_id     TEXT,
  memo       TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_ledger_user ON ledger_entries(user_id, account);
CREATE TRIGGER IF NOT EXISTS ledger_no_update BEFORE UPDATE ON ledger_entries
BEGIN SELECT RAISE(ABORT, 'ledger_entries is append-only'); END;
CREATE TRIGGER IF NOT EXISTS ledger_no_delete BEFORE DELETE ON ledger_entries
BEGIN SELECT RAISE(ABORT, 'ledger_entries is append-only'); END;

CREATE TABLE IF NOT EXISTS topups (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  reference  TEXT NOT NULL UNIQUE,
  amount     INTEGER NOT NULL CHECK (amount > 0),
  channel    TEXT NOT NULL,
  receipt    TEXT,
  status     TEXT NOT NULL CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS withdrawals (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  amount     INTEGER NOT NULL CHECK (amount > 0),
  rib        TEXT,
  booking_id TEXT,              -- renseigné pour un versement automatique après livraison
  status     TEXT NOT NULL CHECK (status IN ('PENDING','PAID','REJECTED')),
  created_at TEXT NOT NULL
);

-- Paiements par virement (RIB, application bancaire, mobile money, agence) validés par l'admin
CREATE TABLE IF NOT EXISTS payments (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id),
  purpose      TEXT NOT NULL CHECK (purpose IN ('BOOKING','SUBSCRIPTION')),
  ref_id       TEXT NOT NULL,
  amount       INTEGER NOT NULL,
  reference    TEXT NOT NULL,
  channel      TEXT,
  proof        TEXT,
  status       TEXT NOT NULL CHECK (status IN ('AWAITING','SUBMITTED','SUCCEEDED','REJECTED','CANCELLED')),
  created_at   TEXT NOT NULL,
  submitted_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_payments_ref ON payments(purpose, ref_id);

CREATE TABLE IF NOT EXISTS notifications (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  title      TEXT NOT NULL,
  body       TEXT NOT NULL,
  link       TEXT,
  read       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read);

-- E-mails / SMS sortants (journal ; brancher un vrai fournisseur en production)
CREATE TABLE IF NOT EXISTS outbox (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    TEXT,
  channel    TEXT NOT NULL CHECK (channel IN ('EMAIL','SMS')),
  recipient  TEXT NOT NULL,
  subject    TEXT,
  body       TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS otp_codes (
  id         TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  code_hash  TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  used       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS password_resets (
  token_hash TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL,
  used       INTEGER NOT NULL DEFAULT 0
);

-- Abonnements Web Push (un par appareil / navigateur)
CREATE TABLE IF NOT EXISTS push_subscriptions (
  endpoint   TEXT PRIMARY KEY,
  user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  p256dh     TEXT NOT NULL,
  auth       TEXT NOT NULL,
  user_agent TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_user ON push_subscriptions(user_id);
