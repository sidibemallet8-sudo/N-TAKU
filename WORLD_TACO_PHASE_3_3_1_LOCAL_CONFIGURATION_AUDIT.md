# WORLD TACO (N-TAKU) — PHASE 3.3.1
# Audit de Configuration Locale Windows 10 (Avant Déploiement)

**Date :** 14 décembre 2026  
**Dépôt :** `https://github.com/sidibemallet8-sudo/N-TAKU`  
**Projet Firebase cible :** `gen-lang-client-0039475473`  
**Base Firestore nommée :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (région `europe-west2`)  
**Périmètre :** Audit en lecture seule de la configuration locale Windows 10 / PowerShell — aucune modification de code appliquée, aucune modification de `firestore.rules`, aucune écriture Firestore, aucun déploiement, aucun secret lu ou exposé.

---

## 1. Synthèse de l'audit — Ce qui est vérifié, testé ou non vérifié

### 1.1 Vérifié dans le code (inspection statique complète)
- **Fichiers inspectés :** `backend/README.md`, `backend/.env.example`, `backend/package.json`, `backend/tsconfig.json`, `backend/.gitignore`, `/.gitignore`, `backend/src/config/env.ts`, `backend/src/config/firebase.ts`, `backend/src/server.ts`, `backend/src/app.ts`, `backend/src/services/health.service.ts`.
- **Sélection explicite de la base Firestore nommée :**
  - `backend/src/config/env.ts` refuse toute valeur vide ou `"(default)"` pour `FIRESTORE_DATABASE_ID`.
  - `backend/src/config/firebase.ts` ré-impose ce garde-fou avant d'appeler `getFirestore(app, databaseId)` (jamais `getFirestore(app)` seul).
  - `backend/.env.example` pré-remplit exactement `FIREBASE_PROJECT_ID=gen-lang-client-0039475473` et `FIRESTORE_DATABASE_ID=ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`.
- **Initialisation Firebase Admin SDK :**
  - Utilise `initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId }, appName)` avec garde d'idempotence via `getApps()`.
  - Configure `firestore.settings({ preferRest: true, ignoreUndefinedProperties: true })` une seule fois par couple `appName::databaseId`.
  - Aucune API streaming/gRPC persistante (`onSnapshot`) n'est appelée côté backend.
- **Verrouillage de protection production (Phase 3.3) :**
  - `backend/src/server.ts` fixe en dur `enableProgressionMutations: false` et `enableEconomyMutations: false`.
  - Les routes `/health`, `/api/v1/health/firebase` et `/api/v1/profile/me` sont **strictement en lecture seule** (aucune écriture, création, mise à jour ou suppression Firestore).
- **Hygiène des secrets et intégrité du dépôt :**
  - `/.gitignore` et `/backend/.gitignore` bloquent `.env`, `.env*`, `*firebase-adminsdk*.json`, `serviceAccountKey*.json`, `service-account*.json`, `*service_account*.json`, `*credentials*.json`, `*.pem`, `*.key`, `*.p12`, `secrets/`.
  - Scan global du dépôt (`src/`, `backend/`, `WORLD_TACO_*.md`) : **0 clé privée réelle**, **0 fichier `.env`**, **0 fichier JSON de compte de service** dans le dépôt, **0 secret dans le frontend**, **0 secret dans les rapports**.
  - Empreintes SHA-256 confirmées inchangées : `firestore.rules` (`d266d021...`), `firebase-applet-config.json` (`4ee8ed16...`), `firebase.json` (`d432bb2a...`), `.firebaserc` (`6420bb5e...`), `package.json` racine (`71a7b2e2...`).

### 1.2 Testé réellement (dans cet environnement Linux Node 22.23.5 avec mocks isolés)
- Compilation TypeScript backend (`tsc --noEmit` et `tsc -p tsconfig.json`) : **PASS**.
- ESLint backend (`eslint src tests`) : **PASS**.
- Tests unitaires backend (12/12, incluant initialisation `firebase-admin` sur base nommée avec clé RSA éphémère en mémoire) : **PASS**.
- Tests d'intégration HTTP backend (7/7 sur serveur HTTP réel éphémère avec adaptateur Firestore/Auth isolé) : **PASS**.
- Audit des dépendances runtime (`npm --prefix backend audit --omit=dev`) : **0 vulnérabilité**.

