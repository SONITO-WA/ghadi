# GhaDi — *ghadi ghadi, di m3ak hadi*

> Le camion repart à vide ? Ton colis monte à bord.

Plateforme marocaine qui met en relation les **entreprises de transport ayant des trajets retour à vide** et les **expéditeurs de colis**. Application web full-stack installable (PWA) sur Android, iOS, Windows et macOS, bilingue **français / arabe (RTL)**.

- Architecture, MCD/MLD, diagrammes de séquence et traçabilité Taiga : [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

## Installation (pour chaque membre de l'équipe)

Prérequis : **[Node.js 22.13 ou plus récent](https://nodejs.org)** (version LTS) et **[Git](https://git-scm.com)**. Rien d'autre : la base de données (SQLite) est intégrée à Node.

```powershell
git clone https://github.com/SONITO-WA/ghadi.git
```

```powershell
cd ghadi
```

```powershell
npm install
```

```powershell
npm run setup
```

```powershell
npm run dev
```

Ouvre http://localhost:3000. Au premier démarrage, la base `data/ghadi.db` est créée **vide** : seulement les formules d'abonnement et le compte administrateur `admin@ghadi.ma` (mot de passe `ghadi2026`, ou la valeur de `ADMIN_PASSWORD` dans `.env.local`). Chaque membre a sa propre base locale (elle n'est pas dans Git).

**Tester l'application** : suivre la séquence du testeur dans [`docs/PLAN_DE_TEST.md`](docs/PLAN_DE_TEST.md).

**Équipe** : règles de travail (branches, commits, secrets) dans [`docs/GUIDE_EQUIPE.md`](docs/GUIDE_EQUIPE.md). **Professeur** : dossier de livraison dans [`docs/LIVRAISON.md`](docs/LIVRAISON.md).

`npm run setup` crée ton fichier `.env.local` (secrets locaux, jamais commités). Pour récupérer les nouveautés de l'équipe : `git pull` puis `npm install`.

### Données de démonstration (facultatif, pour une soutenance)

Serveur lancé ou non :

```powershell
npm run db:demo
```

Au prochain chargement d'une page, la base est complétée (sans rien effacer) avec 8 transporteurs vérifiés, des dizaines de trajets retour, des livraisons et des avis. Comptes (mot de passe `ghadi2026`) : `salma@ghadi.ma` (expéditrice), `atlas@ghadi.ma` (transporteur), `admin@ghadi.ma`.

En développement, sans passerelle SMS/e-mail, **le code de vérification s'affiche à l'écran** et le **lien de réinitialisation** du mot de passe aussi (ils sont enregistrés dans la table `outbox`).

### Tout effacer (base vide)

⚠ Supprime **tous** les comptes, trajets et réservations (seul l'admin est recréé). Arrête le serveur, puis :

```powershell
npm run db:reset
```

## Ouvrir l'app (PC et téléphone)

- **Sur le PC** : http://localhost:3000. N'utilisez **pas** `http://0.0.0.0:3000` : c'est une adresse d'écoute, pas une adresse qu'un navigateur peut ouvrir (`ERR_ADDRESS_INVALID`).
- **Sur le téléphone** (même Wi-Fi que le PC) : `http://<IP-du-PC>:3000`. Trouvez l'IP avec `ipconfig` → carte **Wi-Fi** → « Adresse IPv4 » (par ex. `192.168.1.65`). Ignorez les adresses `169.254.x.x` (cartes virtuelles VMware/VPN).
- **Pare-feu Windows** : si le Wi-Fi est en profil « Public », Windows bloque le téléphone. Dans un PowerShell **administrateur** :

```powershell
New-NetFirewallRule -DisplayName "GhaDi dev (port 3000)" -Direction Inbound -Protocol TCP -LocalPort 3000 -Action Allow -Profile Private,Public
```

  (Pour la retirer plus tard : `Remove-NetFirewallRule -DisplayName "GhaDi dev (port 3000)"`.) Un VPN actif (Avast SecureLine…) peut aussi isoler le PC du réseau local : coupez-le pendant le test.

- **Plus rapide** : `npm run dev` compile chaque page au premier affichage (lent la première fois). Pour tester la vraie vitesse, surtout sur téléphone :

```powershell
npm run build
```

```powershell
npm run start
```

### Installer l'app (PWA) et recevoir les notifications

L'installation et les notifications push exigent **HTTPS** (sauf sur `localhost`). Pour un vrai test sur téléphone :

```powershell
npx cloudflared tunnel --url http://localhost:3000
```

Ouvrez l'adresse `https://….trycloudflare.com` affichée, puis :
- **Android / Chrome / Edge (PC)** : menu compte ou bouton « Installer l'app », puis **Profil → Activer** les notifications.
- **iPhone (iOS 16.4+)** : Partager → *Sur l'écran d'accueil*, ouvrez GhaDi depuis l'icône, puis **Profil → Activer**.

## Notifications (expéditeur et transporteur)

Chaque étape (nouvelle demande, acceptée/refusée, prise en charge, en route, livrée, paiement reçu, abonnement, recharge, retrait) crée une notification pour **la personne concernée, des deux côtés** :
- **dans l'app** : cloche + toast en direct (actualisation toutes les 10 s, badge sur l'icône de l'app) ;
- **push sur le téléphone / PC**, même app fermée (Web Push standard, clés VAPID générées automatiquement dans `data/vapid.json`) ;
- **e-mail / SMS** : journalisés dans la table `outbox`, à brancher sur un fournisseur en production.

## Tests (scénarios Taiga TS01 → TS09)

```powershell
npm test
```

26 tests sur la couche métier, base en mémoire : `tests/taiga.test.ts` couvre TS01 à TS09 du rapport Taiga ; `tests/ledger.test.ts` couvre le grand livre immuable, le séquestre, la commission cash sur solde prépayé, les abonnements, les recharges/retraits et le jeu de données.

## Paiements

| Mode | Fonctionnement |
|---|---|
| **Espèces à la livraison** | Statut « Non payé » → « Payé » à la livraison. La marge GhaDi (**20 %**) est prélevée sur le **solde prépayé** du transporteur ; s'il est insuffisant, il ne peut pas accepter la mission. |
| **Virement / application bancaire** | Le client vire sur le **RIB de GhaDi** (agence, CIH Mobile, Attijari, Banque Populaire, Bank of Africa, Al Barid Bank, Orange Money, inwi money, Wafacash, Cash Plus…) avec la référence de sa réservation, puis envoie la capture du reçu. L'admin valide dans *Finances → Virements à vérifier* : l'argent est alors **bloqué jusqu'à la livraison**. |
| **Portefeuille (wallet)** | Recharge par virement / application bancaire / agence avec code de référence, validée par l'admin. Blocage à la réservation. |

**Versement au transporteur, automatique** : dès que le destinataire donne le bon code et que la livraison est validée, GhaDi garde sa marge de **20 %** et crée tout seul un ordre de virement du reste vers le **RIB du transporteur** (renseigné dans son profil), dans *Finances → Virements à faire aux transporteurs*. L'admin fait le virement depuis la banque puis clique « Marquer viré ». (Aucune banque marocaine ne permet à une application d'envoyer l'argent seule sans contrat d'API : cette dernière étape reste manuelle.)

Coordonnées bancaires de GhaDi à renseigner dans `.env.local` : `GHADI_BANK_NAME`, `GHADI_ACCOUNT_NAME`, `GHADI_RIB`.

Le portefeuille repose sur un **grand livre immuable** (`ledger_entries`, triggers SQL qui interdisent UPDATE/DELETE) ; les soldes sont toujours calculés.

## Configuration (`.env.local`)

Le fichier `.env.local` est déjà créé (avec un `SESSION_SECRET` aléatoire) :

- `SESSION_SECRET` : **obligatoire en production**.
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` : active le vrai « Continuer avec Google ». **Guide pas à pas : [`docs/GOOGLE_OAUTH.md`](docs/GOOGLE_OAUTH.md).** Sans eux, en dev, un écran de simulation est utilisé.
- `GHADI_RIB`, `GHADI_BANK_NAME`, `GHADI_ACCOUNT_NAME` : compte bancaire qui reçoit les virements des clients.
- `ADMIN_PASSWORD` : mot de passe du compte admin créé dans une base neuve.

## Photos et carte

- **Photos réalistes** : 4 photos libres de droits (licence Unsplash, crédits sur `/aide#credits`), listées dans `lib/photos.ts`. Pour mettre les vôtres, déposez `public/images/hero.jpg`, `handover.jpg`, `carrier.jpg` : elles remplacent automatiquement celles d'Unsplash.
- **Carte interactive (`/carte`)**, façon inDrive : chercher une adresse ou toucher la carte pour placer le départ (A) et l'arrivée (B), « Ma position », puis choisir un trajet et réserver (les adresses sont transmises au transporteur). Recherche d'adresses : OpenStreetMap / Nominatim (gratuit, 1 requête/s, limité au Maroc) via `lib/geo.ts`.
- **Carte des trajets** : Leaflet + tuiles OpenStreetMap (gratuit, sans clé), sur l'accueil, les résultats et chaque trajet. Pour un trafic important ou une carte du Maroc avec ses frontières officielles, utilisez un fournisseur avec clé (Mapbox, vue « MA »), en changeant l'URL des tuiles dans `components/TripsMap.tsx`.
- **Antivirus / proxy HTTPS** (Avast…) : `instrumentation-node.ts` fait confiance aux certificats du système, sinon les appels sortants (photos, Google, push) échouent avec « unable to verify the first certificate ».

## Structure

```
app/            pages (accueil, carte, trajets, auth, espace, admin) + API (Google, géocodage, trajets, notifications, uploads)
components/     UI (RoadScene, HeroSearch, CityPicker, …)
lib/services/   règles métier testées (auth, trips, bookings, ledger, wallet, subscriptions, admin, notify)
lib/db/         schéma SQL (MLD), seed, accès
lib/bank.ts     RIB de GhaDi et moyens de virement acceptés
lib/geo.ts      recherche d'adresses (OpenStreetMap)
lib/i18n/       FR / AR
public/         manifest, service worker, icônes générées depuis brand-assets
tests/          TS01–TS09 + ledger
```
