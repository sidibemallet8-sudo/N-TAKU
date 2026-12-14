# WORLD TACO — AUDIT TECHNIQUE DU MOTEUR GRAPHIQUE ACTUEL & CHOIX 3D

**Document** : `WORLD_TACO_3D_TECHNICAL_AUDIT.md`  
**Date d'audit** : Phase Refonte 3D  
**Périmètre inspecté** : `package.json`, `src/App.tsx`, `src/game/isometric.ts`, `src/components/map/IsometricWorldMap.tsx`, `src/components/avatar/MangaAvatarCanvas.tsx`, `src/components/avatar/AvatarCustomizer.tsx`, `src/types/*`, `src/data/worldData.ts`, `src/utils/audio.ts`, `/backend`.

---

## 1. État Technique Réel (Constats Factuels)

> **Constat sans ambiguïté** : l'application actuelle **n'est pas un moteur 3D**. Elle repose intégralement sur un rendu 2D isométrique dessiné manuellement dans un `<canvas>` HTML5 2D et sur des avatars vectoriels 2D en `<svg>`.

### A. Technologies actuellement installées (`package.json`)
- **Framework UI** : React `19.0.1`, React DOM `19.0.1`, TypeScript `7.0.2`, Vite `8.3.0`, Tailwind CSS `4.3.3`.
- **Services persistants** : Firebase SDK `13.5.0` (Auth Google + Cloud Firestore base nommée `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`, `europe-west2`).
- **Backend indépendant** : Express + TypeScript + Firebase Admin SDK dans `/backend` (13 tests unitaires + 7 tests HTTP validés, compatibilité Windows 10 validée).
- **Audio** : Web Audio API procédurale (`src/utils/audio.ts`) sans fichiers externes.
- **Moteur 3D présent avant cet audit** : **Aucun** (`three`, `@babylonjs/core`, `@react-three/fiber` absents).

### B. Audit du moteur de monde actuel (`src/game/isometric.ts` & `src/components/map/IsometricWorldMap.tsx`)
1. **Rendu 2D pur (`ctx = canvas.getContext('2d')`)** :
   - Projection affine 2D (`worldToIso` / `isoToWorld`) sur une grille fixe de `14×14` tuiles par quartier.
   - Bâtiments dessinés comme des losanges extrudés 2D statiques sans profondeur de champ réelle, sans Z-buffer, sans ombres portées dynamiques ni perspective.
   - Joueurs et PNJ rendus sous forme de petits disques colorés de rayon `10–12 px` surmontés d'une capsule de texte — aucun personnage articulé ni animé.
2. **Caméra 2D limitée** :
   - Translation 2D `(x, y)` et zoom scalaire (`0.65` à `1.8`).
   - Impossible de tourner la caméra autour du personnage, de regarder l'horizon, de régler la hauteur ou de détecter des collisions de caméra avec des bâtiments.
3. **Déplacement & contrôles limités** :
   - Déplacement discret case par case sur grille (interpolation linéaire 2D), collisions binaires par tuile (`isTileWalkable`).
   - Contrôles clavier limités à WASD + Flèches (pas de support natif AZERTY **ZQSD** dédié, pas de sprint, pas de saut, pas de rotation caméra souris, pas de joystick analogique tactile).
4. **Problème structurel de cycle de vie Canvas** :
   - Dans `IsometricWorldMap.tsx`, la boucle `requestAnimationFrame` redémarre à chaque changement de `camera` ou `playerGridPos` (dépendances `useEffect`), et `setPlayerGridPos` déclenche un re-rendu React à ~60 Hz. Ce modèle serait catastrophique en 3D sur mobile.

### C. Audit du système d'avatar actuel (`src/components/avatar/MangaAvatarCanvas.tsx` & `src/types/avatar.ts`)
- Avatar 100 % SVG 2D statique (`viewBox="0 0 100 100"`, buste uniquement, sans jambes ni chaussures ni vue de dos).
- `AvatarConfig` stocké dans Firestore ne contient que 10 champs simples (`gender`, `skinTone`, `hairStyle`, `hairColor`, `eyeStyle`, `eyeColor`, `outfit`, `outfitColor`, `accessory`, `aura`).
- Aucun catalogue extensible par identifiants d'articles, raretés, collections ou emplacements d'équipement 3D.

### D. Évaluation : Le moteur actuel permet-il une vraie 3D à la troisième personne ?
**Non.** Étendre un `<canvas>` 2D isométrique pour simuler un open-world 3D à la troisième personne (orbite 360°, perspective, occlusion, personnages animés de dos/face, éclairage dynamique, collisions caméra) est techniquement une impasse : coût CPU prohibitif, absence de pipeline GPU/WebGL, impossibilité de charger ultérieurement des modèles glTF/GLB ou d'utiliser l'instanciation GPU (`InstancedMesh`).

---

## 2. Moteur Graphique Recommandé & Comparatif

### Comparatif objectif des options pour World Taco (Web + PWA + Mobile/Tablette/PC)

