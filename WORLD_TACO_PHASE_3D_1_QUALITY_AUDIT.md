# WORLD TACO — PHASE 3D.1 : AUDIT QUALITÉ ET TESTS DU PROTOTYPE

**Date d'audit** : 14 décembre 2026  
**Périmètre audité** : Prototype 3D initial (`src/world3d/*`, `src/components/world3d/*`, intégration dans `src/App.tsx`, `src/components/auth/AuthLanding.tsx`, `src/components/map/IsometricWorldMap.tsx`) et non-régression complète (Carte 2D, Firebase Auth, Firestore, `firestore.rules`, `/backend`).  
**Règle de périmètre** : Audit en lecture seule — aucune règle Firestore, aucune donnée de production et aucune extension de la ville n'ont été modifiées durant cette phase.

---

## 0. Méthodologie et distinction stricte des types de preuves

Afin de ne jamais confondre analyse statique, test automatisé, simulation navigateur et validation matérielle réelle, chaque constat ci-dessous précise sa source exacte :

| Niveau de preuve | Moyen réellement exécuté lors de cet audit | Limites explicites |
| :--- | :--- | :--- |
| **Inspection de code** | Lecture intégrale de `characterBuilder.ts`, `cityBuilder.ts`, `cameraMath.ts`, `collisionPhysics.ts`, `catalog3d.ts`, `textures.ts`, `platformInput.ts`, `World3DView.tsx`, `CharacterCreator3DModal.tsx`, `TouchControlsOverlay.tsx` | Ne remplace pas l'exécution sur matériel réel |
| **Tests automatisés (Unitaires / Intégration / Lint)** | `npm run test:unit` (29/29), `npm run lint:rules` (`firestore.rules`), `npm --prefix backend test` (13 unitaires + 7 intégration = 20/20), `npm --prefix backend run build`, `tsc --noEmit`, `vite build` | Valident la logique pure et les contrats API, pas le rendu GPU |
| **Sonde métrique Three.js** | Instanciation réelle de `buildCharacter3D` et `buildAfricanUrbanWorld` via `tsx` pour compter exactement nœuds, meshes, instances, triangles, sommets, géométries, matériaux et colliders | Mesure géométrique exacte, hors frustum culling |
| **Tests navigateur automatisés (Chromium headless)** | Playwright CLI (`playwright-cli`) sur `http://localhost:3000/?autostart=1` et `http://localhost:3000/` en viewports `1440×900`, `820×1180` et `390×844` avec captures visuelles inspectées | Exécuté dans un conteneur Linux sur **SwiftShader (WebGL2 logiciel CPU)**, sans écran tactile matériel ni GPU dédié |
| **Tests sur appareils réels** | **Aucun appareil physique disponible** (ni PC Windows matériel, ni téléphone Android/iPhone, ni tablette Android/iPad) | Tous les items nécessitant un appareil physique sont marqués **NON TESTÉ** (ou **PARTIELLEMENT VALIDÉ** si seul le navigateur headless a pu être vérifié) |

---

## Tableau de synthèse des statuts par exigence

