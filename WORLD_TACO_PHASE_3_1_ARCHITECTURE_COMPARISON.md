# WORLD TACO (N-TAKU) — PHASE 3.1
# Comparaison des Architectures Backend & Choix Économique

**Date de rédaction et de consultation des sources :** 14 décembre 2026  
**Dépôt GitHub :** `https://github.com/sidibemallet8-sudo/N-TAKU`  
**Projet Firebase :** `gen-lang-client-0039475473`  
**Base Firestore :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`  
**Région Firestore :** `europe-west2` (Londres)  
**Offre actuelle :** Firebase Spark (gratuit)  
**Statut :** Étude pure — aucun fichier de code modifié, aucune règle Firestore modifiée, aucun déploiement, aucune création de ressource cloud, aucune activation de facturation.

---

## 1. Résumé exécutif

L'étude de Phase 3.0 (`WORLD_TACO_PHASE_3_FEASIBILITY.md`) avait conclu qu'il fallait quitter Firebase Spark vers Firebase Blaze pour exécuter du code serveur sur Google Cloud (Cloud Functions ou Cloud Run). **La présente étude approfondie corrige et affine cette conclusion** en évaluant rigoureusement deux stratégies complètes pour un développeur basé au **Mali** :

- **SOLUTION A — Firebase Blaze + Cloud Functions 2e gén. ou Cloud Run** (tout-Google Cloud).
- **SOLUTION B — Firebase Spark + Backend externe indépendant** (Node.js/TypeScript sur Railway, Render, Cloudflare Workers, Fly.io ou Koyeb connecté à Cloud Firestore via Firebase Admin SDK).

### Constat factuel majeur
1. **Firebase Admin SDK fonctionne officiellement sur l'offre gratuite Firebase Spark** (sans carte bancaire ni passage au plan Blaze) pour lire/écrire Cloud Firestore et vérifier les jetons Firebase Auth, dans la limite des quotas gratuits quotidiens de Firestore *(fait vérifié, sous réserve d'une vérification préalable en console : le projet doit autoriser la génération d'une clé de compte de service IAM — voir Section 9)*.
2. **Contraintes de paiement au Mali :** Google Cloud Billing (obligatoire pour Blaze) **refuse strictement toutes les cartes prépayées et cartes virtuelles (VCC)**, exigeant une carte bancaire Visa/Mastercard internationale liée à un compte bancaire classique, sans coupe-circuit automatique de facturation.
3. **Hébergements externes gratuits viables :** **Railway (Free Plan)** et **Render (Free Plan)** permettent de déployer un vrai backend Node.js/TypeScript avec `firebase-admin` natif **sans aucune carte bancaire** à l'inscription (`0 USD / 0 FCFA`), avec mise en veille en cas d'inactivité (acceptable pour l'API d'autorité au prototype tant que le temps réel reste sur Firestore `onSnapshot`), puis un passage maîtrisé à **5–7 USD/mois (~3 043 à 4 260 FCFA/mois)** sans mise en veille pour le lancement.

**Verdict synthétique :** Pour la phase actuelle de World Taco (prototype → lancement initial), **la SOLUTION B est recommandée** (Firebase Spark + backend externe Node.js/TypeScript portable déployé sur **Railway Free** ou **Render Free**, puis passage au palier Always-On 5–7 USD/mois et bascule de Firestore sur Blaze uniquement lorsque le trafic réel dépassera les quotas gratuits Spark).

---

## 2. Résultats des recherches officielles

*Toutes les sources ci-dessous ont été consultées le **14 décembre 2026**. Les faits vérifiés sont distingués des estimations et points à vérifier en console.*

### 2.1 Google Cloud & Firebase (Solution A)
- **Firebase Spark vs Blaze** — *Fait vérifié* (`https://firebase.google.com/pricing`) :
  - **Spark (gratuit)** : aucune carte bancaire ; quotas gratuits quotidiens Firestore (**Édition Standard** : 50 000 lectures, 20 000 écritures, 20 000 suppressions/jour, 1 Gio stocké, 10 Gio egress/mois ; **Édition Enterprise** utilisée par les bases provisionnées AI Studio : 50 000 unités de lecture [tranches 4 Kio], 40 000 unités d'écriture [tranches 1 Kio], 50 000 unités temps réel/jour). Coupure stricte au dépassement : **0 risque de facturation imprévue**.
  - **Cloud Functions 2e génération** : indisponible sur Spark, **plan Blaze obligatoire**. Quotas mensuels gratuits inclus sous Blaze : 2 millions d'invocations, 400 000 Go-s, 200 000 CPU-s, 5 Go d'egress. Au-delà : ~0,40 USD / million d'invocations + calcul régional Cloud Run.
  - **Coûts cachés de déploiement (Cloud Build & Artifact Registry)** — *Fait vérifié* (`https://cloud.google.com/build/pricing`, `https://cloud.google.com/artifact-registry/pricing`) :
    - **Cloud Build** : 2 500 minutes/mois gratuites, puis ~0,006 USD/min.
    - **Artifact Registry** : **0,5 Go (500 Mo) gratuit/mois**, puis ~0,10 USD/Go/mois. Chaque déploiement de fonction ou conteneur génère une image ; sans politique de nettoyage automatique, les anciennes images finissent par générer de petites factures mensuelles même sans trafic.
- **Cloud Run (`europe-west2`)** — *Fait vérifié* (`https://cloud.google.com/run/pricing`, `https://cloud.google.com/run/docs/triggering/websockets`) :
  - **Always Free mensuel** : 2 millions de requêtes, 180 000 vCPU-secondes, 360 000 GiB-secondes (calculé sur la base tarifaire Tier 1 et appliqué en remise).
  - **Région `europe-west2` (Londres)** : classée **Tier 2** (tarifs unitaires plus élevés que Tier 1 comme `europe-west1` Belgique).
  - **WebSockets** : supportés nativement (timeout max **60 minutes** par connexion). **Piège économique vérifié :** tant qu'une connexion WebSocket reste ouverte, le conteneur est facturé en continu (vCPU-s + GiB-s), ce qui épuise très rapidement les 180 000 vCPU-s gratuits (équivalent à seulement **50 heures** cumulées de conteneur 1 vCPU actif par mois !).
- **Google Cloud Billing & Mali** — *Fait vérifié* (`https://cloud.google.com/billing/docs/how-to/payment-methods`) :
  - **Cartes prépayées et cartes virtuelles (VCC) strictement refusées** dans tous les pays.
  - Au Mali (zone « Autres pays / Afrique »), seules les cartes **Visa ou Mastercard** classiques de débit/crédit adossées à un compte bancaire traditionnel sont acceptées.
  - **Absence de plafond dur automatique :** les *Budget Alerts* envoient des notifications e-mail mais **n'arrêtent pas la facturation** sans automatisation Pub/Sub dédiée.
- **Firebase Admin SDK sur Spark** — *Fait vérifié* (`https://firebase.google.com/docs/admin/setup`) :
  - Le SDK Admin (`firebase-admin`) fonctionne sur un projet Spark standard avec une clé de compte de service JSON, soumis aux quotas quotidiens Spark.
  - *Point à vérifier impérativement en console* : si le projet `gen-lang-client-0039475473` est un projet Google-hosted (*Starter Tier* AI Studio sans accès IAM), la création d'une clé de compte de service peut être restreinte jusqu'à la sortie du Starter Tier (ou l'usage d'un projet Firebase Spark personnel).

### 2.2 Fournisseurs externes (Solution B)
- **Cloudflare Workers & Durable Objects** — *Fait vérifié* (`https://developers.cloudflare.com/workers/platform/pricing/`, `https://developers.cloudflare.com/durable-objects/platform/pricing/`) :
  - **Plan Free (0 USD, aucune carte bancaire)** : 100 000 requêtes/jour, **limite CPU 10 ms/invocation**, 128 Mo RAM, 50 sous-requêtes/req, **0 ms de démarrage à froid**, **0 USD d'egress**.
  - **Durable Objects disponibles sur le plan Free** (backend SQLite uniquement) : 100 000 requêtes/jour (inclut messages WebSocket et alarmes), 13 000 Go-s/jour, 5 Go stockage SQLite, **WebSocket Hibernation API** (les connexions inactives ne consomment pas de durée de calcul).
  - **Plan Paid (5 USD/mois)** : 10 millions de requêtes/mois, 30 millions de ms CPU/mois, 0 frais d'egress, puis 0,30 USD/M requêtes et 0,02 USD/M ms CPU.
  - **Contrainte critique :** Runtime V8 Isolate (pas de Node.js complet) → **`firebase-admin` (gRPC) n'est pas compatible nativement**. Oblige à implémenter manuellement la vérification JWKS (`jose` / Web Crypto) et les appels REST `firestore.googleapis.com/v1` avec jetons OAuth2 RS256.
- **Render** — *Fait vérifié* (`https://render.com/docs/free`, `https://render.com/pricing`) :
  - **Plan Free (0 USD, aucune carte bancaire requise)** : 512 Mo RAM, ~0,5 CPU partagé, **750 heures d'instance/mois** par espace de travail, **5 Go de bande passante/mois** (Hobby), disque éphémère, déploiement GitHub natif, **Node.js/TypeScript & `firebase-admin` 100 % compatibles**, **WebSockets supportés**.
  - **Comportement d'inactivité :** mise en veille automatique après **15 minutes** sans trafic entrant (un message WebSocket actif réinitialise le compteur) ; **réveil lent (~50 à 60 secondes)**. Sans carte bancaire, dépassement = suspension jusqu'au mois suivant (**0 risque de facture**).
  - **Plan Starter (7 USD/mois)** : 0,5 CPU, 512 Mo RAM, **toujours actif (zéro veille)** ; carte requise (vérification temporaire de 1 USD remboursée).
- **Railway** — *Fait vérifié* (`https://docs.railway.com/reference/pricing/plans`, `https://docs.railway.com/reference/app-sleeping`) :
  - **Démarrage sans carte bancaire** : essai 30 jours (crédit unique de 5 USD), puis bascule sur le **Free Plan (0 USD/mois)** avec crédit mensuel limité (~1 USD à 5 USD selon l'espace de travail), 1 projet (jusqu'à 3 services), 1 vCPU / 512 Mo RAM max, déploiement GitHub natif, **Node.js/TypeScript & `firebase-admin` 100 % compatibles**, **WebSockets supportés**.
  - **Comportement d'inactivité (Free Plan) :** mise en veille après **5 à 10 minutes** sans trafic sortant, réveil automatique rapide (quelques secondes). Un service en veille consomme 0 crédit.
  - **Plan Hobby (5 USD/mois)** : inclut 5 USD de crédit mensuel, **services always-on sans veille**, jusqu'à 50 services, carte requise uniquement à l'upgrade.
- **Fly.io** — *Fait vérifié* (`https://fly.io/docs/about/pricing/`) :
  - Essai sans carte limité à **1 USD / 7 jours**. Au-delà, **carte bancaire obligatoire** (anti-fraude) pour débloquer l'allocation personnelle (jusqu'à ~5 USD/mois couverts selon la formule). Non adapté à un démarrage strictement sans carte bancaire.
