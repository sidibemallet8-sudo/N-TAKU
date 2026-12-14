/**
 * Stylized 3D Animation/Manga Character Rig Builder & Procedural Animator.
 * Builds a multi-part articulated humanoid (bottom-center pivot at y = 0)
 * supporting all 6 customization categories:
 *  - Face (shape, skin tone, expressive anime eyes, eyebrows, nose, mouth, expression, detail)
 *  - Hair (6 volumetric 3D hairstyles + hair accessories)
 *  - Clothing (6 sculpted outfit silhouettes + pants/shorts + trim/collar/wax accents)
 *  - Shoes (4 multi-part footwear styles)
 *  - Accessories (glasses, necklace, bracelet, backpack/pouch, headwear)
 *  - Equipment (holo-watch, satchel, solar aura ring, woven market basket)
 */

import * as THREE from 'three';
import { Character3DConfig } from './catalog3d';
import { CharacterAnimState } from './collisionPhysics';

export interface CharacterRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  torso: THREE.Group;
  headGroup: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  auraMesh: THREE.Mesh | null;
  contactShadow: THREE.Mesh;
  dispose: () => void;
}

/**
 * Generates an expressive stylized anime/manga face decal texture on Canvas2D
 * so eyes, eyebrows, nose, mouth, expression, and face details read sharply at close-up & medium range.
 */