| Domaine | Critère audité | Statut | Synthèse factuelle |
| :--- | :--- | :--- | :--- |
| **A. Personnage** | Véritable modèle 3D | **VALIDÉ** | Modèle 3D procédural réel (59 meshes, 4 646 triangles), aucun sprite 2D |
| **A. Personnage** | Structure du squelette et articulations | **PARTIELLEMENT VALIDÉ** | Hiérarchie rigide de `THREE.Group` (hanches, torse, tête, 2 bras, 2 jambes) ; **pas** de `SkinnedMesh` ni d'articulations coudes/genoux/chevilles/doigts |
| **A. Personnage** | Animations (marche, course, repos, rotation) | **PARTIELLEMENT VALIDÉ** | États `idle`, `walk`, `run`, `jump`, `turn`, `interact`, `gesture`, `react` fonctionnels et synchronisés à la distance parcourue, mais jambes/bras rigides (sans flexion genoux/coudes) |
| **A. Personnage** | Orientation correcte du personnage | **VALIDÉ** | Spawn orienté vers `-Z` (dos à la caméra face au Grand Marché), rotation fluide vers la direction de marche (`dampAngle`) |
| **A. Personnage** | Fluidité des transitions | **PARTIELLEMENT VALIDÉ** | Interpolation exponentielle (`1 - exp(-14 * dt)`) validée en code et navigateur ; non mesurée à 60 FPS GPU réel |
| **A. Personnage** | Qualité visuelle du visage | **NON VALIDÉ** | **Défaut majeur vérifié visuellement** : la calotte capillaire `hairCap` (rayon `0.198`, `thetaLength = 0.56π`) descend devant le front et **masque entièrement les yeux et sourcils** sur le joueur et les 10 PNJ ; traits peints sur texture 2D `256×256` |
| **A. Personnage** | Personnalisation réelle des 6 catégories | **PARTIELLEMENT VALIDÉ** | Les 6 catégories modifient réellement le modèle 3D en temps réel, mais plusieurs champs sont sans UI, 3 paires d'articles partagent la même géométrie, `gold_cuffs` ne rend que sur `locs_braids`, et clipping mineur sur les hanches de la tunique |
| **A. Personnage** | Persistance après rechargement | **PARTIELLEMENT VALIDÉ** | Persistance vérifiée après `reload()` dans `localStorage` (`world_taco_character_3d_v1`), mais les attributs purement 3D ne sont pas persistés multi-appareils dans Firestore |
| **B. Caméra & Déplacements** | Caméra troisième personne | **VALIDÉ** | Caméra derrière et légèrement au-dessus, personnage centré bas, recul réglable (`4.4m` / `6.2m` / `8.6m` + molette) |
| **B. Caméra & Déplacements** | Rotation horizontale et verticale | **VALIDÉ** | Orbite libre 360° horizontale et tangage borné `[-0.22, +1.02]` rad vérifiés par glisser souris/pointeur et tests unitaires |
| **B. Caméra & Déplacements** | Suivi du personnage | **VALIDÉ** | Suivi amorti (`damp`) et regard libre sans pivoter le personnage à l'arrêt |
| **B. Caméra & Déplacements** | Collision caméra avec les bâtiments | **PARTIELLEMENT VALIDÉ** | Raycast analytique rayon-AABB validé par test unitaire (17 colliders bloquants) ; bâtiments pivotés en AABB non orientés (OBB) et cas limites non stress-testés sur GPU réel |
| **B. Caméra & Déplacements** | Absence de traversée des murs | **PARTIELLEMENT VALIDÉ** | Solide sur les 10 bâtiments, le baobab, la fontaine et les 6 étals (vérifié unitairement et en navigateur), mais **traversée possible** sur les bancs, massifs de fleurs, lampadaires, colonnades, pergola du Maquis et PNJ (absence de colliders) |
| **B. Caméra & Déplacements** | Déplacement toutes directions, marche & course | **VALIDÉ** | ZQSD (AZERTY) + WASD (QWERTY) + Flèches + `Shift` course (`walk` → `run`) vérifiés en navigateur et tests unitaires |
| **B. Caméra & Déplacements** | Gestion des obstacles | **PARTIELLEMENT VALIDÉ** | Glissement cercle-vs-AABB fluide sur les 36 colliders existants, mais mobilier urbain et extensions architecturales non collidés |
| **B. Caméra & Déplacements** | Contrôle clavier et souris | **PARTIELLEMENT VALIDÉ** | Vérifié dans Chromium headless Linux ; **NON TESTÉ** sur ordinateur Windows physique |
| **B. Caméra & Déplacements** | Joystick tactile & rotation caméra tactile | **PARTIELLEMENT VALIDÉ** | Vérifiés via événements pointeur dans Chromium headless `390×844` (déplacement réel, saut, orbite) ; **NON TESTÉ** en multi-touch simultané sur écran tactile physique |
| **C. Ville** | Véritables objets 3D (aucun sprite/image plat) | **VALIDÉ** | 1 514 meshes 3D + 1 `InstancedMesh` (140 touffes d'herbe) = 84 698 triangles ; toutes structures, étals, arbres, habitants et animaux sont en 3D volumétrique |
| **C. Ville** | Cohérence des proportions et circulation | **PARTIELLEMENT VALIDÉ** | Proportions globales lisibles (personnage ~`1.78 m`, étages `3.1 m`, allées marché ≥ `4.5 m`), mais **défaut spatial vérifié** : le Baobab en `(-9.2, 8.4)` empiète sur la chaussée ouest (`x ∈ [-14.6, -8.4]`) et Simba traverse le massif de fleurs `(4.5, 8.8)` |
| **C. Ville** | Éclairage & animations environnementales | **PARTIELLEMENT VALIDÉ** | 4 ambiances lumineuses (`morning`, `noon`, `sunset`, `evening`), PNJ marcheurs/vendeurs, chiens, chats et oiseaux animés ; végétation, eau de fontaine et ciel entièrement statiques |
| **D. Multiplateforme** | Ordinateur Windows (clavier + souris) | **NON TESTÉ** (matériel) / **PARTIELLEMENT VALIDÉ** (Chromium Linux `1440×900`) | Aucun PC Windows réel disponible ; comportement viewport desktop validé en Chromium headless |
| **D. Multiplateforme** | Téléphone (commandes tactiles) | **NON TESTÉ** (matériel) / **PARTIELLEMENT VALIDÉ** (Chromium Linux `390×844`) | Aucun téléphone physique Android/iOS disponible ; layout `390×844` (`scrollWidth = 390`, `maxBtnRight = 375`), joystick et boutons vérifiés en Chromium |
| **D. Multiplateforme** | Tablette (commandes tactiles) | **NON TESTÉ** (matériel) / **PARTIELLEMENT VALIDÉ** (Chromium Linux `820×1180`) | Aucune tablette physique disponible ; auto-détection dépend de `hasTouch` (bascule en `desktop` sans tactile), mode manuel `Tablette` validé sans débordement (`padSize = 136px`) |
| **E. Performances** | Budget GPU, draw calls, textures, bundle & matériel modeste | **PARTIELLEMENT VALIDÉ** | Mémoire JS modérée (`48.1 Mo`), textures légères (~`8–9 Mo` VRAM), `84 698` triangles raisonnables, **MAIS alerte critique avant extension** : **`1 515` draw calls** non regroupés (`1 037` géométries uniques, `196` matériaux) et bundle JS monolithique de **`3.5 Mo`**. Comportement réel sur matériel modeste : **NON TESTÉ** |
| **F. Non-régression** | Carte 2D + bascule 2D/3D | **VALIDÉ** | Bascule `2D · Carte` ↔ `Monde 3D` vérifiée en navigateur avec capture visuelle confirmant le rendu intact d'`IsometricWorldMap` |
| **F. Non-régression** | Firebase Auth, Firestore, `firestore.rules`, profils | **PARTIELLEMENT VALIDÉ** | `firestore.rules` inchangé et valide (`npm run lint:rules`), 29/29 tests unitaires (dont `profileMigration` et `securityHelpers`), écran `AuthLanding` intact avec Google Auth ; flux OAuth Google interactif sur compte réel **NON TESTÉ** dans cette session headless |
| **F. Non-régression** | Backend HTTP (`/backend`) | **VALIDÉ** | 13/13 tests unitaires + 7/7 tests d'intégration API + compilation TypeScript `backend` réussis, zéro fichier backend modifié |

---

## A. Audit détaillé — Personnage 3D

### 1. Véritable modèle 3D vs éléments provisoires ou simulés
- **Ce qui est réellement en 3D (`VALIDÉ`)** : `buildCharacter3D()` (`src/world3d/characterBuilder.ts`) construit un personnage volumétrique composite de **`72` nœuds `Object3D`**, **`59` meshes**, **`4 646` triangles** (`4 038` sommets), **`50` géométries uniques** et **`12` matériaux PBR** (`MeshStandardMaterial`). Le buste, le bassin, les jambes, les chaussures, les bras, la tête, les oreilles, les 6 coiffures, les sacs, lunettes, chapeaux et équipements sont tous des volumes 3D réels.
- **Ce qui est simulé ou hybride 2D-sur-3D (distinction honnête)** :
  1. **Visage hybride 2D-sur-3D** : les yeux, sourcils, nez, bouche, joues et peintures faciales sont dessinés en 2D sur un `<canvas>` de `256×256` (`createFaceCanvasTexture`, lignes 36–186) puis plaqués en `CanvasTexture` sur un patch sphérique courbe (`faceGeo`, ligne 591).
  2. **Ombre de contact au sol** : disque `CircleGeometry` texturé d'un dégradé radial 2D (`128×128`), maintenu à `y = 0.018` même pendant le saut.
  3. **Absence de maillage sculpté glTF / `SkinnedMesh`** : toutes les formes reposent sur des primitives Three.js assemblées (`BoxGeometry`, `CylinderGeometry`, `SphereGeometry`, `ConeGeometry`, `TorusGeometry`), sans maillage organique exporté d'un outil DCC (Blender).

### 2. Squelette, articulations et animations (`PARTIELLEMENT VALIDÉ`)
- **Hiérarchie réelle** : `root → bodyPivot → hips (y=0.92m) → { leftLeg, rightLeg, torso → { leftArm, rightArm, headGroup } }`.
- **Points positifs vérifiés** :
  - Hauteur cohérente (~`1.78 m`), pivot au sol (`y = 0`).
  - Phase de marche/course couplée à la distance réelle parcourue (`walkDistance * strideFreq`), éliminant le glissement des pieds.
  - 8 états gérés (`idle`, `walk`, `run`, `jump`, `turn`, `interact`, `gesture`, `react`) avec transitions lissées par amortissement exponentiel (`1 - Math.exp(-14 * dt)`).
  - Orientation correcte vérifiée : spawn vers `-Z` (dos visible à la caméra), pivot progressif (`dampAngle`, `turnLambda = 12`) uniquement lors du déplacement (regard libre autorisé à l'arrêt).
- **Limites structurelles identifiées** :
  - **Pas de `THREE.Skeleton` / `SkinnedMesh`**.
  - **Aucune articulation de coudes, genoux, chevilles ou doigts** : les avant-bras sont solidaires des bras et les tibias/chaussures sont solidaires des cuisses, ce qui donne une cinématique de type figurine articulée simple plutôt qu'une animation humaine/animé fluide.

### 3. Qualité visuelle du visage (`NON VALIDÉ` — Défaut bloquant identifié)
- **Preuve visuelle navigateur (`audit-face-real.png` et `audit-tablet-3d.png`)** :
  - Après retrait de la visière AR (`Accessoires → Aucune`) en gros plan dans le Créateur 3D, **les yeux et les sourcils demeurent intégralement masqués par une bande de la couleur des cheveux**.
  - **Cause exacte dans le code (`src/world3d/characterBuilder.ts`, lignes 624–628)** :
    - La calotte capillaire `capGeo` utilise `SphereGeometry(0.198, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56)` placée à `y = 0.015`.
    - Avec `thetaLength = Math.PI * 0.56` (> `π/2`), son bord inférieur descend jusqu'à `y ≈ -0.022` sur tout le pourtour (y compris à l'avant du visage) avec un rayon (`0.198`) supérieur au patch facial `faceGeo` (`0.188`).
    - Résultat : le casque capillaire avale la moitié supérieure du visage (sourcils et yeux) sur **le personnage joueur ET sur les 10 PNJ de la ville**, ne laissant visibles que la bouche et le bas des joues.
  - **Impact** : les options `eyeStyle`, `eyeColor`, `eyebrowStyle` et une partie d'`expression` sont **visuellement invisibles en jeu** tant que `hairCap` n'est pas raccourci/relevé sur le front.

### 4. Personnalisation réelle des 6 catégories (`PARTIELLEMENT VALIDÉ`)
Vérification croisée entre `catalog3d.ts` (31 entrées), `CharacterCreator3DModal.tsx` et `characterBuilder.ts` :

| Catégorie | Ce qui fonctionne réellement en 3D | Lacunes / écarts détectés |
| :--- | :--- | :--- |
| **1. Visage** | `skinTone`, `faceShape` (3), `eyeStyle` (4), `eyeColor` (6), `expression` (4), `faceDetail` (4) | Yeux/sourcils masqués par `hairCap` (cf. A.3). Les champs `bodyType`, `eyebrowStyle`, `noseStyle` et `mouthStyle` existent dans le moteur 3D mais **n'ont aucun bouton dans l'interface**. |
| **2. Cheveux** | 6 coiffures 3D distinctes (`locs_braids`, `short_fade`, `curly_crown`, `manga_spiky`, `long_flowing`, `samurai_topknot`), 8 couleurs, bandeaux (`wax_headband`, `sport_band`) | L'option `gold_cuffs` (« Perles Dorées ») n'est rendue **que** si `hairStyle === 'locs_braids'` (lignes 646–651) ; sur les 5 autres coiffures, elle ne produit aucun changement visible. |
| **3. Vêtements** | 6 tenues au catalogue, couleurs du haut, 4 bas (`athletic_shorts` découvre les tibias, `cargo_pants` ajoute les poches latérales) | `wax_urban_jacket` et `anime_haori` partagent exactement la **même branche géométrique** (ligne 362). `urban_joggers` et `tailored_trousers` sont géométriquement identiques. `accentColor` et `bottomColor` n'ont pas de sélecteur UI. Léger clipping des coins du bassin sombre sur les hanches de `savane_royal_tunic` (constaté visuellement sur `audit-face-real.png`). |
| **4. Chaussures** | 4 entrées au catalogue + teinte `shoeColor` | `urban_sneakers` (`hightop_sneakers`) et `sport_runners` génèrent une **géométrie strictement identique** (seules `desert_boots` et `cyber_kicks` rehaussent la tige / teintent l'embout). |
| **5. Accessoires** | `glasses` (4 formes 3D distinctes), `bag` (sac à dos / bandoulière), `necklace` (perles / chaîne or), `headwear` (casquette / béret) | `bracelet` existe dans `catalog3d.ts` et `characterBuilder.ts` (lignes 535–540), mais **n'est pas exposé dans l'UI**. |
| **6. Équipements** | 5 choix (`none`, `taco_holo_watch`, `explorer_satchel`, `solar_aura_ring`, `market_basket`), tous réellement distincts en 3D | Les prix affichés (`120 TC` à `380 TC`) sont purement informatifs en mode prototype : aucune vérification de solde ni transaction économique n'est encore branchée. |

### 5. Persistance après rechargement (`PARTIELLEMENT VALIDÉ`)
- **Test navigateur exécuté** : modifications appliquées sur les 6 catégories (`Anguleux`, `Regard Vif`, `Énergique`, `Peintures Solaires`, `Tresses & Locs Urbaines`, `Tunique Broderie Royale`, `Bottes Latérite`, `Aucune` lunettes, `Chaîne Or`, `Sacoche de Cartographe`) → clic sur **`Enregistrer`** → `page.reload()`.
- **Résultat mesuré** : après rechargement complet, `localStorage['world_taco_character_3d_v1']` est rechargé et le modèle 3D affiche exactement les tresses, la tunique, les bottes hautes et la sacoche de cartographe (confirmé visuellement sur `audit-tablet-3d.png`).
- **Limite importante** : le pont Firestore (`character3DToAvatarPatch`) ne synchronise que les 8 champs compatibles du contrat `AvatarConfig` existant ; les options purement 3D (`faceShape`, `expression`, `faceDetail`, `shoeStyle`, `shoeColor`, `bag`, `necklace`, `headwear`, `bottomStyle`, `hairAccessory`, `explorer_satchel`, `market_basket`) **ne persistent pas d'un appareil à l'autre** dans Firestore (uniquement dans `localStorage` du navigateur local).

---

## B. Audit détaillé — Caméra et déplacements

### 1. Tests unitaires (`npm run test:unit` — `world3d.test.ts`)
- Clamp vertical de tangage `[-0.22, +1.02]` rad et distance `[3.6 m, 10.5 m]` : **PASS**.
- Positionnement caméra derrière et au-dessus du joueur avec vue dégagée vers l'avant : **PASS**.
- Rapprochement analytique caméra devant un bâtiment obstruant (`resolveCameraCollision`) : **PASS**.
- Déplacement relatif à la caméra + glissement fluide contre un mur AABB : **PASS**.
- Saut avec gravité, coyote time, jump buffer et réception au sol : **PASS**.

### 2. Tests navigateur en direct (Chromium headless Linux `1440×900` & `390×844`)
- **Point de départ** : `pos = "0,14.2"`, `anim = "idle"`.
- **Déplacement AZERTY / QWERTY vérifié** :
  - `KeyZ` (Avancer AZERTY) : `0,14.2` → `0,14.1` (`anim = "walk"`).
  - `KeyD` (Droite) : `0,14.1` → `0.1,14` (`anim = "walk"`).
  - `KeyQ` (Gauche AZERTY) : `0.1,14` → `0,14` (`anim = "walk"`).
  - `KeyS` (Reculer) : déplacement vers `+Z` (`anim = "walk"`).
  - `ShiftLeft + KeyW` (Course) : passage confirmé en `anim = "run"`, progression rapide `z = 14.0` → `z = 11.6`.
- **Orbite caméra souris + molette (`1440×900`)** : glisser souris `(720,450) → (920,380)` + molette `deltaY = 120` vérifiés visuellement (`audit-evening-3d.png` : la caméra a pivoté latéralement vers la terrasse du Maquis et les palmiers sans faire tourner le personnage à l'arrêt).
- **Contrôles tactiles simulés au pointeur (`390×844`)** :
  - Joystick virtuel (`116×116 px`, centré en `x=74, y=706`) tiré vers le haut (`-36 px`) : déplacement mesuré de `0,11.4` → `0,10.9` (`anim = "walk"`).
  - Glisser sur la moitié droite du canvas (`(260,380) → (140,330)`) : rotation de caméra confirmée visuellement (`audit-mobile-controls.png`).
  - Bouton `Sauter` : passage en `anim = "jump"` et décollage visible du personnage au-dessus de son ombre de contact (`audit-mobile-controls.png`).
- **Limites et défauts relevés** :
  - Le test multi-touch simultané réel (pouce gauche sur le joystick **en même temps** que pouce droit sur la caméra) est supporté par l'architecture `pointerId` + `setPointerCapture` dans `TouchControlsOverlay.tsx` et `World3DView.tsx`, mais **NON TESTÉ** physiquement sur un écran tactile réel.
  - **Collisions manquantes** : voir section C.2 ci-dessous (mobilier urbain, pergola, colonnades et PNJ traversables).

---

## C. Audit détaillé — Ville 3D

### 1. Inventaire vérifié des éléments 3D (`VALIDÉ` sur la nature 3D)
Sonde directe sur la scène construite (`buildAfricanUrbanWorld` + joueur) :
- **Total scène** : **`1 851` nœuds `Object3D`**, **`1 514` meshes individuels** + **`1` `InstancedMesh` (`140` touffes d'herbe)** = **`84 698` triangles** (`84 585` sommets).
- **Aucune image 2D / billboard plat** n'est utilisée pour les maisons, bâtiments, arbres, étals, habitants ou animaux :
  - **Maisons & bâtiments (10 édifices composites)** : socle pierre, corps crépi avec bump map, corniche, parapet, portes encadrées, fenêtres avec vitrages émissifs le soir, balcons, auvents wax, colonnades (Antenne Civique & École), pergola avec 3 tables et 6 tabourets (Maquis), Tour de l'Horloge avec cadran, lunette fer forgé, 4 index et aiguilles.
  - **Rues & trottoirs** : chaussées asphalte texturées (Boulevard Est-Ouest `z = 18.5` largeur `7.6 m`, 2 Avenues Nord-Sud `x = ±11.5` largeur `6.2 m`), dallage central grès/ocre, bordures de trottoir (`x = ±14.7, ±8.3`), 7 passages piétons zébrés.
  - **Grand Marché Africain (6 étals)** : 4 poteaux bois, comptoir, tablier, auvent incliné en tissu géométrique wax (3 motifs procéduraux), 3 caisses de produits en 3D (tomates, oignons rouges/dorés, pommes de terre, mangues, bananes, pastèques) et 2 paniers tressés au sol garnis de fruits.
  - **Arbres & nature** : 1 Baobab massif (tronc bouteille, 5 contreforts racinaires, 5 branches, 5 houppiers), 13 Palmiers courbés à 7 palmes, 5 Acacias à cime plate, 6 massifs de fleurs, 140 touffes d'herbe instanciées, 4 bancs, 8 lampadaires, 1 fontaine à deux vasques, reliefs lointains et skyline périphérique.
  - **Habitants (10 PNJ 3D)** : 4 vendeurs, 2 habitants en discussion, 4 piétons en patrouille sur points de passage.
  - **Animaux (10 animaux 3D articulés)** : 2 chiens (4 pattes + queue animée), 2 chats (4 pattes + oreilles pointues + queue), 4 oiseaux en vol circulaire (ailes battantes + oscillation verticale), 2 oiseaux au sol sautillant près de la fontaine.
  - **Éclairage** : `RoomEnvironment` PMREM + `HemisphereLight` + `DirectionalLight` solaire + contre-jour bleuté + 4 `PointLight` sur lampadaires activées au coucher du soleil et en soirée (`morning`, `noon`, `sunset`, `evening`) + `FogExp2`.

### 2. Défauts de proportions, collisions et vie environnementale (`PARTIELLEMENT VALIDÉ`)
1. **Conflit spatial vérifié — Baobab sur l'avenue ouest** : `buildBaobab(-9.2, 8.4)` possède un tronc de rayon `1.75 m` et un collider `3.0×3.0 m` (`x ∈ [-10.7, -7.7]`), alors que l'Avenue du Soleil ouest s'étend de `x = -14.6` à `x = -8.4` (bordure à `x = -8.3`). Le baobab empiète donc sur la chaussée et se trouve collé au lampadaire `(-8.1, 10)` (confirmé sur `audit-mobile-controls.png` et `r2-desktop-3d.png`).
2. **Trajectoire animale traversant un massif** : le chien Simba (`center = (3.4, 9.6)`, `orbitRadius = 2.3`) suit une orbite circulaire passant directement dans le massif de fleurs situé en `(4.5, 8.8)` sans évitement.
3. **Éléments dépourvus de collisions (`36` colliders présents seulement)** :
   - **Collidés** : 10 bâtiments, 6 étals du marché, 1 fontaine, 1 baobab, 13 palmiers, 5 acacias (`= 36`).
   - **Non collidés (traversables par le joueur)** : 6 massifs de fleurs, 4 bancs, 8 lampadaires, colonnades de l'École et de l'Antenne Civique, pergola + tables/tabourets du Maquis, 10 PNJ et 4 animaux au sol.
4. **Approximation AABB sur bâtiments pivotés** : `bld_ecole_academie` (`rotY: 0.28`) et `bld_immeuble_soleil` (`rotY: -0.22`) utilisent des colliders alignés sur les axes du monde (AABB) et non orientés (OBB).
5. **Animations environnementales encore absentes** : aucun balancement au vent sur les palmiers/acacias/herbe, eau de la fontaine statique (sans ondulation ni jet), ciel monochrome sans nuages ni disque solaire, aucun véhicule circulant sur les avenues.
6. **Bug mineur de comptage de lieux** : l'interface affiche `1/8 lieux` mais les `zones` sont au nombre de 6 et les `interactables` au nombre de 8 ; de plus, les visages des 10 PNJ souffrent du même bug `hairCap` que le joueur.

---

## D. Audit détaillé — Compatibilité multiplateforme

| Plateforme | Test sur appareil réel | Test navigateur headless (dimensions & contrôles) | Constats précis |
| :--- | :--- | :--- | :--- |
| **1. Ordinateur Windows (clavier + souris)** | **NON TESTÉ** (aucun PC Windows matériel disponible dans l'environnement d'audit) | **Exécuté en Chromium headless Linux (`1440×900`)** | Interface nette, zéro débordement horizontal (`scrollWidth = 1440`), clavier AZERTY (`ZQSD`) + QWERTY (`WASD`) + Flèches + `Shift` + `Espace` + glisser souris + molette fonctionnels. Comportement réel sur GPU Windows/Edge/Chrome à valider sur machine cible. |
| **2. Téléphone (commandes tactiles)** | **NON TESTÉ** (aucun smartphone Android/iPhone physique disponible) | **Exécuté en Chromium headless Linux (`390×844`)** | Passage automatique en `data-platform="mobile"`, zéro débordement (`scrollWidth = 390`, `maxBtnRight = 375`), bandeau supérieur lisible (`Place du Baobab`, `2D`, `Perso 3D`, `Réglages`), joystick (`116 px`) et 4 boutons (`84×48+ px`) bien dégagés au-dessus de la barre inférieure. Multi-touch simultané et ergonomie réelle au pouce non testés sur téléphone réel. |
| **3. Tablette (commandes tactiles)** | **NON TESTÉ** (aucun iPad ni tablette Android physique disponible) | **Exécuté en Chromium headless Linux (`820×1180`)** | **Point d'attention mesuré** : en mode `Auto`, `detectPlatformLayout(820, hasTouch, 'auto')` exige `hasTouch === true` pour activer `tablet` ; un navigateur non tactile redimensionné à `820 px` reste en `desktop` (comportement voulu pour PC fenêtre étroite, mais à vérifier sur iPadOS Safari qui parfois masque certains signaux). En forçant `Réglages → Tablette`, le layout tablette s'active proprement (`padSize = 136 px`, zéro débordement horizontal, capture `audit-tablet-3d.png`). |

- **Redimensionnement dynamique** : le `ResizeObserver` met à jour `camera.aspect` et `renderer.setSize(w, h, false)` proprement lors des transitions `1440×900 → 820×1180 → 390×844` sans perte de contexte WebGL ni réinitialisation de la scène.
- **Note ergonomique mobile sur le header global (`TopBar`)** : à `390 px`, le sous-titre `UNIVERS MANGA • RÉGION NTP-01` de `TopBar` passe sur 2 lignes (légèrement serré en hauteur), bien que sans débordement horizontal.

---

## E. Audit détaillé — Performances et budget technique

### 1. Mesures collectées

| Indicateur | Valeur mesurée | Source / Conditions exactes | Évaluation avant extension |
| :--- | :--- | :--- | :--- |
| **Temps de chargement DOM (`domInteractive`)** | **`26 ms`** | Navigation dev local Chromium (`http://localhost:3000/?autostart=1`) | Rapide en local |
| **Temps de chargement complet (`loadEventEnd`)** | **`649 ms`** | Dev server Vite local (`54` ressources dev) | Non représentatif 4G/mobile prod |
| **Taille du bundle de production (`vite build`)** | **`3.5 Mo`** JS (`index-*.js`) + **`96 Ko`** CSS | `ls -lh dist/assets/` (bundle unique non découpé) | **À optimiser** : lazy-loader Three.js / `World3DView` en chunk séparé |
| **Consommation mémoire JS (Chromium)** | **`48.1 Mo`** utilisés / **`64.8 Mo`** alloués | `performance.memory` après montage complet de la scène 3D | **Bon** pour un prototype 3D WebGL |
| **Nombre d'objets 3D (`Object3D`)** | **`1 851`** | Sonde directe sur la scène Three.js | Élevé pour 1 seul quartier |
| **Nombre de meshes individuels (`THREE.Mesh`)** | **`1 514`** + **`1` `InstancedMesh`** (`140` instances) | Sonde directe sur la scène Three.js | **CRITIQUE** : ~`1 515` draw calls potentiels par image |
| **Nombre de polygones (triangles)** | **`84 698` triangles** (`84 585` sommets) | Sonde directe (dont `4 646` pour le joueur, ~`46 000` pour les 10 PNJ) | Raisonnable (budget cible `< 120 000`) |
| **Géométries & matériaux uniques** | **`1 037`** géométries / **`196`** matériaux | Sonde directe (beaucoup de géométries dupliquées dans les boucles) | **CRITIQUE** : surcharge CPU/driver WebGL |
| **Textures procédurales** | **8 textures monde** (`7× 256×256`, `1× 128×128`) + **11 textures visage** (`256×256`) + **PMREM** | Inspection `textures.ts` + `characterBuilder.ts` (~`8–9 Mo` VRAM décompressés) | **Très bon** (léger, zéro 404 réseau) |
| **FPS mesuré en audit** | Cadence compositeur `rAF` : **`61.7 Hz`** ; boucle WebGL logicielle bridée (`fenceSync + 80 ms`, ~`5–8 FPS` CPU) | Chromium headless Linux sur **SwiftShader** (`ANGLE Vulkan 1.3.0 SwiftShader`) | **NON REPRÉSENTATIF d'un vrai GPU** |
| **Comportement sur matériel modeste** | **NON TESTÉ** | Aucun appareil mobile d'entrée de gamme ni PC intégré disponible | Risque élevé de chutes de FPS à cause des `1 515` draw calls |

### 2. Diagnostic critique avant toute extension de la ville
Le nombre de polygones (`84 698` triangles) et le poids mémoire des textures (~`8–9 Mo` VRAM) sont sains. **Le principal goulot d'étranglement actuel est le nombre de draw calls (`~1 515`) et de géométries uniques (`1 037`)** :
- Chaque fruit/légume des étals, chaque fleur des massifs, chaque fenêtre, chaque palme et chaque membre des 10 PNJ crée des meshes et des `BufferGeometry` séparés.
- Étendre la ville à 3 ou 8 quartiers sans optimisation préalable ferait exploser la scène au-delà de **`4 000` à `8 000` draw calls**, ce qui saturerait le thread principal sur smartphone et tablette.
- En mode qualité `Basse`, `setQualityLevel('low')` masque actuellement `detailPropsGroup` (massifs de fleurs et herbe) et coupe les ombres, mais ne réduit pas le nombre de draw calls des bâtiments, étals et PNJ.

---

## F. Audit détaillé — Tests de non-régression

| Système existant | Vérification effectuée | Preuve mesurée | Statut |
| :--- | :--- | :--- | :--- |
| **Carte isométrique 2D (`IsometricWorldMap`)** | Clic sur `2D · Carte` dans le navigateur + capture visuelle (`audit-2d-fallback.png`) | Canvas 2D actif (`has2DCanvas = 1`), bâtiments du Centre Administratif, PNJ, mini-pad, chat de quartier et bouton `Monde 3D` intacts | **VALIDÉ** |
| **Bascule 2D ↔ 3D** | Aller-retour `Monde 3D → 2D · Carte → Monde 3D` en navigateur | Remontage propre sans fuite visible ni erreur console (`0` erreur, `0` warning) | **VALIDÉ** |
| **Firebase Authentication** | Vérification `AuthLanding` (`http://localhost:3000/`) et configuration Firebase intacte | Boutons `Connexion Citoyenne`, `Entrer dans Neo-Taco Prime` et `Explorer le Prototype 3D` intacts ; `firebase-applet-config.json` non modifié. Connexion OAuth interactive avec compte Google réel : **NON TESTÉ** en headless | **PARTIELLEMENT VALIDÉ** |
| **Firestore & `firestore.rules`** | `npm run lint:rules` + vérification horodatage/intégrité fichiers | `eslint firestore.rules` **PASS** ; aucune règle ni donnée de production modifiée | **VALIDÉ** |
| **Compatibilité des profils & sécurité client** | `npm run test:unit` (`isometric`, `profileMigration`, `securityHelpers`, `world3d`) | **29/29 tests PASS** (`0` échec), incluant la validation stricte des 16 champs de profil, la préservation `xp`/`rank`/`tacoCoins` et l'anti-spam chat | **VALIDÉ** |
| **Backend HTTP (`/backend`)** | `npm --prefix backend test` + `npm --prefix backend run build` | **13/13 tests unitaires PASS**, **7/7 tests d'intégration HTTP PASS**, compilation `tsc` **PASS** ; aucun fichier backend modifié | **VALIDÉ** |
| **Build & typage frontend** | `tsc --noEmit` (`lint_applet`) + `vite build` (`compile_applet`) | **PASS**, `0` erreur TypeScript, `0` erreur console navigateur | **VALIDÉ** |

---

## G. Verdict global et prérequis impératifs avant d'étendre la ville

**Décision d'audit : `GO CONDITIONNEL` — ne pas étendre la ville avant de corriger les 4 points bloquants suivants :**

1. **Corriger immédiatement le bug visuel du visage (`P0`)** : relever/raccourcir `hairCap` (`thetaLength` ou découpe frontale) afin que les yeux, sourcils et expressions soient 100 % visibles sur le joueur et les 10 PNJ, et corriger le léger clipping des hanches sur `Tunique Broderie Royale`.
2. **Réduire drastiquement les draw calls avant d'ajouter d'autres quartiers (`P0`)** : passer de ~`1 515` draw calls à `< 150` draw calls par quartier en partageant les `BufferGeometry`, en fusionnant (`mergeGeometries`) les éléments statiques des bâtiments/étals/trottoirs par matériau, en utilisant `InstancedMesh` pour les fruits/fleurs/lampadaires/arbres, et en découpant Three.js en chunk `React.lazy` (pour alléger le bundle initial de `3.5 Mo`).
3. **Corriger la géométrie spatiale et compléter les collisions (`P1`)** : déplacer le Baobab hors de l'Avenue du Soleil ouest, ajuster l'orbite du chien Simba hors du massif de fleurs, ajouter les colliders manquants (bancs, massifs, lampadaires, colonnades, pergola du Maquis) et gérer les bâtiments pivotés en OBB ou multi-boîtes.
4. **Compléter les tests sur matériel réel (`P1`)** : exécuter une passe de validation manuelle courte sur un vrai PC Windows (GPU matériel), un vrai smartphone et une vraie tablette afin de lever les statuts `NON TESTÉ` (FPS réels, multi-touch simultané joystick + caméra, détection `tablet` iPadOS/Android et connexion Google Auth en production).
