import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { BOARD_TILES } from '../game/boardData';
import type { TileData } from '../game/types';
import { CenterDiorama } from './CenterDiorama';
import {
  createBoardContactShadowTexture,
  createBrassMaterial,
  createLinenTableTexture,
  createWoodTextures
} from './ProceduralMaterials';
import { PropertyVisuals } from './PropertyVisuals';
import { createTileTexture } from './TileTextureFactory';

export const BOARD_METRICS = {
  cornerSize: 2.45,
  edgeWidth: 1.65,
  tileGap: 0.08,
  edgeCount: 7,
  tileHeight: 0.24,
  boardBaseHeight: 0.46
} as const;

const INNER_SPAN =
  BOARD_METRICS.edgeCount * BOARD_METRICS.edgeWidth +
  (BOARD_METRICS.edgeCount + 1) * BOARD_METRICS.tileGap;
export const BOARD_HALF_SPAN = (BOARD_METRICS.cornerSize + INNER_SPAN) / 2; // 7.32

export interface TileMeshRecord {
  data: TileData;
  group: THREE.Group;
  hitMesh: THREE.Mesh;
  borderMaterial: THREE.MeshStandardMaterial;
  worldCenter: THREE.Vector3;
  rotationY: number;
  baseY: number;
  ownerColor: string | null;
}

const DEFAULT_BORDER_COLOR = 0xe4d6c0;
const START_BORDER_COLOR = 0xdcb97a;
const HOVER_BORDER_COLOR = 0xd8a66e;
const SELECTED_BORDER_COLOR = 0xc97b4b;

export class BoardBuilder {
  public readonly group = new THREE.Group();
  public readonly diorama: CenterDiorama;
  public readonly propertyVisuals = new PropertyVisuals();
  private readonly tiles = new Map<number, TileMeshRecord>();
  private readonly interactiveMeshes: THREE.Object3D[] = [];
  private selectedTileId: number | null = null;
  private hoveredTileId: number | null = null;

  constructor(maxAnisotropy = 8) {
    this.group.name = 'MonopolyBoard';
    this.buildTabletopSurface(maxAnisotropy);
    this.buildCraftedWoodenFrame(maxAnisotropy);
    this.buildTiles(maxAnisotropy);
    this.diorama = new CenterDiorama(maxAnisotropy);
    this.diorama.group.position.y = BOARD_METRICS.boardBaseHeight * 0.5;
    this.group.add(this.diorama.group);
  }

