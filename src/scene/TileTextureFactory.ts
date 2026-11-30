import * as THREE from 'three';
import type { TileData } from '../game/types';

const FONT_FAMILY =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';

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

function drawTopRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawAirplaneIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-Math.PI / 6);
  ctx.fillStyle = color;

  // Fuselage
  drawRoundedRect(ctx, -size * 0.48, -size * 0.1, size * 0.96, size * 0.2, size * 0.1);
  ctx.fill();

  // Main wings
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, -size * 0.06);
  ctx.lineTo(-size * 0.22, -size * 0.56);
  ctx.lineTo(-size * 0.02, -size * 0.56);
  ctx.lineTo(size * 0.16, -size * 0.06);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-size * 0.08, size * 0.06);
  ctx.lineTo(-size * 0.22, size * 0.56);
  ctx.lineTo(-size * 0.02, size * 0.56);
  ctx.lineTo(size * 0.16, size * 0.06);
  ctx.closePath();
  ctx.fill();

  // Tail fin
  ctx.beginPath();
  ctx.moveTo(-size * 0.36, -size * 0.05);
  ctx.lineTo(-size * 0.5, -size * 0.26);
  ctx.lineTo(-size * 0.34, -size * 0.26);
  ctx.lineTo(-size * 0.24, -size * 0.05);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(-size * 0.36, size * 0.05);
  ctx.lineTo(-size * 0.5, size * 0.26);
  ctx.lineTo(-size * 0.34, size * 0.26);
  ctx.lineTo(-size * 0.24, size * 0.05);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawRailIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;

  // Train body
  drawRoundedRect(ctx, -size * 0.34, -size * 0.44, size * 0.68, size * 0.72, size * 0.18);
  ctx.fill();

  // Windshield
  ctx.fillStyle = '#FFFDF8';
  drawRoundedRect(ctx, -size * 0.24, -size * 0.31, size * 0.48, size * 0.26, size * 0.08);
  ctx.fill();

  // Headlights
  ctx.beginPath();
  ctx.arc(-size * 0.16, size * 0.12, size * 0.065, 0, Math.PI * 2);
  ctx.arc(size * 0.16, size * 0.12, size * 0.065, 0, Math.PI * 2);
  ctx.fill();

  // Tracks
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(4, size * 0.07);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-size * 0.22, size * 0.34);
  ctx.lineTo(-size * 0.34, size * 0.5);
  ctx.moveTo(size * 0.22, size * 0.34);
  ctx.lineTo(size * 0.34, size * 0.5);
  ctx.moveTo(-size * 0.26, size * 0.43);
  ctx.lineTo(size * 0.26, size * 0.43);
  ctx.stroke();

  ctx.restore();
}

function drawPavilionIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;

  // Roof eaves
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.48);
  ctx.quadraticCurveTo(size * 0.24, -size * 0.22, size * 0.54, -size * 0.14);
  ctx.lineTo(size * 0.46, -size * 0.02);
  ctx.lineTo(-size * 0.46, -size * 0.02);
  ctx.lineTo(-size * 0.54, -size * 0.14);
  ctx.quadraticCurveTo(-size * 0.24, -size * 0.22, 0, -size * 0.48);
  ctx.closePath();
  ctx.fill();

  // Pillars
  ctx.fillRect(-size * 0.32, 0, size * 0.09, size * 0.34);
  ctx.fillRect(size * 0.23, 0, size * 0.09, size * 0.34);

  // Base platform
  drawRoundedRect(ctx, -size * 0.44, size * 0.32, size * 0.88, size * 0.14, size * 0.06);
  ctx.fill();

  ctx.restore();
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const rad = i % 2 === 0 ? r : r * 0.36;
    const x = Math.cos(angle) * rad;
    const y = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPricePill(
  ctx: CanvasRenderingContext2D,
  w: number,
  y: number,
  text: string,
  bgColor = '#F5EDE1',
  textColor = '#5B4535'
): void {
  const pillW = w * 0.72;
  const pillH = 66;
  const x = (w - pillW) / 2;

  drawRoundedRect(ctx, x, y, pillW, pillH, 33);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.strokeStyle = '#E4D5C1';
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.fillStyle = textColor;
  ctx.font = `700 38px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, y + pillH / 2 + 2);
}

function drawCityTile(ctx: CanvasRenderingContext2D, tile: TileData, w: number, h: number): void {
  // Base warm cream card
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, w, h);

  // Inner soft frame
  const pad = 14;
  drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 26);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.strokeStyle = '#E8DCCB';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top Morandi / macaron color band
  const bandH = 114;
  drawTopRoundedRect(ctx, pad + 2, pad + 2, w - (pad + 2) * 2, bandH, 24);
  ctx.fillStyle = tile.accentColor;
  ctx.fill();

  // Subtle cream bottom highlight on color band
  ctx.fillStyle = 'rgba(255, 253, 248, 0.32)';
  ctx.fillRect(pad + 2, pad + bandH - 8, w - (pad + 2) * 2, 10);

  // Region tag inside color band
  if (tile.regionName) {
    ctx.fillStyle = 'rgba(255, 253, 248, 0.96)';
    ctx.font = `600 28px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.regionName, w / 2, pad + bandH * 0.5);
  }

  // City name (auto-fit for 2..4 characters)
  const nameLen = tile.name.length;
  const fontSize = nameLen <= 2 ? 78 : nameLen === 3 ? 64 : 52;
  ctx.fillStyle = '#3B2F27';
  ctx.font = `800 ${fontSize}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.name, w / 2, 238);

  // Subtle flavor subtitle
  ctx.fillStyle = '#8F7B6B';
  ctx.font = `500 28px ${FONT_FAMILY}`;
  ctx.fillText(tile.subtitle, w / 2, 314);

  // Delicate divider line
  ctx.strokeStyle = '#EFE6D8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w * 0.24, 358);
  ctx.lineTo(w * 0.76, 358);
  ctx.stroke();

  // Price pill
  if (tile.price !== undefined) {
    drawPricePill(ctx, w, 388, `¥${tile.price}`);
  }
}

function drawHubTile(ctx: CanvasRenderingContext2D, tile: TileData, w: number, h: number): void {
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, w, h);

  const pad = 14;
  drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 26);
  ctx.fillStyle = '#FFFDF8';
  ctx.fill();
  ctx.strokeStyle = '#E4D3BC';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Top golden-sand band
  const bandH = 84;
  drawTopRoundedRect(ctx, pad + 2, pad + 2, w - (pad + 2) * 2, bandH, 24);
  ctx.fillStyle = tile.accentColor;
  ctx.fill();

  ctx.fillStyle = '#FFFDF9';
  ctx.font = `700 28px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.subtitle, w / 2, pad + bandH / 2 + 1);

  // Circular icon medallion
  ctx.beginPath();
  ctx.arc(w / 2, 184, 54, 0, Math.PI * 2);
  ctx.fillStyle = tile.softColor;
  ctx.fill();
  ctx.strokeStyle = '#E5D2B5';
  ctx.lineWidth = 3;
  ctx.stroke();

  if (tile.hubIcon === 'airport') {
    drawAirplaneIcon(ctx, w / 2, 184, 62, '#A77B4F');
  } else {
    drawRailIcon(ctx, w / 2, 184, 62, '#A77B4F');
  }

  // Hub name (split long 6-char name cleanly)
  ctx.fillStyle = '#3B2F27';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (tile.name.length >= 6) {
    ctx.font = `800 44px ${FONT_FAMILY}`;
    ctx.fillText(tile.name.slice(0, 4), w / 2, 286);
    ctx.fillText(tile.name.slice(4), w / 2, 336);
  } else if (tile.name.length === 5) {
    ctx.font = `800 46px ${FONT_FAMILY}`;
    ctx.fillText(tile.name, w / 2, 308);
  } else {
    ctx.font = `800 54px ${FONT_FAMILY}`;
    ctx.fillText(tile.name, w / 2, 308);
  }

  if (tile.price !== undefined) {
    drawPricePill(ctx, w, 388, `¥${tile.price}`, '#FAF1E2', '#6C4F32');
  }
}

function drawEdgeEventTile(ctx: CanvasRenderingContext2D, tile: TileData, w: number, h: number): void {
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, w, h);

  const pad = 14;
  drawRoundedRect(ctx, pad, pad, w - pad * 2, h - pad * 2, 26);
  ctx.fillStyle = tile.softColor;
  ctx.fill();
  ctx.strokeStyle = tile.accentColor;
  ctx.lineWidth = 5;
  ctx.stroke();

  // Inner dashed decorative frame
  drawRoundedRect(ctx, pad + 16, pad + 16, w - (pad + 16) * 2, h - (pad + 16) * 2, 18);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Center emblem circle
  ctx.beginPath();
  ctx.arc(w / 2, 180, 74, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.strokeStyle = tile.accentColor;
  ctx.lineWidth = 6;
  ctx.stroke();

  if (tile.type === 'chance') {
    ctx.fillStyle = '#D98555';
    ctx.font = `800 84px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', w / 2, 186);
  } else {
    drawFourPointStar(ctx, w / 2, 180, 46, '#947DC2');
  }

  // Title
  ctx.fillStyle = '#3B2F27';
  ctx.font = `800 66px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.name, w / 2, 326);

  // Subtitle pill
  drawPricePill(
    ctx,
    w,
    388,
    tile.subtitle,
    '#FFFDF9',
    tile.type === 'chance' ? '#B96D42' : '#7761A5'
  );
}

