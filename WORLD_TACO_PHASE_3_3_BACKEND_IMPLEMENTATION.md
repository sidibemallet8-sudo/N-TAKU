# WORLD TACO (N-TAKU) — PHASE 3.3
# Rapport d'Implémentation du Backend HTTP Indépendant

**Date :** 14 décembre 2026  
**Projet Firebase :** `gen-lang-client-0039475473`  
**Base Cloud Firestore :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (région `europe-west2`)  
**Forfait Firebase :** Spark (inchangé, aucun passage sur Blaze, aucun service payant créé)  
**Statut global :** Backend compilable, structuré, linté et testé localement avec mocks isolés — **non encore déployé sur Railway et non encore testé en bout-en-bout contre la base de production réelle**.

---

## État initial vérifié et protections respectées

Avant toute création de fichier, les empreintes SHA-256 des fichiers critiques du projet ont été relevées puis re-vérifiées en fin de phase :

| Fichier critique | Empreinte SHA-256 (Avant et Après) | Statut |
| :--- | :--- | :---: |
| `firestore.rules` | `d266d0218a6c32314099eb0de7ed3b6a8fd001be4a1b8fbb67c6d41ed241c069` | **Intact (non modifié)** |
| `firebase-applet-config.json` | `4ee8ed16272f99d877c43bce300f3a3c8ed36ef8d36244e2b450e34cd49fbc55` | **Intact (non modifié)** |
| `firebase.json` | `d432bb2a8c10d420d7d51b04137eade38fa68f8ec71bfd5c4a1c6c8a41be52d8` | **Intact (non modifié)** |
| `.firebaserc` | `6420bb5e20a067dab7e290facfe15224c72afddc14a8e359b24e7946d8ffebcc` | **Intact (non modifié)** |
| `package.json` (frontend racine) | `71a7b2e232bd93801a70c49aeb4a03d78429c8832efb3defb1fff11e1d3e677d` | **Intact (non modifié)** |

Aucune clé privée n'a été demandée, stockée ou affichée ; aucune donnée Firestore de production n'a été modifiée ; aucun déploiement ni service payant n'a été déclenché.

---

## 1. Architecture effectivement créée

Un dossier indépendant `/backend` a été créé en Node.js + TypeScript (ESM `NodeNext`), isolé du frontend React/Vite :

```text
backend/
├── .env.example
├── .gitignore
├── README.md
├── eslint.config.mjs
├── package.json
├── railway.json
├── tsconfig.json
├── src/
│   ├── app.ts
│   ├── server.ts
│   ├── config/
│   │   ├── env.ts
│   │   └── firebase.ts
│   ├── controllers/
│   │   ├── economy.controller.ts
│   │   ├── gameEvents.controller.ts
│   │   ├── health.controller.ts
│   │   ├── profile.controller.ts
│   │   └── progression.controller.ts
│   ├── middleware/
│   │   ├── auth.ts
│   │   ├── cors.ts
│   │   ├── errorHandler.ts
│   │   ├── rateLimit.ts
│   │   ├── requestContext.ts
│   │   └── validate.ts
│   ├── routes/
│   │   ├── economy.routes.ts
│   │   ├── gameEvents.routes.ts
│   │   ├── health.routes.ts
│   │   ├── index.ts
│   │   ├── profile.routes.ts
│   │   └── progression.routes.ts
│   ├── services/
│   │   ├── economy.service.ts
│   │   ├── gameEvents.service.ts
│   │   ├── health.service.ts
│   │   ├── profile.service.ts
│   │   └── progression.service.ts
│   ├── types/
│   │   ├── api.ts
│   │   ├── auth.ts
│   │   └── domain.ts
│   ├── utils/
│   │   ├── errors.ts
│   │   └── logger.ts
│   └── validators/
│       ├── common.ts
│       ├── economy.validator.ts
│       ├── gameEvents.validator.ts
│       ├── profile.validator.ts
│       └── progression.validator.ts
└── tests/
    ├── helpers/
    │   └── mockFirebase.ts
    ├── unit/
    │   ├── configAndFirebase.test.ts
    │   └── servicesAndValidators.test.ts
    └── integration/
        └── api.integration.test.ts
```

---

## 2. Fichiers créés et modifiés

