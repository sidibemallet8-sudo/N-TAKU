/**
 * 100% Procedural PBR Texture Library for World Taco 3D (Zero external 404s).
 * Generates crisp CanvasTexture albedo & bump maps for:
 *  - Sun-baked African stucco masonry (+ plaster bump map)
 *  - Urban asphalt road with dashed markings
 *  - Geometric sandstone / ochre sidewalk paving
 *  - Vibrant African geometric wax/kente-inspired market awnings (3 variants)
 *  - Savanna grass & warm laterite earth
 *  - Soft radial contact shadow disc for grounding characters, NPCs, animals & stalls
 */

import * as THREE from 'three';

export interface WorldTexturePack {
  stuccoBump: THREE.CanvasTexture;
  asphaltMap: THREE.CanvasTexture;
  sidewalkMap: THREE.CanvasTexture;
  grassMap: THREE.CanvasTexture;
  lateriteMap: THREE.CanvasTexture;
  waxPatterns: THREE.CanvasTexture[];
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStuccoBump(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal plaster trowel bands & grain
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 1400; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1 + rand() * 5;
    const v = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, r * 2.2, r * 0.9);
  }

  return finalizeTexture(canvas, anisotropy, false, 2, 2);
}

function createAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#33363d';
  ctx.fillRect(0, 0, 256, 256);

  // Aggregate mineral speckles
  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 2400; i++) {
    const v = Math.floor(38 + rand() * 38);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(rand() * 256, rand() * 256, 2, 2);
  }

  // Subtle warm laterite dust near road edges
  const gradL = ctx.createLinearGradient(0, 0, 32, 0);
  gradL.addColorStop(0, 'rgba(184, 126, 78, 0.25)');
  gradL.addColorStop(1, 'rgba(184, 126, 78, 0)');
  ctx.fillStyle = gradL;
  ctx.fillRect(0, 0, 32, 256);

  const gradR = ctx.createLinearGradient(256, 0, 224, 0);
  gradR.addColorStop(0, 'rgba(184, 126, 78, 0.25)');
  gradR.addColorStop(1, 'rgba(184, 126, 78, 0)');
  ctx.fillStyle = gradR;
  ctx.fillRect(224, 0, 32, 256);

  // Center warm-white dashed lane divider
  ctx.fillStyle = '#f2e8d5';
  ctx.fillRect(124, 24, 8, 92);
  ctx.fillRect(124, 152, 8, 84);

  return finalizeTexture(canvas, anisotropy, true, 1, 10);
}

function createSidewalkTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d7c3a5';
  ctx.fillRect(0, 0, 256, 256);

  const tile = 64;
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const shade = ((gx + gy) % 2 === 0) ? '#ddc9ab' : '#cfb897';
      ctx.fillStyle = shade;
      ctx.fillRect(gx * tile + 2, gy * tile + 2, tile - 4, tile - 4);
      ctx.strokeStyle = '#a88f6e';
      ctx.lineWidth = 2;
      ctx.strokeRect(gx * tile + 1, gy * tile + 1, tile - 2, tile - 2);
    }
  }

  // Subtle decorative terracotta diamond accents at intersections
  ctx.fillStyle = '#b96943';
  for (let gx = 1; gx <= 3; gx++) {
    for (let gy = 1; gy <= 3; gy++) {
      ctx.beginPath();
      ctx.moveTo(gx * tile, gy * tile - 5);
      ctx.lineTo(gx * tile + 5, gy * tile);
      ctx.lineTo(gx * tile, gy * tile + 5);
      ctx.lineTo(gx * tile - 5, gy * tile);
      ctx.closePath();
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, anisotropy, true, 16, 16);
}

function createGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#6f8f46';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 777;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    ctx.fillStyle = rand() > 0.5 ? '#7ea04e' : '#5e7c38';
    ctx.fillRect(x, y, 3, 6);
  }
  return finalizeTexture(canvas, anisotropy, true, 18, 18);
}

function createLateriteTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#c47a4b';
  ctx.fillRect(0, 0, 256, 256);

  let seed = 313;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = rand() > 0.45 ? '#b3693d' : '#d68c5c';
    ctx.fillRect(rand() * 256, rand() * 256, 4, 4);
  }
  return finalizeTexture(canvas, anisotropy, true, 14, 14);
}

function createWaxPatternTexture(
  anisotropy: number,
  bg: string,
  primary: string,
  accent: string,
  dark: string,
): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);

  // Geometric African wax-inspired diamond & chevron stripes
  const step = 64;
  for (let y = 0; y < 256; y += step) {
    ctx.fillStyle = primary;
    ctx.fillRect(0, y + 6, 256, 12);

    for (let x = 0; x < 256; x += step) {
      const cx = x + step / 2;
      const cy = y + step / 2 + 6;
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 22);
      ctx.lineTo(cx + 22, cy);
      ctx.lineTo(cx, cy + 22);
      ctx.lineTo(cx - 22, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.moveTo(cx, cy - 13);
      ctx.lineTo(cx + 13, cy);
      ctx.lineTo(cx, cy + 13);
      ctx.lineTo(cx - 13, cy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  return finalizeTexture(canvas, anisotropy, true, 2, 1);
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(18, 12, 8, 0.62)');
  grad.addColorStop(0.55, 'rgba(18, 12, 8, 0.28)');
  grad.addColorStop(1, 'rgba(18, 12, 8, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWorldTexturePack(renderer: THREE.WebGLRenderer): WorldTexturePack {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const stuccoBump = createStuccoBump(anisotropy);
  const asphaltMap = createAsphaltTexture(anisotropy);
  const sidewalkMap = createSidewalkTexture(anisotropy);
  const grassMap = createGrassTexture(anisotropy);
  const lateriteMap = createLateriteTexture(anisotropy);
  const waxPatterns = [
    createWaxPatternTexture(anisotropy, '#c43b2b', '#f59e0b', '#fef3c7', '#26140f'),
    createWaxPatternTexture(anisotropy, '#1d4ed8', '#eab308', '#fed7aa', '#0f172a'),
    createWaxPatternTexture(anisotropy, '#0f766e', '#f97316', '#fef08a', '#132a24'),
  ];
  const contactShadowMap = createContactShadowTexture();

  return {
    stuccoBump,
    asphaltMap,
    sidewalkMap,
    grassMap,
    lateriteMap,
    waxPatterns,
    contactShadowMap,
    dispose: () => {
      stuccoBump.dispose();
      asphaltMap.dispose();
      sidewalkMap.dispose();
      grassMap.dispose();
      lateriteMap.dispose();
      waxPatterns.forEach(t => t.dispose());
      contactShadowMap.dispose();
    },
  };
}