### 1.3 Non vérifié (impossible depuis cet environnement — exige exécution sur votre poste Windows 10)
- Exécution réelle sur **Windows 10 PowerShell / `cmd.exe`** (notamment `npm install`, `npm run build`, `npm start`, `npm test` et `Ctrl+C`).
- Connexion réseau réelle depuis votre machine vers Cloud Firestore `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (`europe-west2`) avec votre vraie clé privée Admin SDK locale.
- Vérification d'un vrai **Firebase ID Token** issu d'une session Google Sign-In sur `GET /api/v1/profile/me`.
- Présence d'un pare-feu Windows Defender, d'un antivirus ou d'un conflit local sur le port `8080`.

---

## 2. Variables d'environnement réellement attendues par le code

Toutes les variables lues par `backend/src/config/env.ts` (`loadConfig`) :

| Variable | Obligatoire ? | Valeur par défaut dans le code | Validation appliquée par `env.ts` | Valeur recommandée en local Windows 10 |
| :--- | :---: | :--- | :--- | :--- |
| `FIREBASE_PROJECT_ID` | **Oui** | *(aucune)* | Chaîne non vide | `gen-lang-client-0039475473` |
| `FIRESTORE_DATABASE_ID` | **Oui** | *(aucune)* | Chaîne non vide, **`(default)` strictement refusé** | `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` |
| `FIREBASE_CLIENT_EMAIL` | **Oui** | *(aucune)* | Format e-mail valide | Champ `client_email` de votre fichier JSON Admin SDK |
| `FIREBASE_PRIVATE_KEY` | **Oui** | *(aucune)* | Doit contenir `-----BEGIN PRIVATE KEY-----` et `-----END PRIVATE KEY-----` après normalisation des `\n` | Champ `private_key` de votre JSON, entouré de guillemets `"..."` avec `\n` échappés |
| `NODE_ENV` | Non | `development` | `development` \| `test` \| `production` | `development` |
| `PORT` | Non | `8080` | Entier `1..65535` | `8080` |
| `CORS_ORIGINS` | Non | `http://localhost:3000` | URLs `http://` ou `https://` séparées par `,` (**`*` interdit**) | `http://localhost:3000,http://127.0.0.1:3000` |
| `RATE_LIMIT_WINDOW_MS` | Non | `60000` | Entier `1000..3600000` | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | Non | `60` | Entier `1..10000` | `60` |
| `TRUST_PROXY` | Non | `0` | Entier `0..10` | `0` (en local) |

> **Note sur la région (`europe-west2`) :** la région est attachée directement à la base Cloud Firestore nommée `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` côté Google Cloud ; aucune variable `FIRESTORE_REGION` n'est nécessaire ni utilisée par le SDK Admin.

---

## 3. Problèmes détectés pour Windows 10 et correctifs proposés (NON APPLIQUÉS)

Conformément aux consignes de l'audit, **aucun fichier de code n'a été modifié pendant cette phase**. Voici les 5 points de compatibilité Windows 10 identifiés, classés par gravité, avec le correctif exact proposé pour validation avant application :

