# GhaDi — Dossier de livraison (version 1.0)

> *ghadi ghadi, di m3ak hadi* — « Le camion repart à vide ? Ton colis monte à bord. »

Module : Gestion de Projet et Génie Logiciel — MGSI 2ᵉ année — Année 2026-2027
Dépôt du code : https://github.com/SONITO-WA/ghadi (version étiquetée `v1.0.0`)

---

## 1. Le produit en une phrase

GhaDi met en relation les **entreprises de transport qui rentrent à vide** et les **expéditeurs de colis** au Maroc : le client trouve un trajet retour, réserve en trois étapes, son argent reste bloqué jusqu'à la livraison, et le destinataire confirme la remise avec un **code unique**.

## 2. Lancer l'application (5 minutes)

Prérequis : Node.js 22.13+ (https://nodejs.org).

```powershell
git clone https://github.com/SONITO-WA/ghadi.git
cd ghadi
npm install
npm run setup
npm run db:demo
npm run dev
```

Ouvrir http://localhost:3000.

| Rôle | E-mail | Mot de passe |
|---|---|---|
| Expéditrice | `salma@ghadi.ma` | `ghadi2026` |
| Transporteur | `atlas@ghadi.ma` | `ghadi2026` |
| Administrateur | `admin@ghadi.ma` | `ghadi2026` |

Les données de démonstration (8 transporteurs, ~190 trajets, réservations, avis) sont fictives.

## 3. Couverture du Product Backlog (Taiga)

| US | User Story | État | Où le voir |
|---|---|---|---|
| #13 | Création de compte et authentification | ✅ | Inscription e-mail + code téléphone, connexion Google |
| #14 | Gestion des abonnements | ✅ | Espace transporteur → Abonnement (portefeuille ou virement) |
| #1 | Administration des comptes et des abonnements | ✅ | Back-office → Utilisateurs (valider, suspendre) |
| #15 | Publication d'un trajet retour | ✅ | Espace transporteur → Mes trajets |
| #10 | Gestion des trajets publiés | ✅ | Modifier le prix, supprimer un trajet |
| #16 | Recherche de trajets | ✅ | Accueil, page Trajets (filtres), **Carte** (adresse ou clic) |
| #11 | Réservation d'un espace de transport | ✅ | Fiche trajet → réservation en 3 étapes |
| #2 | Acceptation et refus des réservations | ✅ | Espace transporteur → Demandes |
| #12 | Mise à jour du statut par le transporteur | ✅ | Récupéré → En route → Livré |
| #6 | Suivi du statut des expéditions | ✅ | Espace client → Mes envois (frise de suivi) |
| #8 | Confirmation de réception par code | ✅ | Code à 6 chiffres, 5 essais maximum |
| #7 | Annulation d'une réservation | ✅ | Possible avant la prise en charge, place et paiement rendus |
| #4 | Gestion du profil utilisateur | ✅ | Espace → Profil (et RIB du transporteur) |
| #5 | Notifications | ✅ / ⚠ | Dans l'app (temps réel) et push sur téléphone ; l'envoi réel d'e-mails/SMS demande un fournisseur (voir §6) |
| #3 | Évaluation des transporteurs | ✅ | Après livraison uniquement, une fois par envoi |
| #9 | Consultation des statistiques | ✅ | Back-office → Tableau de bord (7/30/90 jours) |

**Au-delà du backlog** : paiement par virement / application bancaire avec séquestre, marge plateforme de 20 % et ordre de virement automatique vers le RIB du transporteur, portefeuille avec grand livre immuable, carte interactive (style inDrive), interface **français / arabe**, application installable sur téléphone (PWA).

## 4. Qualité et tests

- **28 tests automatiques** (`npm test`), dont les scénarios **TS01 à TS09** du rapport Taiga, plus le grand livre, le séquestre, la marge de 20 %, le versement automatique, les abonnements et les notifications.
- **Plan de test manuel** pas à pas pour le testeur : `docs/PLAN_DE_TEST.md` (plus de 50 vérifications, 3 navigateurs : client, transporteur, admin).
- Définition of Done appliquée : code intégré, critères d'acceptation vérifiés, tests verts, documentation à jour.

| Scénario | Résultat |
|---|---|
| TS01 Inscription avec un e-mail déjà utilisé | ✅ refusée, aucun compte créé |
| TS02 Connexion avec identifiants valides | ✅ accès à l'espace |
| TS03 Publication sans abonnement actif | ✅ refusée |
| TS04 Recherche d'un trajet existant | ✅ trouvé |
| TS05 Réservation d'un trajet disponible | ✅ statut « En attente » |
| TS06 Livraison avec un code incorrect | ✅ refusée, statut inchangé |
| TS07 Livraison avec le bon code | ✅ « Livrée », paiement libéré |
| TS08 Suspension d'un compte | ✅ accès bloqué |
| TS09 Annulation autorisée | ✅ annulée, capacité actualisée |

## 5. Architecture

Détail complet (diagrammes Mermaid : architecture, MCD/MLD, séquences, cycle de vie, traçabilité) : `docs/ARCHITECTURE.md`.

- **Application** : Next.js 16 (React 19, TypeScript), Tailwind CSS, rendu serveur.
- **Données** : SQLite intégré à Node (aucune installation), schéma SQL portable vers PostgreSQL.
- **Sécurité** : mots de passe chiffrés (bcrypt), sessions signées, rôles Client / Transporteur / Admin, compte suspendu bloqué immédiatement, documents (CIN, reçus) visibles seulement par leur propriétaire et l'admin.
- **Argent** : chaque mouvement est une ligne d'un grand livre que la base interdit de modifier ou supprimer ; les soldes sont toujours recalculés.

## 6. Limites connues de la version 1.0

| Point | Situation | Pour la suite |
|---|---|---|
| Suivi GPS en temps réel | Non réalisé (reporté dans le rapport Taiga) | Partage de position du transporteur |
| SMS et e-mails réels | Codes et liens affichés à l'écran en mode démonstration | Brancher un fournisseur SMS et e-mail |
| Virement au transporteur | Montant calculé et ordre créé automatiquement ; le virement bancaire est fait par l'admin | Contrat d'API avec une banque |
| Paiement par carte bancaire | Retiré (nécessite un contrat CMI ou équivalent) | Ajout après contrat |
| Fond de carte | OpenStreetMap, usage limité | Fournisseur avec clé, vue officielle du Maroc |
| Cadre légal | Non validé (CGU, CNDP, loi 103-12 sur les fonds) | Validation juridique avant tout lancement réel |