### Fichiers modifiés à la racine (strictement nécessaires à l'isolation et à la protection des secrets)
- `/.gitignore` : ajout de `.env`, `*firebase-adminsdk*.json`, `serviceAccountKey*.json`, `service-account*.json`, `*credentials*.json`, `*.pem`, `*.key`, `*.p12`, `secrets/`, `backend/node_modules/`, `backend/dist/`.
- `/tsconfig.json` : ajout de `"backend"` dans `"exclude"` afin que le compilateur TypeScript du frontend Vite ne mélange pas les types navigateur (`vite/client`) et les types Node.js du backend.
- `/eslint.config.mjs` : ajout de `'backend/**/*'` dans `ignores` (le backend possède sa propre configuration `backend/eslint.config.mjs`).

### Fichiers créés dans `/backend`
- **Configuration & déploiement :** `backend/package.json`, `backend/tsconfig.json`, `backend/eslint.config.mjs`, `backend/.env.example`, `backend/.gitignore`, `backend/railway.json`, `backend/README.md`.
- **Code source (`backend/src/`) :** 30 modules TypeScript stricts couvrant `config/`, `middleware/`, `routes/`, `controllers/`, `services/`, `validators/`, `types/`, `utils/`, `app.ts`, `server.ts`.
- **Tests (`backend/tests/`) :** 3 suites de tests (`configAndFirebase.test.ts`, `servicesAndValidators.test.ts`, `api.integration.test.ts`) + 1 adaptateur mock isolé (`mockFirebase.ts`).

---

## 3. Fonctionnalités réellement implémentées — Matrice de maturité honnête

### A. Implémenté et testé (localement via tests unitaires et d'intégration HTTP isolés)
- Chargement et validation stricte des variables d'environnement (`Zod`), normalisation de `FIREBASE_PRIVATE_KEY`, rejet explicite de `(default)` et du wildcard CORS `*`.
- Initialisation idempotente de Firebase Admin SDK (`firebase-admin` v14) ciblant explicitement la base Firestore nommée avec `preferRest: true` (vérifiée via clé RSA éphémère en mémoire).
- Middleware d'authentification Firebase ID Token (`Bearer`), gestion des jetons manquants, invalides, expirés (`auth/id-token-expired`) et révoqués (`auth/id-token-revoked`).
- Endpoints d'infrastructure `GET /health` et `GET /api/v1/health/firebase` (sonde en lecture seule sur `test/connection` + état du vérificateur Auth).
- Lecture sécurisée du profil authentifié (`GET /api/v1/profile/me` et `GET /api/v1/profile/:userId`), vérification de cohérence stricte `req.auth.uid === doc.id === doc.userId`, audit de conformité des 16 champs `firestore.rules`.
- Garde-fou anti-altération client (`PATCH /api/v1/profile/me`) rejetant en `403 PROTECTED_FIELDS_FORBIDDEN` toute tentative d'envoi de `rank`, `xp`, `tacoCoins`, `title`, `clan`, `regionId`, `userId`, `tag`, `createdAt`.
- Calcul déterministe des rangs civiques `E → S` (aligné sur `RANK_THRESHOLDS` de `src/game/isometric.ts`, avec garde-fou anti-rétrogradation) et validation *dry-run* de `AuthoritativeProgressionDelta` (`POST /api/v1/progression/validate`).
- Validation *dry-run* des contrats TacoCoins (`POST /api/v1/economy/validate`) avec détection de solde insuffisant (`409 INSUFFICIENT_TACOCOINS`) et cohérence `kind`/`reason`.
- Lecture seule des `world_events` (`GET /api/v1/events/world`) et validation des enveloppes d'actions de jeu (`POST /api/v1/events/validate`) avec contrôle anti-rejeu (fenêtre de 30 secondes), région et coordonnées `[0..13]`.
- Protection CORS stricte par liste blanche (`403 CORS_ORIGIN_DENIED`), en-têtes `helmet`, limitation de débit HTTP (`429 RATE_LIMIT_EXCEEDED`), gestion centralisée des erreurs (`400`, `401`, `403`, `404`, `409`, `429`, `500`, `501`, `503`) et journalisation JSON expurgée de tout secret/jeton.

### B. Implémenté mais non testé en conditions réelles (production / clé réelle)
- Connexion réseau effective à Cloud Firestore `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` avec la vraie clé de compte de service du propriétaire (non fournie dans cet environnement, conformément aux règles de confidentialité).
- Vérification réelle d'un Firebase ID Token émis par Google Sign-In en conditions réelles.
- Exécution réelle sur Railway (hébergement non encore créé ni déployé).

