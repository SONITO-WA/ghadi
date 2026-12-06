# Activer « Continuer avec Google »

Le code est prêt (`app/api/auth/google/`). Il manque seulement deux identifiants que **vous** devez créer dans votre compte Google Cloud (gratuit, ~5 minutes). Tant qu'ils sont vides, un écran de simulation est utilisé en développement.

## 1. Créer le projet

1. Ouvrez https://console.cloud.google.com/ et connectez-vous.
2. En haut : sélecteur de projet → **Nouveau projet** → nom `GhaDi` → **Créer**, puis sélectionnez-le.

## 2. Écran de consentement (Google Auth Platform)

1. Menu ☰ → **APIs et services** → **Écran de consentement OAuth** (ou « Google Auth Platform »).
2. **Commencer** :
   - Nom de l'application : `GhaDi`
   - Adresse e-mail d'assistance : la vôtre
   - Audience : **Externe**
   - Coordonnées du développeur : votre e-mail → **Créer**.
3. Onglet **Audience** → **Utilisateurs test** → ajoutez les adresses Gmail qui testeront (la vôtre, celles de l'équipe). En mode « Test », seules ces adresses peuvent se connecter.
4. Pas besoin de demander de champs d'accès (scopes) sensibles : GhaDi demande seulement `openid`, `email`, `profile`.

## 3. Créer l'identifiant client

1. **Clients** → **Créer un client** → Type : **Application Web** → nom `GhaDi Web`.
2. **Origines JavaScript autorisées** :
   - `http://localhost:3000`
3. **URI de redirection autorisés** (exactement, sans barre finale) :
   - `http://localhost:3000/api/auth/google/callback`
4. **Créer** → copiez l'**ID client** et le **Code secret du client**.

## 4. Les mettre dans GhaDi

Ouvrez le fichier `.env.local` à la racine du projet (déjà créé) et remplissez :

```
GOOGLE_CLIENT_ID=123456789-abc.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxxxxxxxxxxx
```

Arrêtez puis relancez `npm run dev`. Le bouton « Continuer avec Google » ouvre maintenant le vrai écran Google.

## Sur téléphone et en production

Google **refuse les adresses IP locales** (`http://192.168.x.x`) comme URI de redirection. Pour tester Google sur le téléphone, il faut une adresse HTTPS :

- **Tunnel rapide** : `npx cloudflared tunnel --url http://localhost:3000` donne une adresse `https://xxxx.trycloudflare.com`. Ajoutez `https://xxxx.trycloudflare.com` aux origines et `https://xxxx.trycloudflare.com/api/auth/google/callback` aux URI de redirection (l'adresse change à chaque lancement du tunnel).
- **Production** : ajoutez `https://votre-domaine.ma` et `https://votre-domaine.ma/api/auth/google/callback`, puis passez l'application en **Production** dans l'onglet *Audience* pour ouvrir la connexion à tous.

## En cas d'erreur

| Message Google | Cause / solution |
|---|---|
| `redirect_uri_mismatch` | L'URI dans la console doit être **identique** à l'adresse utilisée (http/https, port, pas de `/` final). |
| `access_denied` / « app non validée » | Votre adresse n'est pas dans **Utilisateurs test**. |
| Retour sur `/connexion?error=…` | Identifiants mal copiés dans `.env.local`, ou serveur non redémarré. |
