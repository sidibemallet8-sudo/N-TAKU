# World Taco (N-TAKU) — Backend HTTP (Phase 3.3)

Backend Node.js + TypeScript indépendant du frontend React/Vite, connecté à Cloud Firestore via Firebase Admin SDK (`firebase-admin`).

- **Projet Firebase cible :** `gen-lang-client-0039475473`
- **Base Firestore nommée (obligatoire) :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (région `europe-west2`)
- **Transport :** API HTTP uniquement (`/api/v1`), aucun WebSocket permanent en Phase 3.3
- **Forfait cible :** Firebase Spark + Railway Free (0 FCFA, aucune carte bancaire requise pour démarrer)

---

## 1. Installation et lancement en local (Windows 10 PowerShell)

### Prérequis
Vérifiez votre version de Node.js (`>= 20 LTS`, **22 LTS recommandé**) et npm :

```powershell
node -v
npm -v
```

### Installation et création de `backend\.env`

```powershell
Set-Location "C:\Chemin\Vers\N-TAKU\backend"
npm install
Copy-Item -Path ".\.env.example" -Destination ".\.env"
```

*(Sous Linux / macOS : `cd backend && npm install && cp .env.example .env`.)*

Complétez ensuite `backend\.env` en local **sans jamais le committer** (`.env` et `*.json` de compte de service sont bloqués dans `.gitignore`). Laissez votre fichier JSON Admin SDK **en dehors du dépôt Git** et ne collez jamais la clé privée en argument de commande PowerShell.

| Variable | Description | Exemple / Valeur attendue |
| :--- | :--- | :--- |
| `NODE_ENV` | Environnement d'exécution | `development` ou `production` |
| `PORT` | Port HTTP d'écoute (injecté par Railway) | `8080` |
| `CORS_ORIGINS` | Liste d'origines autorisées séparées par des virgules (`*` interdit) | `http://localhost:3000,http://127.0.0.1:3000` |
| `FIREBASE_PROJECT_ID` | Identifiant du projet Firebase | `gen-lang-client-0039475473` |
| `FIRESTORE_DATABASE_ID` | Identifiant de la base Firestore nommée (`(default)` refusé) | `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` |
| `FIREBASE_CLIENT_EMAIL` | Champ `client_email` du fichier JSON Admin SDK | `firebase-adminsdk-...@gen-lang-client-0039475473.iam.gserviceaccount.com` |
| `FIREBASE_PRIVATE_KEY` | Champ `private_key` du fichier JSON Admin SDK (sur une ligne, entouré de guillemets `"..."`, avec `\n` échappés) | `"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"` |
| `RATE_LIMIT_WINDOW_MS` | Fenêtre de limitation de débit (ms) | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | Nombre max de requêtes par IP par fenêtre | `60` |
| `TRUST_PROXY` | Nombre de proxys inverses de confiance (`0` en local, `1` sur Railway) | `0` (local) / `1` (Railway) |

> Le chargement de `backend/.env` est résolu explicitement par rapport à l'emplacement du module (`backend/.env`), indépendamment du répertoire courant.

### Commandes npm (compatibles Windows 10 PowerShell, cmd.exe, Linux et macOS)

```powershell
# Vérification TypeScript, ESLint et suite de tests isolés
npm run typecheck
npm run lint
npm test

# Nettoyage du dossier dist, build de production et démarrage
npm run clean
npm run build
npm start

# Ou mode développement avec rechargement automatique
npm run dev
```

Pour arrêter proprement le serveur dans PowerShell : appuyez sur **`Ctrl + C`**.

---

## 2. Vérification des endpoints HTTP sous Windows 10 PowerShell

> Dans Windows PowerShell 5.1, `curl` est un alias de `Invoke-WebRequest` et rejette les drapeaux Unix (`-s`, `-H`). Utilisez **`Invoke-RestMethod`** ou **`Invoke-WebRequest`** ci-dessous.

Ouvrez une **seconde fenêtre PowerShell** pendant que le serveur tourne :

### 1. Santé runtime (`GET /health`)
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/health" -Method Get | ConvertTo-Json -Depth 5
```

### 2. Santé Firebase — Base nommée Firestore + Auth (`GET /api/v1/health/firebase`)
```powershell
# Retourne 200 si joignable, ou 503 si dégradé (Invoke-WebRequest permet d'inspecter le code HTTP)
try {
    $resp = Invoke-WebRequest -Uri "http://localhost:8080/api/v1/health/firebase" -Method Get -UseBasicParsing
    "HTTP $($resp.StatusCode)"
    $resp.Content
} catch {
    $errResp = $_.Exception.Response
    if ($errResp) {
        $reader = New-Object System.IO.StreamReader($errResp.GetResponseStream())
        "HTTP $([int]$errResp.StatusCode)"
        $reader.ReadToEnd()
    } else {
        Write-Error $_
    }
}
```

### 3. Vérification d'accès profil (`GET /api/v1/profile/me`)

**Sans jeton (doit renvoyer HTTP `401 Unauthorized` — `MISSING_AUTH_TOKEN`) :**
```powershell
try {
    Invoke-WebRequest -Uri "http://localhost:8080/api/v1/profile/me" -Method Get -UseBasicParsing
} catch {
    $errResp = $_.Exception.Response
    $reader = New-Object System.IO.StreamReader($errResp.GetResponseStream())
    "HTTP $([int]$errResp.StatusCode)"
    $reader.ReadToEnd()
}
```

**Avec un vrai Firebase ID Token (saisie masquée, sans trace dans l'historique PowerShell) :**
```powershell
$token = Read-Host "Collez votre Firebase ID Token temporaire" -AsSecureString
$bstr = [System.Runtime.InteropServices.Marshal]::SecureStringToBSTR($token)
$plainToken = [System.Runtime.InteropServices.Marshal]::PtrToStringAuto($bstr)
try {
    Invoke-RestMethod -Uri "http://localhost:8080/api/v1/profile/me" `
      -Method Get `
      -Headers @{ Authorization = "Bearer $plainToken" } | ConvertTo-Json -Depth 6
} finally {
    [System.Runtime.InteropServices.Marshal]::ZeroFreeBSTR($bstr)
    Remove-Variable token, bstr, plainToken -ErrorAction SilentlyContinue
}
```

---

## 3. Préparation au déploiement Railway (manuel uniquement)

Le fichier `backend/railway.json` est prêt pour un déploiement depuis le dépôt GitHub `sidibemallet8-sudo/N-TAKU` :

1. Créer un projet sur Railway à partir du dépôt GitHub `sidibemallet8-sudo/N-TAKU`.
2. Dans **Settings → Source → Root Directory**, définir : `backend`.
3. Railway utilisera automatiquement `backend/railway.json` :
   - **Build Command :** `npm run build`
   - **Start Command :** `npm run start`
   - **Healthcheck Path :** `/health`
4. Dans **Variables**, renseigner les variables d'environnement listées ci-dessus (avec `NODE_ENV=production`, `TRUST_PROXY=1`, et `CORS_ORIGINS` pointant vers l'URL HTTPS exacte du frontend World Taco).
5. **Sécurité :** ne jamais placer la clé JSON dans le dépôt Git ; la copier uniquement dans l'onglet chiffré **Variables** de Railway.
