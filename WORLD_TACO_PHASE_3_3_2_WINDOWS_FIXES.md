# WORLD TACO (N-TAKU) — PHASE 3.3.2
# Rapport des Correctifs de Compatibilité Windows 10

**Date :** 14 décembre 2026  
**Environnement d'exécution des vérifications :** Linux container, Node.js `v22.23.5`, npm `10.9.9`  
**Projet Firebase cible :** `gen-lang-client-0039475473`  
**Base Firestore nommée :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (région `europe-west2`)  
**Périmètre :** Correctifs strictement limités à la compatibilité Windows 10 et à la configuration locale dans `/backend` — aucune règle Firestore modifiée, aucune donnée de production touchée, aucun changement frontend, aucun déverrouillage XP/TacoCoins, aucune connexion réelle Firestore, aucun déploiement Railway.

---

## 1. Fichiers modifiés (5 fichiers, uniquement dans `/backend`)

| Fichier | Nature des modifications |
| :--- | :--- |
| `backend/package.json` | Remplacement de `rm -rf dist` par Node.js natif `fs.rmSync('dist', { recursive: true, force: true })` dans `clean` ; remplacement des jokers `*.test.ts` par les chemins explicites de fichiers dans `test:unit` et `test:integration`. |
| `backend/src/config/env.ts` | Ajout de `resolveBackendEnvPath()` et `loadBackendEnv()` (chargement explicite de `backend/.env` indépendant de `process.cwd()` via `import.meta.url`) ; renforcement de `normalizePrivateKey()` pour nettoyer `\uFEFF` (UTF-8 BOM), `\\r\\n`, `\\n`, `\\r`, `\r\n` et `\r` sans altérer les octets PEM de la clé. |
| `backend/src/server.ts` | Remplacement de `import 'dotenv/config'` (dépendant du répertoire courant) par l'appel explicite `loadBackendEnv()` avant `loadConfig(process.env)`. |
| `backend/README.md` | Remplacement des exemples Linux `cp` et `curl -s -H` par des commandes natives PowerShell Windows 10 (`Set-Location`, `Copy-Item`, `Invoke-RestMethod`, `Invoke-WebRequest`, saisie masquée `-AsSecureString`). |
| `backend/tests/unit/configAndFirebase.test.ts` | Ajout des tests unitaires vérifiant la préservation exacte octet par octet de `normalizePrivateKey()` (LF, CRLF, `\n`/`\r\n` échappés, guillemets, BOM) ainsi que la résolution et le chargement d'un fichier `.env` au format CRLF via `resolveBackendEnvPath()` et `loadBackendEnv()`. |

---

## 2. Vérification des contraintes de protection

| Protection exigée | Vérification | Statut |
| :--- | :--- | :---: |
| `firestore.rules` inchangé | SHA-256 `d266d0218a6c32314099eb0de7ed3b6a8fd001be4a1b8fbb67c6d41ed241c069` | **Respecté** |
| `firebase-applet-config.json`, `firebase.json`, `.firebaserc`, `package.json` racine inchangés | Empreintes SHA-256 identiques à l'état initial | **Respecté** |
| Frontend non modifié | Aucun fichier sous `src/` modifié ; `npm run test:unit` racine (21/21) et build frontend passent | **Respecté** |
| Opérations XP et TacoCoins toujours verrouillées | `enableProgressionMutations: false` et `enableEconomyMutations: false` conservés dans `server.ts` et confirmés `501` en intégration | **Respecté** |
| Base Firestore `(default)` toujours interdite | Refusée dans `env.ts` et `firebase.ts`, vérifié par 2 tests unitaires dédiés | **Respecté** |
| Secrets exclus de Git et absents du dépôt | `/.gitignore` et `/backend/.gitignore` inchangés ; seuls `.env.example` et `backend/.env.example` présents | **Respecté** |
| Aucune nouvelle dépendance ajoutée | Aucune modification des sections `dependencies` / `devDependencies` | **Respecté** |

---

## 3. Commandes exécutées et résultats réels

| Commande exécutée | Résultat | Détails |
| :--- | :---: | :--- |
| `npm --prefix backend run clean` | **PASS** | Supprime `backend/dist` via `node:fs` natif sans binaire Unix `rm`. |
| `npm --prefix backend run typecheck` | **PASS** | `tsc --noEmit -p tsconfig.json` — 0 erreur. |
| `npm --prefix backend run lint` | **PASS** | `eslint src tests` — 0 erreur, 0 warning. |
| `npm --prefix backend run build` | **PASS** | `tsc -p tsconfig.json` — compilation ESM propre vers `backend/dist/`. |
| `npm --prefix backend run test:unit` | **PASS** | **13 / 13 tests réussis** (dont CRLF/LF/BOM `normalizePrivateKey`, `resolveBackendEnvPath`, `loadBackendEnv` CRLF, refus `(default)`, init `firebase-admin` base nommée). |
| `npm --prefix backend run test:integration` | **PASS** | **7 / 7 tests réussis** (health, 503 dégradé, auth 401/expiré/révoqué, UID mismatch 403, champs éco 403, mutations verrouillées 501, validation Zod 400, CORS 403, rate-limit 429). |
| Test `dotenv` depuis la racine (`/app/applet`) sur `backend/dist/config/env.js` | **PASS** | `FROM_ROOT: /app/applet -> /app/applet/backend/.env` |
| Test `dotenv` depuis `backend` (`/app/applet/backend`) sur `backend/dist/config/env.js` | **PASS** | `FROM_BACKEND: /app/applet/backend -> /app/applet/backend/.env` |
| `npm run lint:rules` & `npm run test:unit` (racine) | **PASS** | `eslint firestore.rules` OK ; **21 / 21** tests unitaires frontend réussis. |
| `tsc --noEmit` & `vite build` (racine) | **PASS** | Vérifiés en fin de phase (zéro régression frontend). |

---

## 4. Réserves honnêtes (ce qui n'a pas pu être testé ici)

1. **Absence d'hôte Windows 10 natif dans cet environnement :** cet environnement d'exécution est un conteneur **Linux**. Les scripts `npm run clean`, `npm run test:unit`, `npm run test:integration`, la résolution de chemin Windows (`C:\...`) via `fileURLToPath`, ainsi que les commandes PowerShell (`Invoke-RestMethod` / `Invoke-WebRequest`) de `backend/README.md` ont été conçus pour être natifs sous Windows 10 `cmd.exe` et PowerShell 5.1+, mais **n'ont pas encore été exécutés sur un véritable poste Windows 10**.
2. **Aucune connexion réelle à Cloud Firestore exécutée :** conformément aux consignes de cette phase, la vraie clé privée du propriétaire n'a pas été utilisée et aucune requête réseau n'a été envoyée vers la base de production.

---

## 5. Verdict final : **CORRECTIFS PARTIELLEMENT VALIDÉS**

### Justification
Les 5 correctifs de compatibilité Windows 10 sont **intégralement appliqués**, propres, couverts par les tests unitaires et d'intégration (20/20 tests backend + 21/21 tests frontend), compilés et lintés sans erreur ni régression. Le verdict reste honnêtement **`CORRECTIFS PARTIELLEMENT VALIDÉS`** (et non `CORRECTIFS VALIDÉS`) uniquement parce que la validation finale des scripts npm et des commandes PowerShell sur un véritable poste **Windows 10** reste à confirmer localement sur votre machine avant de passer aux tests de connexion réels.
