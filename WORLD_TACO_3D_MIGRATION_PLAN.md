# WORLD TACO — PLAN DE MIGRATION PROGRESSIF VERS LE MONDE OUVERT 3D

**Document** : `WORLD_TACO_3D_MIGRATION_PLAN.md`  
**Principe directeur** : **Migration progressive sans destruction** — chaque étape livre une valeur jouable vérifiable tout en préservant intégralement Firebase Auth, Cloud Firestore, les profils, la progression, les TacoCoins, les 8 quartiers, les règles de sécurité et le backend HTTP (`/backend`).

---

## 1. Architecture Cible & Cohabitation Propre

```text
src/
├── components/
│   ├── map/IsometricWorldMap.tsx         # PRÉSERVÉ (mode Carte 2D classique accessible à tout moment)
│   └── world3d/
│       ├── World3DView.tsx               # Conteneur React mince + HUD adaptatif Mobile/Tablette/PC
│       ├── TouchControlsOverlay.tsx      # Joystick analogique gauche + boutons d'action droite (Mobile/Tablette)
│       └── CharacterCreator3DModal.tsx   # Créateur de personnage 3D temps réel + catalogue extensible
├── world3d/
│   ├── cameraMath.ts                     # Caméra 3e personne (orbite, amortissement, collision murs/sol)
│   ├── collisionPhysics.ts               # Physique joueur (ZQSD/WASD, marche/course/saut, glissement AABB)
│   ├── platformInput.ts                  # Détection & profils Mobile / Tablette / Ordinateur + touches
│   ├── catalog3d.ts                      # Schéma évolutif & catalogue modulaire 6 catégories
│   ├── textures.ts                       # Textures PBR procédurales (stuc, asphalte, pavés, wax, herbe)
│   ├── characterBuilder.ts               # Rig 3D stylisé articulé + animations + personnalisation modulaire
│   ├── cityBuilder.ts                    # Quartier urbain africain 3D (Marché, boutiques, maquis, école, faune, PNJ)
│   └── world3d.test.ts                   # Tests unitaires automatisés (caméra, collisions, physique, catalogue)
```

### Garanties de non-régression
- `firestore.rules` : **aucune modification**.
- `firebase-applet-config.json` & base `ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f` : **aucune modification**.
- `/backend` : **aucune modification**.
- `IsometricWorldMap.tsx`, `DistrictChat.tsx`, `PrivateMessagesView.tsx`, `ProMailView.tsx`, `HomeArsenalView.tsx`, `LifeHistoryView.tsx` : **entièrement préservés**.

---

## 2. Feuille de Route par Étapes

### Étape 1 — Prototype 3D Jouable Fondateur *(Livrée dans cette phase)*
- **Moteur Three.js découplé** : initialisation WebGL2 unique hors cycle de rendu React, `RoomEnvironment` PBR, détection automatique `isSoftwareGl`, gestion `webglcontextlost`, qualité réglable (`Basse / Moyenne / Élevée`).
- **Caméra 3e personne complète** : derrière/au-dessus du personnage, orbite horizontale et verticale, distance réglable, observation libre, collision anti-clipping avec tous les bâtiments et étals.
- **Personnage 3D stylisé & animé** : rig hiérarchique articulé (tête, visage expressif, cheveux, torse, bras, jambes, chaussures, accessoires, équipements) avec animations fluides de marche, course, arrêt, rotation, saut, interaction, geste et réaction.
- **Première zone urbaine africaine vivante** :
  - *Grand Marché Africain* (étals wax, tomates, oignons, pommes de terre, fruits, paniers, vendeurs).
  - *Avenue du Soleil* (asphalte, marquages, passages piétons, trottoirs, lampadaires) et *Place du Baobab* (baobab, fontaine, bancs, fleurs).
  - *Boutique Wax & Mode*, *Maquis Saveurs du Soleil*, *École & Académie*, *Antenne Civique* (tour repère), maisons individuelles et immeubles résidentiels.
  - Habitants qui discutent et marchent + chiens, chats et oiseaux animés.
  - Cycle lumineux réglable (*Matin Doré*, *Midi Tropical*, *Coucher de Soleil*, *Soirée Animée*).
- **Contrôles multiplateformes** : Mobile (joystick + boutons droits + orbite tactile), Tablette (disposition élargie), Ordinateur (ZQSD + WASD + Flèches + Souris + raccourcis), avec sélecteur manuel de prévisualisation.
- **Créateur de personnages 3D modulaire** : 6 catégories complètes + catalogue extensible avec métadonnées (ID, rareté, prix, collection, compatibilité) et aperçu 3D en direct.
- **Validation** : tests unitaires automatisés + vérification réelle sur navigateur (Desktop, Tablette, Mobile).

### Étape 2 — Streaming de Quartiers, LOD Avancé & Intérieurs Complets
- Découpage spatial de Neo-Taco Prime en **cellules/chunks de `120 m × 120 m`** chargés et déchargés progressivement autour du joueur.
- Activation de `THREE.LOD` multi-niveaux (Haute détail `< 35 m`, Moyenne `35–85 m`, Silhouette basse `> 85 m`) et occlusion par secteur.
- Intérieurs explorables fluides (Boutiques, Maquis, Maison personnelle, Mairie) via transition douce ou chargement local sans écran noir brutal.
- Connexion des 8 quartiers de `worldData.ts` par boulevards continus et station de transit rapide.

### Étape 3 — Pipeline Industriel d'Actifs 3D (glTF / Draco / KTX2) & Squelettes
- Mise en place d'un squelette unifié (rig humanoïde standardisé compatible retargeting d'animations) pour combiner des vêtements et coiffures `.glb` externes sans déformation.
- Chargement progressif des ressources cosmétiques à la demande avec cache IndexedDB/PWA pour préserver les données mobiles.
- Extension du catalogue vers 100+ puis 1 000+ références thématiques originales (*Culture Urbaine*, *Animé*, *Savane Royale*, *Sport*, *Fantaisie*, *Sci-Fi*).

### Étape 4 — Multijoueur 3D Temps Réel & Économie Serveur Autoritaire
- Synchronisation des positions 3D `(x, y, z, yaw, animState)` des joueurs présents dans le même quartier (interpolation côté client pour des mouvements fluides, sans surcharger les quotas Firestore).
- Connexion du catalogue cosmétique et des récompenses d'exploration/missions aux routes sécurisées du backend HTTP `/backend` (achats TacoCoins vérifiés côté serveur, inventaire persistant, contrôle d'authenticité).
- Évolution optionnelle de `firestore.rules` (uniquement sur autorisation dédiée ultérieure) pour persister la configuration 3D complète du personnage dans le profil cloud.

---

## 3. Critères d'Acceptation du Prototype (Étape 1)

1. Le joueur voit son personnage 3D animé dans la partie basse centrale, avec une caméra 3e personne fluide derrière lui.
2. La caméra pivote librement à 360°, ajuste sa distance et ne traverse pas les bâtiments.
3. La zone urbaine africaine (Grand Marché avec légumes/fruits/paniers/vendeurs, rues, trottoirs, maisons, boutiques, restaurant, école, nature, habitants, chiens, chats, oiseaux) est vivante, cohérente et sans éléments flottants.
4. Le jeu est utilisable sur **Téléphone**, **Tablette** et **Ordinateur** (ZQSD + WASD + souris + joystick/tactile).
5. Le créateur de personnages 3D modifie réellement le modèle 3D en direct sur les 6 catégories.
6. Les systèmes existants (Auth Google, Firestore, Carte 2D, Chat, Messages, Profil, Backend) restent intacts et fonctionnels.