### C. Préparé mais non activé (verrouillé volontairement en Phase 3.3)
- Transactions atomiques Firestore (`runTransaction`) avec idempotence (`idempotency_keys`) et journal comptable immuable (`economic_ledger`) dans `ProgressionService.applyProgressionDelta()` et `EconomyService.executeAtomicTransaction()`.
  - Le code transactionnel est implémenté et testé sur un mock isolé en mémoire, mais **verrouillé par défaut (`mutationsEnabled: false`)** dans `src/server.ts` et `src/app.ts` : les routes `POST /api/v1/progression/apply` et `POST /api/v1/economy/transactions` retournent `501` tant qu'un audit complet et une autorisation de mise en service n'ont pas été donnés.
- Interface de traitement serveur des actions de jeu (`POST /api/v1/events/validate`) : valide uniquement le contrat et l'anti-rejeu sans appliquer de règles de jeu ni d'écritures Firestore.

### D. Non implémenté (hors périmètre Phase 3.3)
- Connexion du frontend React existant vers l'API backend (`src/services/progressionBackendContract.ts` reste inchangé jusqu'à validation locale/déploiement).
- Catalogues serveur d'objets, de quêtes ou moteur de résolution de duels.
- Endpoints d'administration (`/api/v1/admin/*`).
- WebSockets permanents (volontairement exclus pour cette première version HTTP-only compatible Railway Free).
- Ajout des règles de lecture client pour les futures collections `economic_ledger` / `idempotency_keys` dans `firestore.rules` (non nécessaires tant que les mutations ne sont pas activées).

---

## 4. Endpoints disponibles

| Méthode | Endpoint | Auth Firebase | Comportement en Phase 3.3 |
| :---: | :--- | :---: | :--- |
| `GET` | `/health` | Non | Santé HTTP runtime (utilisé par le healthcheck Railway, exempté de rate-limit). |
| `GET` | `/api/v1/health/firebase` | Optionnelle | Vérifie la cible de base nommée, la lecture `test/connection` et l'état Auth (`200` ou `503`). |
| `GET` | `/api/v1/profile/me` | **Oui** | Retourne le profil Firestore vérifié de l'utilisateur connecté + audit 16 champs. |
| `GET` | `/api/v1/profile/:userId` | **Oui** | Vérifie strictement `:userId === req.auth.uid` (`403 UID_MISMATCH` sinon). |
| `PATCH` | `/api/v1/profile/me` | **Oui** | Bloque `403` sur tout champ économique/progression ; renvoie `501` sur champs cosmétiques (gérés côté client sous `firestore.rules`). |
| `GET` | `/api/v1/progression/me` | **Oui** | Retourne l'instantané XP, rang actuel et pourcentage vers le rang suivant. |
| `POST` | `/api/v1/progression/validate` | **Oui** | Validation *dry-run* d'un `AuthoritativeProgressionDelta` (zéro écriture). |
| `POST` | `/api/v1/progression/apply` | **Oui** | Verrouillé (`501 PROGRESSION_MUTATIONS_DISABLED`) en Phase 3.3. |
| `GET` | `/api/v1/economy/me` | **Oui** | Retourne le solde officiel TacoCoins en lecture seule. |
| `POST` | `/api/v1/economy/validate` | **Oui** | Validation *dry-run* d'un contrat TacoCoins + contrôle de solde (`409` si insuffisant). |
| `POST` | `/api/v1/economy/transactions` | **Oui** | Verrouillé (`501 ECONOMY_MUTATIONS_DISABLED`) en Phase 3.3. |
| `GET` | `/api/v1/events/world` | **Oui** | Liste en lecture seule les documents `world_events` (filtres `districtId`, `activeOnly`, `limit`). |
| `POST` | `/api/v1/events/validate` | **Oui** | Valide une enveloppe d'événement de jeu (anti-rejeu 30 s, grille `[0..13]`, région). |

---

## 5. Configuration Firebase Admin SDK