  private buildTabletopSurface(maxAnisotropy: number): void {
    const linenTex = createLinenTableTexture(maxAnisotropy);

    // Wide warm architectural linen tabletop catching soft shadows
    const tableGeo = new THREE.CircleGeometry(54, 72);
    const tableMat = new THREE.MeshStandardMaterial({
      map: linenTex,
      roughness: 0.88,
      metalness: 0.0
    });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.02;
    table.receiveShadow = true;
    this.group.add(table);

    // Subtle circular travertine/sandstone desk pad framing the honey-walnut board
    const matGeo = new THREE.CylinderGeometry(14.5, 14.65, 0.035, 72);
    const matMaterial = new THREE.MeshStandardMaterial({
      color: 0xe6dac7,
      roughness: 0.85,
      metalness: 0.01
    });
    const deskMat = new THREE.Mesh(matGeo, matMaterial);
    deskMat.position.y = 0.0;
    deskMat.receiveShadow = true;
    this.group.add(deskMat);

    // Soft photographic contact ambient-occlusion shadow directly beneath the wooden board tray
    const aoTex = createBoardContactShadowTexture();
    const aoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(21.6, 21.6),
      new THREE.MeshBasicMaterial({
        map: aoTex,
        transparent: true,
        depthWrite: false
      })
    );
    aoPlane.rotation.x = -Math.PI / 2;
    aoPlane.position.y = 0.022;
    this.group.add(aoPlane);
  }

  private buildCraftedWoodenFrame(maxAnisotropy: number): void {
    const outerSpan = (BOARD_HALF_SPAN + BOARD_METRICS.cornerSize / 2) * 2; // 17.09
    const traySize = outerSpan + 1.3; // 18.39

    const woodTex = createWoodTextures(maxAnisotropy);
    woodTex.map.repeat.set(3, 3);
    woodTex.bumpMap.repeat.set(3, 3);

    const woodMat = new THREE.MeshStandardMaterial({
      map: woodTex.map,
      bumpMap: woodTex.bumpMap,
      bumpScale: 0.022,
      roughness: 0.56,
      metalness: 0.04
    });

    const woodTrimTex = createWoodTextures(maxAnisotropy);
    woodTrimTex.map.repeat.set(4, 1);
    woodTrimTex.bumpMap.repeat.set(4, 1);
    const woodTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe6d4bc,
      map: woodTrimTex.map,
      bumpMap: woodTrimTex.bumpMap,
      bumpScale: 0.025,
      roughness: 0.5,
      metalness: 0.05
    });

    const brassMat = createBrassMaterial();

    // Beveled oak main tabletop board body (RoundedBoxGeometry catches crisp studio edge highlights)
    const trayGeo = new RoundedBoxGeometry(traySize, BOARD_METRICS.boardBaseHeight, traySize, 4, 0.09);
    const tray = new THREE.Mesh(trayGeo, woodMat);
    tray.position.y = BOARD_METRICS.boardBaseHeight / 2;
    tray.castShadow = true;
    tray.receiveShadow = true;
    this.group.add(tray);

    // Subtle dark-oak recessed shadow step underneath the board for floating sculptural depth
    const footGeo = new RoundedBoxGeometry(traySize - 0.65, 0.08, traySize - 0.65, 2, 0.03);
    const footMat = new THREE.MeshStandardMaterial({
      color: 0xb79976,
      roughness: 0.72,
      metalness: 0.04
    });
    const foot = new THREE.Mesh(footGeo, footMat);
    foot.position.y = 0.03;
    foot.castShadow = true;
    this.group.add(foot);

    // Warm recessed sandstone groove deck under the 32 tiles for crisp physical tile separation
    const deckGeo = new THREE.BoxGeometry(outerSpan + 0.34, 0.05, outerSpan + 0.34);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0xe6d8c3,
      roughness: 0.86,
      metalness: 0.0
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = BOARD_METRICS.boardBaseHeight + 0.015;
    deck.receiveShadow = true;
    this.group.add(deck);

    // Beveled wood outer rim rails
    const trimThick = 0.4;
    const trimH = 0.16;
    const trimY = BOARD_METRICS.boardBaseHeight + trimH / 2 - 0.02;
    const offset = traySize / 2 - trimThick / 2;

    const northSouthGeo = new RoundedBoxGeometry(traySize, trimH, trimThick, 3, 0.035);
    const eastWestGeo = new RoundedBoxGeometry(trimThick, trimH, traySize - trimThick * 2 + 0.04, 3, 0.035);

    const northTrim = new THREE.Mesh(northSouthGeo, woodTrimMat);
    northTrim.position.set(0, trimY, -offset);
    northTrim.castShadow = true;
    northTrim.receiveShadow = true;

    const southTrim = northTrim.clone();
    southTrim.position.set(0, trimY, offset);

    const westTrim = new THREE.Mesh(eastWestGeo, woodTrimMat);
    westTrim.position.set(-offset, trimY, 0);
    westTrim.castShadow = true;
    westTrim.receiveShadow = true;

    const eastTrim = westTrim.clone();
    eastTrim.position.set(offset, trimY, 0);

    this.group.add(northTrim, southTrim, westTrim, eastTrim);

    // Brushed satin-brass inlay fillet running along the inner perimeter of the outer wooden rim
    const inlaySpan = traySize - trimThick * 2 + 0.04;
    const inlayThick = 0.045;
    const inlayY = trimY + trimH / 2 - 0.008;
    const inlayOff = inlaySpan / 2;

    const inNS = new THREE.BoxGeometry(inlaySpan + inlayThick, 0.022, inlayThick);
    const inEW = new THREE.BoxGeometry(inlayThick, 0.022, inlaySpan - inlayThick);

    const bN = new THREE.Mesh(inNS, brassMat);
    bN.position.set(0, inlayY, -inlayOff);
    const bS = bN.clone();
    bS.position.set(0, inlayY, inlayOff);
    const bW = new THREE.Mesh(inEW, brassMat);
    bW.position.set(-inlayOff, inlayY, 0);
    const bE = bW.clone();
    bE.position.set(inlayOff, inlayY, 0);
    this.group.add(bN, bS, bW, bE);

    // Four boutique brushed-brass corner L-brackets wrapping the outer wooden corners
    const cornerSigns: Array<[number, number]> = [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1]
    ];
    const armLen = 1.15;
    const armW = 0.44;
    const armH = 0.19;
    const cornerPos = traySize / 2;

    for (const [sx, sz] of cornerSigns) {
      const capGroup = new THREE.Group();
      const armX = new THREE.Mesh(new RoundedBoxGeometry(armLen, armH, armW, 2, 0.02), brassMat);
      armX.position.set(sx * (cornerPos - armLen / 2 + 0.02), trimY + 0.005, sz * (cornerPos - armW / 2 + 0.02));
      armX.castShadow = true;
      capGroup.add(armX);

      const armZ = new THREE.Mesh(new RoundedBoxGeometry(armW, armH, armLen, 2, 0.02), brassMat);
      armZ.position.set(sx * (cornerPos - armW / 2 + 0.02), trimY + 0.005, sz * (cornerPos - armLen / 2 + 0.02));
      armZ.castShadow = true;
      capGroup.add(armZ);

      this.group.add(capGroup);
    }

    // Inner wooden courtyard curb separating tiles from the glazed celadon diorama
    const innerCurbSpan = INNER_SPAN + 0.12;
    const curbThick = 0.16;
    const curbH = 0.16;
    const curbY = BOARD_METRICS.boardBaseHeight + curbH / 2 - 0.01;
    const curbOffset = innerCurbSpan / 2 - curbThick / 2;

    const innerNS = new RoundedBoxGeometry(innerCurbSpan, curbH, curbThick, 2, 0.02);
    const innerEW = new RoundedBoxGeometry(curbThick, curbH, innerCurbSpan - curbThick * 2 + 0.02, 2, 0.02);

    const cNorth = new THREE.Mesh(innerNS, woodTrimMat);
    cNorth.position.set(0, curbY, -curbOffset);
    cNorth.receiveShadow = true;

    const cSouth = cNorth.clone();
    cSouth.position.set(0, curbY, curbOffset);

    const cWest = new THREE.Mesh(innerEW, woodTrimMat);
    cWest.position.set(-curbOffset, curbY, 0);
    cWest.receiveShadow = true;

    const cEast = cWest.clone();
    cEast.position.set(curbOffset, curbY, 0);

    this.group.add(cNorth, cSouth, cWest, cEast);
  }

  private computeTileTransform(tile: TileData): {
    x: number;
    z: number;
    width: number;
    depth: number;
    rotationY: number;
  } {
    const { cornerSize, edgeWidth, tileGap } = BOARD_METRICS;
    const step = edgeWidth + tileGap;
    const firstOffset = BOARD_HALF_SPAN - (cornerSize / 2 + tileGap + edgeWidth / 2);

    if (tile.id === 0) {
      return { x: BOARD_HALF_SPAN, z: BOARD_HALF_SPAN, width: cornerSize, depth: cornerSize, rotationY: 0 };
    }
    if (tile.id === 8) {
      return {
        x: -BOARD_HALF_SPAN,
        z: BOARD_HALF_SPAN,
        width: cornerSize,
        depth: cornerSize,
        rotationY: -Math.PI / 2
      };
    }
    if (tile.id === 16) {
      return {
        x: -BOARD_HALF_SPAN,
        z: -BOARD_HALF_SPAN,
        width: cornerSize,
        depth: cornerSize,
        rotationY: Math.PI
      };
    }
    if (tile.id === 24) {
      return {
        x: BOARD_HALF_SPAN,
        z: -BOARD_HALF_SPAN,
        width: cornerSize,
        depth: cornerSize,
        rotationY: Math.PI / 2
      };
    }

    if (tile.id >= 1 && tile.id <= 7) {
      const idx = tile.id - 1;
      return {
        x: firstOffset - idx * step,
        z: BOARD_HALF_SPAN,
        width: edgeWidth,
        depth: cornerSize,
        rotationY: 0
      };
    }

    if (tile.id >= 9 && tile.id <= 15) {
      const idx = tile.id - 9;
      return {
        x: -BOARD_HALF_SPAN,
        z: firstOffset - idx * step,
        width: edgeWidth,
        depth: cornerSize,
        rotationY: -Math.PI / 2
      };
    }

    if (tile.id >= 17 && tile.id <= 23) {
      const idx = tile.id - 17;
      return {
        x: -firstOffset + idx * step,
        z: -BOARD_HALF_SPAN,
        width: edgeWidth,
        depth: cornerSize,
        rotationY: Math.PI
      };
    }

    const idx = tile.id - 25;
    return {
      x: BOARD_HALF_SPAN,
      z: -firstOffset + idx * step,
      width: edgeWidth,
      depth: cornerSize,
      rotationY: Math.PI / 2
    };
  }

  private buildTiles(maxAnisotropy: number): void {
    const sideCardMat = new THREE.MeshStandardMaterial({
      color: 0xf4ecdf,
      roughness: 0.56,
      metalness: 0.03
    });

    const baseY = BOARD_METRICS.boardBaseHeight + 0.04;
    const cornerPlinthGeo = new RoundedBoxGeometry(
      BOARD_METRICS.cornerSize,
      0.14,
      BOARD_METRICS.cornerSize,
      2,
      0.03
    );
    const edgePlinthGeo = new RoundedBoxGeometry(
      BOARD_METRICS.edgeWidth,
      0.14,
      BOARD_METRICS.cornerSize,
      2,
      0.03
    );

    for (const tile of BOARD_TILES) {
      const tf = this.computeTileTransform(tile);
      const tileGroup = new THREE.Group();
      tileGroup.position.set(tf.x, baseY, tf.z);
      tileGroup.rotation.y = tf.rotationY;
      tileGroup.userData = { tileId: tile.id };

      // 1. Chamfered ceramic owner-colorable base plinth (shared geometry)
      const borderMaterial = new THREE.MeshStandardMaterial({
        color: tile.id === 0 ? START_BORDER_COLOR : DEFAULT_BORDER_COLOR,
        roughness: 0.44,
        metalness: tile.id === 0 ? 0.16 : 0.06
      });
      const plinth = new THREE.Mesh(tile.isCorner ? cornerPlinthGeo : edgePlinthGeo, borderMaterial);
      plinth.position.y = 0.07;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      plinth.userData = { tileId: tile.id };
      tileGroup.add(plinth);

      // 2. Satin porcelain-paper top tile face with editorial CanvasTexture (fast IBL-lit PBR)
      const texture = createTileTexture(tile, maxAnisotropy);
      const topMaterial = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.42,
        metalness: 0.04
      });

      const cardW = tf.width - 0.11;
      const cardD = tf.depth - 0.11;
      const cardH = BOARD_METRICS.tileHeight - 0.1;
      const cardGeo = new THREE.BoxGeometry(cardW, cardH, cardD);
      const materials: THREE.Material[] = [
        sideCardMat,
        sideCardMat,
        topMaterial, // +Y top face
        sideCardMat,
        sideCardMat,
        sideCardMat
      ];
      const cardMesh = new THREE.Mesh(cardGeo, materials);
      cardMesh.position.y = 0.14 + cardH / 2 - 0.015;
      cardMesh.castShadow = true;
      cardMesh.receiveShadow = true;
      cardMesh.userData = { tileId: tile.id };
      tileGroup.add(cardMesh);

      // 3. Anchor along the inner color band for ownership flags & Level 1-3 buildings
      if (tile.type === 'city' || tile.type === 'hub') {
        const propAnchor = new THREE.Group();
        propAnchor.position.set(0, 0.14 + cardH - 0.015, -tf.depth * 0.34);
        tileGroup.add(propAnchor);
        this.propertyVisuals.registerTileAnchor(tile.id, propAnchor);
      }

      this.group.add(tileGroup);
      this.interactiveMeshes.push(cardMesh, plinth);

      const surfaceY = baseY + 0.14 + cardH - 0.015;
      this.tiles.set(tile.id, {
        data: tile,
        group: tileGroup,
        hitMesh: cardMesh,
        borderMaterial,
        worldCenter: new THREE.Vector3(tf.x, surfaceY, tf.z),
        rotationY: tf.rotationY,
        baseY,
        ownerColor: null
      });
    }
  }

  public getInteractiveMeshes(): THREE.Object3D[] {
    return this.interactiveMeshes;
  }

  public getTileData(tileId: number): TileData | undefined {
    return this.tiles.get(tileId)?.data;
  }

  public getTileWorldPosition(tileId: number): THREE.Vector3 {
    const rec = this.tiles.get(tileId);
    if (!rec) return new THREE.Vector3(0, 0.75, 0);
    return rec.worldCenter.clone();
  }

  /**
   * Returns a dynamic anti-overlap position on a tile based on occupancy count:
   * - 1 piece: cleanly centered
   * - 2 pieces: balanced 1x2 side-by-side
   * - 3-4 pieces: crisp 2x2 grid formation (zero overlap/clipping)
   */
  public getDynamicSlotPosition(tileId: number, indexInTile: number, countOnTile: number): THREE.Vector3 {
    const rec = this.tiles.get(tileId);
    if (!rec) return new THREE.Vector3(0, 0.75, 0);

    let ox = 0;
    let oz = 0;
    const isCorner = rec.data.isCorner;
    const dx = isCorner ? 0.56 : 0.41;
    const dz = isCorner ? 0.56 : 0.48;

    if (countOnTile <= 1) {
      ox = 0;
      oz = 0.08;
    } else if (countOnTile === 2) {
      ox = indexInTile === 0 ? -dx : dx;
      oz = 0.08;
    } else {
      const grid: Array<[number, number]> = [
        [-dx, -dz * 0.62],
        [dx, -dz * 0.62],
        [-dx, dz * 0.72],
        [dx, dz * 0.72]
      ];
      [ox, oz] = grid[indexInTile % 4];
    }

    const localOffset = new THREE.Vector3(ox, 0, oz);
    localOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rec.rotationY);
    return rec.worldCenter.clone().add(localOffset);
  }

  public getTileSlotPosition(tileId: number, playerSlot: number): THREE.Vector3 {
    return this.getDynamicSlotPosition(tileId, playerSlot, 4);
  }

  public getTileForwardDirection(tileId: number): THREE.Vector3 {
    const curr = this.getTileWorldPosition(tileId);
    const next = this.getTileWorldPosition((tileId + 1) % BOARD_TILES.length);
    const dir = next.sub(curr);
    dir.y = 0;
    return dir.lengthSq() > 0.0001 ? dir.normalize() : new THREE.Vector3(-1, 0, 0);
  }

  /**
   * Returns outward-facing horizontal unit vector for turn-based camera alignment.
   * Smoothly blends corners at 45 degrees so corner camera rotations feel effortless.
   */
  public getTileOutwardNormal(tileId: number): THREE.Vector3 {
    if (tileId === 0) return new THREE.Vector3(0.68, 0, 0.74).normalize();
    if (tileId === 8) return new THREE.Vector3(-0.74, 0, 0.68).normalize();
    if (tileId === 16) return new THREE.Vector3(-0.68, 0, -0.74).normalize();
    if (tileId === 24) return new THREE.Vector3(0.74, 0, -0.68).normalize();

    const rec = this.tiles.get(tileId);
    if (!rec) return new THREE.Vector3(0, 0, 1);
    const normal = new THREE.Vector3(0, 0, 1);
    normal.applyAxisAngle(new THREE.Vector3(0, 1, 0), rec.rotationY);
    return normal.normalize();
  }

  public setTileOwnerVisual(tileId: number, colorHex: string | null): void {
    const rec = this.tiles.get(tileId);
    if (!rec) return;
    rec.ownerColor = colorHex;
    this.refreshTileBorderColor(rec);
  }

  public setTilePropertyVisual(
    tileId: number,
    ownerColorHex: string | null,
    level: 0 | 1 | 2 | 3,
    animate = true
  ): void {
    this.setTileOwnerVisual(tileId, ownerColorHex);
    this.propertyVisuals.setPropertyVisual(tileId, ownerColorHex, level, animate);
  }

  public resetAllPropertyVisuals(): void {
    for (const rec of this.tiles.values()) {
      rec.ownerColor = null;
      this.refreshTileBorderColor(rec);
      this.propertyVisuals.setPropertyVisual(rec.data.id, null, 0, false);
    }
  }

  public setSelectedTile(tileId: number | null): void {
    const prevId = this.selectedTileId;
    this.selectedTileId = tileId;

    if (prevId !== null) {
      const prevRec = this.tiles.get(prevId);
      if (prevRec) this.refreshTileBorderColor(prevRec);
    }
    if (tileId !== null) {
      const currRec = this.tiles.get(tileId);
      if (currRec) this.refreshTileBorderColor(currRec);
    }
  }

  public setHoveredTile(tileId: number | null): void {
    if (this.hoveredTileId === tileId) return;
    const prevId = this.hoveredTileId;
    this.hoveredTileId = tileId;

    if (prevId !== null) {
      const prevRec = this.tiles.get(prevId);
      if (prevRec) this.refreshTileBorderColor(prevRec);
    }
    if (tileId !== null) {
      const currRec = this.tiles.get(tileId);
      if (currRec) this.refreshTileBorderColor(currRec);
    }
  }

  private refreshTileBorderColor(rec: TileMeshRecord): void {
    if (rec.data.id === this.selectedTileId) {
      rec.borderMaterial.color.setHex(SELECTED_BORDER_COLOR);
    } else if (rec.data.id === this.hoveredTileId) {
      rec.borderMaterial.color.setHex(HOVER_BORDER_COLOR);
    } else if (rec.ownerColor) {
      rec.borderMaterial.color.set(rec.ownerColor);
    } else {
      rec.borderMaterial.color.setHex(rec.data.id === 0 ? START_BORDER_COLOR : DEFAULT_BORDER_COLOR);
    }
  }

  public update(deltaTime: number, elapsedTime: number, timeScale = 1): void {
    this.diorama.update(elapsedTime);
    this.propertyVisuals.update(deltaTime, timeScale);

    const lerpFactor = Math.min(1, deltaTime * 13);
    for (const rec of this.tiles.values()) {
      let targetY = rec.baseY;
      if (rec.data.id === this.selectedTileId) {
        targetY = rec.baseY + 0.14;
      } else if (rec.data.id === this.hoveredTileId) {
        targetY = rec.baseY + 0.055;
      }
      if (Math.abs(rec.group.position.y - targetY) > 0.0005) {
        rec.group.position.y = THREE.MathUtils.lerp(rec.group.position.y, targetY, lerpFactor);
      }
    }
  }
}