| Critère | **Three.js (WebGL2 + prêt WebGPU)** *(Recommandé)* | Babylon.js | Unity / Unreal WebGL |
| :--- | :--- | :--- | :--- |
| **Intégration React + Vite + Firebase existant** | **Excellente** : import ES natif, cohabitation directe avec Auth/Firestore/Chat sans réécrire l'app | Bonne, mais bundle plus lourd (~2–4 Mo) | Rupture totale : exige réécriture C#/C++, perte du partage direct du code TS |
| **Poids initial sur Mobile 4G** | **Léger (~170 Ko gzippé)**, chargement < 2 s | Moyen (~900 Ko–1,5 Mo gzippé) | Très lourd (20–60 Mo WASM), lent sur mobile |
| **Compatibilité iOS Safari / Android Chrome / Desktop** | **Universelle** (WebGL2 + fallback logiciel détecté) | Très bonne | Instable en mémoire sur iOS Safari (crash RAM) |
| **Écosystème 3D (glTF/GLB, KTX2, Draco, Instancing, LOD)** | **Standard mondial du Web 3D**, contrôle fin mémoire/draw calls | Très riche mais API plus lourde | Excellent sur natif, contraint sur navigateur |
| **Coût de licence** | **0 € (MIT Open Source)** | 0 € (Apache 2.0) | Licences / contraintes runtime |

### Verdict technique : **Three.js (r170+ / WebGL2)** en architecture découplée
- **Zéro réécriture de l'application** : Three.js se monte dans un conteneur `<div ref={mountRef} />` isolé au sein de React 19, sans React-Three-Fiber imposé (ce qui garantit zéro conflit de version avec React 19 et un contrôle total du cycle de vie GPU et des 60 FPS hors réconciliation React).
- **Pipeline évolutif** : le prototype démarre avec une géométrie procédurale composée (zéro 404, chargement instantané, matériaux PBR + `CanvasTexture` + `RoomEnvironment`), puis l'architecture permet de brancher directement des modèles `.glb` / `.gltf` compressés Draco + textures KTX2 et des squelettes `SkinnedMesh` sans changer le moteur de caméra, de physique ni de catalogue.

---

## 3. Difficultés Techniques Réelles & Mitigations

1. **Performance sur smartphones modestes (GPU mobile & RAM)** :
   - *Risque* : surchauffe, chute sous 20 FPS, perte de contexte WebGL.
   - *Mitigation* : `InstancedMesh` pour végétation/étals/bornes, partage strict des géométries et matériaux, plafond `devicePixelRatio` adaptatif (`1.0` en Basse, `1.5` en Moyenne, `2.0` en Élevée), 1 seule lumière directionnelle à ombre portée (désactivable en mode Basse ou rendu logiciel), détection `isSoftwareGl` automatique, gestion `webglcontextlost`.
2. **Caméra à la troisième personne en milieu urbain dense** :
   - *Risque* : caméra traversant les façades ou se bloquant derrière un étal.
   - *Mitigation* : test d'intersection rayon-AABB analytique ultra-rapide (zéro allocation GC par frame) avec marge de recul `0,45 m`, plancher vertical minimum et amortissement exponentiel.
3. **Ergonomie multi-tactile (Mobile / Tablette)** :
   - *Risque* : conflit entre le joystick gauche et la rotation tactile de caméra à droite, ou défilement involontaire de la page Safari/Chrome.
   - *Mitigation* : suivi individuel des `pointerId` (`touch-action: none`), séparation stricte zone joystick gauche / zone orbite droite / boutons d'action dédiés (`>= 44×44 px`), respect des zones sûres iOS/Android.
4. **Rétrocompatibilité Firestore & Profils existants** :
   - *Risque* : casser les profils existants ou les règles `firestore.rules`.
   - *Mitigation* : **aucune modification des règles Firestore ni du schéma obligatoire existant** ; les extensions 3D du personnage sont stockées localement côté client pendant la phase prototype et synchronisées avec les champs compatibles de `AvatarConfig` (`skinTone`, `hairColor`, `eyeColor`, `outfitColor`, etc.) jusqu'à validation d'une évolution contrôlée du schéma serveur.

---

## 4. Estimation des Coûts & Performances Attendues

### Coûts actuels & projetés
- **Phase Prototype & Phase 1 (actuelle)** : **0 €/mois supplémentaires**.
  - Three.js : open source (MIT).
  - Firebase : maintien sur **Spark (gratuit)**, aucune activation de Firebase Storage ni Blaze requise (textures et modèles procéduraux générés en mémoire client).
  - Backend `/backend` : inchangé.
- **Phase ultérieure (Catalogue industriel de 300+ actifs `.glb` externes)** :
  - Hébergement statique CDN économique (Cloudflare R2 / GitHub Releases / CDN objet : ~0 € à 15 €/mois pour des dizaines de milliers de joueurs grâce au cache agressif et à la compression Draco/KTX2).

### Performances cibles attendues (Prototype 3D)
| Appareil cible | Qualité conseillée | Draw calls cibles | FPS cible |
| :--- | :--- | :--- | :--- |
| **Smartphone Android / iPhone entrée-milieu de gamme** | Basse / Moyenne (DPR `1.0–1.5`, ombres adaptatives) | `< 140` | `30–60 FPS` |
| **Tablette Android / iPad** | Moyenne / Élevée (DPR `1.5–2.0`) | `< 160` | `50–60 FPS` |
| **PC Windows / macOS (GPU intégré ou dédié)** | Élevée (DPR `<= 2.0`, ombres PCFSoft `1024–2048`) | `< 180` | `60 FPS` |
| **Environnement sans GPU (rendu logiciel)** | Garde automatique `isSoftwareGl` (`afterDraw` cadencé) | Identique | Fluide sans gel UI |
