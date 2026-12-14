# WORLD TACO (N-TAKU) — PHASE 3.2
# Validation des Prérequis Techniques, Opérationnels et Financiers Avant Construction

**Date :** 14 décembre 2026  
**Dépôt GitHub :** `https://github.com/sidibemallet8-sudo/N-TAKU`  
**Projet Firebase :** `gen-lang-client-0039475473`  
**Base Firestore :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (région `europe-west2`)  
**Architecture évaluée :** Firebase Spark + Firestore existant + Backend Node.js / TypeScript + Firebase Admin SDK + Railway  
**Statut :** Étude de validation pure — aucun code ajouté, aucune clé privée générée, aucune donnée Firestore modifiée, aucun service créé, aucune facturation activée.

---

## 1. État des prérequis Firebase

### 1.1 Ce qui est techniquement vérifié (Faits officiels)
- **Compatibilité Firebase Admin SDK + Firestore sous Spark :** **CONFIRMÉE** sur un projet Firebase Spark standard appartenant à l'utilisateur (`https://firebase.google.com/docs/admin/setup`). Un backend externe authentifié via un compte de service peut lire/écrire Cloud Firestore (y compris une base nommée via `getFirestore(app, 'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f')`) et vérifier les ID Tokens Firebase Auth sans passer au plan Blaze, dans la limite des quotas gratuits quotidiens Spark.
- **Configuration locale intacte :** `firebase-applet-config.json`, `.firebaserc` et `firebase.json` pointent exactement sur `gen-lang-client-0039475473` et `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`, et les règles `firestore.rules` déployées en production verrouillent déjà `xp`, `rank`, `tacoCoins`, `title`, `clan` et `world_events` contre les écritures clients.

### 1.2 Ce qui NE PEUT PAS être vérifié automatiquement depuis cet environnement (Contrôle console requis)
Cet environnement d'exécution ne dispose d'aucun jeton OAuth/IAM Google Cloud sur `gen-lang-client-0039475473`. Par conséquent, **les 3 points critiques suivants ne sont PAS encore confirmés** et constituent un **risque bloquant potentiel** :

1. **Existence et accessibilité du compte de service Firebase Admin SDK :**
   - Dans un projet Firebase standard, un compte `firebase-adminsdk-xxxxx@gen-lang-client-0039475473.iam.gserviceaccount.com` est créé automatiquement.
   - **MAIS** si `gen-lang-client-0039475473` est un projet **Google-hosted (AI Studio Starter Tier)** géré par Google sans compte de facturation, la gestion IAM avancée et l'accès aux comptes de service sont **restreints par conception** (`https://docs.cloud.google.com/docs/starter-tier`).
2. **Autorisation de création d'une clé privée (`.json`) :**
   - Google Cloud applique de plus en plus par défaut la contrainte de politique d'organisation **`iam.disableServiceAccountKeyCreation`** sur les environnements gérés et les nouvelles organisations afin d'interdire la génération de clés JSON statiques.
   - Sur un projet Starter Tier, l'utilisateur ne peut pas modifier les politiques d'organisation ni générer de clé privée manuelle.
   - Sur un projet Firebase personnel créé directement sous un compte `@gmail.com` (hors organisation Workspace et hors Starter Tier), `iam.disableServiceAccountKeyCreation` n'est généralement pas imposée et la génération de clé fonctionne sous Spark.
