# Étude de Faisabilité Technique et Économique — Backend World Taco (N-TAKU)

**Date :** 14 décembre 2026  
**Projet :** World Taco (N-TAKU)  
**Projet Firebase :** `gen-lang-client-0039475473`  
**Base Firestore :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`  
**Région :** `europe-west2` (Londres / Europe de l'Ouest)  
**Offre Actuelle :** Firebase Spark (Gratuit)  
**Statut :** Étude pure (aucun code modifié, aucun déploiement, aucune activation de facturation).

---

## 1. Résumé exécutif

World Taco est un MMORPG manga isométrique persistant s'appuyant actuellement sur React, TypeScript, Tailwind CSS et Cloud Firestore, avec des règles de sécurité strictes (*zero-trust*) déployées en production. Cependant, dans l'architecture actuelle, la progression (XP), les rangs civiques (E à S), la monnaie virtuelle (TacoCoins) et les items sont gérés ou initialisés côté client. Bien que les règles Firestore interdisent aux clients de modifier directement les champs économiques sur les profils existants, **le client reste maître de l'initialisation des profils et ne dispose pas d'un moteur de jeu faisant autorité (Server-Authoritative Game Engine)** pour valider les quêtes, les duels, les transactions et la distribution d'XP.

Cette étude évalue quatre options architecturales pour concevoir un véritable backend sécurisé, en analysant leur faisabilité sur l'offre gratuite **Firebase Spark** face aux exigences de production, de coût et de sécurité.

**Conclusion clé :** Il est **impossible** de construire un backend d'exécution serveur sécurisé (nécessitant du code Node.js/Python exécuté hors des navigateurs) **sans quitter l'offre Firebase Spark**, car Cloud Functions (2nd Gen / Node.js) et Cloud Run exigent obligatoirement le passage au plan **Firebase Blaze** (facturation à l'usage avec paliers gratuits généreux). Néanmoins, le plan Blaze n'impose aucun abonnement mensuel fixe : tant que l'application reste sous les quotas gratuits mensuels de Google Cloud, le coût réel demeure de **0 € / mois**, tout en activant les services serveur indispensables.

---

## 2. État technique réel du projet

L'inspection du dépôt révèle l'existant suivant :
- **Frontend :** React 19, Vite, TypeScript, Tailwind CSS, Lucide React, Motion.
- **Base de données :** Cloud Firestore (base nommée `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`).
- **Authentification :** Firebase Auth (Google Sign-In via pop-up).
- **Sécurité Firestore (`firestore.rules`) :**
  - Fichier déployé en production et validé par 35/35 tests d'émulateur.
  - Interdit aux clients de modifier `rank`, `xp`, `tacoCoins`, `regionId`, `title`, `clan` sur les profils existants.
  - Valide la présence en temps réel par correspondance officielle (`matchesOfficialProfile`).
  - Cloisonne strictement les messages publics et la messagerie privée (2 participants uniques).
- **Contrat backend existant (`src/services/progressionBackendContract.ts`) :**
  - Définit les types et passerelles pour les futures mutations économiques sécurisées par Firebase Admin SDK.
- **Stockage :** Firebase Storage n'est pas utilisé (avatars SVG générés dynamiquement par le client).

---

## 3. Comparaison des quatre architectures

### A. Firebase uniquement (Client + Firestore + Rules)
- **Principe :** Pas de serveur Node.js/Python dédié. Tout passe par le SDK client Firestore et des transactions sécurisées par règles.
- **Avantages :** 100% compatible avec l'offre Spark gratuite. Zéro maintenance serveur.
- **Limites majeures :** Incapable d'exécuter une logique métier complexe ou de valider l'intégrité d'un résultat de jeu (duels, quêtes, génération d'objets, anti-triche de déplacement). Un client malveillant pourrait intercepter ou simuler des appels d'écriture si les règles ne valident pas l'état complet du monde (ce que Firestore ne peut pas faire seul pour des calculs d'XP ou de combats).

### B. Firebase + Cloud Functions (Node.js 20 / TypeScript)
- **Principe :** Fonctions serverless hébergées sur l'infrastructure Google Cloud, déclenchées par des requêtes HTTPS ou des déclencheurs Firestore.
- **Avantages :** Intégration native avec Firebase Auth et Firestore via `firebase-admin`. Scalabilité automatique.
- **Limites / Contraintes :** Exige le passage au plan **Blaze** (facturation à l'usage). Quotas généreux inclus chaque mois (2 millions d'appels gratuits, 400k Go-secondes). Idéal pour des points d'entrée RPC de quêtes et d'économie.

### C. Firebase + Cloud Run (Conteneur Docker Node.js / Express)
- **Principe :** Service conteneurisé persistant (scale-to-zero) hébergeant une API Express et se connectant à Firestore via le SDK Admin.
- **Avantages :** Contrôle total de l'environnement d'exécution. Permet d'héberger à la fois les routes HTTP de progression et les futurs serveurs **WebSockets temps réel** pour le multijoueur synchrone (requis par la vision hybride de World Taco).
- **Limites / Contraintes :** Exige le plan **Blaze**. Facturé à la milli-seconde d'exécution (avec 180 000 vCPU-secondes gratuites par mois).

### D. Backend externe minimal (VPS ou PaaS tiers type Render / Fly.io + Firebase)
- **Principe :** Serveur Node.js/FastAPI hébergé sur une plateforme externe (ex. Fly.io free tier ou Render), communiquant avec Firestore via la clé de compte de service Admin SDK.
- **Avantages :** Permet parfois de contourner la liaison Cloud Billing Google Cloud (selon les hébergeurs).
- **Inconvénients :** Latence accrue entre le serveur externe et la base Firestore située en `europe-west2`. Complexité de gestion des secrets et des certificats SSL. Risque de rupture de service sur les offres gratuites tierces (mise en veille des instances).

---

## 4. Analyse économique comparative

*(Hypothèses de calcul : région `europe-west2` / `eur3`, tarifs publics Google Cloud / Firebase consultés en décembre 2026. Les estimations reposent sur un usage standard de MMORPG textuel/isométrique léger).*

| Indicateur / Scénario | A. Firebase Pur (Spark) | B. Firebase + Cloud Functions (Blaze) | C. Firebase + Cloud Run (Blaze) | D. VPS / PaaS Externe + Firebase |
| :--- | :--- | :--- | :--- | :--- |
| **Coût initial** | 0 € | 0 € | 0 € | 0 € |
| **Coût mensuel minimal (Prototype < 50 j.)** | **0 €** | **0 €** (dans les quotas gratuits) | **0 €** (scale-to-zero) | **0 € à 5 €** |
| **Coût mensuel (1 000 joueurs actifs)** | **0 €** (risque de blocage logique) | **~0 € à 5 €** | **~0 € à 8 €** | **~5 € à 15 €** |
| **Coût mensuel (10 000 joueurs actifs)** | **Insoutenable** (triche endémique) | **~25 € à 70 €** | **~35 € à 90 €** | **~20 € à 50 €** |
| **Exigence carte bancaire / Facturation** | Non (Spark) | **Oui** (passage au plan Blaze requis) | **Oui** (compte de facturation GCP) | Oui (selon hébergeur) |
| **Quotas mensuels inclus (Blaze)** | 50k reads / 40k writes / jour | 2M appels + 400k vCPU-s | 180k vCPU-s + 2M requêtes | Variables |
| **Risques de dépassement budget** | Nuls (coupure au quota) | Faible (possibilité de définir des budgets d'alerte GCP) | Faible (budgets d'alerte GCP) | Moyen (surconsommation VPS) |
| **Disponibilité région `europe-west2`** | Oui (multi-région / Londres) | Oui (Cloud Functions gen 2 supporte `europe-west2`) | Oui (Cloud Run supporte `europe-west2`) | Dépend de l'hébergeur |
| **Dépendance fournisseur** | Élevée (Firebase) | Élevée (Google Cloud) | Modérée (Conteneur standard OCI) | Modérée |

---

## 5. Architecture recommandée

L'architecture optimale pour World Taco est **B+C (Firebase Auth + Firestore + Cloud Run avec passerelle Node.js/TypeScript et SDK Admin)** :
1. **Authentification** conservée sur Firebase Auth (JWT vérifié par le serveur).
2. **Base de données persistante** : Cloud Firestore (`ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`).
3. **Moteur d'exécution serveur** : Un service **Cloud Run** en `europe-west2` (Node.js 20 / Express) gérant les points d'entrée RPC protégés (`/api/v1/...`).
4. **Règles Firestore** maintenues pour sécuriser les lectures et les écritures directes autorisées (présence, chat public, messages privés), tandis que les modifications économiques (XP, TacoCoins, inventaire, quêtes) sont **interdites au client** et réservées exclusivement au backend Cloud Run via le SDK Admin.

---

## 6. Schéma logique des 11 modules backend

1. **Authentification & Identité :** Client envoie le JWT Firebase Auth dans l'en-tête `Authorization: Bearer <token>`. Le serveur vérifie le token (`admin.auth().verifyIdToken`).
2. **XP & Rangs (E à S) :** Calculés et appliqués uniquement par le serveur lors de la validation d'une quête ou d'un duel. Mise à jour atomique dans Firestore avec seuils de progression stricts.
3. **TacoCoins & Ledger :** Toute variation de monnaie passe par une transaction Firestore associée à un enregistrement immuable dans `economic_ledger/{txId}`.
4. **Inventaire & Objets :** Stockés dans la sous-collection `/player_inventories/{userId}/items/{itemId}`. Lecture client seule, écriture serveur exclusive.
5. **Quêtes & Récompenses :** Le client initie une quête (`POST /api/v1/quests/start`). Le serveur valide les conditions et attribue les récompenses (`POST /api/v1/quests/claim`) avec idempotence.
6. **Duels & Arène :** Le serveur simule ou arbitre les combats du Quartier de Combat pour éviter toute triche sur les dégâts ou les victoires.
7. **Anti-Triche & Validation :** Vérification de la vitesse de déplacement (coordonnées de grille `14×14`), des temps de recharge (*cooldowns*) et des distances isométriques.
8. **Présence Multijoueur :** Maintenue via la collection `player_presence` (validée par les règles et synchronisée par `onSnapshot`).
9. **Chat Public & Messages Privés :** Gérés en temps réel par Firestore sous la protection des règles strictes de participation et d'immutabilité.
10. **Administration & Modération :** Endpoint admin réservé aux utilisateurs disposant d'un *Custom Claim* `admin: true` vérifié par le serveur.

---

## 7. Flux de sécurité des opérations sensibles

Pour neutraliser toute tentative de triche par un client modifié :
- **Validation serveur :** Aucune action critique n'est acceptée sans vérification serveur des prérequis (ex: posséder l'énergie, être dans le bon quartier, respecter les délais).
- **Transactions atomiques (`runTransaction`) :** Garantissent qu'un débit de TacoCoins et un crédit d'objet réussissent ensemble ou échouent totalement.
- **Idempotence :** Chaque requête critique exige un `idempotencyKey` unique pour empêcher le double crédit en cas de double clic ou de rejeu réseau.
- **Historique immuable :** Le registre `economic_ledger` conserve une trace indélébile de chaque mouvement financier.
- **Protection anti-rejeu :** Horodatage strict des requêtes accepté dans une fenêtre de tolérance de 30 secondes.

---

## 8. Plan de migration progressive

- **Étape 1 :** Passage du projet Firebase au plan **Blaze** (nécessaire pour Cloud Run / Cloud Functions, facturation à l'usage, 0 € tant que les quotas gratuits ne sont pas dépassés).
- **Étape 2 :** Initialisation du service Cloud Run Node.js avec Firebase Admin SDK configuré pour la base nommée `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`.
- **Étape 3 :** Implémentation progressive des routes API critiques (quêtes, XP, TacoCoins) tout en maintenant les règles Firestore en place.
- **Étape 4 :** Migration du client pour appeler les API sécurisées du backend au lieu des écritures directes (lorsque l'écriture directe était tolérée).

---

## 9. Risques techniques et économiques

- **Risque de facturation imprévue :** Nécessité absolue de configurer des budgets d'alerte Google Cloud (ex. alerte dès 5 € consommés).
- **Latence réseau :** Hébergement de Cloud Run en `europe-west2` aligné sur la base Firestore européenne pour minimiser la latence (< 30 ms).
- **Verrouillage fournisseur (*Vendor Lock-in*) :** Forte dépendance à l'écosystème Google Cloud / Firebase. Atténuée par l'utilisation de conteneurs standards OCI (Cloud Run).

---

## 10. Décisions à prendre avant le développement

1. **Validation du passage au plan Blaze :** Confirmer l'acceptation d'associer un compte de facturation Google Cloud (sans frais fixes, protection par alertes de budget).
2. **Choix du runtime serveur :** Valider l'utilisation de Node.js / TypeScript sur Cloud Run pour partager les types de données (`UserProfile`, `AvatarConfig`, etc.) avec le frontend React.
3. **Périmètre initial des API :** Définir si la première brique serveur doit couvrir l'économie (TacoCoins) ou la progression (XP).

---

## 11. Recommandation finale

- **Architecture retenue :** Firebase Auth + Firestore + **Cloud Run (Node.js / Express)** en région `europe-west2`.
- **Raisons :** Permet de centraliser la logique métier et la sécurité économique tout en offrant l'extensibilité nécessaire pour les futurs WebSockets multijoueurs.
- **Coût prévisible :** **0 € / mois** au stade prototype et lancement initial (grâce aux quotas généreux du plan Blaze).
- **Réponse à la question critique :** *Le backend complet peut-il être construit sans quitter l'offre Firebase Spark ?* **Non.** L'offre Spark ne permet l'exécution d'aucune logique serveur arbitraire (Cloud Functions ou Cloud Run). Le passage au plan **Blaze** (facturation à l'usage, 0 € de frais fixes) est impératif, mais garantit un coût nul tant que l'application reste dans les limites des quotas gratuits Google Cloud.
