import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BOARD_TILES } from '../game/boardData';
import { CHARACTER_PRESETS, type TileData } from '../game/types';
import { BoardBuilder } from './BoardBuilder';
import { CameraDirector, type CameraPose } from './CameraDirector';
import { PlayerPiece } from './PlayerPiece';

export interface SceneManagerOptions {
  container: HTMLElement;
  onTileSelect?: (tile: TileData | null) => void;
  onPlayerStep?: (playerId: number, tileId: number) => void;
}

export class SceneManager {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly controls: OrbitControls;
  public readonly board: BoardBuilder;
  public readonly cameraDirector: CameraDirector;

  private readonly container: HTMLElement;
  private readonly clock = new THREE.Clock();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly onTileSelect?: (tile: TileData | null) => void;
  private readonly onPlayerStep?: (playerId: number, tileId: number) => void;

  private readonly pieces: PlayerPiece[] = [];
  private activePlayerId = 0;
  private followingPiece: PlayerPiece | null = null;
  private speedMultiplier: 1 | 2 = 1;
  private moving = false;

  private readonly defaultTarget = new THREE.Vector3(0, 0.35, 0.0);
  private autoRotateEnabled = false;
  private animationFrameId: number | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(options: SceneManagerOptions) {
    this.container = options.container;
    this.onTileSelect = options.onTileSelect;
    this.onPlayerStep = options.onPlayerStep;

    // 1. Cream tabletop scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf7f2ea);
    this.scene.fog = new THREE.Fog(0xf7f2ea, 46, 92);

    // 2. Renderer with soft shadows and filmic warm tones
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.container.appendChild(this.renderer.domElement);

    // 3. Camera
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 160);
    const overview = this.getOverviewPose();
    this.camera.position.copy(overview.position);

    // 4. OrbitControls (user-friendly bounded tabletop orbit)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(overview.lookAt);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.44;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.minDistance = 9.5;
    this.controls.maxDistance = 50;
    this.controls.autoRotateSpeed = 0.48;
    this.controls.update();

    // 5. Shortest-arc orbital CameraDirector
    this.cameraDirector = new CameraDirector(this.camera, this.controls);
    this.controls.addEventListener('start', () => {
      this.cameraDirector.releaseControl();
    });

    // 6. Four-point warm daylight studio lighting
    this.setupLighting();

    // 7. 3D Monopoly board + Chinese sandbox centerpiece
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.board = new BoardBuilder(maxAnisotropy);
    this.scene.add(this.board.group);

    // 8. Spawn 4 ceramic Q-version animal figurines on Start tile (2x2 anti-overlap layout)
    this.initPlayerPieces();

    // 9. Events
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    // Start render loop
    this.animate();