### Problème 1 [MODÉRÉ] — `npm run clean` incompatible avec Windows 10 (`backend/package.json`, ligne 20)
- **Constat :** `"clean": "rm -rf dist"` échoue sur Windows 10 (`cmd.exe` ne connaît pas `rm`, et l'alias PowerShell `Remove-Item` rejette le drapeau `-rf`).
- **Impact :** bloque uniquement `npm run clean` (n'empêche pas `npm run build` ni `npm start`).
- **Correctif proposé :**
  ```json
  "clean": "node -e \"import('node:fs').then(fs => fs.rmSync('dist', { recursive: true, force: true }))\""
  ```

### Problème 2 [MODÉRÉ] — Expansion de joker `*.test.ts` sous `cmd.exe` Windows 10 (`backend/package.json`, lignes 17–18)
- **Constat :** `"test:unit": "tsx --test tests/unit/*.test.ts"` et `"test:integration": "tsx --test tests/integration/*.test.ts"` reposent sur l'expansion de glob par le shell Unix. Sur Windows 10, `npm run` exécute les scripts via `cmd.exe`, qui ne déploie pas `*.test.ts`. Selon la version exacte de Node.js/tsx, le glob littéral peut échouer ou ne trouver aucun test.
- **Impact :** peut faire échouer `npm test` en local sous Windows 10.
- **Correctif proposé :** lister explicitement les fichiers de test (100 % portable Windows 10 / Linux / macOS) :
  ```json
  "test:unit": "tsx --test tests/unit/configAndFirebase.test.ts tests/unit/servicesAndValidators.test.ts",
  "test:integration": "tsx --test tests/integration/api.integration.test.ts"
  ```

### Problème 3 [MODÉRÉ] — `backend/README.md` contient des commandes orientées Linux (`cp`, `curl -s -H`)
- **Constat :** Dans Windows PowerShell 5.1 (par défaut sur Windows 10), `curl` est un alias de `Invoke-WebRequest` qui **rejette** les options `-s` et `-H`.
- **Impact :** un copier-coller des commandes du `README.md` provoque des erreurs de syntaxe dans PowerShell.
- **Correctif proposé :** remplacer ou compléter les exemples de `backend/README.md` par des commandes PowerShell natives (`Copy-Item`, `Invoke-RestMethod` ou `curl.exe`).

### Problème 4 [MINEUR / VIGILANCE] — Chargement `.env` dépendant du répertoire courant + fins de ligne CRLF Windows (`backend/src/server.ts` & `backend/src/config/env.ts`)
- **Constat 1 :** `backend/src/server.ts` ligne 1 utilise `import 'dotenv/config';`, qui cherche `.env` dans le répertoire courant (`process.cwd()`). Si l'utilisateur lance `node backend\dist\server.js` depuis la racine `N-TAKU` au lieu de `N-TAKU\backend`, `.env` n'est pas trouvé.
- **Constat 2 :** `normalizePrivateKey()` dans `backend/src/config/env.ts` ligne 50 remplace `\\n` par `\n`, mais ne nettoie pas explicitement `\\r\\n` ni `\r` si un éditeur Windows a injecté des fins de ligne CRLF.
- **Correctifs proposés :**
  - Dans `backend/src/server.ts` : charger explicitement `new URL('../.env', import.meta.url)` via `dotenv.config({ path: fileURLToPath(...) })`.
  - Dans `backend/src/config/env.ts` : remplacer `unwrapped.replace(/\\n/g, '\n')` par `unwrapped.replace(/\\r\\n/g, '\n').replace(/\\n/g, '\n').replace(/\r\n/g, '\n')`.

### Problème 5 [INFORMATION] — Avertissement `EBADENGINE` de `@firebase/util` sous Node 20/22 + délai d'arrêt `Ctrl+C`
- **Constat 1 :** `firebase-admin@14.6.0` embarque `@firebase/util@1.15.4` qui émet un avertissement `EBADENGINE` (`required: node >=24.12.0`) sous Node 22. Cet avertissement n'empêche pas le fonctionnement (testé sous Node 22.23.5), mais il faut **absolument Node.js >= 20 LTS** (recommandé : **Node 22 LTS** ou **Node 24 LTS**).
- **Constat 2 :** Sur Windows 10, `Ctrl+C` déclenche `SIGINT` (bien géré dans `server.ts` ligne 48), mais les connexions HTTP *keep-alive* ouvertes par le navigateur/PowerShell peuvent retarder `server.close()` de 2 à 5 secondes avant le retour à l'invite.

---

## 4. Guide complet d'installation et de lancement sous PowerShell Windows 10

> **Règle d'or sécurité Windows 10 :**
> - Laissez votre fichier JSON de clé privée **en dehors** du dossier `N-TAKU` (ex. dans `C:\Users\<VotreNom>\Documents\Secrets\`).
> - Ne collez **jamais** le contenu de votre clé privée directement dans une commande PowerShell (PowerShell enregistre vos commandes dans `%APPDATA%\Microsoft\Windows\PowerShell\PSReadLine\ConsoleHost_history.txt`).

### Étape 1 — Vérifier Node.js et npm dans PowerShell
Ouvrez **Windows PowerShell** et exécutez :
```powershell
node -v
npm -v
```
- **Attendu :** Node.js `v20.x.x`, `v22.x.x` (recommandé) ou `v24.x.x`, et npm `10.x.x` ou supérieur.
- Si `node` est introuvable ou inférieur à `v20`, installez **Node.js 22 LTS (Windows Installer `.msi`)** depuis `https://nodejs.org`, puis rouvrez PowerShell.

### Étape 2 — Ouvrir le dossier du backend du projet
Remplacez `C:\Chemin\Vers\N-TAKU` par l'emplacement réel de votre dépôt cloné :
```powershell
Set-Location "C:\Chemin\Vers\N-TAKU\backend"
Get-Location
Test-Path ".\package.json"
```
- **Attendu :** `Test-Path ".\package.json"` doit renvoyer `True`, et votre répertoire courant doit impérativement se terminer par `\N-TAKU\backend`.

### Étape 3 — Installer les dépendances du backend
```powershell
npm install
```
- Un avertissement `npm warn EBADENGINE` sur `@firebase/util` sous Node 20/22 est attendu et bénin ; la commande doit se terminer sans `npm error`.

### Étape 4 — Créer le fichier `backend\.env`
```powershell
Copy-Item -Path ".\.env.example" -Destination ".\.env"
```
Vérifiez immédiatement que Git ignore bien ce fichier (depuis la racine ou `backend`) :
```powershell
git status --short
```
- **Attendu :** `.env` (et `backend/.env`) ne doit **jamais** apparaître dans `git status --short`.

### Étape 5 — Renseigner `backend\.env` sans exposer les secrets

**Méthode A (Recommandée — zéro trace dans l'historique PowerShell et zéro erreur de copier-coller `\n`) :**
Ce bloc PowerShell lit votre fichier JSON localement en mémoire, génère `backend\.env` en **UTF-8 sans BOM** avec le bon formatage PEM, et **n'affiche rien à l'écran** :

```powershell
# Indiquez uniquement le chemin vers votre fichier JSON stocké HORS du dépôt Git
$jsonPath = Read-Host "Chemin complet du fichier JSON Firebase Admin SDK (hors dépôt Git)"
$sa = Get-Content -Path $jsonPath -Raw | ConvertFrom-Json

# Vérification de sécurité : le JSON doit correspondre au projet World Taco
if ($sa.project_id -ne "gen-lang-client-0039475473") {
    throw "ALERTE : project_id inattendu ($($sa.project_id)). Attendu : gen-lang-client-0039475473"
}

# Échappement propre des retours à la ligne de la clé PEM
$escapedKey = ($sa.private_key -replace "`r`n", "`n") -replace "`n", "\n"

$envLines = @(
    "NODE_ENV=development"
    "PORT=8080"
    "CORS_ORIGINS=http://localhost:3000,http://127.0.0.1:3000"
    "FIREBASE_PROJECT_ID=gen-lang-client-0039475473"
    "FIRESTORE_DATABASE_ID=ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f"
    "FIREBASE_CLIENT_EMAIL=$($sa.client_email)"
    "FIREBASE_PRIVATE_KEY=`"$escapedKey`""
    "RATE_LIMIT_WINDOW_MS=60000"
    "RATE_LIMIT_MAX_REQUESTS=60"
    "TRUST_PROXY=0"
)

# Écriture UTF-8 sans BOM (évite tout caractère invisible devant NODE_ENV sur Windows 10)
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllLines((Join-Path (Get-Location) ".env"), $envLines, $utf8NoBom)

# Nettoyage des variables sensibles en mémoire PowerShell
Remove-Variable sa, escapedKey, envLines, jsonPath -ErrorAction SilentlyContinue
Write-Host "backend\.env configuré localement en UTF-8 sans BOM (aucun secret affiché)."
```

**Méthode B (Manuelle avec VS Code ou Bloc-notes) :**
1. Ouvrez `backend\.env` dans VS Code (`code .\.env`) en vérifiant en bas à droite l'encodage **UTF-8** (pas *UTF-8 with BOM*).
2. Copiez `client_email` dans `FIREBASE_CLIENT_EMAIL=...`.
3. Copiez la valeur de `private_key` (qui contient déjà des `\n` dans le fichier JSON) dans `FIREBASE_PRIVATE_KEY="..."` **sur une seule ligne, entourée de guillemets doubles**.
4. Enregistrez et fermez le fichier JSON.

### Étape 6 — Compiler et démarrer le backend en local
Toujours depuis `C:\Chemin\Vers\N-TAKU\backend` :
```powershell
npm run typecheck
npm run build
npm start
```
*(Ou `npm run dev` en mode développement avec rechargement automatique.)*

- **Log de démarrage attendu dans PowerShell :** une ligne JSON contenant `"message":"server_started"`, `"port":8080`, `"projectId":"gen-lang-client-0039475473"`, `"databaseId":"ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f"`, `"preferRestConfigured":true`.
- **Aucune clé privée ni adresse e-mail** ne doit apparaître dans la console.

### Étape 7 — Vérifier les endpoints HTTP (dans une 2e fenêtre PowerShell)
Ouvrez une **seconde fenêtre PowerShell** (laissez la première ouverte avec le serveur actif) et exécutez la procédure détaillée en **Section 5** ci-dessous.

### Étape 8 — Arrêter proprement le serveur
Dans la première fenêtre PowerShell où tourne le serveur :
1. Appuyez sur **`Ctrl + C`**.
2. Si PowerShell affiche `Terminer le programme de commandes (O/N) ?`, tapez **`O`** puis `Entrée`.
3. Le serveur journalise `"server_shutting_down"` puis `"server_stopped"` (un délai de 1 à 5 secondes est normal si une connexion HTTP keep-alive se ferme).

---

## 5. Procédure de validation non destructive des endpoints

> **Rappel :** Aucun des 3 endpoints ci-dessous n'est encore validé contre la production réelle tant que vous ne les avez pas exécutés localement avec votre clé. Tous sont **100 % en lecture seule**.

### Test 1 — `GET /health` (Santé HTTP du serveur)
- **Authentification requise :** Aucune.
- **Commande PowerShell :**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:8080/health" -Method Get | ConvertTo-Json -Depth 5
  ```
- **Résultat attendu (HTTP `200`) :**
  ```json
  {
    "ok": true,
    "data": {
      "status": "ok",
      "service": "world-taco-backend",
      "version": "0.1.0",
      "transport": "http-only",
      "uptimeSeconds": 12
    },
    "meta": { "requestId": "...", "timestamp": "..." }
  }
  ```
- **Erreurs possibles & diagnostic :**
  - *Connexion refusée (`Unable to connect to the remote server`)* : le serveur n'est pas lancé ou s'est arrêté à cause d'une erreur `.env` (vérifiez la 1re fenêtre PowerShell) ; ou le port `8080` est déjà occupé (`Get-NetTCPConnection -LocalPort 8080` pour vérifier).

### Test 2 — `GET /api/v1/health/firebase` (Connexion réelle à la base nommée + Auth)
- **Authentification requise :** Optionnelle (sans en-tête `Authorization`, teste la lecture `test/connection` sur la base nommée et la disponibilité du vérificateur Auth).
- **Commande PowerShell :**
  ```powershell
  Invoke-RestMethod -Uri "http://localhost:8080/api/v1/health/firebase" -Method Get | ConvertTo-Json -Depth 5
  ```
- **Résultat attendu (HTTP `200`) :**
  - `data.status`: `"ok"`
  - `data.projectId`: `"gen-lang-client-0039475473"`
  - `data.databaseId`: `"ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f"`
  - `data.usesNamedDatabase`: `true`
  - `data.preferRestConfigured`: `true`
  - `data.firestore.reachable`: `true` *(note : `probeExists` peut être `false` si le doc `test/connection` n'existe pas — c'est normal, l'important est `reachable: true` !)*
  - `data.auth.verifierReady`: `true`
- **Erreurs possibles & diagnostic :**
  - *HTTP `503` avec `firestore.reachable: false` et `errorCode: "7"` (`PERMISSION_DENIED`)* : le compte de service n'a pas le rôle IAM Firestore (`roles/datastore.user` ou `roles/firebase.sdkAdminServiceAgent`) sur `gen-lang-client-0039475473`.
  - *HTTP `503` avec `errorCode: "5"` (`NOT_FOUND`)* : `FIRESTORE_DATABASE_ID` mal orthographié dans `backend\.env`.
  - *HTTP `503` avec `UNAVAILABLE` / `UNAUTHENTICATED`* : clé privée corrompue (caractères `\n` cassés), horloge système Windows 10 désynchronisée (> 5 min d'écart avec UTC), ou pare-feu bloquant `firestore.googleapis.com:443`.
  - *Pour inspecter le corps JSON même en cas d'erreur `503` dans PowerShell :*
    ```powershell
    curl.exe -i http://localhost:8080/api/v1/health/firebase
    ```

### Test 3 — `GET /api/v1/profile/me` (Contrôle d'accès + lecture réelle de votre profil)

**3A — Vérification du refus sans authentification (obligatoire) :**
```powershell
curl.exe -i http://localhost:8080/api/v1/profile/me
```
- **Résultat attendu :** HTTP **`401 Unauthorized`** avec `"code": "MISSING_AUTH_TOKEN"`.

**3B — Vérification avec un vrai Firebase ID Token (lecture seule de votre profil) :**
1. Connectez-vous avec votre compte Google sur l'application World Taco dans votre navigateur.
2. Récupérez temporairement un ID Token frais dans la console développeur du navigateur (ne le partagez jamais et ne le collez pas dans un fichier versionné).
3. Testez dans PowerShell sans enregistrer le jeton dans l'historique :
   ```powershell
   $token = Read-Host "Collez votre Firebase ID Token (temporaire)" -AsSecureString
   $bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($token)
   $plainToken = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
   try {
       Invoke-RestMethod -Uri "http://localhost:8080/api/v1/profile/me" `
         -Headers @{ Authorization = "Bearer $plainToken" } | ConvertTo-Json -Depth 6
   } finally {
       [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
       Remove-Variable token, bstr, plainToken -ErrorAction SilentlyContinue
   }
   ```
- **Résultat attendu (HTTP `200`) :**
  - `ok: true`
  - `data.uidVerified: true`
  - `data.profile.userId` égal à votre UID Firebase Auth
  - `data.schemaCompatible: true` (si votre document `player_profiles/{uid}` respecte les 16 champs de `firestore.rules`)
- **Erreurs possibles & diagnostic :**
  - *HTTP `401` (`AUTH_TOKEN_EXPIRED`)* : les Firebase ID Tokens expirent après 1 heure ; régénérez un jeton frais.
  - *HTTP `401` (`INVALID_AUTH_TOKEN`)* : jeton tronqué, mauvais projet Firebase, ou horloge Windows désynchronisée.
  - *HTTP `404` (`PROFILE_NOT_FOUND`)* : l'utilisateur authentifié n'a pas encore de document dans `player_profiles/{uid}` dans la base nommée.
  - *HTTP `409` (`PROFILE_UID_MISMATCH`)* : incohérence entre l'ID du document Firestore et son champ interne `userId` (à inspecter en lecture seule avant toute action).

---

## 6. Actions manuelles nécessaires (dans l'ordre)

1. **Décider d'appliquer ou non les 4 micro-correctifs Windows 10** proposés en Section 3 (`backend/package.json`, `backend/src/server.ts`, `backend/src/config/env.ts`, `backend/README.md`).
2. **Sur votre PC Windows 10 :** vérifier Node.js (`>= 20 LTS`), installer les dépendances dans `backend\`, générer `backend\.env` via la Méthode A (sans jamais exposer le JSON ni le placer dans le dépôt Git).
3. **Exécuter les 3 tests non destructifs** (`GET /health`, `GET /api/v1/health/firebase`, `GET /api/v1/profile/me` sans puis avec ID Token réel) et noter les codes HTTP obtenus.
4. **Ne pas déployer sur Railway** tant que ces 3 tests locaux réels n'ont pas retourné `200` / `401` / `200`.

---

## 7. Verdict final : **PRÊT SOUS CONDITIONS**

### Justification
L'architecture, la sécurité, la protection des secrets, le ciblage exclusif de la base Firestore nommée (`ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`) et le verrouillage en lecture seule de la Phase 3.3 sont **validés dans le code**. Toutefois, le projet est classé **`PRÊT SOUS CONDITIONS`** pour une configuration locale Windows 10 pour les 3 raisons factuelles suivantes :

1. **Condition d'exécution Windows 10 (sans patch immédiat) :** démarrer impérativement depuis le dossier `backend\`, enregistrer `backend\.env` en **UTF-8 sans BOM** (avec `FIREBASE_PRIVATE_KEY` sur une ligne entre guillemets), utiliser les commandes PowerShell de la Section 4 (`Invoke-RestMethod` / `curl.exe`) au lieu des commandes Linux de `backend/README.md`, et ne pas utiliser `npm run clean`.
2. **Correctifs portabilité recommandés avant Phase 3.4 :** appliquer (après votre feu vert) les 4 ajustements mineurs proposés en Section 3 afin que `npm run clean`, `npm test`, le chargement de `.env` et les fins de ligne CRLF soient 100 % natifs sous Windows 10.
3. **Validation réelle en attente :** les tests réels avec votre clé locale contre la base Firestore de production (`GET /api/v1/health/firebase` et `GET /api/v1/profile/me`) restent à exécuter sur votre poste Windows 10 avant d'envisager la Phase 3.4 ou un déploiement Railway.
