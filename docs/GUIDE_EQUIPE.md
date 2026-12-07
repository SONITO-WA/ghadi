# Guide de l'équipe GhaDi

Règles communes pour installer, développer, tester et livrer. À lire une fois par chaque membre.

---

## 1. Installer le projet (une seule fois, ≈ 10 min)

**Prérequis** : [Node.js 22.13 ou plus récent](https://nodejs.org) (version LTS), [Git](https://git-scm.com), un compte GitHub ajouté comme collaborateur du dépôt.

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

`npm run setup` crée ton fichier `.env.local`. Ouvre-le (`notepad .env.local`) et colle les deux lignes Google que le développeur principal t'envoie **en privé** :
```
GOOGLE_CLIENT_ID=…
GOOGLE_CLIENT_SECRET=…
```
Pour les tests, mets aussi un RIB fictif :
```
GHADI_BANK_NAME=Banque de test
GHADI_ACCOUNT_NAME=GhaDi (test)
GHADI_RIB=000000000000000000000000
```

Puis :
```powershell
npm run db:demo
```
```powershell
npm run dev
```
Ouvre http://localhost:3000. Comptes de démo (mot de passe `ghadi2026`) : `salma@ghadi.ma` (client), `atlas@ghadi.ma` (transporteur), `admin@ghadi.ma` (admin).

> **Erreur « unable to verify the first certificate » / `UNABLE_TO_VERIFY_LEAF_SIGNATURE`** pendant `npm install` ou `npx` : ton antivirus (Avast, Kaspersky…) inspecte le HTTPS. Lance d'abord, dans le même terminal :
> ```powershell
> $env:NODE_OPTIONS="--use-system-ca"
> ```
> puis relance la commande.

---

## 2. Règles d'or

1. **Jamais de secret dans Git** : `.env.local`, mots de passe, clés Google, RIB réels ne vont jamais dans le code, ni sur GitHub, ni dans un groupe WhatsApp. Ils se partagent en message privé.
2. **Jamais de données dans Git** : le dossier `data/` (base, photos, clés de notifications) reste sur ton PC. Chacun a sa propre base.
3. **On ne travaille jamais directement sur `main`** : une branche par User Story (voir §3).
4. **Avant chaque push** : `npm test` doit afficher tous les tests verts, et `npm run build` doit réussir.
5. **Petits commits clairs**, un par changement cohérent (voir §4).
6. **`git pull` avant de commencer** à travailler chaque jour.
7. **Un bug trouvé = un rapport** avec les étapes pour le reproduire (modèle à la fin de `docs/PLAN_DE_TEST.md`) et une carte dans Taiga.

---

## 3. Travailler sur une User Story

```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c feature/us11-reservation
```
… coder, tester …
```powershell
npm test
```
```powershell
git add <fichiers modifiés>
```
```powershell
git commit -m "feat(reservation): …"
```
```powershell
git push -u origin feature/us11-reservation
```

Sur GitHub : **Compare & pull request** → décrire ce qui change, citer la User Story (`#11`) → demander la relecture du **Tech Lead**. Après validation, le Tech Lead fusionne dans `main`. Chacun refait ensuite `git switch main` puis `git pull`.

Nommage des branches : `feature/us<numéro>-<sujet>`, `fix/<sujet>`, `docs/<sujet>`.

---

## 4. Messages de commit

Format : `type(zone): ce qui change`, en français, au présent.

| Type | Quand | Exemple |
|---|---|---|
| `feat` | nouvelle fonctionnalité | `feat(carte): recherche d'adresse sur la carte` |
| `fix` | correction de bug | `fix(paiement): la marge n'était pas déduite` |
| `test` | ajout / modification de tests | `test: scénario TS09 annulation` |
| `docs` | documentation | `docs: étapes d'installation` |
| `chore` | outillage, configuration | `chore: script de tunnel` |

---

## 5. Commandes utiles

| Commande | Rôle |
|---|---|
| `npm run dev` | Lancer l'application (http://localhost:3000) |
| `npm test` | Lancer les 28 tests automatiques (dont TS01 → TS09) |
| `npm run build` puis `npm run start` | Version production, rapide (pour juger la vitesse) |
| `npm run db:demo` | Ajouter les données de démonstration (serveur lancé ou non) |
| `npm run db:reset` | **Tout effacer** (serveur arrêté) : il ne reste que l'admin |
| `npm run tunnel` | Adresse HTTPS temporaire pour tester sur téléphone (notifications, installation) |
| `npm run typecheck` | Vérifier les types TypeScript |

---

## 6. Qui fait quoi (rôles du rapport Taiga)

| Rôle | Responsabilité dans le dépôt |
|---|---|
| Product Owner | Valide chaque User Story en démo, priorise le backlog Taiga |
| Scrum Master | Tient le tableau Taiga à jour, organise les revues |
| Tech Lead | Relit et fusionne les pull requests, garde `main` stable, gère les secrets partagés |
| Architecte | Tient `docs/ARCHITECTURE.md` à jour (schéma de données, séquences) |
| Développeurs | Branches `feature/…`, tests à jour, commits clairs |
| Testeur / QA | Déroule `docs/PLAN_DE_TEST.md` à chaque Sprint, ouvre les rapports d'anomalie |

---

## 7. Où trouver quoi

| Besoin | Fichier |
|---|---|
| Installation, configuration, paiements, notifications | `README.md` |
| Architecture, UML, MCD/MLD, séquences, traçabilité US | `docs/ARCHITECTURE.md` |
| Séquence de test du testeur | `docs/PLAN_DE_TEST.md` |
| Configuration Google | `docs/GOOGLE_OAUTH.md` |
| Dossier remis au professeur | `docs/LIVRAISON.md` |
| Règles métier (réservation, séquestre, marge) | `lib/services/` |
| Textes FR / AR de l'interface | `lib/i18n/fr.ts`, `lib/i18n/ar.ts` |
