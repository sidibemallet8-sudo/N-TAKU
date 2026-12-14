# WORLD TACO — VISION PRODUIT : MONDE OUVERT URBAIN 3D MULTIPLATEFORME

**Document** : `WORLD_TACO_3D_OPEN_WORLD_VISION.md`  
**Projet** : World Taco (N-TAKU)  
**Infrastructure préservée** : Firebase Auth (`gen-lang-client-0039475473`), Cloud Firestore (`ai-studio-worldtaco-88ad8ad1-5071-4f96-b45f-4abda6127e7f`, `europe-west2`), Backend HTTP Node.js/TypeScript (`/backend`).

---

## 1. Ambition Produit : Passer d'une Carte 2D à une Ville 3D Vivante

World Taco évolue d'une carte isométrique 2D sur grille (`14×14` tuiles) vers un **jeu d'exploration urbaine 3D à la troisième personne**, multiplateforme (Mobile, Tablette, PC), doté d'une **identité culturelle africaine contemporaine fusionnée avec une esthétique d'animation et de manga stylisée**.

L'expérience ne cherche pas le photoréalisme lourd et coûteux : elle vise une **direction artistique lumineuse, chaleureuse, lisible et mémorable**, capable de tourner avec fluidité aussi bien sur un smartphone Android d'entrée de gamme que sur un iPad, un MacBook ou un PC Windows.

### Piliers d'expérience
1. **Incarnation immédiate à la troisième personne** : le personnage du joueur est constamment visible dans le tiers inférieur central de l'écran, vu de dos ou de trois-quarts arrière, offrant une vue dégagée sur l'architecture, les rues, le marché et l'horizon.
2. **Ville africaine vivante et singulière** : loin des métropoles génériques vides, chaque quartier possède sa palette architecturale, ses sons, ses odeurs visuelles, ses commerçants, ses passants et sa faune urbaine.
3. **Personnalisation 3D profonde et évolutive** : un créateur modulaire 3D complet permettant de sculpter son identité (visage, coiffures africaines et manga, streetwear, tenues wax, chaussures, accessoires, équipements) adossé à un catalogue conçu pour accueillir des centaines puis des milliers d'objets originaux.
4. **Accessibilité multiplateforme native** : ergonomie pensée simultanément pour **téléphone (Android/iPhone)**, **tablette (Android/iPad)** et **ordinateur (Windows/macOS)** avec détection adaptative et réglage manuel.
5. **Continuité totale du projet** : aucune rupture de compte, de profil, de TacoCoins, de messagerie ni de sécurité Firestore.

---

## 2. Direction Caméra & Sensations de Jeu (Troisième Personne)

La caméra s'inspire des standards modernes de l'exploration open-world à la troisième personne (sans reprendre aucun actif ni interface propriétaire) :

- **Cadrage par défaut** : caméra positionnée derrière le personnage (distance réglable de `3,5 m` à `10,5 m`, défaut `6,2 m`), légèrement en hauteur (`~2,2 m`–`2,9 m`), regardant légèrement au-dessus des épaules (`y + 1,45 m`) pour placer le héros dans le tiers bas central et dégager 70 % du cadre sur la rue devant lui.
- **Orbite libre 360°** :
  - *Ordinateur* : glisser-déposer à la souris (ou verrouillage pointeur optionnel) pour tourner horizontalement (`yaw`) et verticalement (`pitch` borné entre `-14°` et `+58°`), molette ou touche `C` pour régler la distance.
  - *Mobile & Tablette* : glisser tactile sur la moitié droite de l'écran pour pivoter librement autour du personnage, pincement ou bouton caméra pour ajuster le recul.
- **Observation libre sans déplacement forcé** : le joueur peut tourner la caméra pour admirer son visage, ses tenues ou la rue autour de lui sans faire pivoter immédiatement son personnage ; dès qu'il avance, le personnage s'oriente avec fluidité dans la direction visée par la caméra.
- **Anti-clipping & collision de caméra** : un lancer de rayon (*raycast*) continu entre le pivot du joueur et la position cible de la caméra détecte murs, façades et toitures et rapproche la caméra avec amortissement exponentiel (`1 - e^(-k·dt)`), garantissant que la vue ne traverse jamais un bâtiment ni le sol.

---

## 3. Identité Urbaine : La Ville Africaine Vivante de World Taco

### A. Architecture & Tissu Urbain Cohérent
Chaque quartier repose sur une vraie trame urbaine hiérarchisée :
- **Axes principaux** : avenues asphaltées à deux voies avec marquages au sol, passages piétons zébrés, trottoirs surélevés et bordures.
- **Ruelles secondaires & placettes** : venelles piétonnes pavées, cours intérieures, places ombragées.
- **Bâtiments composés et lisibles** (jamais de simples cubes) :
  - Maisons individuelles en enduit ocre, corail, sable et indigo avec vérandas, volets, balcons et parapets de toit.
  - Immeubles urbains à étages avec balcons, enseignes et commerces en rez-de-chaussée.
  - Boutiques spécialisées (*Boutique Wax & Mode*, *Atelier Artisans & Accessoires*) avec auvents, vitrines et entrées praticables.
  - Restaurants et maquis (*Saveurs du Soleil*) avec terrasse, pergola, tables, chaises et lanternes chaudes.
  - Écoles et Académie des Citoyens avec parvis, colonnades et cour arborée.
  - Bâtiments publics (Antenne Civique / Mairie de quartier avec tour d'horloge servant de repère visuel dès l'apparition).