function createFaceCanvasTexture(cfg: Character3DConfig): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = cfg.skinTone;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle warm blush on cheeks
  ctx.fillStyle = 'rgba(220, 96, 86, 0.16)';
  ctx.beginPath();
  ctx.ellipse(76, 152, 20, 11, 0, 0, Math.PI * 2);
  ctx.ellipse(180, 152, 20, 11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (centered around x = 88 and x = 168, y = 122)
  const drawEye = (cx: number, flip: number) => {
    ctx.save();
    ctx.translate(cx, 122);

    // Sclera
    ctx.fillStyle = '#fffdf9';
    ctx.beginPath();
    if (cfg.eyeStyle === 'sharp_hero') {
      ctx.moveTo(-22, -4);
      ctx.quadraticCurveTo(0, -16, 22, -6);
      ctx.quadraticCurveTo(14, 14, -18, 12);
    } else {
      ctx.ellipse(0, 0, 20, cfg.eyeStyle === 'warm_calm' ? 13 : 16, 0, 0, Math.PI * 2);
    }
    ctx.closePath();
    ctx.fill();

    // Iris
    ctx.fillStyle = cfg.eyeColor;
    ctx.beginPath();
    ctx.ellipse(flip * 1.5, 1, 11.5, 13, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#121016';
    ctx.beginPath();
    ctx.ellipse(flip * 1.5, 2, 6, 7.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Anime specular highlights
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-4.5, -5.5, 4.2, 0, Math.PI * 2);
    ctx.arc(5, 5, 2.2, 0, Math.PI * 2);
    ctx.fill();

    if (cfg.eyeStyle === 'star_spark') {
      ctx.fillStyle = '#fde68a';
      ctx.beginPath();
      ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Upper lash line
    ctx.strokeStyle = '#18141c';
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-22, -4);
    ctx.quadraticCurveTo(0, -18, 22, -4);
    ctx.stroke();

    ctx.restore();
  };

  drawEye(88, 1);
  drawEye(168, -1);

  // Eyebrows
  ctx.strokeStyle = cfg.hairColor === '#e2e8f0' ? '#475569' : '#1b1414';
  ctx.lineWidth = cfg.eyebrowStyle === 'bold' ? 6.5 : 4.5;
  ctx.lineCap = 'round';

  const browTilt = cfg.expression === 'determine' ? 7 : cfg.expression === 'joyeux' ? -4 : 0;
  ctx.beginPath();
  ctx.moveTo(64, 92 - browTilt * 0.5);
  ctx.quadraticCurveTo(88, 84, 110, 92 + browTilt);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(192, 92 - browTilt * 0.5);
  ctx.quadraticCurveTo(168, 84, 146, 92 + browTilt);
  ctx.stroke();

  // Nose shadow
  ctx.strokeStyle = 'rgba(42, 22, 12, 0.42)';
  ctx.lineWidth = cfg.noseStyle === 'sculpted' ? 3.5 : 2.5;
  ctx.beginPath();
  ctx.moveTo(128, 134);
  ctx.lineTo(125, 151);
  ctx.lineTo(132, 153);
  ctx.stroke();

  // Mouth / expression
  ctx.strokeStyle = '#3a1d18';
  ctx.lineWidth = 3.8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  if (cfg.mouthStyle === 'grin' || cfg.expression === 'energique') {
    ctx.fillStyle = '#fff7ed';
    ctx.moveTo(106, 174);
    ctx.quadraticCurveTo(128, 194, 150, 174);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (cfg.mouthStyle === 'calm' || cfg.expression === 'serein') {
    ctx.moveTo(114, 178);
    ctx.quadraticCurveTo(128, 181, 142, 178);
    ctx.stroke();
  } else {
    ctx.moveTo(110, 174);
    ctx.quadraticCurveTo(128, 187, 146, 174);
    ctx.stroke();
  }

  // Facial details
  if (cfg.faceDetail === 'cheek_marks') {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(58, 148, 16, 4);
    ctx.fillRect(62, 156, 10, 3);
    ctx.fillRect(182, 148, 16, 4);
    ctx.fillRect(184, 156, 10, 3);
  } else if (cfg.faceDetail === 'beauty_mark') {
    ctx.fillStyle = '#271712';
    ctx.beginPath();
    ctx.arc(166, 160, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (cfg.faceDetail === 'hero_bandage') {
    ctx.save();
    ctx.translate(168, 154);
    ctx.rotate(-0.22);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 2;
    ctx.fillRect(-16, -6, 32, 12);
    ctx.strokeRect(-16, -6, 32, 12);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildCharacter3D(
  cfg: Character3DConfig,
  contactShadowMap: THREE.CanvasTexture,
  castShadows = true,
): CharacterRig3D {
  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const makeMesh = (geo: THREE.BufferGeometry, mat: THREE.Material): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadows;
    m.receiveShadow = true;
    return m;
  };

  // Materials with deliberate roughness/metalness contrast
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.skinTone, roughness: 0.62, metalness: 0.02 }),
  );
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.hairColor, roughness: 0.48, metalness: 0.06 }),
  );
  const topMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.topColor, roughness: 0.80, metalness: 0.04 }),
  );
  const accentMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.accentColor, roughness: 0.42, metalness: 0.18 }),
  );
  const bottomMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.bottomColor, roughness: 0.84, metalness: 0.03 }),
  );
  const shoeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: cfg.shoeColor, roughness: 0.45, metalness: 0.08 }),
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1e1b18', roughness: 0.88, metalness: 0.02 }),
  );
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#eab308', roughness: 0.22, metalness: 0.85 }),
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1b1d24', roughness: 0.55, metalness: 0.15 }),
  );

  // Body scale ratios by bodyType
  const widthScale = cfg.bodyType === 'slim' ? 0.90 : cfg.bodyType === 'heroic' ? 1.06 : 1.0;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Soft radial contact shadow grounded at y = 0.015
  const shadowGeo = trackGeo(new THREE.CircleGeometry(0.54, 24));
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.55,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.018;
  root.add(contactShadow);

  // Hips pivot at y = 0.92m (total stylized character height ~1.78m)
  const hips = new THREE.Group();
  hips.position.y = 0.92;
  bodyPivot.add(hips);

  // Pelvis / waistband
  const pelvisGeo = trackGeo(new THREE.BoxGeometry(0.36 * widthScale, 0.16, 0.22));
  const pelvis = makeMesh(pelvisGeo, bottomMat);
  pelvis.position.y = -0.02;
  hips.add(pelvis);

  // Belt with metallic buckle
  const beltGeo = trackGeo(new THREE.BoxGeometry(0.38 * widthScale, 0.055, 0.235));
  const belt = makeMesh(beltGeo, darkTrimMat);
  belt.position.y = 0.05;
  hips.add(belt);

  const buckleGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.03));
  const buckle = makeMesh(buckleGeo, goldMat);
  buckle.position.set(0, 0.05, 0.12);
  hips.add(buckle);

  // --- LEGS & SHOES ---
  const buildLeg = (side: -1 | 1): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * 0.115 * widthScale, -0.08, 0);

    const isShorts = cfg.bottomStyle === 'athletic_shorts';

    // Upper thigh
    const thighGeo = trackGeo(new THREE.CylinderGeometry(0.088, 0.076, 0.40, 12));
    const thigh = makeMesh(thighGeo, bottomMat);
    thigh.position.y = -0.20;
    legGroup.add(thigh);

    // Cargo pocket accent
    if (cfg.bottomStyle === 'cargo_pants') {
      const pocketGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.13, 0.11));
      const pocket = makeMesh(pocketGeo, darkTrimMat);
      pocket.position.set(side * 0.082, -0.24, 0);
      legGroup.add(pocket);
    }

    // Lower shin
    const shinGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.058, 0.36, 12));
    const shin = makeMesh(shinGeo, isShorts ? skinMat : bottomMat);
    shin.position.y = -0.56;
    legGroup.add(shin);

    // Multi-part Shoe (y = -0.84 sits cleanly at world y = 0 when hips = 0.92 and legGroup = -0.08)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.78, 0.035);
    legGroup.add(shoeGroup);

    const soleGeo = trackGeo(new THREE.BoxGeometry(0.125, 0.045, 0.26));
    const sole = makeMesh(soleGeo, soleMat);
    sole.position.y = -0.038;
    shoeGroup.add(sole);

    const upperHeight =
      cfg.shoeStyle === 'desert_boots' || cfg.shoeStyle === 'cyber_kicks' ? 0.14 : 0.095;
    const upperGeo = trackGeo(new THREE.BoxGeometry(0.118, upperHeight, 0.235));
    const upper = makeMesh(upperGeo, shoeMat);
    upper.position.y = upperHeight * 0.5 - 0.015;
    shoeGroup.add(upper);

    // Toe cap & accent stripe
    const toeGeo = trackGeo(new THREE.SphereGeometry(0.06, 10, 8));
    toeGeo.scale(1.0, 0.62, 1.05);
    const toe = makeMesh(toeGeo, cfg.shoeStyle === 'cyber_kicks' ? accentMat : shoeMat);
    toe.position.set(0, 0.01, 0.105);
    shoeGroup.add(toe);

    const stripeGeo = trackGeo(new THREE.BoxGeometry(0.124, 0.024, 0.11));
    const stripe = makeMesh(stripeGeo, accentMat);
    stripe.position.set(0, 0.03, 0.01);
    shoeGroup.add(stripe);

    return legGroup;
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);
  hips.add(leftLeg, rightLeg);

  // --- TORSO & MODULAR CLOTHING ---
  const torso = new THREE.Group();
  torso.position.y = 0.06;
  hips.add(torso);

  // Core sculpted chest
  const chestGeo = trackGeo(new THREE.CylinderGeometry(0.22 * widthScale, 0.175 * widthScale, 0.48, 14));
  chestGeo.scale(1.0, 1.0, 0.68);
  const chest = makeMesh(chestGeo, topMat);
  chest.position.y = 0.24;
  torso.add(chest);

  // Outfit-specific 3D geometry layers (not flat boxes!)
  if (cfg.outfitStyle === 'wax_urban_jacket' || cfg.outfitStyle === 'anime_haori') {
    // Open jacket lapels & inner shirt contrast
    const innerGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.44, 0.04));
    const innerShirt = makeMesh(innerGeo, darkTrimMat);
    innerShirt.position.set(0, 0.23, 0.135);
    torso.add(innerShirt);

    // Wax/Embroidered vertical lapel bands
    const lapelGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.45, 0.045));
    const lapelL = makeMesh(lapelGeo, accentMat);
    lapelL.position.set(-0.08, 0.24, 0.14);
    const lapelR = makeMesh(lapelGeo, accentMat);
    lapelR.position.set(0.08, 0.24, 0.14);
    torso.add(lapelL, lapelR);

    // High jacket collar (reads strongly from behind in third-person!)
    const collarGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.16, 0.10, 14, 1, true));
    const collar = makeMesh(collarGeo, accentMat);
    collar.position.y = 0.49;
    torso.add(collar);

    // Back graphic motif bar (looks great from third-person rear view)
    const backStripeGeo = trackGeo(new THREE.BoxGeometry(0.24 * widthScale, 0.075, 0.03));
    const backStripe = makeMesh(backStripeGeo, accentMat);
    backStripe.position.set(0, 0.34, -0.142);
    torso.add(backStripe);
  } else if (cfg.outfitStyle === 'street_hoodie') {
    // Draped hood resting on back shoulders
    const hoodGeo = trackGeo(new THREE.SphereGeometry(0.145, 12, 10));
    hoodGeo.scale(1.15, 0.72, 0.88);
    const hood = makeMesh(hoodGeo, topMat);
    hood.position.set(0, 0.46, -0.11);
    torso.add(hood);

    const pocketGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.13, 0.04));
    const kPocket = makeMesh(pocketGeo, accentMat);
    kPocket.position.set(0, 0.11, 0.14);
    torso.add(kPocket);
  } else if (cfg.outfitStyle === 'savane_royal_tunic') {
    // Gold-embroidered royal V-plastron & lower tunic skirt
    const plastronGeo = trackGeo(new THREE.ConeGeometry(0.14, 0.28, 4));
    plastronGeo.rotateZ(Math.PI);
    plastronGeo.scale(1.0, 1.0, 0.25);
    const plastron = makeMesh(plastronGeo, goldMat);
    plastron.position.set(0, 0.34, 0.14);
    torso.add(plastron);

    const hemGeo = trackGeo(new THREE.CylinderGeometry(0.235 * widthScale, 0.29 * widthScale, 0.30, 14));
    hemGeo.scale(1.0, 1.0, 0.84);
    const hem = makeMesh(hemGeo, topMat);
    hem.position.y = -0.07;
    torso.add(hem);
  } else if (cfg.outfitStyle === 'sport_jersey') {
    const chestBandGeo = trackGeo(new THREE.BoxGeometry(0.36 * widthScale, 0.09, 0.28));
    const chestBand = makeMesh(chestBandGeo, accentMat);
    chestBand.position.set(0, 0.29, 0);
    torso.add(chestBand);
  } else if (cfg.outfitStyle === 'fantasy_explorer') {
    // Short dynamic shoulder cape & pauldrons (iconic silhouette from behind)
    const capeGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.30, 0.56, 12, 1, true, Math.PI * 0.65, Math.PI * 0.70));
    const capeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: cfg.accentColor,
        roughness: 0.72,
        metalness: 0.05,
        side: THREE.DoubleSide,
      }),
    );
    const cape = makeMesh(capeGeo, capeMat);
    cape.position.set(0, 0.22, -0.06);
    torso.add(cape);

    const pauldronGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
    pauldronGeo.scale(1.1, 0.65, 1.0);
    const pL = makeMesh(pauldronGeo, goldMat);
    pL.position.set(-0.23 * widthScale, 0.44, 0);
    const pR = makeMesh(pauldronGeo, goldMat);
    pR.position.set(0.23 * widthScale, 0.44, 0);
    torso.add(pL, pR);
  }

  // Necklace accessory
  if (cfg.necklace !== 'none') {
    const neckTorus = trackGeo(new THREE.TorusGeometry(0.105, 0.017, 8, 18));
    const neckMesh = makeMesh(neckTorus, cfg.necklace === 'gold_chain' ? goldMat : accentMat);
    neckMesh.rotation.x = Math.PI / 2 + 0.22;
    neckMesh.position.set(0, 0.46, 0.04);
    torso.add(neckMesh);
  }

  // Backpack / Crossbody bag accessory (super legible from behind!)
  if (cfg.bag === 'urban_backpack') {
    const packGroup = new THREE.Group();
    packGroup.position.set(0, 0.26, -0.185);
    const packBody = makeMesh(trackGeo(new THREE.BoxGeometry(0.27, 0.34, 0.13)), darkTrimMat);
    packGroup.add(packBody);
    const packFlap = makeMesh(trackGeo(new THREE.BoxGeometry(0.275, 0.10, 0.14)), accentMat);
    packFlap.position.y = 0.12;
    packGroup.add(packFlap);
    const packPocket = makeMesh(trackGeo(new THREE.BoxGeometry(0.20, 0.12, 0.04)), topMat);
    packPocket.position.set(0, -0.07, -0.07);
    packGroup.add(packPocket);
    torso.add(packGroup);
  } else if (cfg.bag === 'crossbody_pouch') {
    const strapGeo = trackGeo(new THREE.TorusGeometry(0.22, 0.018, 6, 18));
    const strap = makeMesh(strapGeo, darkTrimMat);
    strap.position.set(0, 0.25, 0);
    strap.rotation.y = 0.4;
    strap.rotation.x = 0.65;
    torso.add(strap);
    const pouch = makeMesh(trackGeo(new THREE.BoxGeometry(0.14, 0.16, 0.07)), accentMat);
    pouch.position.set(0.14, 0.14, -0.15);
    torso.add(pouch);
  }

  // Equipment (hip satchel, market basket, solar aura ring)
  let auraMesh: THREE.Mesh | null = null;
  if (cfg.equipment === 'explorer_satchel') {
    const satchel = makeMesh(trackGeo(new THREE.BoxGeometry(0.08, 0.17, 0.16)), accentMat);
    satchel.position.set(0.22 * widthScale, 0.02, 0.02);
    hips.add(satchel);
    const compass = makeMesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.02, 12)), goldMat);
    compass.rotation.z = Math.PI / 2;
    compass.position.set(0.265 * widthScale, 0.04, 0.02);
    hips.add(compass);
  } else if (cfg.equipment === 'market_basket') {
    const basketMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#c48f47', roughness: 0.9, metalness: 0.02 }),
    );
    const basket = makeMesh(trackGeo(new THREE.CylinderGeometry(0.12, 0.085, 0.16, 12)), basketMat);
    basket.position.set(-0.26 * widthScale, 0.04, 0.04);
    hips.add(basket);
    const fruitMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45 }));
    const fruit = makeMesh(trackGeo(new THREE.SphereGeometry(0.05, 8, 8)), fruitMat);
    fruit.position.set(-0.26 * widthScale, 0.13, 0.04);
    hips.add(fruit);
  } else if (cfg.equipment === 'solar_aura_ring') {
    const auraGeo = trackGeo(new THREE.TorusGeometry(0.36, 0.022, 10, 32));
    const auraMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#fbbf24',
        emissive: '#f59e0b',
        emissiveIntensity: 0.9,
        roughness: 0.25,
        metalness: 0.7,
      }),
    );
    auraMesh = new THREE.Mesh(auraGeo, auraMat);
    auraMesh.position.set(0, 0.34, -0.26);
    torso.add(auraMesh);
  }

  // --- ARMS ---
  const buildArm = (side: -1 | 1): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * 0.255 * widthScale, 0.43, 0);

    const shortSleeves = cfg.outfitStyle === 'sport_jersey';
    const shoulderGeo = trackGeo(new THREE.SphereGeometry(0.072, 10, 8));
    const shoulder = makeMesh(shoulderGeo, topMat);
    armGroup.add(shoulder);

    const upperArmGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.055, 0.25, 10));
    const upperArm = makeMesh(upperArmGeo, topMat);
    upperArm.position.y = -0.13;
    armGroup.add(upperArm);

    const foreArmGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.044, 0.24, 10));
    const foreArm = makeMesh(foreArmGeo, shortSleeves ? skinMat : topMat);
    foreArm.position.y = -0.35;
    armGroup.add(foreArm);

    // Wrist bracelet or Holo-watch equipment
    if (cfg.bracelet !== 'none' && side === 1) {
      const bandGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.042, 10));
      const band = makeMesh(bandGeo, cfg.bracelet === 'gold_bangle' ? goldMat : accentMat);
      band.position.y = -0.44;
      armGroup.add(band);
    }
    if (cfg.equipment === 'taco_holo_watch' && side === -1) {
      const watchMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: '#38bdf8',
          emissive: '#0284c7',
          emissiveIntensity: 0.8,
          roughness: 0.2,
          metalness: 0.5,
        }),
      );
      const watch = makeMesh(trackGeo(new THREE.BoxGeometry(0.068, 0.055, 0.068)), watchMat);
      watch.position.y = -0.43;
      armGroup.add(watch);
    }

    // Hand
    const handGeo = trackGeo(new THREE.SphereGeometry(0.052, 10, 8));
    const hand = makeMesh(handGeo, skinMat);
    hand.position.y = -0.49;
    armGroup.add(hand);

    return armGroup;
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  torso.add(leftArm, rightArm);

  // --- NECK & EXPRESSIVE HEAD ---
  const neckGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.072, 0.11, 10));
  const neck = makeMesh(neckGeo, skinMat);
  neck.position.y = 0.51;
  torso.add(neck);

  const headGroup = new THREE.Group();
  headGroup.position.y = 0.66;
  torso.add(headGroup);

  const faceScaleX = cfg.faceShape === 'round' ? 1.06 : cfg.faceShape === 'angular' ? 0.94 : 1.0;
  const faceScaleY = cfg.faceShape === 'angular' ? 1.07 : 1.0;

  // Base cranium
  const headGeo = trackGeo(new THREE.SphereGeometry(0.185, 20, 16));
  headGeo.scale(faceScaleX, faceScaleY, 0.96);
  const headMesh = makeMesh(headGeo, skinMat);
  headGroup.add(headMesh);

  // Curved front face shield with crisp stylized anime/manga texture
  const faceTex = createFaceCanvasTexture(cfg);
  disposableTex.push(faceTex);
  const faceGeo = trackGeo(
    new THREE.SphereGeometry(0.188, 18, 14, -Math.PI * 0.36, Math.PI * 0.72, Math.PI * 0.22, Math.PI * 0.58),
  );
  faceGeo.scale(faceScaleX, faceScaleY, 0.96);
  // Rotate so front (+Z) aligns with the spherical patch center
  faceGeo.rotateY(Math.PI / 2);
  const faceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: faceTex,
      color: 0xffffff,
      roughness: 0.60,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  headGroup.add(faceMesh);

  // Sculpted ears
  const earGeo = trackGeo(new THREE.SphereGeometry(0.036, 8, 8));
  earGeo.scale(0.55, 1.15, 0.8);
  const earL = makeMesh(earGeo, skinMat);
  earL.position.set(-0.185 * faceScaleX, -0.01, -0.01);
  const earR = makeMesh(earGeo, skinMat);
  earR.position.set(0.185 * faceScaleX, -0.01, -0.01);
  headGroup.add(earL, earR);

  // --- VOLUMETRIC 3D HAIR STYLES ---
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);

  // Anatomical hair base: covers posterior (back) 230° and upper crown,
  // leaving the front forehead window 100% open so eyes, brows and face details are fully visible!
  const backCapGeo = trackGeo(
    new THREE.SphereGeometry(0.194, 18, 14, Math.PI * 0.86, Math.PI * 1.28, 0, Math.PI * 0.58),
  );
  backCapGeo.scale(faceScaleX, faceScaleY, 0.98);
  const backHairCap = makeMesh(backCapGeo, hairMat);
  backHairCap.position.y = 0.015;
  hairGroup.add(backHairCap);

  const crownCapGeo = trackGeo(
    new THREE.SphereGeometry(0.194, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.22),
  );
  crownCapGeo.scale(faceScaleX, faceScaleY, 0.98);
  const crownHairCap = makeMesh(crownCapGeo, hairMat);
  crownHairCap.position.y = 0.015;
  hairGroup.add(crownHairCap);

  // Hairline transition rim connecting crown to temples above the forehead (well above eyebrows)
  const hairlineRimGeo = trackGeo(new THREE.TorusGeometry(0.188 * faceScaleX, 0.016, 8, 18, Math.PI * 0.68));
  const hairlineRim = makeMesh(hairlineRimGeo, hairMat);
  hairlineRim.rotation.x = Math.PI / 2 + 0.30;
  hairlineRim.rotation.y = Math.PI;
  hairlineRim.position.set(0, 0.138, 0.05);
  hairGroup.add(hairlineRim);

  if (cfg.hairStyle === 'locs_braids') {
    const locGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.020, 0.26, 7));
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * Math.PI * 2;
      // Leave face front open
      if (Math.cos(angle) > 0.55) continue;
      const loc = makeMesh(locGeo, hairMat);
      loc.position.set(
        Math.sin(angle) * 0.175,
        -0.02 - (Math.cos(angle) < -0.3 ? 0.03 : 0),
        Math.cos(angle) * 0.175,
      );
      loc.rotation.z = -Math.sin(angle) * 0.28;
      loc.rotation.x = Math.cos(angle) * 0.28;
      hairGroup.add(loc);

      if (cfg.hairAccessory === 'gold_cuffs' && i % 2 === 0) {
        const cuff = makeMesh(trackGeo(new THREE.CylinderGeometry(0.029, 0.029, 0.035, 8)), goldMat);
        cuff.position.copy(loc.position);
        cuff.position.y -= 0.06;
        hairGroup.add(cuff);
      }
    }
    // Crown locs volume
    for (let j = 0; j < 6; j++) {
      const topLoc = makeMesh(trackGeo(new THREE.SphereGeometry(0.055, 8, 8)), hairMat);
      const a = (j / 6) * Math.PI * 2;
      topLoc.position.set(Math.sin(a) * 0.08, 0.18, Math.cos(a) * 0.08);
      hairGroup.add(topLoc);
    }
  } else if (cfg.hairStyle === 'short_fade') {
    const topGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.175, 0.095, 14));
    const topHair = makeMesh(topGeo, hairMat);
    topHair.position.set(0, 0.155, -0.01);
    hairGroup.add(topHair);
  } else if (cfg.hairStyle === 'curly_crown') {
    const puffGeo = trackGeo(new THREE.SphereGeometry(0.082, 10, 8));
    const offsets: Array<[number, number, number]> = [
      [0, 0.20, 0], [-0.11, 0.17, 0.02], [0.11, 0.17, 0.02],
      [-0.15, 0.10, -0.06], [0.15, 0.10, -0.06], [0, 0.16, -0.12],
      [-0.10, 0.06, -0.14], [0.10, 0.06, -0.14], [0, 0.04, -0.16],
    ];
    offsets.forEach(([ox, oy, oz]) => {
      const puff = makeMesh(puffGeo, hairMat);
      puff.position.set(ox, oy, oz);
      hairGroup.add(puff);
    });
  } else if (cfg.hairStyle === 'manga_spiky') {
    const spikeGeo = trackGeo(new THREE.ConeGeometry(0.062, 0.22, 6));
    const spikes: Array<[number, number, number, number, number]> = [
      [0, 0.22, 0.04, 0.25, 0],
      [-0.11, 0.19, 0.03, 0.2, 0.65],
      [0.11, 0.19, 0.03, 0.2, -0.65],
      [-0.15, 0.11, -0.05, -0.25, 1.05],
      [0.15, 0.11, -0.05, -0.25, -1.05],
      [0, 0.18, -0.12, -0.75, 0],
      [-0.08, 0.08, -0.15, -1.1, 0.35],
      [0.08, 0.08, -0.15, -1.1, -0.35],
    ];
    spikes.forEach(([sx, sy, sz, rx, rz]) => {
      const sp = makeMesh(spikeGeo, hairMat);
      sp.position.set(sx, sy, sz);
      sp.rotation.set(rx, 0, rz);
      hairGroup.add(sp);
    });
  } else if (cfg.hairStyle === 'long_flowing') {
    const backFlowGeo = trackGeo(new THREE.BoxGeometry(0.34, 0.42, 0.14));
    const backFlow = makeMesh(backFlowGeo, hairMat);
    backFlow.position.set(0, -0.08, -0.14);
    hairGroup.add(backFlow);
    const sideLockGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.025, 0.32, 8));
    const lLock = makeMesh(sideLockGeo, hairMat);
    lLock.position.set(-0.16, -0.06, 0.06);
    const rLock = makeMesh(sideLockGeo, hairMat);
    rLock.position.set(0.16, -0.06, 0.06);
    hairGroup.add(lLock, rLock);
  } else if (cfg.hairStyle === 'samurai_topknot') {
    const bun = makeMesh(trackGeo(new THREE.SphereGeometry(0.075, 10, 8)), hairMat);
    bun.position.set(0, 0.24, -0.06);
    hairGroup.add(bun);
    const tail = makeMesh(trackGeo(new THREE.ConeGeometry(0.052, 0.24, 8)), hairMat);
    tail.position.set(0, 0.16, -0.18);
    tail.rotation.x = -2.25;
    hairGroup.add(tail);
    const tie = makeMesh(trackGeo(new THREE.TorusGeometry(0.056, 0.015, 6, 14)), accentMat);
    tie.position.set(0, 0.21, -0.08);
    tie.rotation.x = Math.PI / 2;
    hairGroup.add(tie);
  }

  // Hair accessory headband
  if (cfg.hairAccessory === 'wax_headband' || cfg.hairAccessory === 'sport_band') {
    const bandGeo = trackGeo(new THREE.CylinderGeometry(0.192 * faceScaleX, 0.192 * faceScaleX, 0.038, 20, 1, true));
    const band = makeMesh(bandGeo, cfg.hairAccessory === 'wax_headband' ? accentMat : darkTrimMat);
    band.position.y = 0.132;
    headGroup.add(band);
  }

  // Headwear
  if (cfg.headwear === 'street_cap') {
    const dome = makeMesh(trackGeo(new THREE.SphereGeometry(0.205, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)), topMat);
    dome.position.y = 0.05;
    headGroup.add(dome);
    const brim = makeMesh(trackGeo(new THREE.BoxGeometry(0.26, 0.022, 0.16)), accentMat);
    brim.position.set(0, 0.065, 0.18);
    brim.rotation.x = 0.12;
    headGroup.add(brim);
  } else if (cfg.headwear === 'artisan_beret') {
    const beret = makeMesh(trackGeo(new THREE.SphereGeometry(0.22, 16, 10)), accentMat);
    beret.scale.set(1.08, 0.36, 1.05);
    beret.position.set(0.03, 0.21, -0.02);
    beret.rotation.z = -0.18;
    headGroup.add(beret);
  }

  // Glasses / Visor accessory
  if (cfg.glasses === 'sun_shades' || cfg.glasses === 'round_vintage') {
    const lensMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#1e1b18',
        roughness: 0.12,
        metalness: 0.72,
      }),
    );
    const lensGeo =
      cfg.glasses === 'round_vintage'
        ? trackGeo(new THREE.CylinderGeometry(0.048, 0.048, 0.018, 14))
        : trackGeo(new THREE.BoxGeometry(0.085, 0.052, 0.018));
    if (cfg.glasses === 'round_vintage') lensGeo.rotateX(Math.PI / 2);

    const lensL = makeMesh(lensGeo, lensMat);
    lensL.position.set(-0.062, 0.015, 0.182);
    const lensR = makeMesh(lensGeo, lensMat);
    lensR.position.set(0.062, 0.015, 0.182);
    const bridge = makeMesh(trackGeo(new THREE.BoxGeometry(0.04, 0.014, 0.016)), goldMat);
    bridge.position.set(0, 0.02, 0.182);
    headGroup.add(lensL, lensR, bridge);
  } else if (cfg.glasses === 'ar_visor') {
    const visorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        emissive: '#0284c7',
        emissiveIntensity: 0.5,
        transparent: true,
        opacity: 0.75,
        roughness: 0.12,
        metalness: 0.4,
      }),
    );
    const visor = makeMesh(trackGeo(new THREE.BoxGeometry(0.24, 0.068, 0.05)), visorMat);
    visor.position.set(0, 0.02, 0.17);
    headGroup.add(visor);
  }

  return {
    root,
    bodyPivot,
    hips,
    torso,
    headGroup,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    auraMesh,
    contactShadow,
    dispose: () => {
      disposableGeos.forEach(g => g.dispose());
      disposableMats.forEach(m => m.dispose());
      disposableTex.forEach(t => t.dispose());
    },
  };
}

