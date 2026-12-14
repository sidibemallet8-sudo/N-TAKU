/**
 * Living African-Inspired Stylized 3D Urban District ("Quartier du Grand Marché — Neo-Taco Prime").
 * Builds:
 *  - Coherent avenues, sidewalks, curbs, intersection & pedestrian zebra crosswalks
 *  - Grand Marché Africain (wax-patterned awnings, wooden tables, woven baskets, tomatoes, onions, potatoes, fruits)
 *  - Composite multi-part architecture: Individual Houses, Multi-story Buildings, Boutiques,
 *    Maquis/Restaurant with terrace, School/Academy, Civic Clock Tower Landmark
 *  - Nature & street furniture: Monumental Baobab, curved Palms, Acacias, flowerbeds,
 *    InstancedMesh savanna grass, benches, streetlamps, fountain
 *  - Living 3D inhabitants (vendors, chatting pairs, walking pedestrians)
 *  - Articulated 3D animal life (dogs, cats, soaring & perched birds)
 *  - Dynamic Time-of-Day lighting & horizon fog continuity
 */

import * as THREE from 'three';
import { AABB } from './cameraMath';
import { InteractablePoint, UrbanZone, WorldBounds } from './collisionPhysics';
import { Character3DConfig, DEFAULT_CHARACTER_3D } from './catalog3d';
import { animateCharacterRig, buildCharacter3D, CharacterRig3D } from './characterBuilder';
import { WorldTexturePack } from './textures';

export type TimeOfDayPreset = 'morning' | 'noon' | 'sunset' | 'evening';

interface AnimatedNpc {
  rig: CharacterRig3D;
  kind: 'vendor' | 'chat' | 'walker';
  baseX: number;
  baseZ: number;
  baseYaw: number;
  waypoints?: Array<{ x: number; z: number }>;
  wpIdx: number;
  walkDist: number;
  speed: number;
  phaseOffset: number;
}

interface AnimatedAnimal {
  group: THREE.Group;
  kind: 'dog' | 'cat' | 'bird_fly' | 'bird_ground';
  parts: {
    tail?: THREE.Object3D;
    legs?: THREE.Object3D[];
    leftWing?: THREE.Object3D;
    rightWing?: THREE.Object3D;
    head?: THREE.Object3D;
  };
  centerX: number;
  centerZ: number;
  orbitRadius: number;
  altitude: number;
  speed: number;
  phase: number;
}

export interface BuiltUrbanWorld {
  colliders: AABB[];
  bounds: WorldBounds;
  zones: UrbanZone[];
  interactables: InteractablePoint[];
  spawnPoint: { x: number; z: number; yaw: number };
  update: (elapsed: number, dt: number) => void;
  applyTimeOfDay: (preset: TimeOfDayPreset) => void;
  setQualityLevel: (level: 'low' | 'medium' | 'high') => void;
  dispose: () => void;
}

export const WORLD_BOUNDS: WorldBounds = {
  minX: -42,
  maxX: 42,
  minZ: -40,
  maxZ: 40,
};

export const URBAN_ZONES: UrbanZone[] = [
  {
    id: 'grand_marche',
    name: 'Grand Marché Africain',
    tagline: 'Étals wax, fruits, légumes & vendeurs',
    minX: -14,
    maxX: 14,
    minZ: -11,
    maxZ: 5,
  },
  {
    id: 'place_baobab',
    name: 'Place du Baobab',
    tagline: 'Fontaine centrale, bancs & rencontres',
    minX: -11,
    maxX: 11,
    minZ: 5,
    maxZ: 20,
  },
  {
    id: 'allée_boutiques',
    name: 'Allée des Boutiques & Maquis',
    tagline: 'Mode Wax, artisanat & saveurs locales',
    minX: -32,
    maxX: -11,
    minZ: -5,
    maxZ: 18,
  },
  {
    id: 'terrasse_saveurs',
    name: 'Maquis Saveurs du Soleil',
    tagline: 'Terrasse animée, grillades & cuisine',
    minX: 11,
    maxX: 32,
    minZ: -5,
    maxZ: 18,
  },
  {
    id: 'esplanade_civique',
    name: 'Esplanade Civique & École',
    tagline: 'Antenne de quartier, horloge & Académie',
    minX: -34,
    maxX: 34,
    minZ: -38,
    maxZ: -11,
  },
  {
    id: 'quartier_residentiel',
    name: 'Quartier Résidentiel',
    tagline: 'Maisons ocre, jardins & vie de quartier',
    minX: -42,
    maxX: 42,
    minZ: 20,
    maxZ: 40,
  },
];