3. **Authentification externe vers Firestore :**
   - **Condition absolue :** un backend hébergé sur Railway **ne peut pas** utiliser *Application Default Credentials* de Google Cloud ; il a **impérativement besoin** soit d'une clé privée JSON de compte de service, soit d'une *Workload Identity Federation* (qui requiert elle aussi des droits d'administration IAM sur le projet GCP).

### 1.3 Procédure de vérification manuelle (30 secondes — SANS générer de clé)
Ouvrez `https://console.firebase.google.com/project/gen-lang-client-0039475473/settings/serviceaccounts/adminsdk` et vérifiez visuellement :
- [ ] Un compte de service `firebase-adminsdk-...@gen-lang-client-0039475473.iam.gserviceaccount.com` est affiché.
- [ ] Le bouton **« Générer une nouvelle clé privée »** est actif (non grisé, sans bandeau d'erreur IAM ou *Starter Tier*). *(Ne cliquez pas encore pour générer la clé.)*
- [ ] Vérifiez également dans `https://console.cloud.google.com/welcome?project=gen-lang-client-0039475473` si un bandeau **Starter Tier / Upgrade** apparaît.

---

## 2. État des prérequis Railway

*Toutes les informations ci-dessous proviennent de la documentation officielle Railway (`https://docs.railway.com`) consultée le 14 décembre 2026.*

- **Création d'un compte gratuit :** **POSSIBLE SANS CARTE BANCAIRE** (connexion via compte GitHub).
- **Déploiement d'un serveur Node.js / TypeScript depuis `sidibemallet8-sudo/N-TAKU` :** **NATIF ET COMPATIBLE**.
  - Railway supporte le déploiement depuis un sous-dossier de monorepo via **Settings → Source → Root Directory** (ex. `/backend`), ce qui permet de cohabiter proprement avec le frontend React/Vite existant dans le même dépôt GitHub `N-TAKU` sans casser le build frontend.
  - Détection automatique de `package.json` / `Dockerfile` via Railpack/Nixpacks.
- **Limites exactes du forfait Free (vérifiées) :**
  - **Période d'essai initiale (30 jours) :** crédit unique de **5,00 USD** pour les nouveaux comptes.
  - **Forfait Free permanent (après les 30 jours) :** **0 USD/mois**, incluant **1,00 USD de crédit d'utilisation par mois** *(certaines documentations mentionnent 5 USD lors du trial puis 1 USD récurrent)*.
  - **Ressources max par service (Free) :** jusqu'à `1 vCPU`, `0,5 Go RAM` (512 Mo), 1 projet (jusqu'à 3 services), `0,5 Go` de volume.
- **Consommation réelle à la seconde (tarifs officiels Railway) :**
  - **vCPU :** `0,00000772 USD / vCPU-seconde` (≈ `20,00 USD / vCPU / mois`).
  - **RAM :** `0,00000386 USD / Go-seconde` (≈ `10,00 USD / Go / mois`).
  - **Trafic sortant (Egress) :** `0,05 USD / Go`.
  - **Calcul concret pour un serveur Node.js/TS léger World Taco (128 Mo RAM = 0,125 Go, 0,02 vCPU moyen) :**
    - Coût par heure éveillée ≈ `0,00174 USD (RAM) + 0,00056 USD (CPU) ≈ 0,0023 USD / heure`.
    - **Si actif 6 h/jour (~180 h/mois) grâce à la mise en veille :** `~0,41 USD / mois` → **tient dans le crédit gratuit de 1,00 USD/mois**.
    - **Si éveillé 24h/24 (730 h/mois) :** `~1,68 USD / mois` (à 128 Mo RAM) à `~3,10 USD / mois` (à 256 Mo RAM) → **dépasse le crédit récurrent de 1,00 USD/mois** en 10 à 18 jours et entraîne la suspension du service jusqu'au mois suivant !
- **Comportement lors de l'endormissement (*Serverless / App Sleeping*) :**
  - En forfait Free, le mode *Serverless* est activé : le conteneur s'endort après **5 à 10 minutes sans trafic SORTANT (*outbound*)**.
  - **Piège technique critique découvert :** le déclencheur étant le trafic *sortant*, une connexion persistante gRPC maintenue ouverte par `firebase-admin` (keep-alive) ou un ping WebSocket régulier **peut empêcher le conteneur de s'endormir**, consommant tout le crédit de 1,00 USD en moins de deux semaines. Pour dormir réellement en Free, il faut configurer Firestore côté Admin SDK en mode **`preferRest: true`** (requêtes HTTP/1.1 ponctuelles sans canal gRPC permanent) et ne pas maintenir de WebSockets 24h/24 sur le forfait Free !
  - **Réveil (Cold Start) :** déclenché automatiquement par la première requête HTTP entrante (délai de quelques secondes). Un service endormi consomme **0 USD**.
- **Gestion des connexions WebSocket :**
  - Techniquement supportées nativement par Railway.
  - Si le serveur s'endort ou redémarre, les connexions WebSocket actives sont coupées ; Railway recommande un transport avec reconnexion automatique (ex. HTTP long-polling + upgrade WebSocket).
- **Conditions de passage à Hobby & moyens de paiement :**
  - **Hobby Plan :** **5,00 USD / mois** (~3 043 FCFA/mois), incluant **5,00 USD de crédit mensuel** (couvre aisément un serveur Node.js World Taco 128–256 Mo RAM **éveillé 24h/24 sans mise en veille** + WebSockets !).
  - **Moyens de paiement acceptés :** cartes de crédit/débit internationales (Visa, Mastercard) traitées via **Stripe**. Pas de Mobile Money direct. Aucune donnée bancaire n'est requise tant que vous restez sur le forfait Free.

---

## 3. Faisabilité technique théorique (sans code ni déploiement)

### Chaîne complète d'exécution
```text
Client World Taco (React PWA)
   │  HTTPS POST /api/v1/quests/claim
   │  Headers: Authorization: Bearer <Firebase_ID_Token>
   │           X-Idempotency-Key: <UUID_v4>
   │           X-Request-Timestamp: <Epoch_ms>
   ▼
API Node.js / TypeScript (Railway — /backend)
   ├─ 1. CORS strict + Helmet + Rate Limiter par IP
   ├─ 2. Vérification Firebase ID Token : adminAuth.verifyIdToken(token, true)
   │     → Extrait uid authentifié (ignore tout userId envoyé dans le body)
   ├─ 3. Anti-rejeu : vérifie |now - X-Request-Timestamp| <= 30 000 ms
   ├─ 4. Validation stricte du payload (Zod) : refuse types/bornes invalides
   ├─ 5. Rate Limiter par uid (ex. 30 req/min pour actions de jeu)
   ├─ 6. Autorisations serveur : vérifie état compte, quartier, prérequis métier
   ▼
Firebase Admin SDK (Service Account en secret Railway, preferRest: true)
   │  getFirestore(app, 'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f')
   ▼
Cloud Firestore (Transaction atomique runTransaction)
   ├─ Lecture idempotency_keys/{uid}_{key} → si existe, renvoie réponse cachée (anti double-gain)
   ├─ Lecture player_profiles/{uid} + player_quests/{uid}/active/{questId}
   ├─ Calcul serveur déterministe : newXp, newRank (E→S), newTacoCoins
   ├─ Écriture atomique :
   │    • update player_profiles/{uid} (xp, rank, tacoCoins, updatedAt)
   │    • create economic_ledger/{txId} (journal comptable immuable)
   │    • create idempotency_keys/{uid}_{key} (résultat + expireAt)
   └─ Commit atomique → Réponse HTTP 200 JSON au client
```

### Détail des garanties de sécurité et de résilience
- **Protection des secrets :** la clé privée du compte de service est injectée **uniquement** dans les variables d'environnement chiffrées de Railway (`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`), jamais dans GitHub, jamais dans `.env` versionné, jamais côté frontend.
- **Gestion des erreurs :**
  - `401 Unauthorized` : jeton absent, expiré ou révoqué.
  - `403 Forbidden` : action interdite (ex. réclamer une quête non démarrée ou appeler `/admin` sans custom claim `admin: true`).
  - `409 Conflict` : solde TacoCoins insuffisant ou transaction déjà en cours.
  - `429 Too Many Requests` : dépassement de quota anti-spam.
  - `503 Service Unavailable` : quota quotidien Spark atteint ou redémarrage transitoire (le client peut réessayer en sécurité avec la **même `X-Idempotency-Key`**).
- **Optimisation spécifique forfait gratuit :** activation de `preferRest: true` sur Firestore Admin SDK afin d'éviter qu'un canal gRPC permanent ne maintienne le conteneur Railway éveillé inutilement, et suppression de tout polling en arrière-plan côté serveur.

---

## 4. Limites cumulées du forfait gratuit (Spark + Railway Free)

| Ressource | Plafond gratuit | Conséquence en cas de dépassement |
| :--- | :--- | :--- |
| **Firestore Lectures (Spark)** | **50 000 lectures / jour** (ou 50 000 read units 4 Kio en Enterprise) | Erreur `RESOURCE_EXHAUSTED` jusqu'à minuit (heure du Pacifique) — **0 USD facturé**. |
| **Firestore Écritures (Spark)** | **20 000 écritures / jour** (Standard) ou **40 000 write units 1 Kio** (Enterprise) | Blocage temporaire jusqu'au lendemain — **0 USD facturé**. |
| **Firestore Stockage (Spark)** | **1 Gio** total + **10 Gio** egress/mois | Blocage écriture au plafond — **0 USD facturé**. |
| **Railway Free (après 30j d'essai)** | **1,00 USD / mois** de crédit, max `1 vCPU` / `512 Mo RAM` | Suspension du service jusqu'au cycle mensuel suivant — **0 USD facturé** sans carte. |
| **Railway Free (veille)** | Sommeil après **5–10 min** sans trafic sortant | Latence de réveil de quelques secondes sur la première requête HTTP. |

---

## 5. Vérification de disponibilité — Possibilités techniques vs Garanties

| Charge de travail envisagée | Techniquement possible sur Railway Free ? | Garanti disponible 24h/24 sans coupure sur Railway Free ? | Recommandation réaliste |
| :--- | :---: | :---: | :--- |
| **Petit prototype multijoueur (10–50 joueurs)** | **Oui** | **Non** (cold starts + risque d'épuisement du crédit 1 $/mois si actif >14 h/j) | **Viable** pour tests/démonstration si `preferRest: true` activé (le temps réel carte/chat reste sur Firestore). |
| **Requêtes HTTP régulières (API d'autorité)** | **Oui** | **Partiel** (réveil rapide après veille, mais plafond 1 $/mois après 30 jours) | **Viable** en prototype ; passer à **Hobby (5 $/mois)** ou **Render Free (750 h/mois)** en secours si crédit atteint. |
| **Connexions WebSocket persistantes** | **Oui** (supporté par Railway) | **NON** (maintient le serveur éveillé 24h/24 → épuise les 1 $/mois en ~10–18 jours + coupure si veille) | **Déconseillé en Free** : garder le temps réel sur Firestore `onSnapshot` au prototype, et n'activer les WebSockets serveur qu'en **Hobby (5 $/mois)** ou **Cloudflare Durable Objects**. |
| **Opérations de progression (XP & Rangs)** | **Oui** | **Oui** pour un prototype modéré (requêtes ponctuelles atomiques, très peu de CPU) | **Totalement adapté** dès la Phase 1–2 (quelques millisecondes par appel). |
| **Transactions TacoCoins + Ledger** | **Oui** | **Oui** pour un prototype modéré (protégé par `runTransaction` + `X-Idempotency-Key`) | **Totalement adapté** ; l'idempotence protège contre tout timeout lors d'un réveil à froid. |

---

## 6. Conditions financières

*Taux de référence au 14 décembre 2026 : **1 USD = 608,50 FCFA (XOF)**.*

| Étape du projet | Firebase | Railway | Coût mensuel estimé | Carte bancaire requise |
| :--- | :--- | :--- | :--- | :---: |
| **Mois 1 (Essai Prototype)** | Spark (0 $) | Trial 30 jours (5 $ inclus) | **0 USD / 0 FCFA** | **Non** |
| **Mois 2+ (Prototype léger, <8 h/j actif)** | Spark (0 $) | Free Plan (1 $/mois inclus, veille active) | **0 USD / 0 FCFA** | **Non** |
| **Lancement public (Always-On 24/7 + WebSockets)** | Spark (0 $, <50k reads/j) | Hobby Plan (5 $/mois, 5 $ inclus) | **5,00 USD / ~3 043 FCFA** | **Oui (Visa/MC Stripe)** |
| **Croissance (>1 000 joueurs / >50k reads/j)** | Blaze (à l'usage) | Hobby / Pro | **~25–50 USD / ~15 213–30 425 FCFA** | **Oui (Visa/MC bancaire)** |

---

## 7. Liste des blocages éventuels (à lever avant toute construction)

1. **[CRITIQUE — À VÉRIFIER PAR VOUS] Verrouillage potentiel du projet Firebase `gen-lang-client-0039475473` (Starter Tier / `iam.disableServiceAccountKeyCreation`) :**
   - *Symptôme :* impossible de voir ou d'activer la génération de clé de compte de service dans la Console Firebase.
   - *Solution si bloqué :* créer un projet Firebase Spark personnel standard sous votre compte Google (0 USD, sans carte bancaire, compte de service Admin SDK librement utilisable) ou sortir le projet actuel du Starter Tier (nécessite facturation GCP).
2. **[MODÉRÉ] Épuisement du crédit Railway Free (1 $/mois après 30 jours) si le serveur ne s'endort pas :**
   - *Symptôme :* gRPC keep-alive de `firebase-admin` ou ping externe empêchant le sommeil *Serverless*.
   - *Solution :* configurer `preferRest: true` dans l'initialisation Firestore Admin SDK, ne pas ouvrir de WebSockets 24/7 sur le forfait Free, et prévoir **Render Free (750 h/mois)** comme hébergeur de secours gratuit ou **Railway Hobby (5 $/mois)** pour la production.
3. **[MODÉRÉ] Latence de réveil (cold start) sur le premier appel API après inactivité :**
   - *Solution :* côté frontend, prévoir un timeout généreux (15 s) et un retry automatique sûr avec la même `X-Idempotency-Key` sur les routes de quêtes/économie.
4. **[FAIBLE] Indisponibilité d'une carte internationale lors du futur passage à Hobby (5 $/mois) :**
   - *Solution :* aucune urgence au stade prototype (0 FCFA) ; anticiper une carte bancaire Visa/Mastercard internationale ou tester le passage sur Render/Cloudflare avant le lancement public.

---

## 8. Décision finale : **PRÊT SOUS CONDITIONS**

### Justification
L'architecture **Firebase Spark + Firestore existant + Backend Node.js/TypeScript (`firebase-admin`) + Railway** est **techniquement cohérente, sécurisée, compatible avec le dépôt `N-TAKU` et réalisable à 0 FCFA au démarrage sans carte bancaire**, **MAIS** elle ne peut pas être déclarée `PRÊT` sans réserve tant que les **3 conditions préalables suivantes** ne sont pas validées :

1. **Condition 1 (bloquante) — Confirmation Firebase IAM :** vérifier visuellement dans `https://console.firebase.google.com/project/gen-lang-client-0039475473/settings/serviceaccounts/adminsdk` que le compte de service Firebase Admin SDK existe et que la génération d'une clé privée n'est pas bloquée par le Starter Tier ou par `iam.disableServiceAccountKeyCreation`.
2. **Condition 2 (architecture Free) — Périmètre strictement HTTP au prototype :** accepter que les flux temps réel (carte/présence, chat public, messagerie privée) restent sur Firestore `onSnapshot` pendant la phase gratuite, que le backend Railway Free utilise `preferRest: true` pour dormir correctement hors trafic, et que les **WebSockets serveur 24/7** soient reportés au passage sur **Railway Hobby (5 $/mois)** (ou Cloudflare Durable Objects).
3. **Condition 3 (gouvernance) — Autorisation explicite :** donner votre feu vert pour démarrer uniquement la **Phase 1 de construction** (squelette backend `/backend` + authentification `verifyIdToken` + tests unitaires/émulateur locaux) après vérification de la Condition 1.

---

### Sources officielles consultées (14 décembre 2026)
- Google Cloud Starter Tier & IAM : `https://docs.cloud.google.com/docs/starter-tier`
- Google Cloud Organization Policy (`iam.disableServiceAccountKeyCreation`) : `https://cloud.google.com/resource-manager/docs/organization-policy/restricting-service-accounts`
- Firebase Admin SDK Setup : `https://firebase.google.com/docs/admin/setup`
- Railway Pricing Plans & Resource Rates : `https://docs.railway.com/reference/pricing/plans` & `https://railway.com/pricing`
- Railway Serverless / App Sleeping & WebSockets : `https://docs.railway.com/reference/app-sleeping`
- Railway Monorepo / Root Directory : `https://docs.railway.com/guides/monorepo`
