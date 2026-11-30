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

  // Warm honey-birch base gradient
  const baseGrad = cCtx.createLinearGradient(0, 0, 0, size);
  baseGrad.addColorStop(0, '#DFC8A7');
  baseGrad.addColorStop(0.5, '#D7BC96');
  baseGrad.addColorStop(1, '#DFC8A7');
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
    const alpha = 0.03 + rand() * 0.08;
    const isDark = rand() > 0.35;

    cCtx.strokeStyle = isDark ? `rgba(148, 108, 68, ${alpha})` : `rgba(248, 236, 218, ${alpha * 0.85})`;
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
    cCtx.fillStyle = `rgba(135, 98, 62, ${0.04 + rand() * 0.06})`;
    cCtx.fillRect(x, y, len, 1);
    bCtx.fillStyle = `rgba(65, 65, 65, 0.12)`;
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
 * Generates a fine warm linen / travertine tabletop surface texture.
 */
export function createLinenTableTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = createSeededRandom(888);

  ctx.fillStyle = '#F6F0E6';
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
  ctx.strokeStyle = 'rgba(182, 152, 102, 0.34)';
  ctx.lineWidth = 3;
  ctx.strokeRect(24, 24, size - 48, size - 48);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 16);
  return texture;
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

/**
 * Generates an instant warm daylight studio softbox equirectangular environment map
 * for crisp brass, celadon glaze, and porcelain highlights without heavy PMREM scene passes.
 */
export function createStudioEnvTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Smooth warm cream sky-to-tabletop studio dome gradient
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#FFFDF8');
  grad.addColorStop(0.35, '#FAF3E6');
  grad.addColorStop(0.55, '#F0E4D2');
  grad.addColorStop(1.0, '#DFCEB8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Two bright overhead studio softbox panels for crisp metallic & ceramic specular reflections
  ctx.fillStyle = 'rgba(255, 253, 246, 0.95)';
  ctx.beginPath();
  ctx.ellipse(w * 0.28, h * 0.24, 42, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 248, 232, 0.85)';
  ctx.beginPath();
  ctx.ellipse(w * 0.74, h * 0.28, 36, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle cool-ivory window bounce on left horizon
  ctx.fillStyle = 'rgba(244, 249, 252, 0.7)';
  ctx.fillRect(w * 0.08, h * 0.42, 46, 20);

  const texture = new THREE.CanvasTexture(canvas);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
