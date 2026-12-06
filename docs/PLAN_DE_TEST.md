# Plan de test GhaDi — séquence pour le testeur

À dérouler **dans l'ordre**, sur une base vide. Chaque étape s'appuie sur la précédente.
Cocher ✅ / ❌ et noter toute anomalie (capture + étapes pour la reproduire).

Les scénarios du rapport Taiga (**TS01 → TS09**) sont repérés dans la colonne « Réf ».

---

## 0. Préparation (10 min)

1. Arrêter le serveur s'il tourne (Ctrl+C), puis vider la base :
   ```powershell
   npm run db:reset
   ```
2. Dans `.env.local`, mettre un RIB **de test** (24 chiffres, n'importe lesquels) pour voir l'écran de virement complet :
   ```
   GHADI_BANK_NAME=Banque de test
   GHADI_ACCOUNT_NAME=GhaDi
   GHADI_RIB=000000000000000000000000
   ```
3. Lancer : `npm run dev`, puis ouvrir http://localhost:3000.
4. Ouvrir **3 navigateurs séparés** (les sessions ne se mélangent pas) :
   - **Navigateur A** — Chrome normal → **Client**
   - **Navigateur B** — Chrome en navigation privée (Ctrl+Maj+N) → **Transporteur**
   - **Navigateur C** — Edge ou Firefox → **Admin** (`admin@ghadi.ma` / `ghadi2026`)
5. Préparer 2 images quelconques (JPG ou PNG, < 5 Mo) : une « CIN », une « capture de virement ».

> Codes de vérification : sans passerelle SMS, le code à 6 chiffres s'affiche directement sur l'écran « Vérifie ton téléphone » (mode démo).

---

## 1. Comptes et connexion

| # | Réf | Navigateur | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 1.1 | | A | Créer un compte **Envoyer des colis** : nom, téléphone, e-mail `client1@test.ma`, mot de passe 8+ caractères | Écran « Vérifie ton téléphone » avec le code affiché | |
| 1.2 | | A | Saisir le code | Arrivée sur « Mes envois » : « Tu n'as encore envoyé aucun colis » + bouton « Trouver un trajet » | |
| 1.3 | TS01 | A | Se déconnecter (menu avatar → Se déconnecter), recréer un compte avec **le même e-mail** | Message « Cet e-mail a déjà un compte… », aucun compte créé | |
| 1.4 | | A | Se connecter avec un **mauvais mot de passe** | « E-mail ou mot de passe incorrect » | |
| 1.5 | TS02 | A | Se connecter avec les bons identifiants | Accès à l'espace client | |
| 1.6 | | B | Créer un compte **Transporter des colis** (`transp1@test.ma`, nom d'entreprise) et valider le code | Arrivée sur « Demandes », vide | |
| 1.7 | | B | Profil → remplir CIN, véhicule, **RIB 24 chiffres**, envoyer la photo de CIN | « Documents envoyés… » ; badge « En attente de validation » | |
| 1.8 | | B | Profil → saisir un RIB de 10 chiffres | Erreur « Le RIB doit contenir 24 chiffres » | |

## 2. Abonnement et publication

| # | Réf | Nav. | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 2.1 | TS03 | B | Mes trajets → remplir le formulaire → **Publier** (sans abonnement) | Publication refusée : « il te faut un abonnement actif » | |
| 2.2 | | C | Back-office → Utilisateurs → filtrer Transporteur → **Valider** `transp1` | Badge « Vérifié » ; le transporteur reçoit la notification « Compte vérifié » (cloche, ≤ 10 s) | |
| 2.3 | | B | Abonnement → **Essentiel → Payer par virement** | Panneau « Paie par virement » : montant 99 DH, référence `AB-…`, RIB | |
| 2.4 | | B | Choisir « Application bancaire », joindre la capture → **J'ai payé** | « Preuve envoyée… » | |
| 2.5 | | C | Finances → **Virements à vérifier** → Voir la preuve → **Valider** | Ligne disparue ; B reçoit « Paiement confirmé » ; abonnement « Actif jusqu'au … » | |
| 2.6 | | B | Mes trajets → publier **Agadir → Casablanca**, demain, 500 kg, 3 DH/kg, prix minimum 40 DH | « Trajet publié. » ; le trajet apparaît dans « Mes trajets » | |

## 3. Recherche et carte

| # | Réf | Nav. | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 3.1 | TS04 | A | Accueil : Départ Agadir, Arrivée Casablanca, 10 kg → **Voir les trajets** | Le trajet de `transp1` apparaît, prix **40 DH** (10 kg × 3 DH = 30 DH, relevé au minimum de 40 DH) | |
| 3.2 | | A | Recherche Tanger → Oujda | « Aucun trajet ne correspond… » avec suggestion | |
| 3.3 | | A | Menu **Carte** : taper « Talborjt Agadir », choisir la suggestion | Marqueur **A** posé, « Ville desservie : Agadir (… km) » | |
| 3.4 | | A | Toucher la carte vers Casablanca (ou taper « Maarif Casablanca ») | Marqueur **B**, tracé pointillé, liste des trajets avec prix | |
| 3.5 | | A | Sélectionner le trajet → **Réserver** | Fiche trajet ; à l'étape « Destinataire », adresses A et B pré-remplies | |
| 3.6 | | A | Carte → **Ma position** (autoriser la localisation) | Le départ se place sur ta position | |

## 4. Réservation payée en espèces (le parcours le plus courant)

| # | Réf | Nav. | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 4.1 | TS05 | A | Réserver 10 kg, « Carton moyen », destinataire + téléphone, **Espèces à la livraison** → Confirmer | « Réservation envoyée », statut **En attente**, code à 6 chiffres affiché | |
| 4.2 | | B | Dans les 10 s | Cloche + toast « Nouvelle demande » | |
| 4.3 | | B | Demandes → **Accepter** | Erreur « Solde prépayé insuffisant pour la commission » (la marge GhaDi de 20 % se prélève sur le solde) | |
| 4.4 | | B | Portefeuille → Recharger 100 DH, « Application bancaire », joindre le reçu | Référence `CV-…` affichée, recharge « En attente » | |
| 4.5 | | C | Finances → Recharges à vérifier → **Valider** | B reçoit « Recharge validée », solde 100 DH | |
| 4.6 | | B | Demandes → **Accepter** | Statut « Acceptée » ; A reçoit « Demande acceptée » et voit le téléphone du transporteur | |
| 4.7 | | B | **Colis récupéré**, puis **Je suis en route** | Chez A, le suivi avance : Prise en charge → En cours (notifications à chaque étape) | |
| 4.8 | TS06 | B | Valider la livraison avec un **mauvais code** | « Code incorrect : la livraison n'est pas validée », statut inchangé | |
| 4.9 | TS07 | B | Saisir le **bon code** (celui affiché chez A) | « Livraison validée » ; statut **Livrée** chez A | |
| 4.10 | | B | Portefeuille | Marge GhaDi de 8 DH (20 % de 40 DH) prélevée : solde **92 DH** | |
| 4.11 | | A | Ouvrir l'envoi livré → noter 5 étoiles + commentaire | « Merci pour ton avis ! » ; impossible de noter une 2ᵉ fois | |

## 5. Réservation payée par virement (séquestre + versement automatique)

| # | Réf | Nav. | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 5.1 | | A | Réserver 20 kg (60 DH) avec **Virement ou application bancaire** | Panneau « Paie par virement » : 60 DH, référence = référence de la réservation `GD-…` | |
| 5.2 | | B | Demandes → **Accepter** | Refusé : « Le client n'a pas encore finalisé son paiement » | |
| 5.3 | | A | Joindre la capture → **J'ai payé** | « Preuve envoyée… » ; C reçoit « Virement à vérifier » | |
| 5.4 | | C | Finances → Virements à vérifier → **Refuser** | A reçoit « Virement non retrouvé » et peut renvoyer une preuve | |
| 5.5 | | A + C | Renvoyer la preuve, puis C **Valide** | Paiement « Payé · en séquestre » chez A | |
| 5.6 | | B | Accepter → Récupéré → En route → bon code | Livrée | |
| 5.7 | | C | Finances → **Virements à faire aux transporteurs** | Nouvelle ligne `transp1` : **48 DH** (60 − 20 %), RIB du transporteur, badge « Livraison GD-… » | |
| 5.8 | | B | Notifications | « Paiement en route : 48 DH… vont être virés sur ton RIB » | |
| 5.9 | | C | **Marquer viré** | B reçoit « Virement envoyé » | |

## 6. Annulation

| # | Réf | Nav. | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 6.1 | TS09 | A | Nouvelle réservation 50 kg (espèces), puis **Annuler la réservation** avant prise en charge | Statut « Annulée » ; place libre du trajet revenue à sa valeur d'avant (vérifier dans la fiche trajet) ; B notifié | |
| 6.2 | | A + B | Réserver, B accepte puis « Colis récupéré », A tente d'annuler | Bouton absent / « l'annulation n'est plus possible » | |

## 7. Administration

| # | Réf | Nav. | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|---|---|
| 7.1 | | C | Tableau de bord, périodes 7 / 30 / 90 jours | Chiffres cohérents avec les tests (réservations, livrées, commissions) | |
| 7.2 | TS08 | C | Utilisateurs → **Suspendre** `client1` | Badge « Suspendu » | |
| 7.3 | TS08 | A | Recharger la page, puis tenter de se reconnecter | Déconnecté ; à la connexion : « Ce compte est suspendu » | |
| 7.4 | | C | **Réactiver** `client1` | A peut se reconnecter | |

## 8. Notifications

**Dans l'application (sans configuration).** Garder A et B ouverts côte à côte. À chaque action de l'un, l'autre voit en moins de 10 secondes :
- le **compteur de la cloche** qui augmente ;
- un **toast** en bas de l'écran ;
- la page qui se met à jour toute seule (statut, solde).

| # | Action | Qui est notifié | ✅/❌ |
|---|---|---|---|
| 8.1 | Client réserve | Transporteur : « Nouvelle demande » | |
| 8.2 | Transporteur accepte / refuse | Client : « Demande acceptée / refusée » | |
| 8.3 | Récupéré / En route / Livré | Client, à chaque étape | |
| 8.4 | Preuve de virement envoyée | Admin : « Virement à vérifier » | |
| 8.5 | Virement validé / refusé | Client ou transporteur | |
| 8.6 | Livraison payée en ligne | Transporteur : « Paiement en route » | |

**Push sur le téléphone (application fermée).** Le navigateur exige HTTPS :
1. Laisser `npm run dev` tourner, et dans un 2ᵉ terminal :
   ```powershell
   npx cloudflared tunnel --url http://localhost:3000
   ```
2. Ouvrir l'adresse `https://….trycloudflare.com` sur le téléphone (Android : Chrome ; iPhone : Safari, puis Partager → **Sur l'écran d'accueil** et ouvrir GhaDi depuis l'icône).
3. Se connecter en transporteur → **Profil → Activer** les notifications → accepter.
   ✅ Une notification « Notifications activées » arrive tout de suite.
4. **Fermer l'application / verrouiller le téléphone.** Depuis le PC, en client, faire une réservation sur un trajet de ce transporteur.
   ✅ Le téléphone affiche « Nouvelle demande » ; toucher la notification ouvre la page Demandes.
5. Si rien n'arrive : vérifier que les notifications ne sont pas bloquées pour ce site (réglages du navigateur), et que le mode « Ne pas déranger » est coupé.

## 9. Interface

| # | Action | Résultat attendu | ✅/❌ |
|---|---|---|---|
| 9.1 | Bouton **العربية** | Toute l'interface passe en arabe, de droite à gauche, sans texte coupé | |
| 9.2 | Téléphone (ou fenêtre étroite) | Pas de défilement horizontal ; barre d'onglets en bas dans l'espace ; menu ☰ | |
| 9.3 | En production (`npm run build` puis `npm run start`) : installer l'app (Chrome : menu → Installer) | GhaDi s'ouvre comme une application, avec son icône | |
| 9.4 | En production, après une première visite : couper Internet puis naviguer | Page « Pas de réseau pour l'instant » | |
| 9.5 | Mot de passe oublié → e-mail de `client1` | En mode démo, le lien de réinitialisation s'affiche ; il permet de changer le mot de passe | |

---

## Rapport d'anomalie (modèle)

```
Étape : 5.7
Navigateur / appareil : Chrome 131, Windows 11
Attendu : ligne de 48 DH dans « Virements à faire »
Obtenu : …
Capture : …
```

Remettre à zéro entre deux campagnes : arrêter le serveur, puis `npm run db:reset`.
Pour une démonstration avec des données déjà remplies : `npm run db:demo` (ajoute les comptes `salma@ghadi.ma`, `atlas@ghadi.ma`, mot de passe `ghadi2026`, sans effacer le reste).