- **Initialisation :** `backend/src/config/firebase.ts` utilise `initializeApp({ credential: cert({ projectId, clientEmail, privateKey }), projectId }, appName)` avec garde d'idempotence (`getApps()`).
- **Base nommée obligatoire :** `getFirestore(app, databaseId)` est appelé avec l'identifiant explicite `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`. Toute valeur vide ou `(default)` provoque un arrêt immédiat au démarrage.
- **Transport `preferRest: true` :** configuré via `firestore.settings({ preferRest: true, ignoreUndefinedProperties: true })`. Comme exigé, le code **ne prétend pas** que tout appel interne du SDK passe exclusivement en REST ; toutes les API nécessitant des flux gRPC persistants (`onSnapshot`) sont évitées dans cette version.

---

## 6. Mesures de sécurité

- **Zéro secret dans le dépôt :** `.env`, `*firebase-adminsdk*.json`, `serviceAccountKey*.json`, `*.pem`, `*.key` bloqués dans `.gitignore` et `backend/.gitignore`.
- **Audit de dépendances (`npm audit --omit=dev`) :** **0 vulnérabilité** après mise à jour vers `firebase-admin@^14.6.0` et `zod@^4.6.7`.
- **Authentification serveur :** extraction stricte `Authorization: Bearer <token>` + `verifyIdToken()` côté serveur ; aucun `userId` issu du corps JSON n'est cru sans concordance avec `req.auth.uid`.
- **Validation stricte :** schémas Zod `.strict()` sur corps, paramètres et requêtes + limite de taille JSON à `16kb`.
- **CORS restrictif :** liste blanche issue de `CORS_ORIGINS`, refus explicite du wildcard `*` au démarrage, réponse `403 CORS_ORIGIN_DENIED` pour toute origine non autorisée.
- **Limitation de débit HTTP :** `express-rate-limit` avec en-têtes standards `RateLimit-*` et réponse `429 RATE_LIMIT_EXCEEDED`.
- **En-têtes HTTP & journalisation :** `helmet` actif, `x-powered-by` désactivé, aucune stack trace renvoyée aux clients, masquage automatique (`[REDACTED]`) des clés privées, jetons Bearer et adresses e-mail dans les logs JSON.

---

## 7. Résultats détaillés des tests réellement exécutés

| Suite / Commande | Périmètre | Résultat réel |
| :--- | :--- | :---: |
| `npm --prefix backend run typecheck` | Compilation TypeScript stricte (`tsc --noEmit`) | **PASS (0 erreur)** |
| `npm --prefix backend run lint` | ESLint sur `backend/src` et `backend/tests` | **PASS (0 erreur, 0 warning)** |
| `npm --prefix backend run build` | Build de production TypeScript vers `backend/dist/` | **PASS (0 erreur)** |
| Import ESM `backend/dist/app.js` | Vérification de chargement natif Node.js 22 du build compilé | **PASS (`DIST_ESM_OK`)** |
| `npm --prefix backend run test:unit` | Env, init Firebase Admin nommée, redaction logs, rangs E→S, services & transactions mock | **12 / 12 PASS** |
| `npm --prefix backend run test:integration` | Serveur HTTP réel (port éphémère) : santé, auth, UID, champs éco, Zod, JSON invalide, 404, CORS, rate-limit 429 | **7 / 7 PASS** |
| `npm --prefix backend audit --omit=dev` | Audit de sécurité des dépendances runtime backend | **0 vulnérabilité** |
| `npm run lint:rules` (racine) | Validation ESLint de `firestore.rules` | **PASS (0 erreur)** |
| `npm run test:unit` (racine) | Tests unitaires existants frontend (`isometric`, `securityHelpers`, `profileMigration`) | **21 / 21 PASS** |
| `npm run lint` & `npm run build` (racine) | Vérification non-régression TypeScript + Vite build frontend | **Exécuté en validation finale** |

---

## 8. Compatibilité avec le frontend

- **Schémas alignés à 100 % :** les 16 champs de `UserProfile`, les 10 champs d'`AvatarConfig`, les 8 `VALID_DISTRICT_IDS`, `region_neo_taco_prime`, `RANK_THRESHOLDS`, `AuthoritativeProgressionDelta`, `ServerEconomicReason` et `WorldEvent` correspondent exactement à `firestore.rules`, `src/security/securityHelpers.ts`, `src/services/progressionBackendContract.ts` et `src/types/*`.
- **Aucune régression sociale :** la présence (`player_presence`), le chat public (`public_messages`) et la messagerie privée (`private_conversations`) restent directement gérés par le frontend sous `firestore.rules` (sans fausse promesse de chiffrement E2EE).
- **Frontend non modifié en Phase 3.3 :** aucun changement dans `src/` tant que le backend n'a pas été validé localement puis déployé.

