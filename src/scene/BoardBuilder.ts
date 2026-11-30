import * as THREE from 'three';
import { BOARD_TILES } from '../game/boardData';
import type { TileData } from '../game/types';
import { CenterDiorama } from './CenterDiorama';
import { createTileTexture } from './TileTextureFactory';

export const BOARD_METRICS = {
  cornerSize: 2.45,
  edgeWidth: 1.65,
  tileGap: 0.08,
  edgeCount: 7,
  tileHeight: 0.24,
  boardBaseHeight: 0.42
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

const DEFAULT_BORDER_COLOR = 0xe6d9c7;
const SELECTED_BORDER_COLOR = 0xe59d6d;

export class BoardBuilder {
  public readonly group = new THREE.Group();
  public readonly diorama: CenterDiorama;
  private readonly tiles = new Map<number, TileMeshRecord>();
  private readonly interactiveMeshes: THREE.Object3D[] = [];
  private selectedTileId: number | null = null;

  constructor(maxAnisotropy = 8) {
    this.group.name = 'MonopolyBoard';
    this.buildTabletopSurface();
    this.buildWoodenFrame();
    this.buildTiles(maxAnisotropy);
    this.diorama = new CenterDiorama(maxAnisotropy);
    this.diorama.group.position.y = BOARD_METRICS.boardBaseHeight * 0.5;
    this.group.add(this.diorama.group);
  }

  private buildTabletopSurface(): void {
    // Wide warm studio tabletop plane to catch soft board shadows
    const tableGeo = new THREE.CircleGeometry(52, 64);
    const tableMat = new THREE.MeshStandardMaterial({
      color: 0xfbf7f0,
      roughness: 0.9,
      metalness: 0.0
    });
    const table = new THREE.Mesh(tableGeo, tableMat);
    table.rotation.x = -Math.PI / 2;
    table.position.y = -0.02;
    table.receiveShadow = true;
    this.group.add(table);

    // Subtle soft circular desk mat beneath the wooden board
    const matGeo = new THREE.CylinderGeometry(14.4, 14.6, 0.04, 64);
    const matMaterial = new THREE.MeshStandardMaterial({
      color: 0xf4ece0,
      roughness: 0.88,
      metalness: 0.0
    });
    const deskMat = new THREE.Mesh(matGeo, matMaterial);
    deskMat.position.y = 0.0;
    deskMat.receiveShadow = true;
    this.group.add(deskMat);
  }

  private buildWoodenFrame(): void {
    const outerSpan = (BOARD_HALF_SPAN + BOARD_METRICS.cornerSize / 2) * 2; // 17.09
    const traySize = outerSpan + 1.15; // 18.24

    // Main warm birch-wood tabletop tray
    const trayGeo = new THREE.BoxGeometry(traySize, BOARD_METRICS.boardBaseHeight, traySize);
    const trayMat = new THREE.MeshStandardMaterial({
      color: 0xe3ceb2,
      roughness: 0.78,
      metalness: 0.02
    });
    const tray = new THREE.Mesh(trayGeo, trayMat);
    tray.position.y = BOARD_METRICS.boardBaseHeight / 2;
    tray.castShadow = true;
    tray.receiveShadow = true;
    this.group.add(tray);

    // Cream linen recessed deck under the 32 tiles
    const deckGeo = new THREE.BoxGeometry(outerSpan + 0.34, 0.06, outerSpan + 0.34);
    const deckMat = new THREE.MeshStandardMaterial({
      color: 0xf7f0e6,
      roughness: 0.88,
      metalness: 0.0
    });
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.y = BOARD_METRICS.boardBaseHeight + 0.02;
    deck.receiveShadow = true;
    this.group.add(deck);

    // Warm maple perimeter trim bars framing the outer wooden tray
    const trimMat = new THREE.MeshStandardMaterial({
      color: 0xd9be9b,
      roughness: 0.72,
      metalness: 0.03
    });
    const trimThick = 0.32;
    const trimH = 0.14;
    const trimY = BOARD_METRICS.boardBaseHeight + trimH / 2 - 0.01;
    const offset = traySize / 2 - trimThick / 2;

    const northSouthGeo = new THREE.BoxGeometry(traySize, trimH, trimThick);
    const eastWestGeo = new THREE.BoxGeometry(trimThick, trimH, traySize - trimThick * 2);

    const northTrim = new THREE.Mesh(northSouthGeo, trimMat);
    northTrim.position.set(0, trimY, -offset);
    northTrim.castShadow = true;
    northTrim.receiveShadow = true;

    const southTrim = northTrim.clone();
    southTrim.position.set(0, trimY, offset);

    const westTrim = new THREE.Mesh(eastWestGeo, trimMat);
    westTrim.position.set(-offset, trimY, 0);
    westTrim.castShadow = true;
    westTrim.receiveShadow = true;

    const eastTrim = westTrim.clone();
    eastTrim.position.set(offset, trimY, 0);

    this.group.add(northTrim, southTrim, westTrim, eastTrim);

    // Inner courtyard wooden curb separating tiles from the central China diorama
    const innerCurbSpan = INNER_SPAN + 0.12;
    const curbThick = 0.16;
    const curbH = 0.16;
    const curbY = BOARD_METRICS.boardBaseHeight + curbH / 2 - 0.01;
    const curbOffset = innerCurbSpan / 2 - curbThick / 2;

    const innerNS = new THREE.BoxGeometry(innerCurbSpan, curbH, curbThick);
    const innerEW = new THREE.BoxGeometry(curbThick, curbH, innerCurbSpan - curbThick * 2);

    const cNorth = new THREE.Mesh(innerNS, trimMat);
    cNorth.position.set(0, curbY, -curbOffset);
    cNorth.receiveShadow = true;

    const cSouth = cNorth.clone();
    cSouth.position.set(0, curbY, curbOffset);

    const cWest = new THREE.Mesh(innerEW, trimMat);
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

    // Corners: 0 (SE), 8 (SW), 16 (NW), 24 (NE)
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

    // Side 0: South edge (1..7, moving -X)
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

    // Side 1: West edge (9..15, moving -Z)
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

    // Side 2: North edge (17..23, moving +X)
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

    // Side 3: East edge (25..31, moving +Z)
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
      color: 0xf9f3e9,
      roughness: 0.72,
      metalness: 0.0
    });

    const baseY = BOARD_METRICS.boardBaseHeight + 0.05;

    for (const tile of BOARD_TILES) {
      const tf = this.computeTileTransform(tile);
      const tileGroup = new THREE.Group();
      tileGroup.position.set(tf.x, baseY, tf.z);
      tileGroup.rotation.y = tf.rotationY;
      tileGroup.userData = { tileId: tile.id };

      // 1. Owner-colorable raised base border plinth
      const borderMaterial = new THREE.MeshStandardMaterial({
        color: DEFAULT_BORDER_COLOR,
        roughness: 0.7,
        metalness: 0.02
      });
      const plinthGeo = new THREE.BoxGeometry(tf.width, 0.14, tf.depth);
      const plinth = new THREE.Mesh(plinthGeo, borderMaterial);
      plinth.position.y = 0.07;
      plinth.castShadow = true;
      plinth.receiveShadow = true;
      plinth.userData = { tileId: tile.id };
      tileGroup.add(plinth);

      // 2. Cream ceramic card block with crisp CanvasTexture on top face
      const texture = createTileTexture(tile, maxAnisotropy);
      const topMaterial = new THREE.MeshStandardMaterial({
        map: texture,
        roughness: 0.62,
        metalness: 0.0
      });

      const cardW = tf.width - 0.1;
      const cardD = tf.depth - 0.1;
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
      cardMesh.position.y = 0.14 + cardH / 2 - 0.01;
      cardMesh.castShadow = true;
      cardMesh.receiveShadow = true;
      cardMesh.userData = { tileId: tile.id };
      tileGroup.add(cardMesh);

      this.group.add(tileGroup);
      this.interactiveMeshes.push(cardMesh, plinth);

      const surfaceY = baseY + 0.14 + cardH - 0.01;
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

  /**
   * Returns world coordinates of the top surface center of a tile.
   */
  public getTileWorldPosition(tileId: number): THREE.Vector3 {
    const rec = this.tiles.get(tileId);
    if (!rec) return new THREE.Vector3(0, 0.75, 0);
    return rec.worldCenter.clone();
  }

  /**
   * Returns a 2x2 anti-overlap slot position on the tile for player pieces (Stage 2).
   */
  public getTileSlotPosition(tileId: number, playerSlot: number): THREE.Vector3 {
    const rec = this.tiles.get(tileId);
    if (!rec) return new THREE.Vector3(0, 0.75, 0);

    const offsets: Array<[number, number]> = [
      [-0.36, 0.22],
      [0.36, 0.22],
      [-0.36, -0.22],
      [0.36, -0.22]
    ];
    const [ox, oz] = offsets[playerSlot % 4];
    const localOffset = new THREE.Vector3(ox, 0, oz);
    localOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), rec.rotationY);
    return rec.worldCenter.clone().add(localOffset);
  }

  /**
   * Returns outward-facing horizontal unit vector for turn-based camera alignment (Stage 2).
   */
  public getTileOutwardNormal(tileId: number): THREE.Vector3 {
    const rec = this.tiles.get(tileId);
    if (!rec) return new THREE.Vector3(0, 0, 1);
    const normal = new THREE.Vector3(0, 0, 1);
    normal.applyAxisAngle(new THREE.Vector3(0, 1, 0), rec.rotationY);
    return normal.normalize();
  }

  /**
   * Update tile plinth border color when purchased or returned to bank (Stage 3).
   */
  public setTileOwnerVisual(tileId: number, colorHex: string | null): void {
    const rec = this.tiles.get(tileId);
    if (!rec) return;
    rec.ownerColor = colorHex;
    this.refreshTileBorderColor(rec);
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

  private refreshTileBorderColor(rec: TileMeshRecord): void {
    if (rec.data.id === this.selectedTileId) {
      rec.borderMaterial.color.setHex(SELECTED_BORDER_COLOR);
    } else if (rec.ownerColor) {
      rec.borderMaterial.color.set(rec.ownerColor);
    } else {
      rec.borderMaterial.color.setHex(DEFAULT_BORDER_COLOR);
    }
  }

  public update(deltaTime: number, elapsedTime: number): void {
    this.diorama.update(elapsedTime);

    // Smooth gentle spring-lift for selected tile
    const lerpFactor = Math.min(1, deltaTime * 12);
    for (const rec of this.tiles.values()) {
      const targetY = rec.data.id === this.selectedTileId ? rec.baseY + 0.14 : rec.baseY;
      if (Math.abs(rec.group.position.y - targetY) > 0.0005) {
        rec.group.position.y = THREE.MathUtils.lerp(rec.group.position.y, targetY, lerpFactor);
      }
    }
  }
}