### B. Le Grand Marché Africain (Cœur du Prototype)
Lieu emblématique du premier quartier jouable :
- Étals en bois coiffés de **toiles wax et géométriques colorées** (rouge/or, indigo/ocre, émeraude/safran).
- Présentoirs garnis de **légumes et fruits 3D reconnaissables** : pyramides de tomates rouges, oignons dorés et pourpres, pommes de terre, mangues, oranges, bananes, pastèques et **paniers tressés**.
- **Vendeurs et vendeuses animés** interagissant avec le joueur par dialogues contextuels, anecdotes de quartier et accès boutiques.
- Circulation piétonne vivante, discussions entre habitants sur la place et circulation maîtrisée autour du parvis.

### C. Nature, Mobilier Urbain & Lumière Évolutive
- **Végétation variée** : baobab monumental sur la place centrale, palmiers élancés à palmes courbées, acacias d'ombrage, massifs fleuris (hibiscus, bougainvilliers), herbes instanciées.
- **Mobilier urbain** : lampadaires en fer forgé, bancs en bois et pierre, bornes de voirie, fontaine centrale, caisses de livraison regroupées naturellement près des échoppes.
- **Atmosphère évolutive** : cycle lumineux sélectionnable (*Matin Doré*, *Midi Tropical*, *Coucher de Soleil*, *Soirée Animée*) avec éclairage chaud/froid contrasté, brouillard d'horizon harmonisé et allumage automatique des lampadaires le soir.

### D. Vie Animale Urbaine
- **Chiens de quartier** trottinant autour de la place et remuant la queue près des habitants.
- **Chats** rôdant près du maquis et des ruelles ombragées.
- **Oiseaux** planant en cercles au-dessus du marché et sautillant près de la fontaine.

---

## 4. Personnages 3D Stylisés, Animations & Créateur Modulaire

### Style Artistique
Proportions héroïques stylisées (inspiration animation/manga moderne), silhouettes lisibles de dos comme de face, teintes de peau riches et naturelles, yeux expressifs, coiffures volumétriques et matériaux PBR nuancés (tissus mats, cuirs satinés, détails métalliques brillants).

### Animations du Personnage Principal
Toutes synchronisées sur la vitesse réelle (aucun glissement de pieds) :
- **Arrêt (Idle)** : respiration douce, léger balancement et micro-mouvements de tête.
- **Marche & Course** : cycle de foulée proportionnel à la distance parcourue, inclinaison du buste en sprint, balancement naturel des bras.
- **Rotation** : orientation souple du bassin et des épaules vers la direction de déplacement.
- **Saut** : compression au décollage, posture aérienne, amorti à l'atterrissage (avec *coyote time* et *jump buffer*).
- **Interaction, Gestes & Réactions** : salut amical, geste d'interaction avec un marchand ou un lieu, réaction joyeuse avec les animaux et habitants.

### Créateur de Personnages & Catalogue Évolutif
Organisé autour de **6 familles modulaires** :
1. **Visage** : forme, carnation, yeux, sourcils, nez, bouche, expression, détails du visage.
2. **Cheveux** : coupes courtes/dégradés, cheveux bouclés, tresses/locs, cheveux longs, coupes manga, chignon samouraï, couleurs et accessoires capillaires.
3. **Vêtements** : t-shirts, vestes wax/streetwear, pantalons, tenues complètes urbaines, sportives, animé et fantastiques.
4. **Chaussures** : baskets montantes, bottes urbaines, chaussures de sport, modèles originaux.
5. **Accessoires** : lunettes, colliers, bracelets, sacs à dos/bandoulière, bijoux, couvre-chefs.
6. **Équipements** : montre holographique, sacoche d'explorateur, anneau d'aura, panier du marché.

Chaque article du catalogue dispose d'un schéma structuré (`id`, `category`, `name`, `description`, `modelKey`, `rarity`, `price`, `availability`, `unlockCondition`, `collection`, `compatibility`) conçu pour accueillir des centaines puis des milliers de références originales sans jamais recourir à des actifs sous licence tierce.

---

## 5. Multiplateforme : 3 Configurations Ergonomiques

| Plateforme | Contrôles Déplacement | Contrôle Caméra | Actions & Interface |
| :--- | :--- | :--- | :--- |
| **Mobile** (Android / iPhone) | Joystick virtuel analogique à gauche (zone tactile généreuse) | Glisser tactile sur la zone droite + bouton recul caméra | Boutons espacés à droite (`Sauter`, `Courir`, `Interagir`, `Geste`) ; barre haute compacte (`≤ 15 %` hauteur) |
| **Tablette** (Android / iPad) | Joystick gauche repositionné en zone pouce naturel | Orbite tactile large + réglage rapide distance/heure | Arc de boutons d'action à droite + accès direct Créateur 3D & Qualité |
| **Ordinateur** (Windows / macOS) | **ZQSD** + **WASD** + Flèches | Glisser souris ou Pointer Lock optionnel + Molette / `C` | `Espace` Sauter · `Maj` Courir · `E` Interagir · `G` Geste · `K` Personnage · `H` Masquer HUD |

---

## 6. Relation avec les 8 Quartiers Existants de World Taco

Les 8 quartiers de `src/data/worldData.ts` sont conservés comme ossature narrative et géographique de Neo-Taco Prime. Le premier prototype 3D matérialise la zone **Quartier Commercial & Grand Marché** interconnectée à la place civique, tout en permettant de basculer à tout moment vers la carte isométrique 2D existante et vers les 8 quartiers, les profils, les TacoCoins, le chat de quartier et la messagerie privée.