---

## 9. Variables Railway nécessaires

| Variable | Valeur pour Railway |
| :--- | :--- |
| `NODE_ENV` | `production` |
| `PORT` | *(Injecté automatiquement par Railway)* |
| `TRUST_PROXY` | `1` |
| `CORS_ORIGINS` | URL HTTPS exacte du frontend World Taco (ex. `https://...`) |
| `FIREBASE_PROJECT_ID` | `gen-lang-client-0039475473` |
| `FIRESTORE_DATABASE_ID` | `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` |
| `FIREBASE_CLIENT_EMAIL` | `client_email` du compte de service Firebase Admin SDK |
| `FIREBASE_PRIVATE_KEY` | `private_key` du compte de service Firebase Admin SDK (avec `\n` préservés) |
| `RATE_LIMIT_WINDOW_MS` | `60000` |
| `RATE_LIMIT_MAX_REQUESTS` | `60` |

Configuration Railway préparée dans `backend/railway.json` (Root Directory : `backend`, Build : `npm run build`, Start : `npm run start`, Healthcheck : `/health`).

---

## 10. Limites techniques restantes

1. **Tests contre la base Firestore réelle non encore exécutés :** la clé privée reste strictement sur votre poste local ; les tests d'intégration exécutés ici utilisent un adaptateur Firestore/Auth isolé en mémoire.
2. **Mutations progression et économie désactivées par défaut (`501`) :** volontaire en Phase 3.3 jusqu'à validation locale avec un vrai jeton Firebase et audit dédié.
3. **Limitation de débit en mémoire :** suffisante pour une instance unique sur Railway Free/Hobby ; nécessitera un store distribué (Redis) uniquement en cas de mise à l'échelle horizontale multi-instances.
4. **Transport `preferRest: true` :** réduit les connexions gRPC persistantes pour favoriser la mise en veille Railway Free, mais ne constitue pas une garantie absolue sur l'ensemble des appels internes du SDK Google.
5. **Avertissement moteur `@firebase/util` :** `firebase-admin@14.6.0` inclut `@firebase/util` qui affiche un avertissement `EBADENGINE` mineur sous Node 22.23 (fonctionne sans erreur aux tests et au build ; Node 24 est recommandé à terme sur Railway si disponible).

---

## 11. Procédure de lancement local (sur votre machine)

1. `cd backend && npm install`
2. `cp .env.example .env`
3. Renseigner `FIREBASE_CLIENT_EMAIL` et `FIREBASE_PRIVATE_KEY` dans `backend/.env` depuis votre fichier JSON téléchargé (ne jamais committer `.env` ni le JSON).
4. Lancer `npm run build && npm start` (ou `npm run dev`).
5. Vérifier dans un autre terminal :
   - `curl http://localhost:8080/health` → doit retourner `200` (`"status":"ok"`).
   - `curl http://localhost:8080/api/v1/health/firebase` → doit retourner `200` avec `"usesNamedDatabase": true` et `"reachable": true`.
   - `curl -H "Authorization: Bearer <ID_TOKEN_REEL>" http://localhost:8080/api/v1/profile/me` → doit retourner `200` avec votre profil vérifié.

---

## 12. Étapes restantes avant déploiement en production

1. **Test local réel (sur votre machine) :** valider `GET /api/v1/health/firebase` et `GET /api/v1/profile/me` avec votre vraie clé Admin SDK locale et un vrai Firebase ID Token (lecture seule uniquement).
2. **Déploiement manuel sur Railway :** connecter `sidibemallet8-sudo/N-TAKU` avec Root Directory `backend` et injecter les variables chiffrées dans Railway (plan Free, sans carte bancaire).
3. **Validation bout-en-bout post-déploiement :** vérifier HTTPS, CORS depuis l'URL frontend réelle, `GET /health`, `GET /api/v1/health/firebase` et `GET /api/v1/profile/me`.
4. **Phase ultérieure (après autorisation explicite) :** connecter le frontend (`apiClient.ts` / `progressionBackendContract.ts`), ajouter les règles de lecture `economic_ledger` dans `firestore.rules`, puis auditer et activer les mutations atomiques serveur (quêtes, XP, TacoCoins).
