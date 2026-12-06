# GhaDi — Dossier d'architecture & de schématisation

> *ghadi ghadi, di m3ak hadi* — « Le camion repart à vide ? Ton colis monte à bord. »

Ce dossier traduit les livrables du projet (rapport Taiga, TP1 et dossier de synthèse, non inclus dans ce dépôt) en une architecture exécutable. Chaque diagramme correspond à du code réel dans `app/` et `lib/`.

---

## 0. Choix techniques (et pourquoi)

| Couche | Choix | Raison |
|---|---|---|
| Front + Back | **Next.js 16 (App Router) + React 19 + TypeScript** | Un seul déploiement, rendu serveur rapide en 3G, Server Actions = API typée sans boilerplate |
| Style | **Tailwind CSS v4** + tokens de marque | Palette officielle (`#0B3B91`, `#071A3E`, `#F47B20`, `#FDF8F3`) exposée en variables |
| Animations | **Motion** (ex-Framer Motion) | Route animée du hero, transitions de statut, respect de `prefers-reduced-motion` |
| Base de données | **SQLite via `node:sqlite`** (Node ≥ 22) | Zéro installation pour la démo locale ; SQL standard portable vers PostgreSQL (voir §6) |
| Auth | Sessions **JWT (jose) en cookie httpOnly** + **bcrypt** ; **Google OAuth 2.0** (code flow) ; **OTP téléphone** | Contrôle total des rôles et de la suspension (TS08) — le statut est revérifié à chaque requête |
| Paiement | **Virement / application bancaire** vers le RIB de GhaDi (preuve validée par l'admin), **espèces**, **portefeuille** | Fonctionne sans passerelle ; séquestre jusqu'à la livraison ; marge 20 % ; versement automatique au RIB du transporteur |
| Wallet | **Grand livre immuable** (triggers SQL interdisant UPDATE/DELETE) | Solde toujours calculé, jamais modifié (exigence de la synthèse §4.5) |
| PWA | `manifest.webmanifest` + **Service Worker** maison | Installable Android / iOS / Windows / macOS, page hors-ligne, cache des assets |
| i18n | Dictionnaires FR / AR, `dir="rtl"`, polices *Plus Jakarta Sans* + *Cairo* | Bilingue natif, inversion propre des composants |
| Tests | **Vitest** sur la couche services (BDD en mémoire) | Scénarios Taiga TS01 → TS09 automatisés |

---

## 1. Architecture système globale

```mermaid
flowchart LR
    subgraph Clients["Clients (PWA installable)"]
        M["📱 Android / iOS<br/>(Ajouter à l'écran d'accueil)"]
        D["💻 Windows / macOS<br/>(Chrome / Edge / Safari)"]
    end

    subgraph Edge["Navigateur"]
        SW["Service Worker<br/>cache assets + page hors-ligne"]
        MF["manifest.webmanifest<br/>icônes GhaDi"]
    end

    subgraph Next["Next.js 16 — serveur Node"]
        RSC["React Server Components<br/>(pages FR/AR, RTL)"]
        SA["Server Actions<br/>(formulaires typés, zod)"]
        API["Route Handlers<br/>/api/auth/google · /api/payments/webhook · /api/uploads"]
        AUTH["Auth & RBAC<br/>JWT httpOnly · bcrypt · OTP"]
        SVC["Couche services métier<br/>trips · bookings · wallet · subscriptions · admin"]
        NOTIF["Notifications<br/>in-app + outbox e-mail/SMS"]
    end

    subgraph Data["Persistance"]
        DB[("SQLite (dev) / PostgreSQL (prod)<br/>schéma lib/db/schema.sql")]
        FS[("Stockage fichiers<br/>photos colis, CIN")]
    end

    subgraph Ext["Services externes"]
        G["Google OAuth 2.0"]
        BK["Banque GhaDi (RIB)<br/>virements clients / transporteurs"]
        OSM["OpenStreetMap<br/>tuiles + géocodage"]
        SMS["Passerelle SMS / e-mail<br/>(adapter, console en dev)"]
    end

    M & D --> SW --> RSC
    MF -.-> M & D
    RSC --> SA --> AUTH --> SVC
    API --> AUTH
    SVC --> DB
    SVC --> FS
    SVC --> NOTIF --> SMS
    API <--> G
    API <--> ST
    SVC -.-> BK
    RSC -.-> OSM
```

### Organisation en couches

```mermaid
flowchart TB
    UI["app/** — pages & composants (UI uniquement)"] --> ACT["app/**/actions.ts — Server Actions (validation zod, session)"]
    ACT --> S["lib/services/** — règles métier pures, testées"]
    S --> R["lib/db — accès SQL, transactions"]
    S --> L["lib/services/ledger.ts — grand livre"]
    S --> P["lib/bank.ts — RIB GhaDi, virements"]
```

Les règles métier ne dépendent jamais de React : elles prennent une connexion `db` en paramètre, ce qui permet de les tester sur une base en mémoire.

---

## 2. Modèle de données

### 2.1 MCD (diagramme de classes)

```mermaid
classDiagram
    direction LR
    class User {
      +id: string
      +role: CLIENT | CARRIER | ADMIN
      +name, email, phone
      +passwordHash?
      +googleId?
      +phoneVerified: bool
      +status: ACTIVE | SUSPENDED
      +locale: fr | ar
    }
    class CarrierProfile {
      +companyName
      +cinNumber
      +cinDocument
      +vehicle
      +verification: PENDING | VERIFIED | REJECTED
      +ratingAvg, ratingCount
    }
    class Plan {
      +code: STARTER | PRO
      +priceMad, durationDays
      +maxActiveTrips
    }
    class Subscription {
      +status: ACTIVE | EXPIRED | CANCELLED
      +startsAt, endsAt
    }
    class Trip {
      +fromCity, toCity
      +departAt, arriveAt
      +capacityKg, remainingKg, volumeM3
      +pricePerKg, minPrice
      +acceptedTypes
      +vehicle
      +status: OPEN | FULL | DONE | CANCELLED
    }
    class Booking {
      +reference: GD-XXXXXX
      +weightKg, parcelType, description
      +photo
      +recipientName, recipientPhone
      +price, commission
      +paymentMethod: CASH | TRANSFER | WALLET
      +pickupAddress, dropoffAddress
      +paymentStatus: UNPAID | HELD | PAID | REFUNDED
      +status
      +deliveryCode (OTP 6 chiffres)
    }
    class BookingEvent {
      +status, note, at
    }
    class LedgerEntry {
      +account
      +amount (centimes, signé)
      +kind
      +refType, refId
      +createdAt
      «immuable»
    }
    class TopUp {
      +reference: CV-XXXXX
      +amount, channel, status
    }
    class Withdrawal {
      +amount, status
    }
    class Review {
      +rating 1..5
      +comment
    }
    class Notification {
      +title, body, link, read
    }

    User "1" -- "0..1" CarrierProfile
    User "1" -- "0..*" Subscription
    Plan "1" -- "0..*" Subscription
    User "1" -- "0..*" Trip : publie
    Trip "1" -- "0..*" Booking
    User "1" -- "0..*" Booking : expédie
    Booking "1" -- "1..*" BookingEvent
    Booking "1" -- "0..1" Review
    User "1" -- "0..*" LedgerEntry
    User "1" -- "0..*" TopUp
    User "1" -- "0..*" Withdrawal
    User "1" -- "0..*" Notification
```

### 2.2 MLD (tables relationnelles)

```mermaid
erDiagram
    users ||--o| carrier_profiles : "a"
    users ||--o{ subscriptions : "souscrit"
    plans ||--o{ subscriptions : "définit"
    users ||--o{ trips : "publie"
    trips ||--o{ bookings : "contient"
    users ||--o{ bookings : "expédie"
    bookings ||--|{ booking_events : "historique"
    bookings ||--o| reviews : "évaluée par"
    users ||--o{ ledger_entries : "mouvements"
    users ||--o{ topups : "recharge"
    users ||--o{ withdrawals : "retire"
    users ||--o{ notifications : "reçoit"
    users ||--o{ otp_codes : "vérifie"
    users ||--o{ password_resets : "réinitialise"
    users ||--o{ outbox : "e-mails/SMS"

    users { text id PK; text role; text name; text email UK; text phone; text password_hash; text google_id UK; int phone_verified; text status; text locale; text created_at }
    carrier_profiles { text user_id PK,FK; text company_name; text cin_number; text cin_document; text vehicle; text verification; real rating_avg; int rating_count }
    plans { text code PK; text name; int price_mad; int duration_days; int max_active_trips }
    subscriptions { text id PK; text user_id FK; text plan_code FK; text status; text starts_at; text ends_at; text payment_method }
    trips { text id PK; text carrier_id FK; text from_city; text to_city; text depart_at; text arrive_at; real capacity_kg; real remaining_kg; real volume_m3; int price_per_kg; int min_price; text accepted_types; text status }
    bookings { text id PK; text reference UK; text trip_id FK; text client_id FK; real weight_kg; text parcel_type; text description; text photo; text recipient_name; text recipient_phone; int price; int commission; text payment_method; text payment_status; text status; text delivery_code; text created_at }
    booking_events { int id PK; text booking_id FK; text status; text note; text at }
    reviews { text id PK; text booking_id FK,UK; text carrier_id FK; text client_id FK; int rating; text comment }
    ledger_entries { int id PK; text user_id FK; text account; int amount; text kind; text ref_type; text ref_id; text created_at }
    topups { text id PK; text user_id FK; text reference UK; int amount; text channel; text status }
    withdrawals { text id PK; text user_id FK; int amount; text status }
    notifications { text id PK; text user_id FK; text title; text body; text link; int read }
```

**Règles d'intégrité clés**
- `ledger_entries` : triggers `BEFORE UPDATE/DELETE → RAISE(ABORT)` ⇒ immuable. Solde = `SUM(amount)` par `(user_id, account)` avec `account ∈ {AVAILABLE, HELD}`.
- Montants stockés en **centimes de dirham** (entiers) — aucune erreur d'arrondi.
- `reviews.booking_id` unique ⇒ un seul avis par livraison.
- Toute opération financière s'exécute dans une **transaction** (`BEGIN IMMEDIATE`) : aucun solde négatif possible.

---

## 3. Flux métier

### 3.1 Inscription / connexion (US #13, TS01, TS02, TS08)

```mermaid
sequenceDiagram
    autonumber
    actor V as Visiteur
    participant UI as Page /inscription
    participant A as Server Action
    participant S as auth service
    participant DB as Base
    participant SMS as Outbox SMS

    V->>UI: Rôle (Expéditeur / Transporteur), nom, e-mail, téléphone, mot de passe
    UI->>A: register(form)
    A->>S: registerUser()
    S->>DB: SELECT users WHERE email = ?
    alt e-mail déjà utilisé (TS01)
        S-->>UI: Erreur « Cet e-mail a déjà un compte » — aucun compte créé
    else nouveau
        S->>DB: INSERT users (bcrypt hash)
        S->>DB: INSERT otp_codes (6 chiffres, 10 min)
        S->>SMS: « Ton code GhaDi : 482913 »
        S-->>UI: Session JWT (cookie httpOnly) → écran OTP
        V->>UI: Saisit le code
        UI->>A: verifyPhone(code)
        A->>DB: users.phone_verified = 1
    end

    Note over V,DB: Connexion
    V->>UI: e-mail + mot de passe
    UI->>A: login()
    A->>S: bcrypt.compare
    alt identifiants valides & compte ACTIF (TS02)
        S-->>UI: Cookie de session → /espace
    else mot de passe erroné
        S-->>UI: « E-mail ou mot de passe incorrect »
    else compte SUSPENDU (TS08)
        S-->>UI: « Ce compte est suspendu »
    end
```

```mermaid
sequenceDiagram
    autonumber
    actor V as Visiteur
    participant App as GhaDi
    participant G as Google OAuth
    V->>App: « Continuer avec Google »
    App->>App: state aléatoire (cookie)
    App->>G: redirect /o/oauth2/v2/auth (scope openid email profile)
    G-->>V: Consentement
    G->>App: /api/auth/google/callback?code&state
    App->>App: vérifie state
    App->>G: POST /token (code → id_token)
    G-->>App: profil (sub, email, name)
    App->>App: upsert user (google_id) — statut vérifié
    App-->>V: Session + redirection /espace
```

### 3.2 Recherche & matching (US #16, TS04)

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    participant H as Hero (accueil)
    participant R as /trajets (résultats)
    participant S as trips service
    participant DB as Base
    C->>H: Départ (Agadir) · Arrivée (Casablanca) · Date · Poids (12 kg)
    H->>R: GET /trajets?from=Agadir&to=Casablanca&date=…&kg=12
    R->>S: searchTrips(criteria)
    S->>DB: trips OPEN, from/to (insensible à la casse/accents),<br/>depart_at ≥ date (±3 j), remaining_kg ≥ kg,<br/>transporteur VERIFIED + abonnement ACTIF + compte ACTIF
    S->>S: prix estimé = max(min_price, price_per_kg × kg)
    S-->>R: trajets triés (date, prix) + note transporteur
    alt aucun résultat
        R-->>C: « Aucun trajet pour ce jour » + dates proches + alerte
    else résultats
        R-->>C: Tickets filtrables instantanément (prix, heure, note, type)
    end
```

### 3.3 Réservation, paiement, séquestre & code de livraison (US #11, #2, #12, #8, #7 — TS05, TS06, TS07, TS09)

```mermaid
sequenceDiagram
    autonumber
    actor C as Client
    actor T as Transporteur
    actor D as Destinataire
    participant B as bookings service
    participant L as Ledger
    actor A as Admin

    C->>B: Réserver (colis, poids, destinataire, mode de paiement)
    B->>B: vérifie remaining_kg ≥ poids
    B->>B: remaining_kg -= poids · code OTP 6 chiffres
    alt WALLET
        B->>L: AVAILABLE −prix / HELD +prix (blocage séquestre)
    else TRANSFER (RIB / application bancaire)
        B-->>C: RIB GhaDi + référence GD-…
        C->>B: preuve du virement (capture)
        A->>B: valide le virement reçu
        B->>L: HELD +prix (fonds en séquestre)
    else CASH
        B->>B: paymentStatus = UNPAID
    end
    B-->>C: Réservation « En attente » (TS05) + code à partager avec D

    T->>B: Accepter / Refuser
    alt Refus
        B->>B: remaining_kg += poids
        B->>L: HELD −prix / AVAILABLE +prix (remboursement)
    else Acceptation
        Note over T,B: CASH : le solde prépayé du transporteur doit couvrir la commission
    end
    T->>B: Prise en charge → En cours

    C-->>D: partage le code (WhatsApp / SMS)
    D->>T: donne le code à la remise
    T->>B: confirmDelivery(code)
    alt code incorrect (TS06)
        B-->>T: « Code incorrect » — statut inchangé
    else code correct (TS07)
        B->>B: statut = Livrée
        alt WALLET / TRANSFER
            B->>L: client HELD −prix
            B->>L: transporteur AVAILABLE +(prix − 20 %)
            B->>L: plateforme AVAILABLE +20 %
            B->>A: ordre de virement automatique vers le RIB du transporteur
            A-->>T: virement bancaire (« Marquer viré »)
        else CASH
            B->>B: paymentStatus = PAID (encaissé en espèces)
            B->>L: transporteur AVAILABLE −commission · plateforme +commission
        end
    end

    opt Annulation avant prise en charge (TS09)
        C->>B: cancel()
        B->>B: remaining_kg += poids · statut = Annulée
        B->>L: remboursement si fonds bloqués
    end
```

### 3.4 Cycle de vie d'une expédition

```mermaid
stateDiagram-v2
    [*] --> PENDING: réservation
    PENDING --> ACCEPTED: transporteur accepte
    PENDING --> REFUSED: transporteur refuse
    PENDING --> CANCELLED: client annule
    ACCEPTED --> CANCELLED: client annule (avant prise en charge)
    ACCEPTED --> PICKED_UP: prise en charge
    PICKED_UP --> IN_TRANSIT: en route
    IN_TRANSIT --> DELIVERED: bon code OTP
    DELIVERED --> [*]: avis client possible
    REFUSED --> [*]
    CANCELLED --> [*]
```

### 3.5 Wallet : recharge et retrait (synthèse §4)

```mermaid
sequenceDiagram
    actor U as Utilisateur
    participant W as wallet service
    actor A as Admin
    U->>W: Recharger 300 DH (virement / Cash Plus / carte)
    W-->>U: Référence CV-48213
    alt Carte
        W->>W: crédit immédiat après paiement
    else Virement / agence
        U->>W: reçu
        A->>W: valide le dépôt
        W->>W: Ledger AVAILABLE +300 DH
    end
    U->>W: Retrait 500 DH (min 100 DH)
    W->>W: Ledger AVAILABLE −500 (kind WITHDRAWAL_HOLD)
    A->>W: Virement effectué / rejeté (rejet ⇒ recrédit)
```

---

## 4. Traçabilité agile (Product Backlog Taiga)

| Taiga | User Story | Sprint | Implémentation | Tests |
|---|---|---|---|---|
| #13 | Création de compte et authentification | 1 | `lib/services/auth.ts`, `app/(auth)/*`, `app/api/auth/google/*` | TS01, TS02 |
| #14 | Gestion des abonnements | 1 | `lib/services/subscriptions.ts`, `app/espace/abonnement` | TS03 |
| #1 | Administration des comptes et des abonnements | 1 | `lib/services/admin.ts`, `app/admin/utilisateurs` | TS08 |
| #15 | Publication d'un trajet retour | 2 | `lib/services/trips.ts#publishTrip`, `app/espace/trajets` | TS03 |
| #10 | Gestion des trajets publiés | 2 | `trips.ts#updateTrip/cancelTrip` | unitaire |
| #16 | Recherche de trajets | 2 | `trips.ts#searchTrips`, hero + `app/trajets` | TS04 |
| #11 | Réservation d'un espace de transport | 2 | `lib/services/bookings.ts#createBooking`, `app/trajets/[id]` | TS05 |
| #2 | Acceptation et refus des réservations | 3 | `bookings.ts#respond` | unitaire |
| #12 | Mise à jour du statut par le transporteur | 3 | `bookings.ts#advance` | unitaire |
| #6 | Suivi du statut des expéditions | 3 | `booking_events`, `app/espace/envois/[id]` (timeline) | unitaire |
| #8 | Confirmation de réception par code | 3 | `bookings.ts#confirmDelivery` | TS06, TS07 |
| #7 | Annulation d'une réservation | 3 | `bookings.ts#cancelBooking` | TS09 |
| #4 | Gestion du profil utilisateur | 4 | `app/espace/profil` | unitaire |
| #5 | Notifications par e-mail | 4 | `lib/services/notify.ts` (in-app + outbox e-mail/SMS) | unitaire |
| #3 | Évaluation des transporteurs | 4 | `bookings.ts#rate` | unitaire |
| #9 | Consultation des statistiques des trajets | 4 | `lib/services/admin.ts#stats`, `app/admin` | unitaire |

**Hors backlog mais demandés (cahier des charges / synthèse)** : paiement par virement / application bancaire, versement automatique au transporteur, carte interactive, wallet séquestre + ledger, recharge par code de référence, retraits, réinitialisation du mot de passe (US16 du TP1), PWA, FR/AR.

### Scénarios de test → fichiers

| ID | Scénario | Fichier |
|---|---|---|
| TS01 | Inscription avec un e-mail déjà utilisé | `tests/taiga.test.ts` |
| TS02 | Connexion avec identifiants valides | `tests/taiga.test.ts` |
| TS03 | Publication d'un trajet sans abonnement actif | `tests/taiga.test.ts` |
| TS04 | Recherche d'un trajet existant | `tests/taiga.test.ts` |
| TS05 | Réservation d'un trajet disponible | `tests/taiga.test.ts` |
| TS06 | Livraison avec un code incorrect | `tests/taiga.test.ts` |
| TS07 | Livraison avec le bon code | `tests/taiga.test.ts` |
| TS08 | Suspension d'un compte par l'administrateur | `tests/taiga.test.ts` |
| TS09 | Annulation d'une réservation autorisée | `tests/taiga.test.ts` |
| — | Ledger immuable, séquestre, commission cash | `tests/ledger.test.ts` |

---

## 5. Plan de fichiers

```
ghadi-project/
├─ app/
│  ├─ layout.tsx                 # polices, lang/dir, PWA, header
│  ├─ page.tsx                   # Hero recherche + route animée
│  ├─ trajets/                   # résultats + détail/réservation en 3 étapes
│  ├─ (auth)/connexion|inscription|verification|mot-de-passe-oublie|reinitialiser
│  ├─ espace/                    # client & transporteur (envois, trajets, demandes, abonnement, portefeuille, profil)
│  ├─ admin/                     # back-office (KPIs, utilisateurs, trajets, finances)
│  ├─ carte/                     # carte interactive (adresses, choix du trajet)
│  ├─ hors-ligne/                # page offline
│  └─ api/                       # google oauth, géocodage, trajets, push, uploads
├─ components/                   # UI (Logo, RouteHero, SearchForm, TripTicket, Timeline…)
├─ lib/
│  ├─ db/ (schema.sql, index.ts, seed.ts)
│  ├─ services/ (auth, trips, bookings, ledger, wallet, subscriptions, admin, notify)
│  ├─ bank.ts, geo.ts
│  ├─ i18n/ (fr.ts, ar.ts)
│  └─ session.ts, cities.ts, money.ts
├─ public/ (manifest, sw.js, icons/, brand/)
├─ tests/ (taiga.test.ts, ledger.test.ts)
└─ docs/ARCHITECTURE.md          # ce document
```

## 6. Passage en production

- **PostgreSQL** : `lib/db/schema.sql` est du SQL standard (TEXT/INTEGER/REAL). Remplacer l'adaptateur `lib/db/index.ts` par `pg` ; les services n'utilisent que `prepare().get/all/run` et `transaction()`.
- **Fichiers** : remplacer `lib/storage.ts` par S3 / Cloudflare R2.
- **Paiement** : renseigner le RIB de GhaDi (`GHADI_RIB`). Pour automatiser aussi l'envoi des virements, il faudra un contrat d'API avec une banque (ou un prestataire de paiement agréé) ; le reste du flux est déjà automatique.
- **Protection des données** : CIN visibles par l'admin uniquement, téléphone du destinataire visible par le transporteur seulement après acceptation. Aucune déclaration CNDP n'est faite à ce stade : ne pas afficher de mention de conformité tant qu'elle n'est pas obtenue. Conserver de l'argent client relève de la loi 103-12 (établissement de paiement) : en V1, privilégier Cash + commission sur solde prépayé, faire valider par un juriste.