- **Koyeb** — *Fait vérifié* (`https://www.koyeb.com/pricing`, `https://www.koyeb.com/docs/run-and-scale/scale-to-zero`) :
  - 1 Web Service gratuit permanent (512 Mo RAM, 0,1 vCPU, Francfort Europe, veille après 1 h d'inactivité, WebSockets actifs empêchent la veille).
  - **Frein critique au Mali :** **carte bancaire obligatoire dès l'inscription** avec **pré-autorisation temporaire de 29 USD (~17 647 FCFA)** bloquée plusieurs jours.

### 2.3 Taux de change de référence
- **Taux utilisé (14 décembre 2026) :** **1 USD = 608,50 XOF (FCFA)** *(source : XE.com / Coinbase, fourchette observée 608,16 – 608,68 XOF/USD ; soumis aux fluctuations de marché)*.

---

## 3. Comparaison technique détaillée

### 3.1 Compatibilité avec les 13 opérations backend de World Taco

**Principe architectural fondamental (valable en Solution A comme en Solution B) :**  
Firestore reste la **base de données principale unique** (`ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`), même avec un backend hébergé en dehors de Google Cloud. Le client **ne décide jamais** de ses XP, rangs, TacoCoins, inventaires ou victoires : les règles `firestore.rules` (déjà déployées en production) bloquent déjà toute écriture client sur `xp`, `rank`, `tacoCoins`, `title`, `clan` et `world_events`.

| # | Opération World Taco | Exécution impérative côté SERVEUR | Exécution autorisée côté CLIENT (sous `firestore.rules`) |
| :-: | :--- | :--- | :--- |
| 1 | **Authentification & identité** | Vérification cryptographique du Firebase ID Token (`verifyIdToken`) à chaque requête API. | Connexion Google (`signInWithPopup`) + obtention du JWT client. |
| 2 | **Attribution des XP** | Calcul et incrément atomique dans `player_profiles/{uid}` uniquement après preuve d'action valide. | Lecture seule de `xp` pour affichage HUD / barre de progression. |
| 3 | **Calcul & rangs (E→S)** | Calcul serveur exclusif des seuils (`E, D, C, B, A, S`) dans la même transaction que les XP. | Affichage du badge et progression (mutation bloquée par rules). |
| 4 | **Gestion des TacoCoins** | Débits/crédits atomiques (`runTransaction`) avec vérification de solde `>= prix`. | Affichage du solde (mutation bloquée par rules). |
| 5 | **Historique comptable** | Écriture simultanée dans `economic_ledger/{txId}` (immuable, `allow write: if false` côté client). | Lecture paginée de son propre historique (`allow read: if uid == userId`). |
| 6 | **Gestion des inventaires** | Attribution/consommation/équipement dans `player_inventories/{uid}/items/{itemId}`. | Lecture de son inventaire + demande d'action via API serveur. |
| 7 | **Quêtes & récompenses** | Démarrage (`quests/start`), vérification des objectifs/délais et attribution idempotente (`quests/claim`). | Affichage du journal de quêtes et déclenchement des requêtes. |
| 8 | **Gestion des duels** | Création du match, résolution des tours/dégâts ou arbitrage déterministe serveur, attribution des gains. | Envoi des intentions d'actions de combat et rendu visuel. |
| 9 | **Validation actions multijoueurs** | Contrôle des cooldowns, vitesses de déplacement, distances sur la grille `14×14` et anti-spam distribué. | Prédiction visuelle fluide + validation locale UX. |
| 10 | **Synchronisation présence** | *Optionnel phase ultérieure (WebSocket)* ; validation anti-téléportation si besoin. | `player_presence` temps réel via Firestore `onSnapshot` (déjà sécurisé par `matchesOfficialProfile`). |
| 11 | **Chat public** | Anti-spam serveur / modération automatique (en phase 8 ou via relais API). | Lecture/écriture `public_messages` sous `firestore.rules` (déjà durci) + garde-fou UX client. |
| 12 | **Messagerie privée** | Audit/signalement modération si abus. | Lecture/écriture temps réel `private_conversations` + `messages` (déjà cloisonné aux 2 participants). |
| 13 | **Administration & modération** | Endpoints `/api/v1/admin/*` vérifiant le *Custom Claim* `admin: true` + journal `admin_audit_logs`. | Interface admin conditionnelle (jamais fiable seule sans contrôle serveur). |

### 3.2 Sécurité d'un backend externe (Solution B) — Architecture Zero-Trust complète

Un backend externe (ex. Node.js/TypeScript sur Railway ou Render) obtient **le même niveau de sécurité cryptographique** qu'un service Cloud Run si les 10 mesures suivantes sont appliquées strictement :

1. **Authentification des requêtes (Firebase Auth) :** le frontend récupère le jeton frais `const idToken = await auth.currentUser.getIdToken()` et l'envoie dans `Authorization: Bearer <idToken>` sur HTTPS/TLS 1.3 uniquement.
2. **Vérification serveur des ID Tokens :** middleware Express/Fastify appelant `await adminAuth.verifyIdToken(token, true)` (vérifie signature RS256 Google, expiration `exp`, audience `aud == gen-lang-client-0039475473`, émetteur `iss`, et révocation). L'identité (`uid`) est extraite **exclusivement** du jeton vérifié, jamais du corps JSON envoyé par le client.
3. **Connexion sécurisée à Firestore via Firebase Admin SDK :**
   - Initialisation sur la base nommée exacte : `const db = getFirestore(app, 'ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f')`.
   - Compte de service dédié à moindre privilège (`roles/datastore.user` + `roles/firebaseauth.viewer`, jamais `Owner`/`Editor`).
4. **Protection des secrets :** la clé JSON du compte de service est encodée en Base64 (ou injectée en variables individuelles `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`) **uniquement** dans le coffre de variables d'environnement chiffrées de l'hébergeur (Railway/Render/Cloudflare). Elle n'est **jamais** committée dans GitHub, **jamais** préfixée `VITE_`, et **jamais** exposée dans le bundle frontend. Rotation recommandée tous les 90 jours.
5. **Verrouillage direct côté client :** `firestore.rules` interdit déjà `xp`, `rank`, `tacoCoins`, `title`, `clan` et `world_events` en écriture client ; les nouvelles collections (`economic_ledger`, `player_inventories`, `player_quests`, `duel_matches`, `idempotency_keys`) auront `allow write: if false;` (seul le SDK Admin serveur peut y écrire).
6. **Prévention des doubles récompenses (Idempotence) :** toute mutation économique exige un en-tête `X-Idempotency-Key` (UUID v4 généré par action). Le serveur vérifie et crée atomiquement `idempotency_keys/{uid}_{key}` **à l'intérieur de la même transaction Firestore** que la récompense ; si la clé existe déjà, il renvoie le résultat mémorisé sans re-créditer.
7. **Atomicité des transactions :** chaque opération économique utilise `await db.runTransaction(async (tx) => { ... })` : lecture du profil + vérification idempotence + vérification solde/prérequis + mise à jour `player_profiles` + création `economic_ledger` + création `idempotency_keys` réussissent ensemble ou échouent ensemble.
8. **Journal comptable immuable (`economic_ledger`) :** chaque mouvement de TacoCoins ou XP crée un document append-only contenant `{ txId, userId, type, xpDelta, coinsDelta, balanceBefore, balanceAfter, rankBefore, rankAfter, reason, referenceId, createdAt }`. Aucune mise à jour ni suppression autorisée.
9. **Protection contre le rejeu (Anti-replay) & abus :**
   - En-tête `X-Request-Timestamp` (rejet si écart `> 30 s` avec l'horloge serveur) + nonce/idempotencyKey unique + TTL automatique sur `idempotency_keys` (7 jours).
   - Rate-limiting serveur par `uid` et par IP (ex. `express-rate-limit` + fenêtre glissante en mémoire / Redis léger) + CORS strict verrouillé sur les origines officielles de World Taco.
10. **Gestion des erreurs, retries & sauvegardes :**
    - Erreurs métier structurées (`400`, `401`, `403`, `409 Conflict`, `429 Too Many Requests`) sans fuite de stack trace.
    - En cas d'échec réseau ou de contention Firestore (`ABORTED`), le client peut réessayer en toute sécurité grâce à la même `X-Idempotency-Key`.
    - **Sauvegarde/restauration :** export JSON planifié (cron quotidien gratuit via GitHub Actions ou script serveur avec `profileMigration.ts`) chiffré et stocké hors production, permettant une restauration document par document.

### 3.3 Analyse critique des limites des hébergeurs gratuits pour un jeu multijoueur
- **Mise en veille (Render 15 min / Railway 5–10 min) :**
  - *Impact réel pour World Taco :* **FAIBLE en phases 1 à 5**, car la carte isométrique, la présence (`player_presence`), le chat public (`public_messages`) et la messagerie privée (`private_conversations`) s'appuient déjà directement sur **Cloud Firestore (`onSnapshot`)** qui ne dort jamais ! Le backend externe n'est sollicité que pour les actions ponctuelles d'autorité (valider une quête, acheter un objet, terminer un duel).
  - *Attention :* sur **Render Free**, un réveil de 50–60 s est pénalisant lors du premier clic sur une quête après 15 min sans aucun joueur connecté. Sur **Railway Free**, le réveil ne prend que quelques secondes. Dès que le jeu passe en **lancement public (1 000 joueurs)** ou active des **duels temps réel WebSocket**, un service **Always-On sans mise en veille** (Railway Hobby 5 USD/mois, Render Starter 7 USD/mois ou Cloudflare Workers + Durable Objects) devient indispensable.

---

## 4. Comparaison économique & simulations (USD et FCFA)

*Taux de change de référence (14 décembre 2026) : **1 USD = 608,50 FCFA (XOF)**. Toutes les valeurs ci-dessous sont des **estimations** basées sur des hypothèses explicites, jamais des factures garanties.*

### 4.1 Hypothèses de trafic retenues
Par joueur actif quotidien (DAU), sur une session moyenne de 20 minutes/jour :
- **Requêtes API backend (autorité : quêtes, XP, achats, inventaire, duels) :** ~30 requêtes/jour/DAU (~2 Ko/requête, ~120 ms CPU/requête en Node.js).
- **Opérations Firestore (client + backend combinés, optimisées avec `limit` et cache 60 s) :** ~180 lectures/jour/DAU et ~45 écritures/jour/DAU. *(Les déplacements sur la carte sont déjà débouncés et la présence est mise en cache 60 s).*
- **Ratio DAU / MAU (joueurs actifs mensuels) :** 30 % actifs chaque jour (ex. 1 000 joueurs actifs/mois ≈ 300 DAU ; 10 000 actifs/mois ≈ 3 000 DAU).

### 4.2 Simulations par niveau de croissance

#### Niveau 1 — Prototype (50 à 100 joueurs actifs/mois ≈ 25 DAU)
- **Volume mensuel estimé :** ~22 500 requêtes API/mois | ~4 500 lectures Firestore/jour & ~1 125 écritures/jour (très largement sous le plafond gratuit Spark de 50k lectures / 20k–40k écritures/jour) | ~0,75 h CPU cumulée/mois | ~0,15 Go trafic API/mois.
- **Coûts mensuels estimés :**
  - **Solution B — Spark + Railway Free ou Render Free :** **0,00 USD / 0 FCFA** *(0 € Firestore Spark + 0 € hébergement, aucune carte bancaire).*
  - **Solution B — Spark + Cloudflare Workers Free :** **0,00 USD / 0 FCFA** *(surcoût d'ingénierie uniquement).*
  - **Solution A — Blaze + Cloud Run / Cloud Functions :** **0,00 à 0,50 USD / 0 à ~305 FCFA** *(sous quotas gratuits, mais carte bancaire classique obligatoire + risque léger Artifact Registry si > 500 Mo d'images non purgées).*

#### Niveau 2 — Lancement public (~1 000 joueurs actifs/mois ≈ 300 DAU)
- **Volume mensuel estimé :** ~270 000 requêtes API/mois | ~54 000 lectures Firestore/jour & ~13 500 écritures/jour (**légèrement au-dessus du plafond quotidien Spark de 50 000 lectures/jour** → nécessite soit d'optimiser les lectures client de 15 %, soit de passer Firestore sur Blaze à ce stade) | ~9 h CPU cumulée/mois (ou 730 h si Always-On) | ~1,8 Go trafic API/mois.
- **Coûts mensuels estimés :**
  - **Solution B — Spark (optimisé <50k reads/j) + Railway Hobby (Always-On) :** **5,00 USD / ~3 043 FCFA** *(inclut $5 de crédit, zéro veille).*
  - **Solution B — Spark (optimisé) + Render Starter (Always-On) :** **7,00 USD / ~4 260 FCFA** *(zéro veille, 512 Mo RAM).*
  - **Solution B — Spark (optimisé) + Cloudflare Workers Paid :** **5,00 USD / ~3 043 FCFA** *(10M requêtes, WebSockets Durable Objects inclus, 0 frais egress).*
  - **Solution A — Blaze + Cloud Run (API HTTP seule, sans WebSockets longs) :** **~1,50 à 5,00 USD / ~913 à 3 043 FCFA** *(excédent Firestore léger + Artifact Registry ; attention : si WebSockets permanents sur Cloud Run Tier 2 `europe-west2`, peut grimper à **15–30 USD / ~9 128 à 18 255 FCFA**).*

#### Niveau 3 — Croissance (~10 000 joueurs actifs/mois ≈ 3 000 DAU)
- **Volume mensuel estimé :** ~2 700 000 requêtes API/mois | ~540 000 lectures Firestore/jour (~16,2 M/mois) & ~135 000 écritures/jour (~4,05 M/mois) → **Firestore Spark est techniquement saturé ; le passage de la base Firestore au plan Blaze (ou une base complémentaire PostgreSQL/Redis) devient obligatoire** | ~90 h CPU actives/mois (instance dédiée Always-On 1–2 vCPU) | ~18 Go trafic API/mois.
- **Coûts mensuels estimés (Firestore Blaze inclus, estimation ~15 à 30 USD/mois pour 16M lectures / 4M écritures selon taille moyenne des docs en `europe-west2` — *à confirmer via Google Cloud Pricing Calculator*) :**
  - **Solution B évoluée — Firestore Blaze + Railway (Hobby/Pro) :** **~25 à 50 USD / ~15 213 à 30 425 FCFA**.
  - **Solution B évoluée — Firestore Blaze + Render Starter/Standard :** **~25 à 55 USD / ~15 213 à 33 468 FCFA**.
  - **Solution B évoluée — Firestore Blaze + Cloudflare Workers Paid (+ Durable Objects) :** **~22 à 45 USD / ~13 387 à 27 383 FCFA** *(egress gratuit)*.
  - **Solution A — Firestore Blaze + Cloud Run (`europe-west2`) :** **~25 à 65 USD / ~15 213 à 39 553 FCFA** *(voire > 80 USD / ~48 680 FCFA si de nombreux WebSockets restent ouverts en continu).*

### 4.3 Tableau comparatif final des 6 architectures

| Critère | A1. Blaze + Cloud Functions 2e gén. | A2. Blaze + Cloud Run | B1. Spark + Cloudflare Workers | B2. Spark + Render | B3. Spark + Railway | B4. Spark + Fly.io |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Coût minimal réel (prototype)** | 0 USD (+ risque Artifact Reg.) | 0 USD (+ risque Artifact Reg.) | **0 USD (0 FCFA)** | **0 USD (0 FCFA)** | **0 USD (0 FCFA)** | ~0–5 USD (après 7j) |
| **Rester gratuitement au démarrage** | Oui (si quotas non dépassés) | Oui (si sans WS longs) | **Oui (permanent)** | **Oui (750 h/mois)** | **Oui (Free après 30j)** | Non (essai 7j sans carte) |
| **Carte bancaire requise au début** | **Oui (stricte, pas de prépayée)** | **Oui (stricte, pas de prépayée)** | **Non** | **Non** | **Non** | **Oui** |
| **Compatibilité `firebase-admin` natif** | **Totale** | **Totale** | **Non** (REST API + Web Crypto) | **Totale (Node.js)** | **Totale (Node.js)** | **Totale (Docker)** |
| **Compatibilité WebSocket** | **Non** (HTTP court uniquement) | Oui (coûteux si longs, max 60m) | **Excellente** (Durable Objects) | Oui (dort après 15m inactif) | Oui (dort 5-10m en Free, Always-On à 5 $) | **Excellente** |
| **Adaptation au multijoueur** | Faible (sans WS) | Bonne (coût WS à surveiller) | **Excellente** (après dev REST) | Moyenne en Free / Bonne à 7 $ | Bonne en Free / **Très bonne à 5 $** | Très bonne (payant) |
| **Fiabilité** | Très élevée | Très élevée | Très élevée (Edge mondial) | Moyenne en Free (réveil 60s) / Élevée à 7 $ | Élevée (réveil rapide) / Très élevée à 5 $ | Très élevée |
| **Complexité technique** | Faible | Moyenne | **Élevée** (pas de SDK Admin natif) | **Faible** (GitHub → Express) | **Faible** (GitHub → Express) | Moyenne (CLI `flyctl`) |
| **Évolutivité** | Moyenne | **Très élevée** | **Très élevée** | Élevée | Élevée | Très élevée |
| **Risque de facturation imprévue** | **Élevé** (pas de coupe-circuit dur) | **Élevé** (WS + Tier 2) | **Nul en Free** | **Nul sans carte** | **Nul sans carte** | Moyen (pay-as-you-go) |
| **Verdict** | **Éliminée** (pas de WS + carte Blaze) | **Reportée** (Phase croissance) | **Option future WS** (trop complexe pour démarrer) | **Retenue (secours 0 $)** | **Retenue (1er choix 0 $ → 5 $)** | **Éliminée** (carte requise) |

*(Note : **Koyeb** est également **éliminé** en raison de sa pré-autorisation obligatoire de 29 USD dès l'inscription).*

---

## 5. Compatibilité avec les moyens de paiement au Mali

C'est un facteur **décisif** souvent ignoré dans les études théoriques :

| Moyen de paiement au Mali | Google Cloud Billing (Blaze) | Railway / Render (Free) | Railway Hobby (5 $) / Render Starter (7 $) | Cloudflare (Free / Paid 5 $) | Fly.io / Koyeb |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Aucun moyen de paiement** | ❌ Impossible | ✅ **Accepté (0 FCFA)** | ❌ Carte requise | ✅ **Accepté (Free)** | ❌ Refusé (ou 7j max) |
| **Mobile Money (Orange Money / Moov / Wave)** | ❌ Non supporté | ✅ Non requis | ❌ Direct non supporté | ❌ Direct non supporté | ❌ Non supporté |
| **Carte Visa/MC prépayée ou virtuelle (VCC, Djamo, UBA prépayée)** | ❌ **Refusée officiellement** (risque suspension) | ✅ Non requis | ⚠️ Variable selon émetteur Stripe (souvent acceptée si 3DS/USD actif) | ⚠️ Variable selon émetteur | ❌ Souvent refusée (Koyeb bloque 29 $) |
| **Carte bancaire Visa/MC classique internationale (BDM, BMS, Ecobank, BOA, Orabank, Coris)** | ✅ **Acceptée** (paiement international activé) | ✅ Non requis | ✅ **Acceptée** | ✅ **Acceptée** | ✅ Acceptée |

**Impact direct :** Exiger Google Cloud Billing dès aujourd'hui crée un blocage administratif/bancaire inutile et expose le développeur à un risque de facturation imprévue. Démarrer avec **Firebase Spark + Railway Free (ou Render Free)** supprime totalement cette barrière (`0 FCFA`, aucune carte requise) tout en laissant la liberté d'activer un abonnement plafonné à **5 USD/mois (~3 043 FCFA/mois)** lors du lancement public.

---

## 6. Architecture recommandée

### Choix retenu : **SOLUTION B — Firebase Spark + Backend Externe Node.js/TypeScript portable (Railway Free → Hobby 5 $/mois, alternative immédiate Render Free)**

#### Pourquoi cette architecture est supérieure aujourd'hui
1. **Zéro dépense initiale, zéro carte bancaire, zéro risque de facture surprise** : Firestore Spark impose un plafond quotidien dur ; Railway/Render Free ne facturent rien sans carte enregistrée.
2. **Partage natif TypeScript + `firebase-admin`** : le backend Node.js/TypeScript (Express ou Fastify) utilise directement le SDK officiel `firebase-admin` et partage exactement les types et constantes existants (`UserProfile`, `CivicRank`, `RANK_THRESHOLDS`, `progressionBackendContract.ts`, `VALID_DISTRICT_IDS`).
3. **Préservation totale de l'existant** :
   - Aucune modification nécessaire sur `firestore.rules` pour les phases 1 à 3 (les champs `xp`, `rank`, `tacoCoins`, `title`, `clan` y sont **déjà** protégés contre toute écriture client !).
   - Aucune migration de base de données : `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` reste la source de vérité unique.
   - La présence (`player_presence`), le chat public (`public_messages`) et la messagerie privée (`private_conversations`) restent en temps réel sur Firestore `onSnapshot` (aucune latence de réveil de serveur sur le social).
4. **Portabilité totale (anti-lock-in)** : un serveur Node.js/Express conteneurisable (`Dockerfile` standard) déployé sur Railway ou Render aujourd'hui pourra être migré en 15 minutes vers **Cloud Run (`europe-west2`)** ou un VPS européen à 10 000 joueurs **sans réécrire la logique métier**.

#### Éléments existants à préserver impérativement
- `firebase-applet-config.json`, `.firebaserc`, `firebase.json` (identifiants projet et base nommée).
- `firestore.rules` déployées en production (seuls des ajouts futurs en lecture seule client pour `economic_ledger`, `player_inventories`, `player_quests`, `duel_matches` seront nécessaires à partir des phases 3–6, jamais d'assouplissement).
- `src/services/firebase.ts`, `src/services/presenceService.ts`, `src/services/chatService.ts`, `src/services/privateMessageService.ts`, `src/security/securityHelpers.ts`, `src/security/profileMigration.ts`.

---

## 7. Schéma d'architecture textuel

```text
+-------------------------------------------------------------------------+
|                  CLIENT PWA WORLD TACO (React + Vite)                   |
|  - Carte isométrique 14x14, Avatars SVG, Chat Public, Messages Privés   |
|  - Appelle Firestore directement UNIQUEMENT pour les flux autorisés     |
|  - Appelle l'API Backend avec Authorization: Bearer <Firebase ID Token> |
+-----------------------+---------------------------------+---------------+
                        |                                 |
        (1) Login Google|  (2) Flux temps réel sécurisés  | (3) Actions d'autorité
            & ID Token  |      (onSnapshot + Rules)       |     HTTPS + Bearer JWT
                        v                                 |     + X-Idempotency-Key
           +------------+------------+                    |     + X-Request-Timestamp
           |   FIREBASE AUTH         |                    v
           | (Google Sign-In / JWT)  |     +--------------+--------------------------+
           +------------+------------+     |  BACKEND EXTERNE NODE.JS / TYPESCRIPT   |
                        |                  |  (Railway Free -> Hobby 5$ / Render)    |
                        |                  |                                         |
                        |                  |  [Middleware Sécurité]                  |
                        |                  |   - verifyIdToken(jwt, checkRevoked)    |
                        |                  |   - Anti-replay (timestamp <= 30s)      |
                        |                  |   - Rate-limiter serveur (uid + IP)     |
                        |                  |   - Validation schéma (Zod)             |
                        |                  |                                         |
                        |                  |  [Moteurs d'Autorité]                   |
                        |                  |   - Progression (XP & Rangs E->S)       |
                        |                  |   - Économie (TacoCoins + Ledger)       |
                        |                  |   - Inventaire, Quêtes, Duels, Admin    |
                        |                  +-------------------+---------------------+
                        |                                      |
                        |                  (4) Firebase Admin SDK (Service Account
                        |                      en secret chiffré, transactions atomiques)
                        v                                      v
+-------------------------------------------------------------------------+
|   CLOUD FIRESTORE — Projet gen-lang-client-0039475473 (europe-west2)    |
|   Base : ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f       |
|   Plan : Spark (0 $, quota dur) -> Blaze uniquement à >1 000 joueurs    |
|                                                                         |
|  [Collections protégées par firestore.rules]                            |
|   - player_profiles       (client: bio/avatar/pos | serveur: xp/rank/TC)|
|   - player_presence       (client: owner + matchesOfficialProfile)      |
|   - public_messages       (client: create only + matchesOfficialProfile)|
|   - private_conversations (client: 2 participants stricts)              |
|   - world_events          (client: read only | serveur: write)          |
|  [Futures collections 100% serveur en écriture (allow write: if false)] |
|   - economic_ledger       (journal comptable immuable)                  |
|   - player_inventories    (objets possédés / équipés)                   |
|   - player_quests         (états & preuves de quêtes)                   |
|   - duel_matches          (historique & arbitrage des duels)            |
|   - idempotency_keys      (anti double-récompense, TTL 7j)              |
+-------------------------------------------------------------------------+
```

---

## 8. Plan de construction progressif (8 phases)

*Aucun développement ne démarre sans autorisation explicite.*

### Phase 1 — Identité et authentification serveur
- **Backend à créer :** squelette `server/` (Node.js 20, TypeScript, Express/Fastify, Zod), `firebaseAdmin.ts` ciblant la base nommée, middleware `requireAuth` (`verifyIdToken`), `antiReplayMiddleware`, `rateLimiter`, route `GET /api/v1/health` et `GET /api/v1/me`.
- **Frontend à adapter :** créer `src/services/apiClient.ts` (injection automatique du `Bearer` ID token + `X-Request-Timestamp` + `X-Idempotency-Key`, URL configurée par `VITE_API_BASE_URL`).
- **Collections Firestore :** `player_profiles` (lecture serveur de vérification).
- **Tests indispensables :** rejet `401` sans jeton / jeton expiré / jeton falsifié ; acceptation `200` avec jeton valide ; rejet `400` sur timestamp expiré (> 30 s) ; rejet `429` sur rafale.

### Phase 2 — Progression et système XP / Rangs (E, D, C, B, A, S)
- **Backend à créer :** `progressionService.ts` (table officielle des seuils `E→S`, calcul déterministe du nouveau rang, transaction atomique sur `player_profiles`, journalisation), endpoint interne/protégé branché sur `progressionBackendContract.ts`.
- **Frontend à adapter :** remplacer `unimplementedProgressionGateway` dans `src/services/progressionBackendContract.ts` par l'appel réel vers `apiClient.ts` ; rafraîchir le profil dans `AuthContext.tsx` après réponse serveur.
- **Collections Firestore :** `player_profiles`, `idempotency_keys`, `economic_ledger`.
- **Tests indispensables :** tests unitaires de tous les passages de rang (`E→D→C→B→A→S`), impossibilité de rétrogradation involontaire ou de saut falsifié, idempotence (même clé envoyée 2 fois = 1 seul crédit d'XP).

### Phase 3 — Économie TacoCoins et transactions comptables
- **Backend à créer :** `economyService.ts` (transactions atomiques `debit`/`credit`, contrôle strict `tacoCoins >= cost`, écriture simultanée dans `economic_ledger`), routes `GET /api/v1/economy/ledger` et `POST /api/v1/economy/purchase`.
- **Frontend à adapter :** connecter les boutiques du Quartier Commercial et afficher l'historique réel dans `LifeHistoryView.tsx` (au lieu des données statiques).
- **Collections Firestore :** `player_profiles`, `economic_ledger` (ajout futur dans `firestore.rules` : `allow read: if uid == resource.data.userId; allow write: if false;`), `idempotency_keys`.
- **Tests indispensables :** solde insuffisant rejeté atomiquement (`409`), double clic simultané (concurrence) ne débite qu'une seule fois, concordance exacte `balanceBefore + delta == balanceAfter`.

### Phase 4 — Inventaire et objets
- **Backend à créer :** `catalog.ts` (catalogue serveur faisant autorité sur les prix, raretés et stats — le client n'envoie que `itemId`, jamais le prix !), `inventoryService.ts`, routes `GET /api/v1/inventory`, `POST /api/v1/inventory/equip`.
- **Frontend à adapter :** connecter `HomeArsenalView.tsx` (remplacer le tableau local `arsenalItems` par l'inventaire réel Firestore/API).
- **Collections Firestore :** `player_inventories/{userId}/items/{itemId}` (`allow read: if owner; allow write: if false;`).
- **Tests indispensables :** impossible d'équiper un objet non possédé (`403`), prix falsifié dans le payload ignoré au profit du catalogue serveur.

### Phase 5 — Quêtes et récompenses
- **Backend à créer :** `questCatalog.ts` (définitions officielles), `questService.ts`, routes `POST /api/v1/quests/start`, `POST /api/v1/quests/progress`, `POST /api/v1/quests/claim` (vérification de l'état, de la durée minimale et du quartier avant attribution atomique XP + TacoCoins + objet).
- **Frontend à adapter :** connecter les actions des bâtiments du Quartier des Missions dans `BuildingDetailModal.tsx` et `IsometricWorldMap.tsx`.
- **Collections Firestore :** `player_quests/{userId}/active/{questId}`, `player_profiles`, `economic_ledger`, `idempotency_keys`.
- **Tests indispensables :** impossible de réclamer une quête non démarrée, déjà réclamée ou complétée trop vite ; récompense strictement issue du catalogue serveur.

### Phase 6 — Duels et validation des résultats
- **Backend à créer :** `duelService.ts` (création de défi entre 2 joueurs valides, moteur de résolution serveur déterministe basé sur le rang + l'arsenal officiel en base, attribution atomique des récompenses et classement), routes `POST /api/v1/duels/challenge`, `POST /api/v1/duels/:id/action`.
- **Frontend à adapter :** connecter l'Arène du Quartier de Combat pour envoyer uniquement les coups choisis et afficher la résolution retournée par le serveur.
- **Collections Firestore :** `duel_matches/{matchId}`, `player_profiles`, `economic_ledger`.
- **Tests indispensables :** impossible de déclarer une victoire fictive sans match actif ; impossible de jouer le tour de l'adversaire ; pas de double récompense en fin de duel.

### Phase 7 — Synchronisation multijoueur avancée
- **Backend à créer :** validation de cohérence des déplacements critiques (contrôle distance/vitesse sur grille `14×14`), préparation du module WebSocket (Socket.io ou `ws`) sur Railway Hobby / Render Starter ou Cloudflare Durable Objects pour les événements synchrones à faible latence.
- **Frontend à adapter :** conserver `presenceService.ts` sur Firestore pour la présence légère et ajouter un connecteur WebSocket optionnel pour les instances de combat/événements.
- **Collections Firestore :** `player_presence`, `world_events`.
- **Tests indispensables :** rejet des téléportations non autorisées (hors transit officiel), reconnexion propre sans fuite mémoire.

### Phase 8 — Chat, messagerie et administration
- **Backend à créer :** relais anti-spam serveur et modération (mute/ban temporaire via *Custom Claims* + collection `moderation_sanctions`), routes `POST /api/v1/admin/world-events`, `POST /api/v1/admin/moderate`, `GET /api/v1/admin/audit-logs`.
- **Frontend à adapter :** gestion propre des comptes suspendus dans `AuthContext.tsx`, affichage des `world_events` publiés par l'administration.
- **Collections Firestore :** `public_messages`, `private_conversations`, `world_events`, `moderation_sanctions`, `admin_audit_logs`.
- **Tests indispensables :** rejet `403` de toute route `/admin/*` pour un joueur standard (même avec champs falsifiés) ; journalisation systématique de chaque action admin.

---

## 9. Risques et limites identifiés

1. **Point bloquant prioritaire à vérifier dans la Console Firebase (Starter Tier vs Spark standard) :**
   - *Point non vérifiable depuis l'environnement actuel :* si `gen-lang-client-0039475473` est un projet Google-hosted (*AI Studio Starter Tier*), l'onglet **Paramètres du projet → Comptes de service** peut empêcher de générer une clé privée Admin SDK tant que le projet n'est pas « sorti » du Starter Tier.
   - *Parade immédiate si bloqué :* créer un projet Firebase **Spark personnel** (gratuit, sans carte bancaire) dans votre compte Google pour disposer librement du compte de service Admin SDK, ou vérifier l'accès au bouton « Générer une nouvelle clé privée » sur `gen-lang-client-0039475473`.
2. **Plafond quotidien Firestore Spark (50 000 lectures / 20 000–40 000 écritures par jour) :**
   - Suffisant jusqu'à ~300–800 joueurs actifs/mois bien optimisés, mais **sera atteint vers ~1 000 joueurs actifs/mois** (d'où la nécessité de prévoir le passage ultérieur de Firestore sur Blaze lorsque le jeu générera du trafic réel).
3. **Mise en veille sur les offres gratuites (Render / Railway Free) :**
   - Latence au premier appel après inactivité (~quelques secondes sur Railway Free, ~50–60 s sur Render Free). Acceptable en prototype, à remplacer par Railway Hobby (5 $/mois) ou Render Starter (7 $/mois) pour un lancement public fluide.
4. **Latence réseau cross-cloud :**
   - Un backend hébergé en Europe (ex. Francfort / Amsterdam sur Railway/Render) interrogeant Firestore à Londres (`europe-west2`) ajoute ~10 à 25 ms par aller-retour — totalement négligeable pour des actions RPG (quêtes, boutique, progression).
5. **Sécurité de la clé de compte de service :**
   - Contrairement à Cloud Run (qui utilise *Application Default Credentials* sans fichier clé), un backend externe repose sur une clé privée de compte de service stockée dans les secrets de l'hébergeur. Elle impose une hygiène stricte (jamais dans Git, moindre privilège IAM, rotation périodique).

---

## 10. Décision finale argumentée

### Décision : **SOLUTION B RECOMMANDÉE**

**Architecture retenue :** **Firebase Spark (`gen-lang-client-0039475473` + Firestore `europe-west2` + `firestore.rules` existantes) + Backend externe Node.js/TypeScript (Express/Fastify + `firebase-admin`) hébergé sur Railway Free (puis Railway Hobby à 5 USD/mois ≈ 3 043 FCFA/mois au lancement), avec Render Free/Starter comme alternative directe.**

#### Justification factuelle
1. **Accessibilité immédiate depuis le Mali :** `0 USD / 0 FCFA` au démarrage et **aucune carte bancaire exigée** (évite le rejet strict des cartes prépayées/VCC par Google Cloud Billing).
2. **Sécurité économique absolue :** le backend externe fait pleinement autorité sur les XP, rangs, TacoCoins, inventaires, quêtes et duels grâce aux transactions atomiques `firebase-admin`, tandis que Firestore Spark garantit **0 risque de facturation imprévue** grâce à son plafond quotidien dur.
3. **Continuité technique sans refonte :** conserve intégralement la base Firestore existante, les 35/35 règles déployées en production, la présence temps réel et la messagerie privée, tout en partageant le langage TypeScript avec le frontend React.
4. **Trajectoire de croissance saine et maîtrisée :**
   - **Prototype (50–100 joueurs) :** **0 USD / 0 FCFA** (Spark + Railway Free).
   - **Lancement (~1 000 joueurs) :** **~5 USD / ~3 043 FCFA par mois** (Railway Hobby Always-On, zéro veille) sans changement d'architecture.
   - **Croissance (10 000+ joueurs) :** passage de la base Firestore au plan Blaze (et migration optionnelle du même conteneur Node.js vers Cloud Run ou ajout de Cloudflare Durable Objects pour les WebSockets massifs) uniquement lorsque le projet aura validé son audience et son modèle économique.

#### Vérification unique à effectuer avant toute autorisation de Phase 4 (construction)
Ouvrez `https://console.firebase.google.com/project/gen-lang-client-0039475473/settings/serviceaccounts/adminsdk` et vérifiez si le bouton **« Générer une nouvelle clé privée »** est actif sur ce projet.

---

### Sources officielles consultées (14 décembre 2026)
- Firebase Pricing (Spark & Blaze) : `https://firebase.google.com/pricing`
- Firebase Admin SDK Setup : `https://firebase.google.com/docs/admin/setup`
- Cloud Firestore Pricing & Free Tier : `https://firebase.google.com/docs/firestore/quotas` & `https://cloud.google.com/firestore/pricing`
- Google Cloud Billing — Payment Methods : `https://cloud.google.com/billing/docs/how-to/payment-methods`
- Google Cloud Run Pricing & WebSockets : `https://cloud.google.com/run/pricing` & `https://cloud.google.com/run/docs/triggering/websockets`
- Google Cloud Build & Artifact Registry Pricing : `https://cloud.google.com/build/pricing` & `https://cloud.google.com/artifact-registry/pricing`
- Cloudflare Workers & Durable Objects Pricing : `https://developers.cloudflare.com/workers/platform/pricing/` & `https://developers.cloudflare.com/durable-objects/platform/pricing/`
- Render Free Tier & Pricing : `https://render.com/docs/free` & `https://render.com/pricing`
- Railway Plans & App Sleeping : `https://docs.railway.com/reference/pricing/plans` & `https://docs.railway.com/reference/app-sleeping`
- Fly.io Pricing : `https://fly.io/docs/about/pricing/`
- Koyeb Pricing & Scale-to-Zero : `https://www.koyeb.com/pricing` & `https://www.koyeb.com/docs/run-and-scale/scale-to-zero`
- Taux de change USD/XOF (14 décembre 2026) : `https://www.xe.com/currencyconverter/convert/?Amount=1&From=USD&To=XOF`
