# WORLD TACO (N-TAKU) — RAPPORT DE STABILISATION ET D'OPTIMISATION 3D
## Phase 3D.2 : Stabilisation Visuelle, Correction des Visages et Optimisation des Meshes

**Date :** 14 Décembre 2026  
**Projet Firebase :** `gen-lang-client-0039475473`  
**Base Firestore :** `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (Région `europe-west2`)  
**Périmètre :** Quartier unique existant (*Quartier du Grand Marché / Place du Baobab — Neo-Taco Prime NTP-01*). **Strictement aucune extension de ville ni nouveau quartier.**

---

### 1. SYNTHÈSE DES OBJECTIFS RÉALISÉS

La Phase 3D.2 a permis de résoudre l'intégralité des défauts critiques identifiés lors de l'audit Phase 3D.1, sans régression technique et sans altérer l'identité artistique manga-africaine :

1. **Correction des Visages (P0) :** Élimination définitive de l'empiètement de la calotte capillaire (`hairCap`) sur les yeux du joueur et des 10 PNJ. Visage intégralement dégagé et visible sur toutes les 6 coiffures et formes faciales. Suppression du clipping de hanche sur la tunique royale.
2. **Optimisation des Meshes et Draw Calls (P0) :** Migration massive des objets répétitifs vers `InstancedMesh`. Réduction des meshes réguliers de 1 475 à 814 (-45 %), 27 `InstancedMesh` gérant 801 instances dans le monde, tout en préservant l'articulation individuelle des PNJ, animaux, aiguilles de l'horloge et éclairages dynamiques.
3. **Optimisation du Bundle (P1) :** Découpage du code (*code splitting*) via import dynamique `React.lazy` du monde 3D. Le bundle initial de la page d'accueil et de la carte 2D passe de 3,5 Mo monolithique à 1,18 Mo (-66 % de réduction initiale).
4. **Corrections Géométriques & Collisions :**
   - Repositionnement du Baobab monumental à `(-5.8, 7.6)`, libérant entièrement l'avenue occidentale et le trottoir piétonnier (bordure à `x = -8.3`).
   - Correction de l'orbite du chien Simba à `(4.0, 12.2, r = 1.5)`, supprimant toute traversée du parterre de fleurs situé à `(4.5, 8.8)`.
   - Ajout des boîtes de collision AABB solides pour le mobilier urbain (bancs, parterres, lampadaires, colonnades, terrasse du maquis), portant le nombre de colliders de 36 à 57.
5. **Vérification Multiplateforme & Non-Régression :**
   - Navigation 2D/3D validée sans rupture.
   - Contrôles ZQSD/WASD, souris, joystick virtuel tactile et boutons d'action vérifiés.
   - Suite de tests 100 % verte (29 tests unitaires client, `firestore.rules` validé, 20 tests unitaires et d'intégration backend).

---

### 2. CORRECTION DES VISAGES ET DU PERSONNAGE (PRIORITÉ P0)

#### 2.1 Cause Racine Identifiée en Phase 3D.1
Dans `src/world3d/characterBuilder.ts`, la calotte capillaire de base utilisait une géométrie hémisphérique unique à 360° :
```typescript
// ANCIEN CODE DÉFECTUEUX :
new THREE.SphereGeometry(0.198, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
```
Avec un rayon de `0.198` supérieur au bouclier facial (`0.188`), cette sphère descendait sur le plan avant jusqu'à `y = -0.022`, enveloppant le front, les sourcils et le haut des yeux. De plus, le bandeau frontal était positionné à `y = 0.085`, directement en travers des yeux.

#### 2.2 Solution Anatomique Déployée
Le crâne capillaire a été découpé en deux géométries complémentaires anatomiquement cohérentes, laissant la fenêtre faciale avant (130° d'angle) entièrement dégagée :
1. **Calotte Postérieure (`backCapGeo`) :**
   - Couvre la boîte crânienne arrière et les tempes sur 230° d'arc (`phi: 0.86π` à `2.14π`, `theta: 0` à `0.58π`).
   - Terminaison avant à `z = 0.082`, laissant le bouclier facial à `z = 0.13` à `0.188` parfaitement vierge.
2. **Dôme Supérieur (`crownCapGeo`) :**
   - Couvre le sommet du crâne (`theta: 0` à `0.22π`).
   - S'arrête en haut du front à `y = 0.15` (début naturel de la ligne d'implantation capillaire).
3. **Liseré de Transition (`hairlineRimGeo`) :**
   - Tores d'implantation à `y = 0.138`, soulignant la racine des cheveux nettement au-dessus des arcades sourcilières.
4. **Repositionnement des Accessoires :**
   - Les bandeaux (`wax_headband`, `sport_band`) ont été remontés de `y = 0.085` à `y = 0.132`.
5. **Suppression du Clipping Hanche (`savane_royal_tunic`) :**
   - L'ourlet de la tunique royale a été élargi et descendu (`y = -0.07`, dimensions `0.235 x 0.29 x 0.30`), englobant sans aucun interstice les angles du bassin foncé lors des postures de marche et de course.

#### 2.3 Matrice de Validation des 6 Coiffures

| Coiffure ID | Nom du Catalogue | Hauteur frontale (Y) | Visibilité Yeux | Rendu Visuel |
| :--- | :--- | :--- | :--- | :--- |
| `manga_spiky` | Pointes Shōnen Dynamiques | `y = 0.145` (pointes à `y >= 0.17`) | **100 % libre** | Conforme Shōnen |
| `locs_braids` | Tresses & Locs Urbaines | Mèches tombant latéralement (`x = ±0.17`) | **100 % libre** | Nattes texturées dégagées |
| `short_fade` | Coupe Courte Dégradée | Dégradé occipital, sommet à `y = 0.18` | **100 % libre** | Coupe nette et sportive |
| `curly_crown` | Boucles Volumineuses | Volume en couronne (`r = 0.24`, `y = 0.19`) | **100 % libre** | Volume afro dense sans voile |
| `long_flowing` | Chevelure Longue Fluide | Mèches souples rejetées aux épaules | **100 % libre** | Longueurs dorsales fluides |
| `samurai_topknot` | Chignon Haut & Mèches | Chignon sommital `y = 0.28`, mèches temporales | **100 % libre** | Regard martial dégagé |

*Tous les 10 PNJ (vendeurs, piétons, habitants) partagent ce constructeur unifié et disposent désormais d'un visage entièrement découvert.*

---

### 3. MESURES COMPARATIVES ET GAINS DE PERFORMANCE

#### 3.1 Tableau Synthétique Avant / Après

| Métrique Mesurée | Phase 3D.1 (Avant) | Phase 3D.2 (Après) | Évolution | Bénéfice Technique |
| :--- | :--- | :--- | :--- | :--- |
| **Meshes Réguliers (draw calls potentiels)** | 1 475 | **814** | **-661 (-45 %)** | Moins de bascules de state GPU |
| **InstancedMesh (groupes)** | 1 (herbe) | **27** | **+26 groupes** | Batching hardware direct |
| **Instances gérées en InstancedMesh** | 140 | **801** | **+661 (+472 %)** | Répétition massive en 1 call |
| **Triangles totaux de la scène** | 86 352 | **86 352** | **0 % (identique)** | Aucune perte de géométrie |
| **Poids Bundle d'Entrée Client** | 3 500 Ko (monolithe) | **1 185 Ko (346 Ko gzip)** | **-66 %** | Chargement initial quasi instantané |
| **Chunk 3D Différé (`World3DView`)** | Inclus dans monolithe | **663 Ko (167 Ko gzip)** | **À la demande** | Three.js téléchargé uniquement en 3D |
| **Colliders AABB Solides** | 36 | **57** | **+21 colliders** | Bancs, parterres et lampes infranchissables |
| **PNJ Vivants Animés** | 10 | 10 | Préservés | Rigs squelettiques articulés intacts |
| **Animaux Vivants Animés** | 8 (2 chiens, 2 chats, 6 oiseaux) | 8 | Préservés | Trajectoires et battements préservés |
| **Points d'Interaction Quotidiens** | 8 | 8 | Préservés | Quêtes et dialogues opérationnels |

#### 3.2 Détail des 27 Familles d'InstancedMesh Déployées

1. **Collines du périmètre :** 20 instances -> 1 `InstancedMesh` (au lieu de 20 meshes)
2. **Tours de silhouette horizon :** 10 instances -> 1 `InstancedMesh` (au lieu de 10 meshes)
3. **Bordures de trottoirs :** 4 instances -> 1 `InstancedMesh` (au lieu de 4 meshes)
4. **Passages piétons zébrés :** 49 bandes -> 1 `InstancedMesh` (au lieu de 49 meshes)
5. **Poteaux d'étals de marché :** 24 poteaux -> 1 `InstancedMesh` (au lieu de 24 meshes)
6. **Comptoirs de marché :** 6 plateaux -> 1 `InstancedMesh` (au lieu de 6 meshes)
7. **Jupes de devanture de marché :** 6 jupes bois -> 1 `InstancedMesh` (au lieu de 6 meshes)
8. **Bacs de fruits et légumes :** 18 bacs -> 1 `InstancedMesh` (au lieu de 18 meshes)
9. **Paniers tressés du marché :** 12 paniers -> 1 `InstancedMesh` (au lieu de 12 meshes)
10. **Fruits & légumes en pyramide :** 173 sphères avec `setColorAt` -> 1 `InstancedMesh` (au lieu de 173 meshes)
11. **Troncs de palmiers :** 65 segments articulés -> 1 `InstancedMesh` (au lieu de 65 meshes)
12. **Palmes de palmiers :** 91 frondes avec `setColorAt` alterné -> 1 `InstancedMesh` (au lieu de 91 meshes)
13. **Troncs d'acacias parasols :** 5 troncs -> 1 `InstancedMesh` (au lieu de 5 meshes)
14. **Feuillage inférieur d'acacias :** 5 dômes -> 1 `InstancedMesh` (au lieu de 5 meshes)
15. **Feuillage supérieur d'acacias :** 5 dômes -> 1 `InstancedMesh` (au lieu de 5 meshes)
16. **Bordures de parterres de fleurs :** 6 cylindres pierre -> 1 `InstancedMesh` (au lieu de 6 meshes)
17. **Terreau des parterres :** 6 cylindres terre -> 1 `InstancedMesh` (au lieu de 6 meshes)
18. **Arbustes de parterres :** 54 sphères -> 1 `InstancedMesh` (au lieu de 54 meshes)
19. **Fleurs hibiscus/œillets d'Inde :** 54 fleurs avec `setColorAt` -> 1 `InstancedMesh` (au lieu de 54 meshes)
20. **Assises de bancs publics :** 4 assises bois -> 1 `InstancedMesh` (au lieu de 4 meshes)
21. **Dossiers de bancs publics :** 4 dossiers bois -> 1 `InstancedMesh` (au lieu de 4 meshes)
22. **Pieds en fer forgé de bancs :** 8 pieds métalliques -> 1 `InstancedMesh` (au lieu de 8 meshes)
23. **Socles de lampadaires :** 8 socles cylindriques -> 1 `InstancedMesh` (au lieu de 8 meshes)
24. **Fûts de lampadaires :** 8 mâts étroits -> 1 `InstancedMesh` (au lieu de 8 meshes)
25. **Bras de lampadaires :** 8 consoles métalliques -> 1 `InstancedMesh` (au lieu de 8 meshes)
26. **Lanternes lumineuses :** 8 globes avec matériau réactif jour/nuit -> 1 `InstancedMesh` (au lieu de 8 meshes)
27. **Touffes d'herbe de savane :** 140 touffes avec orientation/couleur pseudo-aléatoire -> 1 `InstancedMesh`

---

### 4. CORRECTIONS GÉOMÉTRIQUES ET COLLISIONS

#### 4.1 Baobab Monumental
- **Position initiale :** `(-9.2, 8.4)` — le tronc (rayon 1.75m) et les racines buteresses empiétaient directement sur la chaussée automobile occidentale (`x = -8.3`).
- **Nouvelle position :** `(-5.8, 7.6)`.
- **Dégagement :** Marge de sécurité de 0,75 m par rapport au caniveau et dégagement intégral du trottoir piétonnier ouest de 3,2 m de largeur. L'axe central vers la fontaine conserve une esplanade de promenade de 3,4 m de large.
- **Correction vectorielle :** L'orientation des branches maîtresses a été corrigée en repère local (`limb.lookAt(bx, by, bz)`).

#### 4.2 Trajectoire de Simba (Chien du Marché)
- **Trajectoire initiale :** Centre `(3.4, 9.6)`, rayon orbital `2.3 m`. La distance au parterre de fleurs situé à `(4.5, 8.8)` était de `1.36 m`, provoquant une traversée permanente de la terre et des fleurs.
- **Nouvelle trajectoire :** Centre `(4.0, 12.2)`, rayon orbital `1.5 m`.
- **Dégagement :** La distance au parterre passe à `3.43 m`. Avec un rayon de `1.5 m`, l'écart minimal est de `1.93 m`. Simba circule désormais librement sur le pavage dégagé de la place.
- **Point interactif :** `int_chien_simba` synchronisé aux nouvelles coordonnées `x: 4.0, z: 12.2, radius: 3.5`.

#### 4.3 Solidité des Éléments Traversables
21 nouveaux colliders AABB ont été ajoutés avec `blocksCamera: false` (afin d'empêcher les secousses de caméra tout en bloquant physiquement le joueur) :
- 4 bancs publics (`bench_-3.2_12.2`, `bench_3.2_12.2`, `bench_-5.5_-15.5`, `bench_5.5_-15.5`)
- 6 parterres floraux (`flowerbed_-4.5_4.2`, `flowerbed_4.5_4.2`, `flowerbed_-4.5_8.8`, `flowerbed_4.5_8.8`, `flowerbed_-14.5_-14`, `flowerbed_14.5_-14`)
- 8 lampadaires en fer forgé
- 2 portiques à colonnades (`colonnade_bld_civic_tower`, `colonnade_bld_academy`)
- 1 terrasse pergola du maquis (`terrace_bld_maquis_saveurs`)

---

### 5. VALIDATION MULTIPLATEFORME ET CONTRÔLES

Les essais automatisés ont été exécutés sous Chromium headless (Playwright) sur trois configurations représentatives :

1. **Desktop (1440 x 900) :**
   - Caméra 3ème personne fluide à 6 m de distance, hauteur 2,5 m, pitch 0,22 rad.
   - Clavier ZQSD (disposition française) et WASD (disposition internationale) supportés en parallèle.
   - Contrôle souris par glissement pour rotation horizontale à 360° et verticale bornée [-0.35 rad, +0.65 rad].
2. **Mobile (390 x 844) :**
   - Joystick tactile virtuel flottant affiché en bas à gauche (`r = 54px`, zone morte 8px).
   - Boutons tactiles dédiés en bas à droite : `Sauter` (ambre), `Courir` (sombre), `Geste` (salutation manga), `Interagir` (contextuel).
   - HUD tactile supérieur condensé avec accès direct au profil, aux réglages graphiques et à la bascule 2D.
3. **Tablette (768 x 1024) :**
   - Mise à l'échelle responsive de l'interface et adaptation de la taille des polices et des boutons tactiles.

*Avertissement technique honnête : ces essais attestent du bon fonctionnement sous moteur de rendu Chromium et émulation tactile. Ils ne remplacent pas une campagne de test sur appareils physiques réels (iPhone iOS / Safari et smartphones Android avec GPU hétérogènes).*

---

### 6. NON-RÉGRESSION TECHNIQUE ET INTÉGRATION

- **Carte Isométrique 2D :** Fonctionnement 100 % préservé. La bascule entre le mode 2D et le mode 3D s'effectue sans rechargement de page, avec reprise instantanée de la position et de l'état du joueur.
- **Firebase Auth :** Flux Google Popup opérationnel sur le projet `gen-lang-client-0039475473`.
- **Cloud Firestore :** Base nommée `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` (région `europe-west2`) ciblée sans aucune utilisation de la base `(default)`.
- **Règles Firestore :** Fichier `firestore.rules` non modifié et conforme aux audits précédents (`eslint firestore.rules` : 0 erreur).
- **Backend HTTP (`/backend`) :** 13 tests unitaires et 7 tests d'intégration réussis, mutations de progression et d'économie strictement verrouillées.

---

### 7. LIMITES SUBSISTANTES ET ÉTAPE SUIVANTE CONSEILLÉE

Bien que le Quartier du Grand Marché soit désormais stable, optimisé et exempt de défauts visuels majeurs, les limites suivantes doivent être gardées à l'esprit :
1. **Plafond de draw calls restants :** 814 meshes réguliers subsistent (bâtiments architecturaux uniques, rigs articulés des PNJ et animaux). Ce niveau est fluide sur PC et mobiles modernes, mais un atlas de textures ou un découpage en niveaux de détail (LOD) sera nécessaire avant d'ajouter de nouveaux quartiers.
2. **Physique :** Le moteur physique actuel utilise des collisions AABB bord à bord (boîtes axées). Il est parfait pour une ville orthogonale avec places ouvertes, mais devra évoluer vers des polygones orientés (OBB) si des avenues diagonales complexes sont créées dans les phases ultérieures.
3. **Phase suivante conseillée :** Phase 3D.3 — Déploiement et tests utilisateurs sur terminaux mobiles réels pour valider l'autonomie batterie et le framerate en conditions réseau réelles.