    // Smooth initial camera glide into Player 0's turn view
    this.setActivePlayer(0, true);
  }

  private initPlayerPieces(): void {
    const startDir = this.board.getTileForwardDirection(0);
    const startYaw = Math.atan2(startDir.x, startDir.z) + 0.65;

    for (const preset of CHARACTER_PRESETS) {
      const piece = new PlayerPiece(preset);
      piece.tileId = 0;
      piece.setFacingYaw(startYaw);
      this.scene.add(piece.group);
      this.pieces.push(piece);
    }

    this.layoutTileOccupancy(0, true);
  }

  private layoutTileOccupancy(tileId: number, immediate = false): void {
    const occupants = this.pieces.filter((p) => p.tileId === tileId);
    const count = occupants.length;
    occupants.forEach((piece, index) => {
      const targetPos = this.board.getDynamicSlotPosition(tileId, index, count);
      piece.setSlotTarget(targetPos, immediate);
    });
  }

  private getOverviewPose(): CameraPose {
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    if (aspect < 0.85) {
      return {
        position: new THREE.Vector3(17.5, 31.0, 26.0),
        lookAt: this.defaultTarget.clone()
      };
    }
    return {
      position: new THREE.Vector3(12.6, 19.2, 18.8),
      lookAt: this.defaultTarget.clone()
    };
  }

  private computeTurnCameraPose(tileId: number, focusPoint?: THREE.Vector3): CameraPose {
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    const portraitScale = aspect < 0.85 ? 1.32 : 1.0;

    const tileCenter = focusPoint ? focusPoint.clone() : this.board.getTileWorldPosition(tileId);
    const outward = this.board.getTileOutwardNormal(tileId);
    const forward = this.board.getTileForwardDirection(tileId);

    // Frame active player in foreground, upcoming cities ahead, and China diorama in background
    const lookAt = tileCenter
      .clone()
      .multiplyScalar(0.66)
      .add(new THREE.Vector3(0, 0.35, 0).multiplyScalar(0.34))
      .addScaledVector(forward, 1.35);
    lookAt.y = 0.65;

    const position = lookAt
      .clone()
      .addScaledVector(outward, 11.4 * portraitScale)
      .addScaledVector(forward, -2.0 * portraitScale)
      .add(new THREE.Vector3(0, 10.2 * portraitScale, 0));

    return { position, lookAt };
  }

  private setupLighting(): void {
    const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xead8c0, 1.08);
    hemiLight.position.set(0, 28, 0);
    this.scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.65);
    keyLight.position.set(16, 22, 13);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 6;
    keyLight.shadow.camera.far = 58;
    const d = 13.8;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.028;
    keyLight.shadow.radius = 2.6;
    this.scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf2f6fb, 0.56);
    fillLight.position.set(-16, 14, -14);
    this.scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffebd0, 0.48);
    rimLight.position.set(-10, 14, 18);
    this.scene.add(rimLight);
  }

  public getPlayers(): PlayerPiece[] {
    return this.pieces;
  }

  public getActivePlayerId(): number {
    return this.activePlayerId;
  }

  public isMoving(): boolean {
    return this.moving;
  }

  public setSpeedMultiplier(multiplier: 1 | 2): void {
    this.speedMultiplier = multiplier;
  }

  public getSpeedMultiplier(): 1 | 2 {
    return this.speedMultiplier;
  }

  public setActivePlayer(playerId: number, focusCamera = true): void {
    const validId = ((playerId % this.pieces.length) + this.pieces.length) % this.pieces.length;
    this.activePlayerId = validId;

    for (const p of this.pieces) {
      p.setActiveTurn(p.id === validId);
    }

    if (focusCamera) {
      this.setAutoRotate(false);
      const activePiece = this.pieces[validId];
      const pose = this.computeTurnCameraPose(activePiece.tileId, activePiece.getWorldPosition());
      this.cameraDirector.transitionTo(pose, 4.8, false);
    }
  }

  /**
   * Moves a player figurine step-by-step with elastic hops, dynamic 2x2 slot rearrangement,
   * and smooth turn-tracking camera follow.
   */
  public async movePlayerSteps(playerId: number, steps: number): Promise<number> {
    if (this.moving || steps <= 0) return this.pieces[playerId]?.tileId ?? 0;

    const piece = this.pieces[playerId];
    if (!piece) return 0;

    this.moving = true;
    this.setAutoRotate(false);
    this.followingPiece = piece;

    const totalTiles = BOARD_TILES.length;

    try {
      for (let i = 0; i < steps; i++) {
        const fromTileId = piece.tileId;
        const nextTileId = (fromTileId + 1) % totalTiles;

        // Update logical tile ownership before computing new anti-overlap slots
        piece.tileId = nextTileId;

        // Rearrange remaining occupants on the tile we just left
        this.layoutTileOccupancy(fromTileId, false);

        // Compute destination slot accounting for existing occupants on nextTileId
        const destOccupants = this.pieces.filter((p) => p.tileId === nextTileId);
        const destIdx = destOccupants.indexOf(piece);
        const destPos = this.board.getDynamicSlotPosition(nextTileId, destIdx, destOccupants.length);

        // Smoothly glide other occupants on destination tile aside to avoid clipping
        destOccupants.forEach((other, idx) => {
          if (other !== piece) {
            const otherPos = this.board.getDynamicSlotPosition(nextTileId, idx, destOccupants.length);
            other.setSlotTarget(otherPos, false);
          }
        });

        await piece.hopTo(destPos, 0.38);
        this.onPlayerStep?.(playerId, nextTileId);
      }

      // Face forward direction along the final tile once settled
      const forwardDir = this.board.getTileForwardDirection(piece.tileId);
      piece.setFacingYaw(Math.atan2(forwardDir.x, forwardDir.z));
      this.layoutTileOccupancy(piece.tileId, false);

      // Final gentle framing on the landing tile
      const finalPose = this.computeTurnCameraPose(piece.tileId, piece.getWorldPosition());
      this.cameraDirector.stopFollow();
      this.cameraDirector.transitionTo(finalPose, 4.6, false);

      return piece.tileId;
    } finally {
      this.followingPiece = null;
      this.cameraDirector.stopFollow();
      this.moving = false;
    }
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotateEnabled = enabled;
    this.controls.autoRotate = enabled;
    if (enabled) {
      this.cameraDirector.releaseControl();
    }
  }

  public isAutoRotateEnabled(): boolean {
    return this.autoRotateEnabled;
  }

  /**
   * "视角复位" button: smoothly orbits back to the active player's turn perspective.
   */
  public resetCamera(): void {
    this.setAutoRotate(false);
    const activePiece = this.pieces[this.activePlayerId];
    if (activePiece) {
      const pose = this.computeTurnCameraPose(activePiece.tileId, activePiece.getWorldPosition());
      this.cameraDirector.transitionTo(pose, 5.4, false);
    } else {
      this.cameraDirector.transitionTo(this.getOverviewPose(), 5.4, false);
    }
  }

  public focusOverviewCamera(): void {
    this.setAutoRotate(false);
    this.cameraDirector.transitionTo(this.getOverviewPose(), 4.8, false);
  }

  public clearTileSelection(): void {
    this.board.setSelectedTile(null);
    this.onTileSelect?.(null);
  }

  private handleResize = (): void => {
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handlePointerDown = (event: PointerEvent): void => {
    this.pointerDownPos = { x: event.clientX, y: event.clientY };
  };

  private handlePointerMove = (event: PointerEvent): void => {
    const tileId = this.pickTileId(event);
    this.board.setHoveredTile(tileId);
    this.renderer.domElement.style.cursor = tileId !== null ? 'pointer' : 'grab';
  };

  private handlePointerUp = (event: PointerEvent): void => {
    const dx = event.clientX - this.pointerDownPos.x;
    const dy = event.clientY - this.pointerDownPos.y;
    if (Math.hypot(dx, dy) > 6) {
      return;
    }

    const tileId = this.pickTileId(event);
    if (tileId !== null) {
      const data = this.board.getTileData(tileId) ?? null;
      this.board.setSelectedTile(tileId);
      this.onTileSelect?.(data);
    } else {
      this.board.setSelectedTile(null);
      this.onTileSelect?.(null);
    }
  };

  private pickTileId(event: PointerEvent): number | null {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.board.getInteractiveMeshes(), false);
    if (hits.length === 0) return null;

    const tileId = hits[0].object.userData.tileId;
    return typeof tileId === 'number' ? tileId : null;
  }

  private animate = (): void => {
    this.animationFrameId = requestAnimationFrame(this.animate);

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    for (const piece of this.pieces) {
      piece.update(delta, elapsed, this.speedMultiplier);
    }

    if (this.followingPiece) {
      const pose = this.computeTurnCameraPose(
        this.followingPiece.tileId,
        this.followingPiece.getWorldPosition()
      );
      this.cameraDirector.transitionTo(pose, 4.2 * this.speedMultiplier, true);
    }

    this.cameraDirector.update(delta);
    this.controls.update();
    this.board.update(delta, elapsed);
    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
    }
    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.dispose();
    this.renderer.dispose();
  }
}
