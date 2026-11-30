import * as THREE from 'three';
import type { TileData } from '../game/types';

const SERIF_FONT =
  '"Songti SC", "STSong", "Noto Serif CJK SC", "Source Han Serif SC", "PingFang SC", Georgia, serif';
const SANS_FONT =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';

const GOLD_FOIL = '#C8A76E';
const GOLD_SOFT = '#DFC89E';
const INK_DARK = '#2F251E';
const INK_MUTED = '#7A6859';
const PAPER_BASE = '#FBF7F0';

function formatPrice(value: number): string {
  return `¥ ${value.toLocaleString('en-US')}`;
}

function drawPaperGrain(ctx: CanvasRenderingContext2D, w: number, h: number, seed: number): void {
  let s = seed >>> 0;
  const rand = () => {
    s = (1664525 * s + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
  for (let i = 0; i < 480; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const alpha = 0.015 + rand() * 0.02;
    ctx.fillStyle = rand() > 0.5 ? `rgba(160, 134, 102, ${alpha})` : `rgba(255, 255, 255, ${alpha * 1.4})`;
    ctx.fillRect(x, y, 2 + rand() * 4, 1.5);
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawCornerBrackets(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  len: number,
  color: string
): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'square';

  // Top-left
  ctx.beginPath();
  ctx.moveTo(x, y + len);
  ctx.lineTo(x, y);
  ctx.lineTo(x + len, y);
  // Top-right
  ctx.moveTo(x + w - len, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + len);
  // Bottom-right
  ctx.moveTo(x + w, y + h - len);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x + w - len, y + h);
  // Bottom-left
  ctx.moveTo(x + len, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + h - len);
  ctx.stroke();
  ctx.restore();
}

function drawDiamondDivider(ctx: CanvasRenderingContext2D, cx: number, y: number, halfWidth: number, color: string): void {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.moveTo(cx - halfWidth, y);
  ctx.lineTo(cx - 12, y);
  ctx.moveTo(cx + 12, y);
  ctx.lineTo(cx + halfWidth, y);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx, y - 5);
  ctx.lineTo(cx + 5, y);
  ctx.lineTo(cx, y + 5);
  ctx.lineTo(cx - 5, y);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFineAirplane(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 5);
  ctx.fillStyle = color;

  // Sleek fuselage
  ctx.beginPath();
  ctx.ellipse(0, 0, size * 0.48, size * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();

  // Swept wings
  ctx.beginPath();
  ctx.moveTo(size * 0.14, 0);
  ctx.lineTo(-size * 0.18, -size * 0.52);
  ctx.lineTo(-size * 0.04, -size * 0.52);
  ctx.lineTo(size * 0.24, 0);
  ctx.lineTo(-size * 0.04, size * 0.52);
  ctx.lineTo(-size * 0.18, size * 0.52);
  ctx.closePath();
  ctx.fill();

  // Tail stabilizer
  ctx.beginPath();
  ctx.moveTo(-size * 0.3, 0);
  ctx.lineTo(-size * 0.48, -size * 0.24);
  ctx.lineTo(-size * 0.38, -size * 0.24);
  ctx.lineTo(-size * 0.24, 0);
  ctx.lineTo(-size * 0.38, size * 0.24);
  ctx.lineTo(-size * 0.48, size * 0.24);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawFineHighSpeedRail(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Streamlined nose shell
  drawRoundedRect(ctx, -size * 0.3, -size * 0.42, size * 0.6, size * 0.68, size * 0.22);
  ctx.stroke();

  // Windshield band
  drawRoundedRect(ctx, -size * 0.2, -size * 0.27, size * 0.4, size * 0.22, size * 0.08);
  ctx.fill();

  // Dual slender headlamps
  ctx.beginPath();
  ctx.arc(-size * 0.14, size * 0.11, size * 0.045, 0, Math.PI * 2);
  ctx.arc(size * 0.14, size * 0.11, size * 0.045, 0, Math.PI * 2);
  ctx.fill();

  // Perspective rails
  ctx.beginPath();
  ctx.moveTo(-size * 0.18, size * 0.32);
  ctx.lineTo(-size * 0.32, size * 0.48);
  ctx.moveTo(size * 0.18, size * 0.32);
  ctx.lineTo(size * 0.32, size * 0.48);
  ctx.moveTo(-size * 0.23, size * 0.41);
  ctx.lineTo(size * 0.23, size * 0.41);
  ctx.stroke();
  ctx.restore();
}

function drawFinePavilion(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Double upturned eaves
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.48);
  ctx.quadraticCurveTo(size * 0.2, -size * 0.24, size * 0.52, -size * 0.18);
  ctx.lineTo(-size * 0.52, -size * 0.18);
  ctx.quadraticCurveTo(-size * 0.2, -size * 0.24, 0, -size * 0.48);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-size * 0.36, -size * 0.04);
  ctx.lineTo(size * 0.36, -size * 0.04);
  ctx.stroke();

  // Columns
  ctx.beginPath();
  ctx.moveTo(-size * 0.26, -size * 0.04);
  ctx.lineTo(-size * 0.26, size * 0.3);
  ctx.moveTo(size * 0.26, -size * 0.04);
  ctx.lineTo(size * 0.26, size * 0.3);
  ctx.stroke();

  // Marble stepped plinth
  ctx.beginPath();
  ctx.moveTo(-size * 0.44, size * 0.32);
  ctx.lineTo(size * 0.44, size * 0.32);
  ctx.moveTo(-size * 0.5, size * 0.42);
  ctx.lineTo(size * 0.5, size * 0.42);
  ctx.stroke();
  ctx.restore();
}

function drawCompassEmblem(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;

  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r * 0.78 : r * 0.24;
    const x = Math.cos(a) * rad;
    const y = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawEditorialPriceFooter(ctx: CanvasRenderingContext2D, w: number, y: number, text: string, color = '#5A4433'): void {
  const boxW = w * 0.74;
  const boxH = 62;
  const x = (w - boxW) / 2;

  ctx.save();
  drawRoundedRect(ctx, x, y, boxW, boxH, 10);
  ctx.fillStyle = 'rgba(241, 231, 214, 0.55)';
  ctx.fill();
  ctx.strokeStyle = GOLD_SOFT;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.fillStyle = color;
  ctx.font = `700 35px ${SANS_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, y + boxH / 2 + 1);
  ctx.restore();
}

function drawCityTile(ctx: CanvasRenderingContext2D, tile: TileData, w: number, h: number): void {
  // Fine cotton-ivory card background
  ctx.fillStyle = PAPER_BASE;
  ctx.fillRect(0, 0, w, h);
  drawPaperGrain(ctx, w, h, tile.id * 97 + 13);

  // Outer gold-foil hairline frame
  const pad = 16;
  ctx.strokeStyle = GOLD_SOFT;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);

  // Refined silk-matte Morandi header ribbon
  const bandX = pad + 8;
  const bandY = pad + 8;
  const bandW = w - (pad + 8) * 2;
  const bandH = 104;

  const bandGrad = ctx.createLinearGradient(bandX, bandY, bandX, bandY + bandH);
  bandGrad.addColorStop(0, tile.accentColor);
  bandGrad.addColorStop(1, tile.accentColor);
  ctx.fillStyle = bandGrad;
  ctx.fillRect(bandX, bandY, bandW, bandH);

  // Inner satin-gold rule inside header
  ctx.strokeStyle = 'rgba(255, 250, 240, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(bandX + 8, bandY + 8, bandW - 16, bandH - 16);

  // Bottom champagne-gold trim strip under color band
  ctx.fillStyle = GOLD_FOIL;
  ctx.fillRect(bandX, bandY + bandH, bandW, 5);

  // Region name tracked cleanly in white-ivory
  if (tile.regionName) {
    ctx.fillStyle = '#FFFDF9';
    ctx.font = `600 26px ${SANS_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.regionName.split('').join(' '), w / 2, bandY + bandH / 2 + 1);
  }

  // City name in authoritative Songti serif
  const len = tile.name.length;
  const fontSize = len <= 2 ? 78 : len === 3 ? 64 : 50;
  ctx.fillStyle = INK_DARK;
  ctx.font = `700 ${fontSize}px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.name, w / 2, 238);

  // Subtle cultural epithet
  ctx.fillStyle = INK_MUTED;
  ctx.font = `500 25px ${SANS_FONT}`;
  ctx.fillText(tile.subtitle, w / 2, 308);

  // Fine gold diamond ornament divider
  drawDiamondDivider(ctx, w / 2, 354, 102, GOLD_SOFT);

  // Crisp price badge
  if (tile.price !== undefined) {
    drawEditorialPriceFooter(ctx, w, 390, formatPrice(tile.price));
  }
}

function drawHubTile(ctx: CanvasRenderingContext2D, tile: TileData, w: number, h: number): void {
  ctx.fillStyle = '#FAF5EB';
  ctx.fillRect(0, 0, w, h);
  drawPaperGrain(ctx, w, h, tile.id * 71 + 7);

  const pad = 16;
  ctx.strokeStyle = GOLD_FOIL;
  ctx.lineWidth = 3;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  drawCornerBrackets(ctx, pad + 8, pad + 8, w - (pad + 8) * 2, h - (pad + 8) * 2, 18, GOLD_FOIL);

  // Top label bar
  ctx.fillStyle = '#8F6D45';
  ctx.font = `600 24px ${SANS_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.subtitle.split('').join(' '), w / 2, 62);

  drawDiamondDivider(ctx, w / 2, 94, 88, GOLD_SOFT);

  // Monoline icon inside brass medallion
  ctx.beginPath();
  ctx.arc(w / 2, 174, 52, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF8';
  ctx.fill();
  ctx.strokeStyle = GOLD_FOIL;
  ctx.lineWidth = 3;
  ctx.stroke();

  if (tile.hubIcon === 'airport') {
    drawFineAirplane(ctx, w / 2, 174, 62, '#8F6D45');
  } else {
    drawFineHighSpeedRail(ctx, w / 2, 174, 60, '#8F6D45');
  }

  // Hub name in serif
  ctx.fillStyle = INK_DARK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (tile.name.length >= 6) {
    ctx.font = `700 44px ${SERIF_FONT}`;
    ctx.fillText(tile.name.slice(0, 4), w / 2, 282);
    ctx.fillText(tile.name.slice(4), w / 2, 332);
  } else if (tile.name.length === 5) {
    ctx.font = `700 46px ${SERIF_FONT}`;
    ctx.fillText(tile.name, w / 2, 304);
  } else {
    ctx.font = `700 54px ${SERIF_FONT}`;
    ctx.fillText(tile.name, w / 2, 304);
  }

  if (tile.price !== undefined) {
    drawEditorialPriceFooter(ctx, w, 390, formatPrice(tile.price), '#6F512E');
  }
}

function drawEdgeEventTile(ctx: CanvasRenderingContext2D, tile: TileData, w: number, h: number): void {
  const isChance = tile.type === 'chance';
  ctx.fillStyle = isChance ? '#FBF3EC' : '#F6F2FA';
  ctx.fillRect(0, 0, w, h);
  drawPaperGrain(ctx, w, h, tile.id * 53 + 19);

  const pad = 16;
  const accent = isChance ? '#C88055' : '#8570AD';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(pad, pad, w - pad * 2, h - pad * 2);
  drawCornerBrackets(ctx, pad + 10, pad + 10, w - (pad + 10) * 2, h - (pad + 10) * 2, 20, GOLD_FOIL);

  // Medallion emblem
  ctx.beginPath();
  ctx.arc(w / 2, 176, 68, 0, Math.PI * 2);
  ctx.fillStyle = PAPER_BASE;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  if (isChance) {
    ctx.fillStyle = accent;
    ctx.font = `700 84px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', w / 2, 182);
  } else {
    drawCompassEmblem(ctx, w / 2, 176, 46, accent);
  }

  ctx.fillStyle = INK_DARK;
  ctx.font = `700 66px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.name, w / 2, 318);

  drawEditorialPriceFooter(ctx, w, 390, tile.subtitle, accent);
}

function drawCornerTile(ctx: CanvasRenderingContext2D, tile: TileData, size: number): void {
  ctx.fillStyle = tile.softColor;
  ctx.fillRect(0, 0, size, size);
  drawPaperGrain(ctx, size, size, tile.id * 113 + 5);

  const pad = 18;
  ctx.strokeStyle = GOLD_FOIL;
  ctx.lineWidth = 4;
  ctx.strokeRect(pad, pad, size - pad * 2, size - pad * 2);
  drawCornerBrackets(ctx, pad + 12, pad + 12, size - (pad + 12) * 2, size - (pad + 12) * 2, 28, GOLD_FOIL);

  const cx = size / 2;

  if (tile.type === 'start') {
    // Seal ring + clean directional arrow
    ctx.beginPath();
    ctx.arc(cx, 152, 68, 0, Math.PI * 2);
    ctx.fillStyle = PAPER_BASE;
    ctx.fill();
    ctx.strokeStyle = '#C97B4B';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#C97B4B';
    ctx.beginPath();
    ctx.moveTo(cx - 34, 152);
    ctx.lineTo(cx + 8, 120);
    ctx.lineTo(cx + 8, 140);
    ctx.lineTo(cx + 36, 140);
    ctx.lineTo(cx + 36, 164);
    ctx.lineTo(cx + 8, 164);
    ctx.lineTo(cx + 8, 184);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = INK_DARK;
    ctx.font = `700 84px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('起 点', cx, 294);

    drawEditorialPriceFooter(ctx, size, 382, '经过领薪 +¥2,000', '#A55E33');
    return;
  }

  if (tile.type === 'rest') {
    ctx.beginPath();
    ctx.arc(cx, 152, 68, 0, Math.PI * 2);
    ctx.fillStyle = PAPER_BASE;
    ctx.fill();
    ctx.strokeStyle = '#A86E58';
    ctx.lineWidth = 4;
    ctx.stroke();

    drawFinePavilion(ctx, cx, 154, 78, '#A86E58');

    ctx.fillStyle = INK_DARK;
    ctx.font = `700 66px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.name, cx, 294);

    drawEditorialPriceFooter(ctx, size, 382, '休整 2 回合', '#945B46');
    return;
  }

  const isChance = tile.type === 'chance';
  const accent = isChance ? '#C88055' : '#8570AD';

  ctx.beginPath();
  ctx.arc(cx, 152, 68, 0, Math.PI * 2);
  ctx.fillStyle = PAPER_BASE;
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 4;
  ctx.stroke();

  if (isChance) {
    ctx.fillStyle = accent;
    ctx.font = `700 84px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, 158);
  } else {
    drawCompassEmblem(ctx, cx, 152, 46, accent);
  }

  ctx.fillStyle = INK_DARK;
  ctx.font = `700 68px ${SERIF_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.name, cx, 294);

  drawEditorialPriceFooter(ctx, size, 382, tile.subtitle, accent);
}

/**
 * Dynamically generate a crisp, boutique-print CanvasTexture for any board tile.
 */
export function createTileTexture(tile: TileData, maxAnisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  const width = tile.isCorner ? 512 : 384;
  const height = 512;
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (tile.isCorner) {
      drawCornerTile(ctx, tile, width);
    } else if (tile.type === 'city') {
      drawCityTile(ctx, tile, width, height);
    } else if (tile.type === 'hub') {
      drawHubTile(ctx, tile, width, height);
    } else {
      drawEdgeEventTile(ctx, tile, width, height);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 16);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Create a museum-edition ivory & brass nameplate texture with a miniature cinnabar seal.
 */
export function createCenterPlaqueTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#FBF7EE';
    ctx.fillRect(0, 0, 768, 256);
    drawPaperGrain(ctx, 768, 256, 404);

    // Double champagne-gold hairline frame
    ctx.strokeStyle = GOLD_FOIL;
    ctx.lineWidth = 6;
    ctx.strokeRect(14, 14, 740, 228);

    ctx.strokeStyle = GOLD_SOFT;
    ctx.lineWidth = 2;
    ctx.strokeRect(26, 26, 716, 204);

    drawCornerBrackets(ctx, 36, 36, 696, 184, 24, GOLD_FOIL);

    // Miniature traditional cinnabar seal stamp on right
    const sealX = 636;
    const sealY = 92;
    drawRoundedRect(ctx, sealX, sealY, 54, 54, 6);
    ctx.fillStyle = '#C96356';
    ctx.fill();
    ctx.strokeStyle = '#FBF7EE';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(sealX + 5, sealY + 5, 44, 44);
    ctx.fillStyle = '#FBF7EE';
    ctx.font = `700 28px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('游', sealX + 27, sealY + 29);

    // Main title in refined Songti serif
    ctx.fillStyle = INK_DARK;
    ctx.font = `700 84px ${SERIF_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('中 国 之 旅', 368, 108);

    // Tracked editorial English subtitle
    ctx.fillStyle = '#8F775C';
    ctx.font = `600 25px ${SANS_FONT}`;
    ctx.fillText('GRAND  CHINA  JOURNEY  ·  COLLECTOR  EDITION', 384, 186);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 16);
  texture.needsUpdate = true;
  return texture;
}