/**
 * Smoothly animates a CharacterRig3D according to live speed, gait distance,
 * jump velocity, and expressive gesture/interact/react states.
 */
export function animateCharacterRig(
  rig: CharacterRig3D,
  animState: CharacterAnimState,
  elapsed: number,
  walkDistance: number,
  speed: number,
  vy: number,
  dt: number,
): void {
  const blend = 1 - Math.exp(-14 * Math.min(dt, 0.05));

  let targetHipY = 0.92;
  let targetTorsoPitch = 0;
  let targetTorsoRoll = 0;
  let targetHeadPitch = 0;
  let targetHeadYaw = 0;
  let targetLArmX = 0;
  let targetRArmX = 0;
  let targetLArmZ = 0.10;
  let targetRArmZ = -0.10;
  let targetLLegX = 0;
  let targetRLegX = 0;
  let targetScaleX = 1;
  let targetScaleY = 1;

  if (animState === 'walk' || animState === 'run' || animState === 'turn') {
    const isRun = animState === 'run';
    // Sync gait phase strictly to distance traveled -> zero foot sliding!
    const strideFreq = isRun ? 2.4 : 2.85;
    const phase = walkDistance * strideFreq;
    const amp = isRun ? 0.88 : Math.min(0.62, 0.18 + speed * 0.10);

    targetLLegX = Math.sin(phase) * amp;
    targetRLegX = -Math.sin(phase) * amp;
    targetLArmX = -Math.sin(phase) * (amp * 0.9);
    targetRArmX = Math.sin(phase) * (amp * 0.9);
    targetHipY = 0.92 + Math.abs(Math.sin(phase)) * (isRun ? 0.09 : 0.045);
    targetTorsoPitch = isRun ? 0.22 : 0.07;
    targetTorsoRoll = Math.sin(phase) * (isRun ? 0.06 : 0.03);
    targetLArmZ = isRun ? 0.22 : 0.12;
    targetRArmZ = isRun ? -0.22 : -0.12;
  } else if (animState === 'jump') {
    const rising = vy > 0;
    targetHipY = 0.96;
    targetTorsoPitch = rising ? 0.12 : 0.04;
    targetLArmX = rising ? -0.95 : -0.45;
    targetRArmX = rising ? -0.95 : -0.45;
    targetLArmZ = 0.35;
    targetRArmZ = -0.35;
    targetLLegX = rising ? 0.45 : -0.25;
    targetRLegX = rising ? -0.35 : 0.35;
    targetScaleX = rising ? 0.91 : 1.05;
    targetScaleY = rising ? 1.10 : 0.95;
  } else if (animState === 'gesture') {
    // Expressive friendly wave!
    targetRArmX = -2.45;
    targetRArmZ = -0.38 + Math.sin(elapsed * 12) * 0.28;
    targetLArmX = 0.15;
    targetHeadPitch = -0.06;
    targetTorsoRoll = -0.06;
    targetHipY = 0.92 + Math.abs(Math.sin(elapsed * 6)) * 0.03;
  } else if (animState === 'interact') {
    // Forward friendly reach & nod
    targetRArmX = -1.05;
    targetLArmX = -0.35;
    targetTorsoPitch = 0.14;
    targetHeadPitch = Math.sin(elapsed * 8) * 0.14;
  } else if (animState === 'react') {
    // Happy bounce reaction
    targetHipY = 0.92 + Math.abs(Math.sin(elapsed * 10)) * 0.08;
    targetLArmZ = 0.65;
    targetRArmZ = -0.65;
    targetLArmX = -0.5;
    targetRArmX = -0.5;
  } else {
    // Living idle breathing & gentle observation
    targetHipY = 0.92 + Math.sin(elapsed * 2.3) * 0.014;
    targetLArmZ = 0.10 + Math.sin(elapsed * 2.3) * 0.02;
    targetRArmZ = -0.10 - Math.sin(elapsed * 2.3) * 0.02;
    targetHeadYaw = Math.sin(elapsed * 0.65) * 0.14;
  }

  rig.hips.position.y += (targetHipY - rig.hips.position.y) * blend;
  rig.torso.rotation.x += (targetTorsoPitch - rig.torso.rotation.x) * blend;
  rig.torso.rotation.z += (targetTorsoRoll - rig.torso.rotation.z) * blend;
  rig.headGroup.rotation.x += (targetHeadPitch - rig.headGroup.rotation.x) * blend;
  rig.headGroup.rotation.y += (targetHeadYaw - rig.headGroup.rotation.y) * blend;
  rig.leftArm.rotation.x += (targetLArmX - rig.leftArm.rotation.x) * blend;
  rig.rightArm.rotation.x += (targetRArmX - rig.rightArm.rotation.x) * blend;
  rig.leftArm.rotation.z += (targetLArmZ - rig.leftArm.rotation.z) * blend;
  rig.rightArm.rotation.z += (targetRArmZ - rig.rightArm.rotation.z) * blend;
  rig.leftLeg.rotation.x += (targetLLegX - rig.leftLeg.rotation.x) * blend;
  rig.rightLeg.rotation.x += (targetRLegX - rig.rightLeg.rotation.x) * blend;

  rig.bodyPivot.scale.x += (targetScaleX - rig.bodyPivot.scale.x) * blend;
  rig.bodyPivot.scale.y += (targetScaleY - rig.bodyPivot.scale.y) * blend;
  rig.bodyPivot.scale.z += (targetScaleX - rig.bodyPivot.scale.z) * blend;

  if (rig.auraMesh) {
    rig.auraMesh.rotation.z = elapsed * 1.1;
  }
}