function drawCornerTile(ctx: CanvasRenderingContext2D, tile: TileData, size: number): void {
  ctx.fillStyle = '#FFFDF9';
  ctx.fillRect(0, 0, size, size);

  const pad = 16;
  drawRoundedRect(ctx, pad, pad, size - pad * 2, size - pad * 2, 32);
  ctx.fillStyle = tile.softColor;
  ctx.fill();
  ctx.strokeStyle = tile.accentColor;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Subtle decorative inner ring
  drawRoundedRect(ctx, pad + 18, pad + 18, size - (pad + 18) * 2, size - (pad + 18) * 2, 22);
  ctx.strokeStyle = 'rgba(255, 253, 248, 0.9)';
  ctx.lineWidth = 4;
  ctx.stroke();

  const cx = size / 2;

  if (tile.type === 'start') {
    // Emblem medallion
    ctx.beginPath();
    ctx.arc(cx, 152, 74, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = '#E8A87C';
    ctx.lineWidth = 6;
    ctx.stroke();

    // Leftward directional arrow (points toward tile 1 along South edge)
    ctx.fillStyle = '#D98555';
    ctx.beginPath();
    ctx.moveTo(cx - 38, 152);
    ctx.lineTo(cx + 6, 118);
    ctx.lineTo(cx + 6, 138);
    ctx.lineTo(cx + 38, 138);
    ctx.lineTo(cx + 38, 166);
    ctx.lineTo(cx + 6, 166);
    ctx.lineTo(cx + 6, 186);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#3B2F27';
    ctx.font = `800 84px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.name, cx, 296);

    drawPricePill(ctx, size, 376, '经过 +¥2000', '#FFFDF9', '#B96A3B');
    return;
  }

  if (tile.type === 'rest') {
    ctx.beginPath();
    ctx.arc(cx, 154, 76, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFDF9';
    ctx.fill();
    ctx.strokeStyle = tile.accentColor;
    ctx.lineWidth = 6;
    ctx.stroke();

    drawPavilionIcon(ctx, cx, 156, 86, '#B87B64');

    ctx.fillStyle = '#3B2F27';
    ctx.font = `800 66px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tile.name, cx, 298);

    drawPricePill(ctx, size, 376, tile.subtitle, '#FFFDF9', '#9E6651');
    return;
  }

  // Corner chance or fate
  ctx.beginPath();
  ctx.arc(cx, 154, 76, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFDF9';
  ctx.fill();
  ctx.strokeStyle = tile.accentColor;
  ctx.lineWidth = 6;
  ctx.stroke();

  if (tile.type === 'chance') {
    ctx.fillStyle = '#D98555';
    ctx.font = `800 86px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, 160);
  } else {
    drawFourPointStar(ctx, cx, 154, 48, '#947DC2');
  }

  ctx.fillStyle = '#3B2F27';
  ctx.font = `800 70px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(tile.name, cx, 298);

  drawPricePill(
    ctx,
    size,
    376,
    tile.subtitle,
    '#FFFDF9',
    tile.type === 'chance' ? '#B96D42' : '#7761A5'
  );
}

/**
 * Dynamically generate a crisp, high-DPI CanvasTexture for any board tile.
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
 * Create a tasteful cream parchment / wood plaque texture for the center diorama title.
 */
export function createCenterPlaqueTexture(maxAnisotropy = 8): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // Cream parchment fill
    drawRoundedRect(ctx, 10, 10, 748, 236, 46);
    ctx.fillStyle = '#FFFBF2';
    ctx.fill();
    ctx.strokeStyle = '#D9C2A3';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Inner hairline
    drawRoundedRect(ctx, 26, 26, 716, 204, 34);
    ctx.strokeStyle = '#EDE0CE';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Decorative seal dots on left & right
    ctx.fillStyle = '#DF8E82';
    ctx.beginPath();
    ctx.arc(96, 128, 16, 0, Math.PI * 2);
    ctx.arc(672, 128, 16, 0, Math.PI * 2);
    ctx.fill();

    // Main title
    ctx.fillStyle = '#4B3A2E';
    ctx.font = `800 84px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('中 国 之 旅', 384, 106);

    // Subtitle
    ctx.fillStyle = '#9E856F';
    ctx.font = `600 32px ${FONT_FAMILY}`;
    ctx.fillText('CHINA JOURNEY · 3D TABLETOP', 384, 184);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(maxAnisotropy, 16);
  texture.needsUpdate = true;
  return texture;
}