export function buildAfricanUrbanWorld(
  scene: THREE.Scene,
  textures: WorldTexturePack,
  isSoftwareGl: boolean,
): BuiltUrbanWorld {
  const worldRoot = new THREE.Group();
  scene.add(worldRoot);

  const colliders: AABB[] = [];
  const interactables: InteractablePoint[] = [];
  const npcs: AnimatedNpc[] = [];
  const animals: AnimatedAnimal[] = [];
  const lampBulbs: THREE.MeshStandardMaterial[] = [];
  const windowGlowMats: THREE.MeshStandardMaterial[] = [];
  const warmStreetLights: THREE.PointLight[] = [];
  const detailPropsGroup = new THREE.Group();
  worldRoot.add(detailPropsGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const dummy = new THREE.Object3D();
  const cColor = new THREE.Color();

  const castShadow = !isSoftwareGl;

  // --- SHARED PBR MATERIALS ---
  const matAsphalt = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltMap,
      color: 0xffffff,
      roughness: 0.88,
      metalness: 0.04,
    }),
  );
  const matSidewalk = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.sidewalkMap,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.02,
    }),
  );
  const matGrass = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.grassMap,
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0,
    }),
  );
  const matLaterite = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.lateriteMap,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );
  const matCurb = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c4b196', roughness: 0.85, metalness: 0.02 }),
  );
  const matCrosswalk = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#f5efe4',
      roughness: 0.78,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const matWoodDark = trackMat(
    new THREE.MeshStandardMaterial({ color: '#5c3a21', roughness: 0.82, metalness: 0.04 }),
  );
  const matWoodWarm = trackMat(
    new THREE.MeshStandardMaterial({ color: '#8c5a32', roughness: 0.78, metalness: 0.04 }),
  );
  const matWroughtIron = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.32, metalness: 0.78 }),
  );
  const matTerracottaRoof = trackMat(
    new THREE.MeshStandardMaterial({ color: '#a8442a', roughness: 0.72, metalness: 0.05 }),
  );
  const matStone = trackMat(
    new THREE.MeshStandardMaterial({ color: '#d6c4a8', roughness: 0.80, metalness: 0.03 }),
  );
  const matWater = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#22a6b3',
      roughness: 0.14,
      metalness: 0.18,
    }),
  );
  const matFoliageDeep = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3b6e28', roughness: 0.86, metalness: 0.02 }),
  );
  const matFoliageLight = trackMat(
    new THREE.MeshStandardMaterial({ color: '#598c32', roughness: 0.84, metalness: 0.02 }),
  );
  const matBark = trackMat(
    new THREE.MeshStandardMaterial({ color: '#6b4c35', roughness: 0.94, metalness: 0.0 }),
  );
  const matBasket = trackMat(
    new THREE.MeshStandardMaterial({ color: '#c6934b', roughness: 0.90, metalness: 0.02 }),
  );
  const waxAwningMats = textures.waxPatterns.map(tex =>
    trackMat(
      new THREE.MeshStandardMaterial({
        map: tex,
        color: 0xffffff,
        roughness: 0.75,
        metalness: 0.04,
        side: THREE.DoubleSide,
      }),
    ),
  );

  const makeStuccoMat = (hex: string) =>
    trackMat(
      new THREE.MeshStandardMaterial({
        color: hex,
        bumpMap: textures.stuccoBump,
        bumpScale: 0.045,
        roughness: 0.86,
        metalness: 0.02,
      }),
    );

  const matStuccoOchre = makeStuccoMat('#e3b16d');
  const matStuccoCoral = makeStuccoMat('#d87b59');
  const matStuccoSand = makeStuccoMat('#ecd7b7');
  const matStuccoIndigo = makeStuccoMat('#3d5a80');
  const matStuccoSage = makeStuccoMat('#87a37e');
  const matStuccoCream = makeStuccoMat('#f2e4ce');

  const matWindowDay = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#25435e',
      emissive: '#ffb74d',
      emissiveIntensity: 0.08,
      roughness: 0.18,
      metalness: 0.65,
    }),
  );
  windowGlowMats.push(matWindowDay);

  const matLampBulb = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#fff4d2',
      emissive: '#fbbf24',
      emissiveIntensity: 0.35,
      roughness: 0.2,
    }),
  );
  lampBulbs.push(matLampBulb);

  const addBoxCollider = (
    id: string,
    cx: number,
    cz: number,
    w: number,
    d: number,
    h: number,
    blocksCamera = true,
  ) => {
    colliders.push({
      id,
      minX: cx - w / 2,
      maxX: cx + w / 2,
      minY: 0,
      maxY: h,
      minZ: cz - d / 2,
      maxZ: cz + d / 2,
      blocksCamera,
    });
  };

  // --- 1. LIGHTING RIG (WARM SUN KEY + COOL SKY/WARM GROUND HEMI + HORIZON FOG) ---
  const hemiLight = new THREE.HemisphereLight(0x9bd3ff, 0xa87544, 0.72);
  hemiLight.position.set(0, 60, 0);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
  sunLight.position.set(36, 48, 28);
  sunLight.castShadow = castShadow;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 5;
  sunLight.shadow.camera.far = 140;
  const shadowExtent = 46;
  sunLight.shadow.camera.left = -shadowExtent;
  sunLight.shadow.camera.right = shadowExtent;
  sunLight.shadow.camera.top = shadowExtent;
  sunLight.shadow.camera.bottom = -shadowExtent;
  sunLight.shadow.bias = -0.0005;
  sunLight.shadow.normalBias = 0.025;
  scene.add(sunLight);

  const rimFill = new THREE.DirectionalLight(0x7cc4fa, 0.42);
  rimFill.position.set(-34, 24, -30);
  scene.add(rimFill);

  // --- 2. EXTENDED NATURAL TERRAIN & HORIZON HILLS (NO FLOATING BOX IN A VOID!) ---
  const outerGround = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(210, 48)), matLaterite);
  outerGround.rotation.x = -Math.PI / 2;
  outerGround.position.y = -0.06;
  outerGround.receiveShadow = true;
  worldRoot.add(outerGround);

  // Playable urban green/savanna lawn base
  const lawnBase = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(118, 118)), matGrass);
  lawnBase.rotation.x = -Math.PI / 2;
  lawnBase.position.y = -0.025;
  lawnBase.receiveShadow = true;
  worldRoot.add(lawnBase);

  // Distant savanna hills & city skyline silhouettes around the perimeter (InstancedMesh)
  const hillMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#9c6b49', roughness: 0.95, metalness: 0 }),
  );
  const skylineMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#786e68', roughness: 0.88, metalness: 0.05 }),
  );

  const hillGeo = trackGeo(new THREE.ConeGeometry(20, 11, 7));
  const hillsInst = new THREE.InstancedMesh(hillGeo, hillMat, 20);
  hillsInst.castShadow = false;
  hillsInst.receiveShadow = false;
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2;
    const dist = 78 + (i % 3) * 14;
    dummy.position.set(Math.cos(angle) * dist, 3.2, Math.sin(angle) * dist);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1.5, 0.7, 1.3);
    dummy.updateMatrix();
    hillsInst.setMatrixAt(i, dummy.matrix);
  }
  hillsInst.instanceMatrix.needsUpdate = true;
  hillsInst.computeBoundingSphere();
  worldRoot.add(hillsInst);

  const towerGeo = trackGeo(new THREE.BoxGeometry(6, 1, 6));
  const towersInst = new THREE.InstancedMesh(towerGeo, skylineMat, 10);
  towersInst.castShadow = false;
  towersInst.receiveShadow = false;
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2;
    const towerH = 14 + (i % 5) * 4;
    dummy.position.set(Math.cos(angle + 0.14) * 66, towerH / 2 - 0.1, Math.sin(angle + 0.14) * 66);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, towerH, 1);
    dummy.updateMatrix();
    towersInst.setMatrixAt(i, dummy.matrix);
  }
  towersInst.instanceMatrix.needsUpdate = true;
  towersInst.computeBoundingSphere();
  worldRoot.add(towersInst);

  // --- 3. COHERENT ROAD, SIDEWALK, PLAZA & CROSSWALK NETWORK ---
  // Raised urban paved sidewalk slab (y = 0) across central district
  const centralPaving = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(72, 0.06, 70)), matSidewalk);
  centralPaving.position.set(0, -0.03, 0);
  centralPaving.receiveShadow = true;
  worldRoot.add(centralPaving);

  // Main East-West Boulevard du Marché (z = 18.5, width 7.6m)
  const ewRoadGeo = trackGeo(new THREE.PlaneGeometry(7.6, 86));
  const ewRoad = new THREE.Mesh(ewRoadGeo, matAsphalt);
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.rotation.z = Math.PI / 2;
  ewRoad.position.set(0, 0.025, 18.5);
  ewRoad.receiveShadow = true;
  worldRoot.add(ewRoad);

  // Main North-South Avenue du Soleil (x = -11.5 and x = 11.5 framing the Grand Marché!)
  [-11.5, 11.5].forEach(roadX => {
    const nsRoad = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(6.2, 76)), matAsphalt);
    nsRoad.rotation.x = -Math.PI / 2;
    nsRoad.position.set(roadX, 0.025, -2);
    nsRoad.receiveShadow = true;
    worldRoot.add(nsRoad);
  });

  // Sidewalk curb borders along roads (InstancedMesh)
  const curbGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.08, 72));
  const curbInst = new THREE.InstancedMesh(curbGeo, matCurb, 4);
  curbInst.receiveShadow = true;
  [-14.7, -8.3, 8.3, 14.7].forEach((cx, idx) => {
    dummy.position.set(cx, 0.03, -2);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    curbInst.setMatrixAt(idx, dummy.matrix);
  });
  curbInst.instanceMatrix.needsUpdate = true;
  curbInst.computeBoundingSphere();
  worldRoot.add(curbInst);

  // Crisp pedestrian zebra crosswalks at intersections & market crossings (InstancedMesh: 49 stripes in 1 draw call!)
  const stripeGeo = trackGeo(new THREE.PlaneGeometry(0.45, 2.2));
  const crosswalkInst = new THREE.InstancedMesh(stripeGeo, matCrosswalk, 49);
  crosswalkInst.receiveShadow = true;
  let cwIdx = 0;
  const cwDefs: Array<[number, number, boolean]> = [
    [-11.5, 13.4, false],
    [11.5, 13.4, false],
    [-11.5, 2.5, false],
    [11.5, 2.5, false],
    [0, 18.5, true],
    [-16.5, 18.5, true],
    [16.5, 18.5, true],
  ];
  cwDefs.forEach(([cx, cz, horizontal]) => {
    for (let i = -3; i <= 3; i++) {
      dummy.rotation.set(-Math.PI / 2, 0, horizontal ? Math.PI / 2 : 0);
      dummy.position.set(
        horizontal ? cx : cx + i * 0.85,
        0.052,
        horizontal ? cz + i * 0.85 : cz,
      );
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      crosswalkInst.setMatrixAt(cwIdx++, dummy.matrix);
    }
  });
  crosswalkInst.instanceMatrix.needsUpdate = true;
  crosswalkInst.computeBoundingSphere();
  worldRoot.add(crosswalkInst);

  // Decorative central terracotta plaza carpet around Place du Baobab & Grand Marché
  const plazaRing = new THREE.Mesh(
    trackGeo(new THREE.RingGeometry(4.2, 5.1, 32)),
    matTerracottaRoof,
  );
  plazaRing.rotation.x = -Math.PI / 2;
  plazaRing.position.set(0, 0.035, 6.5);
  worldRoot.add(plazaRing);

  // --- 4. CENTRAL LANDMARK FOUNTAIN + MONUMENTAL BAOBAB (PLACE DU BAOBAB) ---
  const buildFountain = (fx: number, fz: number) => {
    const g = new THREE.Group();
    g.position.set(fx, 0, fz);

    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.5, 2.7, 0.55, 16)), matStone);
    base.position.y = 0.275;
    base.castShadow = castShadow;
    base.receiveShadow = true;
    g.add(base);

    const water = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.15, 2.15, 0.08, 16)), matWater);
    water.position.y = 0.48;
    g.add(water);

    const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.62, 1.55, 12)), matStone);
    pillar.position.y = 1.05;
    pillar.castShadow = castShadow;
    g.add(pillar);

    const bowl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.15, 0.55, 0.34, 14)), matStone);
    bowl.position.y = 1.82;
    bowl.castShadow = castShadow;
    g.add(bowl);

    const topWater = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.95, 0.95, 0.06, 12)), matWater);
    topWater.position.y = 1.98;
    g.add(topWater);

    const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 12, 10)), matTerracottaRoof);
    finial.position.y = 2.28;
    g.add(finial);

    worldRoot.add(g);
    addBoxCollider('plaza_fountain', fx, fz, 4.9, 4.9, 2.3, false);
  };
  buildFountain(0, 6.5);

  // Iconic African Baobab Tree framing the plaza
  const buildBaobab = (tx: number, tz: number) => {
    const g = new THREE.Group();
    g.position.set(tx, 0, tz);

    // Massive bottle-shaped trunk
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.05, 1.75, 4.4, 12)), matBark);
    trunk.position.y = 2.2;
    trunk.castShadow = castShadow;
    trunk.receiveShadow = true;
    g.add(trunk);

    // Sculpted root buttresses
    for (let r = 0; r < 5; r++) {
      const a = (r / 5) * Math.PI * 2;
      const rootMesh = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.62, 1.6, 7)), matBark);
      rootMesh.position.set(Math.cos(a) * 1.35, 0.65, Math.sin(a) * 1.35);
      rootMesh.rotation.z = -Math.cos(a) * 0.4;
      rootMesh.rotation.x = Math.sin(a) * 0.4;
      g.add(rootMesh);
    }

    // Thick spreading branches + wide crown canopy
    const branchOffsets: Array<[number, number, number, number]> = [
      [0, 5.6, 0, 2.5],
      [-2.1, 5.1, 1.2, 1.9],
      [2.2, 5.0, 1.1, 1.85],
      [-1.7, 5.2, -1.8, 1.95],
      [1.9, 5.3, -1.5, 1.8],
    ];
    branchOffsets.forEach(([bx, by, bz, rad], idx) => {
      const limb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.42, 2.6, 8)), matBark);
      limb.position.set(bx * 0.55, 4.3, bz * 0.55);
      limb.lookAt(bx, by, bz);
      limb.rotateX(Math.PI / 2);
      g.add(limb);

      const leafCluster = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(rad, 1)),
        idx % 2 === 0 ? matFoliageDeep : matFoliageLight,
      );
      leafCluster.scale.set(1.2, 0.58, 1.2);
      leafCluster.position.set(bx, by, bz);
      leafCluster.castShadow = castShadow;
      g.add(leafCluster);
    });

    worldRoot.add(g);
    addBoxCollider('baobab_trunk', tx, tz, 3.0, 3.0, 5.5, true);
  };
  buildBaobab(-5.8, 7.6);

  // --- 5. GRAND MARCHÉ AFRICAIN (8 DETAILED STALLS WITH PRODUCE, BASKETS & WAX AWNINGS) ---
  // --- 5. GRAND MARCHÉ AFRICAIN (6 DETAILED STALLS WITH INSTANCED POSTS, TRAYS, BASKETS & PRODUCE) ---
  const produceSphGeo = trackGeo(new THREE.SphereGeometry(0.11, 8, 6));
  const basketGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.22, 0.34, 10));
  const postGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.075, 2.65, 7));
  const counterTopGeo = trackGeo(new THREE.BoxGeometry(3.2, 0.12, 1.35));
  const apronGeo = trackGeo(new THREE.BoxGeometry(3.05, 0.82, 1.15));
  const trayGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.14, 0.68));

  const matProduce = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.52 }));
  const colTomato = new THREE.Color('#dc2626');
  const colOnionRed = new THREE.Color('#86198f');
  const colOnionGold = new THREE.Color('#d97706');
  const colPotato = new THREE.Color('#a17a4d');
  const colMango = new THREE.Color('#f59e0b');
  const colMelon = new THREE.Color('#15803d');
  const colBanana = new THREE.Color('#facc15');

  const stallDefs = [
    { id: 'stall_tomatoes', sx: -4.8, sz: -1.5, rotY: Math.PI / 2, waxIdx: 0, produceType: 'tomatoes_onions' as const },
    { id: 'stall_potatoes', sx: -4.8, sz: -6.5, rotY: Math.PI / 2, waxIdx: 2, produceType: 'potatoes_greens' as const },
    { id: 'stall_fruits', sx: 4.8, sz: -1.5, rotY: -Math.PI / 2, waxIdx: 1, produceType: 'tropical_fruits' as const },
    { id: 'stall_spices', sx: 4.8, sz: -6.5, rotY: -Math.PI / 2, waxIdx: 0, produceType: 'spices_textiles' as const },
    { id: 'stall_north_w', sx: -3.6, sz: -11.2, rotY: 0, waxIdx: 1, produceType: 'tomatoes_onions' as const },
    { id: 'stall_north_e', sx: 3.6, sz: -11.2, rotY: 0, waxIdx: 2, produceType: 'tropical_fruits' as const },
  ];

  const postsInst = new THREE.InstancedMesh(postGeo, matWoodDark, 24);
  postsInst.castShadow = castShadow;
  const countersInst = new THREE.InstancedMesh(counterTopGeo, matWoodWarm, 6);
  countersInst.castShadow = castShadow;
  countersInst.receiveShadow = true;
  const apronsInst = new THREE.InstancedMesh(apronGeo, matWoodDark, 6);
  apronsInst.castShadow = castShadow;
  apronsInst.receiveShadow = true;
  const traysInst = new THREE.InstancedMesh(trayGeo, matWoodDark, 18);
  traysInst.castShadow = castShadow;
  const basketsInst = new THREE.InstancedMesh(basketGeo, matBasket, 12);
  basketsInst.castShadow = castShadow;

  const produceInst = new THREE.InstancedMesh(produceSphGeo, matProduce, 173);
  produceInst.castShadow = castShadow;
  produceInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(173 * 3), 3);

  let postIdx = 0;
  let trayIdx = 0;
  let basketIdx = 0;
  let produceIdx = 0;
  const localMat = new THREE.Matrix4();
  const stallMat = new THREE.Matrix4();
  const worldMat = new THREE.Matrix4();

  stallDefs.forEach((st, sIdx) => {
    stallMat.makeRotationY(st.rotY).setPosition(st.sx, 0, st.sz);

    // 4 posts
    [[-1.55, -0.9], [1.55, -0.9], [-1.55, 0.9], [1.55, 0.9]].forEach(([px, pz]) => {
      localMat.makeTranslation(px, 1.325, pz);
      worldMat.multiplyMatrices(stallMat, localMat);
      postsInst.setMatrixAt(postIdx++, worldMat);
    });

    // Countertop
    localMat.makeTranslation(0, 0.88, 0.25);
    worldMat.multiplyMatrices(stallMat, localMat);
    countersInst.setMatrixAt(sIdx, worldMat);

    // Apron
    localMat.makeTranslation(0, 0.41, 0.25);
    worldMat.multiplyMatrices(stallMat, localMat);
    apronsInst.setMatrixAt(sIdx, worldMat);

    // Awning (individual wax fabric)
    const awningGroup = new THREE.Group();
    awningGroup.position.set(st.sx, 0, st.sz);
    awningGroup.rotation.y = st.rotY;
    const awning = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(3.65, 0.1, 2.55)),
      waxAwningMats[st.waxIdx % waxAwningMats.length],
    );
    awning.position.set(0, 2.65, 0.08);
    awning.rotation.x = 0.17;
    awning.castShadow = castShadow;
    awningGroup.add(awning);
    worldRoot.add(awningGroup);

    // Trays and produce
    const traysConfig =
      st.produceType === 'tomatoes_onions'
        ? [
            { ox: -0.95, col: colTomato, count: 9 },
            { ox: 0.0, col: colOnionRed, count: 8 },
            { ox: 0.95, col: colOnionGold, count: 8 },
          ]
        : st.produceType === 'potatoes_greens'
        ? [
            { ox: -0.95, col: colPotato, count: 9, scaleY: 0.78 },
            { ox: 0.0, col: colTomato, count: 8 },
            { ox: 0.95, col: colMelon, count: 4, scaleY: 1.35 },
          ]
        : st.produceType === 'tropical_fruits'
        ? [
            { ox: -0.95, col: colMango, count: 8 },
            { ox: 0.0, col: colBanana, count: 9, scaleY: 0.65 },
            { ox: 0.95, col: colMelon, count: 4, scaleY: 1.4 },
          ]
        : [
            { ox: -0.95, col: colOnionGold, count: 8 },
            { ox: 0.0, col: colTomato, count: 8 },
            { ox: 0.95, col: colMango, count: 8 },
          ];

    traysConfig.forEach(tr => {
      localMat.makeTranslation(tr.ox, 1.0, 0.28);
      worldMat.multiplyMatrices(stallMat, localMat);
      traysInst.setMatrixAt(trayIdx++, worldMat);

      for (let i = 0; i < tr.count; i++) {
        const row = Math.floor(i / 3);
        const col = i % 3;
        const layer = i >= 6 ? 1 : 0;
        const s = tr.scaleY ?? 1;
        const sx = s > 1.2 ? 1.55 : 1;
        const sy = s;
        const sz = s > 1.2 ? 1.4 : 1;
        dummy.position.set(
          tr.ox + (col - 1) * 0.21 + (layer ? 0.08 : 0),
          1.11 + layer * 0.14,
          0.12 + (row % 2) * 0.26,
        );
        dummy.scale.set(sx, sy, sz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        worldMat.multiplyMatrices(stallMat, dummy.matrix);
        produceInst.setMatrixAt(produceIdx, worldMat);
        produceInst.setColorAt(produceIdx, tr.col);
        produceIdx++;
      }
    });

    // 2 Baskets
    [-1.4, 1.35].forEach((bx, bi) => {
      localMat.makeTranslation(bx, 0.17, 0.95);
      worldMat.multiplyMatrices(stallMat, localMat);
      basketsInst.setMatrixAt(basketIdx++, worldMat);

      for (let k = 0; k < 3; k++) {
        dummy.position.set(bx + (k - 1) * 0.1, 0.35, 0.95 + (k === 1 ? 0.06 : -0.04));
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        worldMat.multiplyMatrices(stallMat, dummy.matrix);
        produceInst.setMatrixAt(produceIdx, worldMat);
        produceInst.setColorAt(produceIdx, bi === 0 ? colTomato : colMango);
        produceIdx++;
      }
    });

    const w = Math.abs(Math.sin(st.rotY)) > 0.5 ? 2.1 : 3.5;
    const d = Math.abs(Math.sin(st.rotY)) > 0.5 ? 3.5 : 2.1;
    addBoxCollider(st.id, st.sx, st.sz, w, d, 2.75, true);
  });

  postsInst.instanceMatrix.needsUpdate = true;
  countersInst.instanceMatrix.needsUpdate = true;
  apronsInst.instanceMatrix.needsUpdate = true;
  traysInst.instanceMatrix.needsUpdate = true;
  basketsInst.instanceMatrix.needsUpdate = true;
  produceInst.instanceMatrix.needsUpdate = true;
  if (produceInst.instanceColor) produceInst.instanceColor.needsUpdate = true;
  postsInst.computeBoundingSphere();
  countersInst.computeBoundingSphere();
  apronsInst.computeBoundingSphere();
  traysInst.computeBoundingSphere();
  basketsInst.computeBoundingSphere();
  produceInst.computeBoundingSphere();

  worldRoot.add(postsInst, countersInst, apronsInst, traysInst, basketsInst, produceInst);

  // --- 6. MULTI-PART SCULPTED URBAN ARCHITECTURE (NEVER SIMPLE CUBES!) ---
  const buildSculptedBuilding = (opts: {
    id: string;
    x: number;
    z: number;
    w: number;
    d: number;
    floors: number;
    wallMat: THREE.Material;
    trimMat: THREE.Material;
    awningMat?: THREE.Material;
    rotY?: number;
    hasClockTower?: boolean;
    hasTerracePergola?: boolean;
    hasBalconies?: boolean;
    hasColonnade?: boolean;
  }) => {
    const g = new THREE.Group();
    g.position.set(opts.x, 0, opts.z);
    g.rotation.y = opts.rotY ?? 0;

    const floorH = 3.1;
    const totalH = opts.floors * floorH;

    // 1. Stone foundation plinth
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w + 0.4, 0.36, opts.d + 0.4)),
      matStone,
    );
    plinth.position.y = 0.18;
    plinth.receiveShadow = true;
    g.add(plinth);

    // 2. Main sculpted stucco body
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w, totalH, opts.d)),
      opts.wallMat,
    );
    body.position.y = 0.36 + totalH / 2;
    body.castShadow = castShadow;
    body.receiveShadow = true;
    g.add(body);

    // 3. Roof parapet & terracotta eaves cornice
    const cornice = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w + 0.55, 0.32, opts.d + 0.55)),
      opts.trimMat,
    );
    cornice.position.y = 0.36 + totalH + 0.16;
    cornice.castShadow = castShadow;
    g.add(cornice);

    const parapet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(opts.w + 0.15, 0.55, opts.d + 0.15)),
      opts.wallMat,
    );
    parapet.position.y = 0.36 + totalH + 0.55;
    g.add(parapet);

    // 4. Recessed Doorway with solid jambs & lintel on front (+Z)
    const doorFrame = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.9, 2.45, 0.24)),
      matWoodDark,
    );
    doorFrame.position.set(0, 1.56, opts.d / 2 + 0.04);
    g.add(doorFrame);

    const doorPanel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(1.52, 2.25, 0.28)),
      matWoodWarm,
    );
    doorPanel.position.set(0, 1.48, opts.d / 2 + 0.05);
    g.add(doorPanel);

    // Storefront awning / entrance canopy
    if (opts.awningMat) {
      const canopy = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(opts.w * 0.82, 0.14, 1.85)),
        opts.awningMat,
      );
      canopy.position.set(0, 3.05, opts.d / 2 + 0.88);
      canopy.rotation.x = 0.18;
      canopy.castShadow = castShadow;
      g.add(canopy);
    }

    // 5. Recessed framed windows + shutters across floors (front + sides)
    const winCols = Math.max(2, Math.floor(opts.w / 2.8));
    for (let f = 0; f < opts.floors; f++) {
      const wy = 0.36 + f * floorH + 1.75;
      for (let c = 0; c < winCols; c++) {
        const wx = ((c + 0.5) / winCols - 0.5) * (opts.w - 1.4);
        if (f === 0 && Math.abs(wx) < 1.35) continue; // Keep doorway clear

        const winFrame = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(1.18, 1.32, 0.16)),
          opts.trimMat,
        );
        winFrame.position.set(wx, wy, opts.d / 2 + 0.03);
        g.add(winFrame);

        const glass = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.94, 1.08, 0.20)),
          matWindowDay,
        );
        glass.position.set(wx, wy, opts.d / 2 + 0.04);
        g.add(glass);

        // Upper-floor balconies
        if (opts.hasBalconies && f >= 1 && c % 2 === 0) {
          const balFloor = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.8, 0.16, 0.9)),
            matStone,
          );
          balFloor.position.set(wx, wy - 0.78, opts.d / 2 + 0.45);
          g.add(balFloor);

          const rail = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(1.76, 0.72, 0.08)),
            matWroughtIron,
          );
          rail.position.set(wx, wy - 0.36, opts.d / 2 + 0.86);
          g.add(rail);
        }
      }
    }

    // 6. Civic Clock Tower Landmark (visible right ahead from spawn!)
    if (opts.hasClockTower) {
      const tower = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(3.4, 7.6, 3.4)),
        matStuccoCream,
      );
      tower.position.set(0, 0.36 + totalH + 3.8, 0);
      tower.castShadow = castShadow;
      g.add(tower);

      const clockDial = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(1.15, 1.15, 0.16, 20)),
        matLampBulb,
      );
      clockDial.rotation.x = Math.PI / 2;
      clockDial.position.set(0, 0.36 + totalH + 5.1, 1.72);
      g.add(clockDial);

      const dialCenterY = 0.36 + totalH + 5.1;
      const clockRim = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.18, 0.11, 8, 24)),
        matWroughtIron,
      );
      clockRim.position.set(0, dialCenterY, 1.8);
      g.add(clockRim);

      // 4 cardinal hour ticks + sculpted clock hands (10:10 iconic pose)
      [
        [0, 0.9, 0.08, 0.24],
        [0, -0.9, 0.08, 0.24],
        [0.9, 0, 0.24, 0.08],
        [-0.9, 0, 0.24, 0.08],
      ].forEach(([tx, ty, tw, th]) => {
        const tick = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, th, 0.06)), matWroughtIron);
        tick.position.set(tx, dialCenterY + ty, 1.83);
        g.add(tick);
      });

      const hourHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.62, 0.06)), matWroughtIron);
      hourHand.position.set(-0.22, dialCenterY + 0.16, 1.85);
      hourHand.rotation.z = 0.95;
      g.add(hourHand);

      const minuteHand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.88, 0.06)), matWroughtIron);
      minuteHand.position.set(0.28, dialCenterY + 0.24, 1.86);
      minuteHand.rotation.z = -0.82;
      g.add(minuteHand);

      const pyramidRoof = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(2.85, 2.8, 4)),
        matTerracottaRoof,
      );
      pyramidRoof.rotation.y = Math.PI / 4;
      pyramidRoof.position.set(0, 0.36 + totalH + 8.9, 0);
      pyramidRoof.castShadow = castShadow;
      g.add(pyramidRoof);
    }

    // 7. School / Public Colonnade Portico
    if (opts.hasColonnade) {
      const porticoRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(opts.w * 0.9, 0.35, 2.6)),
        matTerracottaRoof,
      );
      porticoRoof.position.set(0, 3.4, opts.d / 2 + 1.3);
      porticoRoof.castShadow = castShadow;
      g.add(porticoRoof);

      for (let p = -2; p <= 2; p++) {
        const col = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.20, 0.24, 3.2, 10)),
          matStone,
        );
        col.position.set(p * (opts.w * 0.2), 1.65, opts.d / 2 + 2.3);
        col.castShadow = castShadow;
        g.add(col);
      }
    }

    // 8. Restaurant / Maquis Shaded Terrace Pergola with Tables & Stools
    if (opts.hasTerracePergola) {
      const pergolaGroup = new THREE.Group();
      pergolaGroup.position.set(0, 0, opts.d / 2 + 2.6);
      g.add(pergolaGroup);

      [
        [-3.4, 2.0],
        [3.4, 2.0],
        [-3.4, -2.0],
        [3.4, -2.0],
      ].forEach(([px, pz]) => {
        const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.12, 2.9, 8)), matWoodDark);
        p.position.set(px, 1.45, pz);
        pergolaGroup.add(p);
      });

      for (let b = -3; b <= 3; b++) {
        const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.4, 0.12, 0.18)), matWoodWarm);
        beam.position.set(0, 2.92, b * 0.62);
        pergolaGroup.add(beam);
      }

      // 3 Terrace tables & stools
      [-2.1, 0, 2.1].forEach(tx => {
        const table = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 0.08, 12)), matWoodWarm);
        table.position.set(tx, 0.78, 0.2);
        pergolaGroup.add(table);
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 0.76, 8)), matWoodDark);
        leg.position.set(tx, 0.38, 0.2);
        pergolaGroup.add(leg);

        [-0.75, 0.75].forEach(sz => {
          const stool = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.20, 0.48, 8)), matWoodDark);
          stool.position.set(tx, 0.24, 0.2 + sz);
          pergolaGroup.add(stool);
        });
      });
    }

    worldRoot.add(g);

    const rot = opts.rotY ?? 0;
    const isSide = Math.abs(Math.sin(rot)) > 0.5;
    const colW = isSide ? opts.d + 0.5 : opts.w + 0.5;
    const colD = isSide ? opts.w + 0.5 : opts.d + 0.5;
    addBoxCollider(opts.id, opts.x, opts.z, colW, colD, totalH + 1.2, true);

    if (opts.hasColonnade) {
      const porticoDist = opts.d / 2 + 2.3;
      const cCX = opts.x + Math.sin(rot) * porticoDist;
      const cCZ = opts.z + Math.cos(rot) * porticoDist;
      const cW = isSide ? 1.2 : opts.w * 0.9;
      const cD = isSide ? opts.w * 0.9 : 1.2;
      addBoxCollider('colonnade_' + opts.id, cCX, cCZ, cW, cD, 3.6, false);
    }

    if (opts.hasTerracePergola) {
      const terrDist = opts.d / 2 + 2.6;
      const tCX = opts.x + Math.sin(rot) * terrDist;
      const tCZ = opts.z + Math.cos(rot) * terrDist;
      const tW = isSide ? 4.8 : 7.6;
      const tD = isSide ? 7.6 : 4.8;
      addBoxCollider('terrace_' + opts.id, tCX, tCZ, tW, tD, 3.2, false);
    }
  };

  // --- PLACE SIGNATURE BUILDINGS AROUND THE DISTRICT ---
  // 1. Tall Iconic Civic Antenne & Clock Tower directly north of the Grand Marché (framed on spawn!)
  buildSculptedBuilding({
    id: 'bld_civic_tower',
    x: 0,
    z: -24,
    w: 12,
    d: 8.5,
    floors: 2,
    wallMat: matStuccoOchre,
    trimMat: matTerracottaRoof,
    hasClockTower: true,
    hasColonnade: true,
  });

  // 2. École & Académie des Citoyens (North-West)
  buildSculptedBuilding({
    id: 'bld_ecole_academie',
    x: -22,
    z: -19,
    w: 11.5,
    d: 8,
    floors: 2,
    wallMat: matStuccoCream,
    trimMat: matStuccoIndigo,
    rotY: 0.28,
    hasColonnade: true,
  });

  // 3. Immeuble Résidentiel & Bureaux (North-East)
  buildSculptedBuilding({
    id: 'bld_immeuble_soleil',
    x: 23,
    z: -18,
    w: 10.5,
    d: 8.5,
    floors: 3,
    wallMat: matStuccoCoral,
    trimMat: matStuccoCream,
    rotY: -0.22,
    hasBalconies: true,
  });

  // 4. Boutique Wax & Mode (West of Avenue du Soleil, facing East toward the Grand Marché)
  buildSculptedBuilding({
    id: 'bld_boutique_wax',
    x: -21.5,
    z: 3.5,
    w: 9.5,
    d: 7.2,
    floors: 2,
    wallMat: matStuccoIndigo,
    trimMat: matStuccoOchre,
    awningMat: waxAwningMats[0],
    rotY: Math.PI / 2,
    hasBalconies: true,
  });

  // 5. Atelier Artisanat & Accessoires (West-North)
  buildSculptedBuilding({
    id: 'bld_atelier_artisans',
    x: -21.5,
    z: -7.5,
    w: 8.2,
    d: 6.8,
    floors: 1,
    wallMat: matStuccoSand,
    trimMat: matTerracottaRoof,
    awningMat: waxAwningMats[1],
    rotY: Math.PI / 2,
  });

  // 6. Maquis / Restaurant "Saveurs du Soleil" (East of Avenue, facing West with terrace)
  buildSculptedBuilding({
    id: 'bld_maquis_saveurs',
    x: 23.5,
    z: 2.5,
    w: 9.5,
    d: 7.0,
    floors: 2,
    wallMat: matStuccoCoral,
    trimMat: matWoodDark,
    awningMat: waxAwningMats[2],
    rotY: -Math.PI / 2,
    hasTerracePergola: true,
  });

  // 7. Immeuble Épicerie & Librairie (East-North)
  buildSculptedBuilding({
    id: 'bld_librairie_est',
    x: 22.5,
    z: -8.5,
    w: 8.2,
    d: 6.8,
    floors: 2,
    wallMat: matStuccoSage,
    trimMat: matStuccoCream,
    awningMat: waxAwningMats[1],
    rotY: -Math.PI / 2,
    hasBalconies: true,
  });

  // 8. Maisons Individuelles Résidentielles (South of Boulevard du Marché)
  buildSculptedBuilding({
    id: 'maison_sud_ouest',
    x: -21,
    z: 28,
    w: 8.6,
    d: 7.2,
    floors: 1,
    wallMat: matStuccoOchre,
    trimMat: matTerracottaRoof,
    rotY: Math.PI,
  });
  buildSculptedBuilding({
    id: 'maison_sud_centre',
    x: -5.5,
    z: 29,
    w: 8.2,
    d: 6.8,
    floors: 2,
    wallMat: matStuccoSand,
    trimMat: matStuccoIndigo,
    rotY: Math.PI,
    hasBalconies: true,
  });
  buildSculptedBuilding({
    id: 'maison_sud_est',
    x: 18,
    z: 28.5,
    w: 9.2,
    d: 7.2,
    floors: 2,
    wallMat: matStuccoCoral,
    trimMat: matStuccoCream,
    rotY: Math.PI,
    hasBalconies: true,
  });

  // --- 7. NATURAL ENVIRONMENT: PALMS, ACACIAS, FLOWERBEDS, INSTANCED GRASS, BENCHES & STREETLAMPS ---
  const segGeo = trackGeo(new THREE.CylinderGeometry(0.16, 0.22, 1.35, 7));
  const frondGeo = trackGeo(new THREE.BoxGeometry(0.38, 0.06, 2.65));
  const matFoliageWhite = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.65 }));
  const colFoliageLight = new THREE.Color('#84cc16');
  const colFoliageDeep = new THREE.Color('#15803d');

  const palmCoords: Array<[number, number, number]> = [
    [-7.8, 14.5, 1.05],
    [7.8, 14.5, 1.0],
    [-7.8, -14.5, 1.12],
    [7.8, -14.5, 1.04],
    [-16.2, 13.5, 0.95],
    [16.2, 13.5, 1.08],
    [-31, 12, 1.15],
    [32, 12, 1.05],
    [-30, -6, 1.1],
    [32, -6, 1.15],
    [-13, 25, 1.0],
    [6, 25.5, 1.12],
    [28, 25, 1.02],
  ];

  const palmTrunkInst = new THREE.InstancedMesh(segGeo, matBark, 65);
  palmTrunkInst.castShadow = castShadow;
  const palmFrondInst = new THREE.InstancedMesh(frondGeo, matFoliageWhite, 91);
  palmFrondInst.castShadow = castShadow;
  palmFrondInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(91 * 3), 3);

  let pTrunkIdx = 0;
  let pFrondIdx = 0;
  const palmBaseMat = new THREE.Matrix4();
  const pivotMat = new THREE.Matrix4();
  const frondLocalMat = new THREE.Matrix4();

  palmCoords.forEach(([px, pz, sc]) => {
    palmBaseMat.makeScale(sc, sc, sc).setPosition(px, 0, pz);
    let curY = 0;
    let curX = 0;
    for (let s = 0; s < 5; s++) {
      dummy.position.set(curX, curY + 0.65, 0);
      dummy.rotation.set(0, 0, -0.07 * s);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      worldMat.multiplyMatrices(palmBaseMat, dummy.matrix);
      palmTrunkInst.setMatrixAt(pTrunkIdx++, worldMat);
      curY += 1.26;
      curX += 0.08 * s;
    }

    for (let f = 0; f < 7; f++) {
      const angle = (f / 7) * Math.PI * 2;
      dummy.position.set(0, -0.1, 1.25);
      dummy.rotation.set(0.32, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      pivotMat.makeRotationY(angle).setPosition(curX, curY, 0);
      frondLocalMat.multiplyMatrices(pivotMat, dummy.matrix);
      worldMat.multiplyMatrices(palmBaseMat, frondLocalMat);
      palmFrondInst.setMatrixAt(pFrondIdx, worldMat);
      palmFrondInst.setColorAt(pFrondIdx, f % 2 === 0 ? colFoliageLight : colFoliageDeep);
      pFrondIdx++;
    }

    addBoxCollider(`palm_${px}_${pz}`, px, pz, 0.75, 0.75, 6.0, false);
  });

  palmTrunkInst.instanceMatrix.needsUpdate = true;
  palmFrondInst.instanceMatrix.needsUpdate = true;
  if (palmFrondInst.instanceColor) palmFrondInst.instanceColor.needsUpdate = true;
  palmTrunkInst.computeBoundingSphere();
  palmFrondInst.computeBoundingSphere();
  worldRoot.add(palmTrunkInst, palmFrondInst);

  // Shade Acacia Trees (distinct flat-topped African canopy with InstancedMesh)
  const acaciaCoords: Array<[number, number]> = [
    [-14, -22],
    [14, -22],
    [5.8, 11.2],
    [-29, 23],
    [30, 22],
  ];
  const acaciaTrunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.36, 3.1, 8));
  const acaciaCanopy1Geo = trackGeo(new THREE.CylinderGeometry(2.6, 1.8, 0.75, 10));
  const acaciaCanopy2Geo = trackGeo(new THREE.CylinderGeometry(1.9, 1.4, 0.55, 9));

  const acaciaTrunkInst = new THREE.InstancedMesh(acaciaTrunkGeo, matBark, 5);
  acaciaTrunkInst.castShadow = castShadow;
  const acaciaCanopy1Inst = new THREE.InstancedMesh(acaciaCanopy1Geo, matFoliageDeep, 5);
  acaciaCanopy1Inst.castShadow = castShadow;
  const acaciaCanopy2Inst = new THREE.InstancedMesh(acaciaCanopy2Geo, matFoliageLight, 5);
  acaciaCanopy2Inst.castShadow = castShadow;

  acaciaCoords.forEach(([ax, az], idx) => {
    dummy.position.set(ax, 1.55, az);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    acaciaTrunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(ax, 3.35, az);
    dummy.updateMatrix();
    acaciaCanopy1Inst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(ax + 0.7, 3.8, az - 0.4);
    dummy.updateMatrix();
    acaciaCanopy2Inst.setMatrixAt(idx, dummy.matrix);

    addBoxCollider(`acacia_${ax}_${az}`, ax, az, 0.9, 0.9, 3.8, false);
  });

  acaciaTrunkInst.instanceMatrix.needsUpdate = true;
  acaciaCanopy1Inst.instanceMatrix.needsUpdate = true;
  acaciaCanopy2Inst.instanceMatrix.needsUpdate = true;
  acaciaTrunkInst.computeBoundingSphere();
  acaciaCanopy1Inst.computeBoundingSphere();
  acaciaCanopy2Inst.computeBoundingSphere();
  worldRoot.add(acaciaTrunkInst, acaciaCanopy1Inst, acaciaCanopy2Inst);

  // Flowerbeds & Park Benches on Place du Baobab (InstancedMesh)
  const flowerbedCoords: Array<[number, number]> = [
    [-4.5, 4.2],
    [4.5, 4.2],
    [-4.5, 8.8],
    [4.5, 8.8],
    [-14.5, -14],
    [14.5, -14],
  ];
  const borderGeo = trackGeo(new THREE.CylinderGeometry(1.25, 1.32, 0.28, 10));
  const soilGeo = trackGeo(new THREE.CylinderGeometry(1.08, 1.08, 0.30, 10));
  const bushGeo = trackGeo(new THREE.SphereGeometry(0.24, 7, 6));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(0.09, 6, 6));

  const matBloomWhite = trackMat(new THREE.MeshStandardMaterial({ roughness: 0.6 }));
  const colHibiscus = new THREE.Color('#e11d48');
  const colMarigold = new THREE.Color('#f59e0b');

  const borderInst = new THREE.InstancedMesh(borderGeo, matStone, 6);
  const soilInst = new THREE.InstancedMesh(soilGeo, matWoodDark, 6);
  const bushInst = new THREE.InstancedMesh(bushGeo, matFoliageLight, 54);
  const bloomInst = new THREE.InstancedMesh(bloomGeo, matBloomWhite, 54);
  bloomInst.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(54 * 3), 3);

  let bushIdx = 0;
  let bloomIdx = 0;

  flowerbedCoords.forEach(([fx, fz], bIdx) => {
    dummy.position.set(fx, 0.14, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    borderInst.setMatrixAt(bIdx, dummy.matrix);

    dummy.position.set(fx, 0.15, fz);
    dummy.updateMatrix();
    soilInst.setMatrixAt(bIdx, dummy.matrix);

    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.58;
      dummy.position.set(fx + Math.cos(a) * r, 0.38, fz + Math.sin(a) * r);
      dummy.updateMatrix();
      bushInst.setMatrixAt(bushIdx++, dummy.matrix);

      dummy.position.set(fx + Math.cos(a) * r, 0.56, fz + Math.sin(a) * r);
      dummy.updateMatrix();
      bloomInst.setMatrixAt(bloomIdx, dummy.matrix);
      bloomInst.setColorAt(bloomIdx, i % 2 === 0 ? colHibiscus : colMarigold);
      bloomIdx++;
    }

    addBoxCollider(`flowerbed_${fx}_${fz}`, fx, fz, 2.6, 2.6, 0.7, false);
  });

  borderInst.instanceMatrix.needsUpdate = true;
  soilInst.instanceMatrix.needsUpdate = true;
  bushInst.instanceMatrix.needsUpdate = true;
  bloomInst.instanceMatrix.needsUpdate = true;
  if (bloomInst.instanceColor) bloomInst.instanceColor.needsUpdate = true;
  borderInst.computeBoundingSphere();
  soilInst.computeBoundingSphere();
  bushInst.computeBoundingSphere();
  bloomInst.computeBoundingSphere();
  detailPropsGroup.add(borderInst, soilInst, bushInst, bloomInst);

  // Carved Urban Benches (InstancedMesh)
  const benchDefs: Array<[number, number, number]> = [
    [-3.2, 12.2, 0.4],
    [3.2, 12.2, -0.4],
    [-5.5, -15.5, 0],
    [5.5, -15.5, 0],
  ];
  const seatGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.1, 0.52));
  const backGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.42, 0.08));
  const legGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.46, 0.48));

  const seatInst = new THREE.InstancedMesh(seatGeo, matWoodWarm, 4);
  seatInst.castShadow = castShadow;
  const backInst = new THREE.InstancedMesh(backGeo, matWoodWarm, 4);
  const legInst = new THREE.InstancedMesh(legGeo, matWroughtIron, 8);

  const benchMat = new THREE.Matrix4();
  let bLegIdx = 0;

  benchDefs.forEach(([bx, bz, rotY], idx) => {
    benchMat.makeRotationY(rotY).setPosition(bx, 0, bz);

    localMat.makeTranslation(0, 0.46, 0);
    worldMat.multiplyMatrices(benchMat, localMat);
    seatInst.setMatrixAt(idx, worldMat);

    dummy.position.set(0, 0.74, -0.22);
    dummy.rotation.set(-0.14, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    worldMat.multiplyMatrices(benchMat, dummy.matrix);
    backInst.setMatrixAt(idx, worldMat);

    [-0.75, 0.75].forEach(lx => {
      localMat.makeTranslation(lx, 0.23, 0);
      worldMat.multiplyMatrices(benchMat, localMat);
      legInst.setMatrixAt(bLegIdx++, worldMat);
    });

    addBoxCollider(`bench_${bx}_${bz}`, bx, bz, 2.0, 0.7, 0.9, false);
  });

  seatInst.instanceMatrix.needsUpdate = true;
  backInst.instanceMatrix.needsUpdate = true;
  legInst.instanceMatrix.needsUpdate = true;
  seatInst.computeBoundingSphere();
  backInst.computeBoundingSphere();
  legInst.computeBoundingSphere();
  worldRoot.add(seatInst, backInst, legInst);

  // Ornate Wrought-Iron Streetlamps (InstancedMesh + selective warm PointLights)
  const lampPositions: Array<[number, number, boolean]> = [
    [-8.1, 10, true],
    [8.1, 10, true],
    [-8.1, -4, true],
    [8.1, -4, true],
    [-8.1, -15, false],
    [8.1, -15, false],
    [-15.2, 14.5, false],
    [15.2, 14.5, false],
  ];

  const plinthGeo = trackGeo(new THREE.CylinderGeometry(0.22, 0.28, 0.45, 8));
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.095, 4.3, 8));
  const armGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.08, 0.08));
  const lanternGeo = trackGeo(new THREE.SphereGeometry(0.22, 10, 8));

  const plinthInst = new THREE.InstancedMesh(plinthGeo, matWroughtIron, 8);
  const poleInst = new THREE.InstancedMesh(poleGeo, matWroughtIron, 8);
  poleInst.castShadow = castShadow;
  const armInst = new THREE.InstancedMesh(armGeo, matWroughtIron, 8);
  const lanternInst = new THREE.InstancedMesh(lanternGeo, matLampBulb, 8);

  const lampMat = new THREE.Matrix4();

  lampPositions.forEach(([lx, lz, hasLight], idx) => {
    lampMat.setPosition(lx, 0, lz);

    localMat.makeTranslation(0, 0.225, 0);
    worldMat.multiplyMatrices(lampMat, localMat);
    plinthInst.setMatrixAt(idx, worldMat);

    localMat.makeTranslation(0, 2.3, 0);
    worldMat.multiplyMatrices(lampMat, localMat);
    poleInst.setMatrixAt(idx, worldMat);

    localMat.makeTranslation(lx < 0 ? 0.35 : -0.35, 4.42, 0);
    worldMat.multiplyMatrices(lampMat, localMat);
    armInst.setMatrixAt(idx, worldMat);

    localMat.makeTranslation(lx < 0 ? 0.65 : -0.65, 4.25, 0);
    worldMat.multiplyMatrices(lampMat, localMat);
    lanternInst.setMatrixAt(idx, worldMat);

    if (hasLight) {
      const pLight = new THREE.PointLight(0xffb74d, 0.0, 18, 1.8);
      pLight.position.set(lx + (lx < 0 ? 0.65 : -0.65), 4.1, lz);
      worldRoot.add(pLight);
      warmStreetLights.push(pLight);
    }

    addBoxCollider(`lamp_${lx}_${lz}`, lx, lz, 0.6, 0.6, 4.5, false);
  });

  plinthInst.instanceMatrix.needsUpdate = true;
  poleInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  lanternInst.instanceMatrix.needsUpdate = true;
  plinthInst.computeBoundingSphere();
  poleInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  lanternInst.computeBoundingSphere();
  worldRoot.add(plinthInst, poleInst, armInst, lanternInst);

  // Instanced Savanna Grass Tufts around gardens & perimeter (high density, 1 draw call!)
  const tuftGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.52, 5));
  tuftGeo.translate(0, 0.26, 0);
  const tuftMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0 }),
  );
  const tuftCount = 140;
  const grassInst = new THREE.InstancedMesh(tuftGeo, tuftMat, tuftCount);
  let gSeed = 1337;
  const gRand = () => {
    gSeed = (gSeed * 1664525 + 1013904223) % 4294967296;
    return gSeed / 4294967296;
  };
  for (let i = 0; i < tuftCount; i++) {
    const angle = gRand() * Math.PI * 2;
    const radius = 26 + gRand() * 24;
    const gx = Math.cos(angle) * radius;
    const gz = Math.sin(angle) * radius;
    const sc = 0.78 + gRand() * 0.55;
    dummy.position.set(gx, 0, gz);
    dummy.rotation.y = gRand() * Math.PI * 2;
    dummy.scale.set(sc, sc * (0.85 + gRand() * 0.35), sc);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    cColor.setHSL(0.24 + gRand() * 0.05, 0.44, 0.34 + gRand() * 0.14);
    grassInst.setColorAt(i, cColor);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  detailPropsGroup.add(grassInst);

  // --- 8. LIVING RESIDENTS & VENDORS (10 STYLIZED 3D CHARACTERS) ---
  const addNpc = (
    cfgPatch: Partial<Character3DConfig>,
    kind: AnimatedNpc['kind'],
    x: number,
    z: number,
    yaw: number,
    waypoints?: Array<{ x: number; z: number }>,
  ) => {
    const fullCfg: Character3DConfig = { ...DEFAULT_CHARACTER_3D, bag: 'none', equipment: 'none', ...cfgPatch };
    const rig = buildCharacter3D(fullCfg, textures.contactShadowMap, castShadow);
    rig.root.position.set(x, 0, z);
    rig.root.rotation.y = yaw;
    worldRoot.add(rig.root);

    npcs.push({
      rig,
      kind,
      baseX: x,
      baseZ: z,
      baseYaw: yaw,
      waypoints,
      wpIdx: 0,
      walkDist: 0,
      speed: 1.85 + npcs.length * 0.12,
      phaseOffset: npcs.length * 1.15,
    });
  };

  // 4 Market Vendors & Shopkeepers
  addNpc(
    { skinTone: '#6f4028', hairStyle: 'locs_braids', hairAccessory: 'wax_headband', outfitStyle: 'savane_royal_tunic', topColor: '#c84b31', accentColor: '#f59e0b' },
    'vendor',
    -6.0,
    -1.5,
    Math.PI / 2,
  );
  addNpc(
    { skinTone: '#4a2b1b', hairStyle: 'short_fade', outfitStyle: 'wax_urban_jacket', topColor: '#0f766e', accentColor: '#facc15' },
    'vendor',
    6.0,
    -1.5,
    -Math.PI / 2,
  );
  addNpc(
    { skinTone: '#8d5534', hairStyle: 'curly_crown', outfitStyle: 'anime_haori', topColor: '#1d4ed8', accentColor: '#f59e0b', glasses: 'sun_shades' },
    'vendor',
    -16.5,
    3.5,
    Math.PI / 2,
  );
  addNpc(
    { skinTone: '#6f4028', hairStyle: 'short_fade', outfitStyle: 'street_hoodie', topColor: '#d97706', accentColor: '#fef3c7', headwear: 'artisan_beret' },
    'vendor',
    17.0,
    2.5,
    -Math.PI / 2,
  );

  // 2 Chatting Residents on Place du Baobab
  addNpc(
    { skinTone: '#b37449', hairStyle: 'long_flowing', outfitStyle: 'savane_royal_tunic', topColor: '#7e22ce', accentColor: '#fbbf24' },
    'chat',
    -3.4,
    8.2,
    Math.PI * 0.42,
  );
  addNpc(
    { skinTone: '#4a2b1b', hairStyle: 'manga_spiky', outfitStyle: 'sport_jersey', topColor: '#0f766e', accentColor: '#f8fafc' },
    'chat',
    -1.9,
    8.4,
    -Math.PI * 0.58,
  );

  // 4 Strolling Pedestrians along sidewalks & market aisles
  addNpc(
    { skinTone: '#8d5534', hairStyle: 'curly_crown', outfitStyle: 'street_hoodie', topColor: '#1d4ed8', accentColor: '#f97316', bag: 'urban_backpack' },
    'walker',
    -7.4,
    6.0,
    Math.PI,
    [
      { x: -7.4, z: -13.0 },
      { x: 7.4, z: -13.0 },
      { x: 7.4, z: 12.5 },
      { x: -7.4, z: 12.5 },
    ],
  );
  addNpc(
    { skinTone: '#6f4028', hairStyle: 'locs_braids', outfitStyle: 'wax_urban_jacket', topColor: '#d97706', accentColor: '#1e293b' },
    'walker',
    7.4,
    -8.0,
    0,
    [
      { x: 7.4, z: 13.0 },
      { x: -7.4, z: 13.0 },
      { x: -7.4, z: -13.0 },
      { x: 7.4, z: -13.0 },
    ],
  );
  addNpc(
    { skinTone: '#d1986a', hairStyle: 'samurai_topknot', outfitStyle: 'anime_haori', topColor: '#c84b31', accentColor: '#f8fafc' },
    'walker',
    -15.5,
    11.5,
    Math.PI,
    [
      { x: -15.5, z: -10.0 },
      { x: -15.5, z: 14.5 },
    ],
  );
  addNpc(
    { skinTone: '#4a2b1b', hairStyle: 'short_fade', outfitStyle: 'sport_jersey', topColor: '#3f6212', accentColor: '#facc15' },
    'walker',
    15.5,
    -10.0,
    0,
    [
      { x: 15.5, z: 14.5 },
      { x: 15.5, z: -10.0 },
    ],
  );

  // --- 9. ARTICULATED 3D ANIMAL LIFE (DOGS, CATS, SOARING & PERCHED BIRDS) ---
  const buildQuadruped = (
    kind: 'dog' | 'cat',
    coatHex: string,
    accentHex: string,
    cx: number,
    cz: number,
    orbitR: number,
    speed: number,
  ) => {
    const g = new THREE.Group();
    const scale = kind === 'dog' ? 1.0 : 0.72;
    const coatMat = trackMat(new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 }));
    const accMat = trackMat(new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.5 }));
    const darkEye = trackMat(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.2 }));

    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32 * scale, 0.28 * scale, 0.64 * scale)), coatMat);
    body.position.y = 0.42 * scale;
    body.castShadow = castShadow;
    g.add(body);

    const head = new THREE.Group();
    head.position.set(0, 0.58 * scale, 0.36 * scale);
    const skull = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24 * scale, 0.22 * scale, 0.26 * scale)), coatMat);
    head.add(skull);

    const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14 * scale, 0.11 * scale, 0.16 * scale)), accMat);
    snout.position.set(0, -0.04 * scale, 0.16 * scale);
    head.add(snout);

    // Ears (floppy for dog, pointed for cat)
    const earGeo =
      kind === 'cat'
        ? trackGeo(new THREE.ConeGeometry(0.055 * scale, 0.13 * scale, 4))
        : trackGeo(new THREE.BoxGeometry(0.06 * scale, 0.16 * scale, 0.08 * scale));
    [-1, 1].forEach(side => {
      const ear = new THREE.Mesh(earGeo, accMat);
      ear.position.set(side * 0.11 * scale, kind === 'cat' ? 0.15 * scale : 0.02 * scale, 0);
      head.add(ear);

      const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025 * scale, 6, 6)), darkEye);
      eye.position.set(side * 0.07 * scale, 0.03 * scale, 0.13 * scale);
      head.add(eye);
    });
    g.add(head);

    // Wagging tail
    const tail = new THREE.Group();
    tail.position.set(0, 0.50 * scale, -0.32 * scale);
    const tailMesh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03 * scale, 0.045 * scale, 0.34 * scale, 6)),
      accMat,
    );
    tailMesh.position.set(0, 0.12 * scale, -0.10 * scale);
    tailMesh.rotation.x = -0.75;
    tail.add(tailMesh);
    g.add(tail);

    // 4 animated legs
    const legGeo = trackGeo(new THREE.CylinderGeometry(0.042 * scale, 0.036 * scale, 0.32 * scale, 6));
    const legs: THREE.Object3D[] = [];
    [
      [-0.10, 0.22],
      [0.10, 0.22],
      [-0.10, -0.22],
      [0.10, -0.22],
    ].forEach(([lx, lz]) => {
      const legPivot = new THREE.Group();
      legPivot.position.set(lx * scale, 0.32 * scale, lz * scale);
      const legM = new THREE.Mesh(legGeo, coatMat);
      legM.position.y = -0.16 * scale;
      legPivot.add(legM);
      g.add(legPivot);
      legs.push(legPivot);
    });

    // Contact shadow
    const sh = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.38 * scale, 12)),
      trackMat(
        new THREE.MeshBasicMaterial({
          map: textures.contactShadowMap,
          transparent: true,
          depthWrite: false,
          opacity: 0.45,
        }),
      ),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.015;
    g.add(sh);

    g.position.set(cx + orbitR, 0, cz);
    worldRoot.add(g);

    animals.push({
      group: g,
      kind,
      parts: { tail, legs, head },
      centerX: cx,
      centerZ: cz,
      orbitRadius: orbitR,
      altitude: 0,
      speed,
      phase: animals.length * 1.4,
    });
  };

  // Friendly village dogs & sleek cats (Simba orbiting clear of flowerbed!)
  buildQuadruped('dog', '#c68642', '#7c4a1e', 4.0, 12.2, 1.5, 0.55);
  buildQuadruped('dog', '#e6c9a8', '#8d5524', -13.5, 22.0, 2.8, 0.48);
  buildQuadruped('cat', '#f97316', '#fff7ed', 15.8, 7.2, 1.8, 0.36);
  buildQuadruped('cat', '#334155', '#e2e8f0', -15.5, -2.2, 1.6, 0.40);

  // Stylized Birds (4 soaring overhead + 2 bobbing near fountain)
  const buildBird = (
    kind: 'bird_fly' | 'bird_ground',
    bodyHex: string,
    wingHex: string,
    cx: number,
    cz: number,
    orbitR: number,
    alt: number,
    speed: number,
  ) => {
    const g = new THREE.Group();
    const bMat = trackMat(new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.55 }));
    const wMat = trackMat(new THREE.MeshStandardMaterial({ color: wingHex, roughness: 0.55 }));
    const beakMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.4 }));

    const body = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.14, 8, 6)), bMat);
    body.scale.set(0.8, 0.78, 1.5);
    g.add(body);

    const beak = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.04, 0.14, 5)), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, 0.02, 0.24);
    g.add(beak);

    const wingGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.03, 0.18));
    const leftWing = new THREE.Group();
    leftWing.position.set(-0.08, 0.03, 0);
    const lwMesh = new THREE.Mesh(wingGeo, wMat);
    lwMesh.position.x = -0.18;
    leftWing.add(lwMesh);

    const rightWing = new THREE.Group();
    rightWing.position.set(0.08, 0.03, 0);
    const rwMesh = new THREE.Mesh(wingGeo, wMat);
    rwMesh.position.x = 0.18;
    rightWing.add(rwMesh);
    g.add(leftWing, rightWing);

    g.position.set(cx + orbitR, alt, cz);
    worldRoot.add(g);

    animals.push({
      group: g,
      kind,
      parts: { leftWing, rightWing },
      centerX: cx,
      centerZ: cz,
      orbitRadius: orbitR,
      altitude: alt,
      speed,
      phase: animals.length * 1.25,
    });
  };

  buildBird('bird_fly', '#f8fafc', '#0284c7', 0, -2, 13, 12.5, 0.42);
  buildBird('bird_fly', '#fde047', '#ca8a04', -4, -6, 15, 14.2, 0.36);
  buildBird('bird_fly', '#f8fafc', '#0ea5e9', 6, 4, 11, 11.2, -0.45);
  buildBird('bird_fly', '#fb7185', '#be123c', 2, -14, 16, 15.0, 0.32);
  buildBird('bird_ground', '#0284c7', '#38bdf8', 2.6, 5.2, 0.65, 0.14, 0.5);
  buildBird('bird_ground', '#f59e0b', '#fef08a', -2.7, 5.6, 0.55, 0.14, -0.45);

  // --- 10. PROXIMITY INTERACTABLES (VENDORS, SHOPS, MAQUIS, SCHOOL, CIVIC HALL, RESIDENTS, PETS) ---
  interactables.push(
    {
      id: 'int_aminata_legumes',
      title: 'Aminata — Étal de Légumes Frais',
      subtitle: 'Grand Marché Africain',
      category: 'vendor',
      x: -3.2,
      z: -1.5,
      radius: 3.4,
      dialogue:
        '« Bonjour voisin ! Regarde ces belles tomates bien mûres, nos oignons dorés et nos pommes de terre de la récolte du matin. Tout le quartier passe par ici ! »',
      actionLabel: 'Discuter avec Aminata',
      zoneId: 'grand_marche',
    },
    {
      id: 'int_mamadou_fruits',
      title: 'Mamadou — Paniers & Fruits Tropicaux',
      subtitle: 'Grand Marché Africain',
      category: 'vendor',
      x: 3.2,
      z: -1.5,
      radius: 3.4,
      dialogue:
        '« Mangues sucrées, bananes plantain et pastèques bien fraîches ! Mes paniers sont tressés à la main par les artisans du boulevard. »',
      actionLabel: 'Examiner les paniers',
      zoneId: 'grand_marche',
    },
    {
      id: 'int_boutique_wax',
      title: 'Boutique Wax & Mode — Fatou',
      subtitle: 'Atelier & Créateur 3D',
      category: 'shop',
      x: -16.2,
      z: 3.5,
      radius: 3.8,
      dialogue:
        '« Bienvenue à la Boutique Wax & Mode ! Essaie nos vestes urbaines, coiffures tressées, baskets et équipements originaux directement dans le Créateur 3D. »',
      actionLabel: 'Ouvrir la Boutique 3D',
      opensCreator: true,
      zoneId: 'allée_boutiques',
    },
    {
      id: 'int_maquis_saveurs',
      title: 'Maquis Saveurs du Soleil — Chef Moussa',
      subtitle: 'Restaurant & Terrasse',
      category: 'restaurant',
      x: 16.5,
      z: 2.5,
      radius: 4.0,
      dialogue:
        '« Installe-toi sous la pergola ! Yassa fumant, brochettes épicées et jus de bissap glacé : ici, les aventuriers reprennent des forces avant d’explorer Neo-Taco Prime. »',
      actionLabel: 'Visiter la terrasse',
      zoneId: 'terrasse_saveurs',
    },
    {
      id: 'int_ecole_academie',
      title: 'École & Académie des Citoyens',
      subtitle: 'Éducation & Quêtes',
      category: 'public',
      x: -19.5,
      z: -13.0,
      radius: 4.2,
      dialogue:
        'L’Académie forme les jeunes citoyens à l’histoire de la cité, aux arts visuels et à l’entraide entre quartiers. Les cours reprennent dès le prochain cycle.',
      actionLabel: 'Découvrir l’École',
      zoneId: 'esplanade_civique',
    },
    {
      id: 'int_antenne_civique',
      title: 'Antenne Civique & Tour de l’Horloge',
      subtitle: 'Bâtiment Public — Repère Central',
      category: 'landmark',
      x: 0,
      z: -17.0,
      radius: 4.4,
      dialogue:
        'La Tour de l’Horloge relie le Grand Marché aux 8 grands districts de Neo-Taco Prime. Son carillon rythme le matin, le midi et les soirées festives du quartier.',
      actionLabel: 'Observer le monument',
      zoneId: 'esplanade_civique',
    },
    {
      id: 'int_habitants_place',
      title: 'Kofi & Aïcha — Habitants de la Place',
      subtitle: 'Place du Baobab',
      category: 'resident',
      x: -2.6,
      z: 8.3,
      radius: 3.1,
      dialogue:
        '« Tu as vu le monde au marché aujourd’hui ? L’ambiance sous le grand baobab est incroyable au coucher du soleil ! »',
      actionLabel: 'Saluer les habitants',
      zoneId: 'place_baobab',
    },
    {
      id: 'int_chien_simba',
      title: 'Simba — Chien du Quartier',
      subtitle: 'Place du Baobab',
      category: 'animal',
      x: 4.0,
      z: 12.2,
      radius: 3.5,
      dialogue:
        'Simba remue joyeusement la queue et fait un petit bond autour de toi ! Tous les marchands du Grand Marché le connaissent.',
      actionLabel: 'Caresser Simba',
      zoneId: 'place_baobab',
    },
  );

  // --- 11. TIME-OF-DAY ATMOSPHERE CONTROLLER ---
  const applyTimeOfDay = (preset: TimeOfDayPreset) => {
    const configs: Record<
      TimeOfDayPreset,
      {
        sky: number;
        fogDensity: number;
        sunPos: [number, number, number];
        sunColor: number;
        sunInt: number;
        hemiSky: number;
        hemiGround: number;
        hemiInt: number;
        lampGlow: number;
        lampLightInt: number;
        winGlow: number;
      }
    > = {
      morning: {
        sky: 0xe6c8a2,
        fogDensity: 0.0085,
        sunPos: [42, 34, 24],
        sunColor: 0xffe4b8,
        sunInt: 1.85,
        hemiSky: 0x99d6ff,
        hemiGround: 0xb67e4f,
        hemiInt: 0.75,
        lampGlow: 0.35,
        lampLightInt: 0.0,
        winGlow: 0.08,
      },
      noon: {
        sky: 0x8ecae6,
        fogDensity: 0.0068,
        sunPos: [18, 62, 16],
        sunColor: 0xfff8e7,
        sunInt: 2.05,
        hemiSky: 0xbbe6ff,
        hemiGround: 0xc29361,
        hemiInt: 0.85,
        lampGlow: 0.15,
        lampLightInt: 0.0,
        winGlow: 0.04,
      },
      sunset: {
        sky: 0xd97952,
        fogDensity: 0.0105,
        sunPos: [-48, 18, -22],
        sunColor: 0xff8c42,
        sunInt: 1.75,
        hemiSky: 0xf4a261,
        hemiGround: 0x5c3a28,
        hemiInt: 0.65,
        lampGlow: 1.4,
        lampLightInt: 5.5,
        winGlow: 0.55,
      },
      evening: {
        sky: 0x1d2b45,
        fogDensity: 0.0125,
        sunPos: [-25, 36, -30],
        sunColor: 0x93c5fd,
        sunInt: 0.65,
        hemiSky: 0x3b5280,
        hemiGround: 0x2a1f1b,
        hemiInt: 0.48,
        lampGlow: 2.3,
        lampLightInt: 10.5,
        winGlow: 1.15,
      },
    };

    const c = configs[preset];
    scene.background = new THREE.Color(c.sky);
    scene.fog = new THREE.FogExp2(c.sky, c.fogDensity);
    sunLight.position.set(c.sunPos[0], c.sunPos[1], c.sunPos[2]);
    sunLight.color.setHex(c.sunColor);
    sunLight.intensity = c.sunInt;
    hemiLight.color.setHex(c.hemiSky);
    hemiLight.groundColor.setHex(c.hemiGround);
    hemiLight.intensity = c.hemiInt;
    lampBulbs.forEach(m => {
      m.emissiveIntensity = c.lampGlow;
    });
    windowGlowMats.forEach(m => {
      m.emissiveIntensity = c.winGlow;
    });
    warmStreetLights.forEach(l => {
      l.intensity = c.lampLightInt;
    });
  };

  applyTimeOfDay('morning');

  // --- 12. PER-FRAME WORLD SIMULATION (ZERO ALLOCATIONS IN LOOP) ---
  const update = (elapsed: number, dt: number) => {
    // Animate NPCs (vendors, chatting residents, walking pedestrians)
    for (let i = 0; i < npcs.length; i++) {
      const npc = npcs[i];
      if (npc.kind === 'walker' && npc.waypoints && npc.waypoints.length > 1) {
        const target = npc.waypoints[npc.wpIdx];
        const dx = target.x - npc.rig.root.position.x;
        const dz = target.z - npc.rig.root.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.45) {
          npc.wpIdx = (npc.wpIdx + 1) % npc.waypoints.length;
        } else {
          const step = Math.min(dist, npc.speed * dt);
          npc.rig.root.position.x += (dx / dist) * step;
          npc.rig.root.position.z += (dz / dist) * step;
          npc.rig.root.rotation.y = Math.atan2(dx, dz);
          npc.walkDist += step;
        }
        animateCharacterRig(npc.rig, 'walk', elapsed + npc.phaseOffset, npc.walkDist, npc.speed, 0, dt);
      } else if (npc.kind === 'vendor') {
        const isGesturing = Math.sin(elapsed * 0.7 + npc.phaseOffset) > 0.72;
        animateCharacterRig(
          npc.rig,
          isGesturing ? 'interact' : 'idle',
          elapsed + npc.phaseOffset,
          0,
          0,
          0,
          dt,
        );
      } else {
        const isChatting = Math.sin(elapsed * 1.1 + npc.phaseOffset) > 0.25;
        animateCharacterRig(
          npc.rig,
          isChatting ? 'interact' : 'idle',
          elapsed + npc.phaseOffset,
          0,
          0,
          0,
          dt,
        );
      }
    }

    // Animate Dogs, Cats & Birds
    for (let i = 0; i < animals.length; i++) {
      const a = animals[i];
      const ang = elapsed * a.speed + a.phase;
      if (a.kind === 'dog' || a.kind === 'cat') {
        const nx = a.centerX + Math.cos(ang) * a.orbitRadius;
        const nz = a.centerZ + Math.sin(ang) * a.orbitRadius;
        const dx = nx - a.group.position.x;
        const dz = nz - a.group.position.z;
        a.group.position.x = nx;
        a.group.position.z = nz;
        if (Math.hypot(dx, dz) > 0.0001) {
          a.group.rotation.y = Math.atan2(dx, dz);
        }
        if (a.parts.tail) {
          a.parts.tail.rotation.z = Math.sin(elapsed * (a.kind === 'dog' ? 11 : 4.5) + a.phase) * 0.45;
        }
        if (a.parts.legs) {
          const stride = Math.sin(elapsed * (a.kind === 'dog' ? 9 : 6) + a.phase) * 0.42;
          a.parts.legs[0].rotation.x = stride;
          a.parts.legs[3].rotation.x = stride;
          a.parts.legs[1].rotation.x = -stride;
          a.parts.legs[2].rotation.x = -stride;
        }
      } else if (a.kind === 'bird_fly') {
        const nx = a.centerX + Math.cos(ang) * a.orbitRadius;
        const nz = a.centerZ + Math.sin(ang) * a.orbitRadius;
        const dx = nx - a.group.position.x;
        const dz = nz - a.group.position.z;
        a.group.position.set(nx, a.altitude + Math.sin(elapsed * 1.4 + a.phase) * 0.8, nz);
        if (Math.hypot(dx, dz) > 0.0001) {
          a.group.rotation.y = Math.atan2(dx, dz);
        }
        const flap = Math.sin(elapsed * 9.5 + a.phase) * 0.58;
        if (a.parts.leftWing) a.parts.leftWing.rotation.z = flap;
        if (a.parts.rightWing) a.parts.rightWing.rotation.z = -flap;
      } else {
        // Ground bird hopping near the fountain
        const nx = a.centerX + Math.cos(ang) * a.orbitRadius;
        const nz = a.centerZ + Math.sin(ang) * a.orbitRadius;
        a.group.position.set(nx, a.altitude + Math.abs(Math.sin(elapsed * 5.2 + a.phase)) * 0.12, nz);
        a.group.rotation.y = -ang;
        const hopFlap = Math.abs(Math.sin(elapsed * 5.2 + a.phase)) * 0.35;
        if (a.parts.leftWing) a.parts.leftWing.rotation.z = hopFlap;
        if (a.parts.rightWing) a.parts.rightWing.rotation.z = -hopFlap;
      }
    }
  };

  const setQualityLevel = (level: 'low' | 'medium' | 'high') => {
    detailPropsGroup.visible = level !== 'low';
    sunLight.castShadow = !isSoftwareGl && level !== 'low';
  };

  return {
    colliders,
    bounds: WORLD_BOUNDS,
    zones: URBAN_ZONES,
    interactables,
    spawnPoint: { x: 0, z: 14.2, yaw: Math.PI },
    update,
    applyTimeOfDay,
    setQualityLevel,
    dispose: () => {
      npcs.forEach(n => n.rig.dispose());
      geos.forEach(g => g.dispose());
      mats.forEach(m => m.dispose());
      scene.remove(worldRoot, hemiLight, sunLight, rimFill);
    },
  };
}
