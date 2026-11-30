import * as THREE from 'three';

function createSeededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (1664525 * state + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

export interface WoodTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

/**
 * Generates seamless warm white-oak / ash wood grain textures (diffuse + bump)
 * for a crafted tabletop wooden board frame.
 */
export function createWoodTextures(maxAnisotropy = 8): WoodTextureSet {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = createSeededRandom(2026);

  // Rich honeyed walnut-teak wood base gradient
  const baseGrad = cCtx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#CCA77C');
  baseGrad.addColorStop(0.5, '#C0986B');
  baseGrad.addColorStop(1, '#CCA77C');
  cCtx.fillStyle = baseGrad;
  cCtx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Fine horizontal wood grain bands with organic sinusoidal wobble
  for (let i = 0; i < 160; i++) {
    const yBase = rand() * size;
    const freq = 0.008 + rand() * 0.015;
    const amp = 2 + rand() * 7;
    const phase = rand() * Math.PI * 2;
    const alpha = 0.04 + rand() * 0.095;
    const isDark = rand() > 0.35;

    cCtx.strokeStyle = isDark ? `rgba(116, 78, 42, ${alpha})` : `rgba(244, 226, 198, ${alpha * 0.8})`;
    cCtx.lineWidth = 0.8 + rand() * 2.2;
    cCtx.beginPath();

    bCtx.strokeStyle = isDark ? `rgba(95, 95, 95, ${alpha * 2})` : `rgba(165, 165, 165, ${alpha * 1.6})`;
    bCtx.lineWidth = cCtx.lineWidth;
    bCtx.beginPath();

    for (let x = 0; x <= size; x += 16) {
      const y = yBase + Math.sin(x * freq + phase) * amp;
      if (x === 0) {
        cCtx.moveTo(x, y);
        bCtx.moveTo(x, y);
      } else {
        cCtx.lineTo(x, y);
        bCtx.lineTo(x, y);
      }
    }
    cCtx.stroke();
    bCtx.stroke();
  }

  // Subtle fine wood pores
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 8 + rand() * 24;
    cCtx.fillStyle = `rgba(104, 68, 38, ${0.05 + rand() * 0.07})`;
    cCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = `rgba(65, 65, 65, 0.14)`;
    bCtx.fillRect(x, y, len, 1);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = Math.min(maxAnisotropy, 16);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = Math.min(maxAnisotropy, 16);

  return { map, bumpMap };
}

/**
 * Generates a warm oat-linen / sunlit sandstone tabletop surface texture
 * with gallery figure-ground separation so porcelain tiles pop crisply.
 */
export function createLinenTableTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(888);

  ctx.fillStyle = '#EAE0D1';
  ctx.fillRect(0, 0, size, size);

  // Ultra-subtle cross-weave linen fibers
  for (let y = 0; y < size; y += 3) {
    const a = 0.014 + rand() * 0.018;
    ctx.fillStyle = rand() > 0.5 ? `rgba(175, 154, 128, ${a})` : `rgba(255, 253, 249, ${a * 1.4})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    const a = 0.012 + rand() * 0.016;
    ctx.fillStyle = rand() > 0.5 ? `rgba(175, 154, 128, ${a})` : `rgba(255, 253, 249, ${a * 1.3})`;
    ctx.fillRect(x, 0, 1, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(14, 14);
  texture.anisotropy = Math.min(maxAnisotropy, 16);
  return texture;
}

/**
 * Generates a celadon ceramic sea basin map with subtle nautical compass lines,
 * soft bathymetric gradient, and faint gold architectural grid details.
 */
export function createCeladonSeaTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Soft celadon radial glaze gradient
  const grad = ctx.createRadialGradient(size * 0.5, size * 0.48, 80, size * 0.5, size * 0.5, size * 0.72);
  grad.addColorStop(0, '#DCECE9');
  grad.addColorStop(0.55, '#C9DFDC');
  grad.addColorStop(1, '#B4CECC');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle architectural drafting grid
  ctx.strokeStyle = 'rgba(255, 252, 245, 0.24)';
  ctx.lineWidth = 1.5;
  const step = size / 12;
  for (let i = 1; i < 12; i++) {
    const p = i * step;
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(size, p);
    ctx.stroke();
  }

  // Concentric antique-chart brass hairline rings
  const cx = size * 0.5;
  const cy = size * 0.48;
  for (const r of [260, 345, 425]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(182, 152, 102, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Subtle compass rose in bottom-right sea corner
  const rx = size * 0.84;
  const ry = size * 0.84;
  ctx.save();
  ctx.translate(rx, ry);
  ctx.strokeStyle = 'rgba(164, 134, 86, 0.45)';
  ctx.fillStyle = 'rgba(164, 134, 86, 0.38)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();

  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 50 : 30;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(angle) * len, Math.sin(angle) * len);
    ctx.stroke();
  }
  // North arrow diamond
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.lineTo(7, -14);
  ctx.lineTo(0, -20);
  ctx.lineTo(-7, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Delicate double inner border frame
  ctx.strokeStyle = 'rgba(182, 152, 102, 0.36)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  // Soft baked ambient-occlusion vignette along all 4 recessed inner wooden curb walls
  const aoDepth = 64;
  const aoTop = ctx.createLinearGradient(0, 0, 0, aoDepth);
  aoTop.addColorStop(0, 'rgba(66, 86, 84, 0.24)');
  aoTop.addColorStop(1, 'rgba(66, 86, 84, 0)');
  ctx.fillStyle = aoTop;
  ctx.fillRect(0, 0, size, aoDepth);

  const aoBot = ctx.createLinearGradient(0, size, 0, size - aoDepth);
  aoBot.addColorStop(0, 'rgba(66, 86, 84, 0.24)');
  aoBot.addColorStop(1, 'rgba(66, 86, 84, 0)');
  ctx.fillStyle = aoBot;
  ctx.fillRect(0, size - aoDepth, size, aoDepth);

  const aoLeft = ctx.createLinearGradient(0, 0, aoDepth, 0);
  aoLeft.addColorStop(0, 'rgba(66, 86, 84, 0.24)');
  aoLeft.addColorStop(1, 'rgba(66, 86, 84, 0)');
  ctx.fillStyle = aoLeft;
  ctx.fillRect(0, 0, aoDepth, size);

  const aoRight = ctx.createLinearGradient(size, 0, size - aoDepth, 0);
  aoRight.addColorStop(0, 'rgba(66, 86, 84, 0.24)');
  aoRight.addColorStop(1, 'rgba(66, 86, 84, 0)');
  ctx.fillStyle = aoRight;
  ctx.fillRect(size - aoDepth, 0, aoDepth, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 16);
  return texture;
}

/**
 * Fine silk-water micro-ripple bump map so the celadon sea catches organic shimmer
 * instead of a harsh flat mirror glare.
 */
export function createWaterRippleBumpTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(5173);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 95; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 10 + rand() * 26;
    const ry = 3 + rand() * 6;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(155, 155, 155, 0.28)' : 'rgba(105, 105, 105, 0.28)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.anisotropy = Math.min(maxAnisotropy, 16);
  return tex;
}

/**
 * Fine matte architectural plaster / carved stone bump texture for relief terrain layers.
 */
export function createPlasterBumpTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(3141);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 1800; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = Math.min(maxAnisotropy, 16);
  return tex;
}

/**
 * Soft studio contact ambient-occlusion shadow plane placed underneath the wooden board tray.
 */
export function createBoardContactShadowTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.filter = 'blur(26px)';
  ctx.fillStyle = 'rgba(72, 52, 34, 0.34)';
  ctx.fillRect(54, 54, size - 108, size - 108);
  ctx.restore();

  ctx.save();
  ctx.filter = 'blur(8px)';
  ctx.fillStyle = 'rgba(58, 40, 24, 0.28)';
  ctx.fillRect(66, 66, size - 132, size - 132);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Brushed champagne-brass material for boutique board-game hardware inlays.
 */
export function createBrassMaterial(): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: 0xdfb970,
    emissive: 0x3b2a10,
    emissiveIntensity: 0.25,
    metalness: 0.42,
    roughness: 0.26
  });
}
