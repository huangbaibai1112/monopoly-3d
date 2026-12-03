import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { BOARD_TILES } from '../game/boardData';
import { CHARACTER_PRESETS, type CharacterPreset, type TileData } from '../game/types';
import { BoardBuilder } from './BoardBuilder';
import { CameraDirector, type CameraPose } from './CameraDirector';
import { DiceController } from './DiceController';
import { PlayerPiece } from './PlayerPiece';

export interface SceneManagerOptions {
  container: HTMLElement;
  onTileSelect?: (tile: TileData | null) => void;
  onPlayerStep?: (playerId: number, tileId: number, direction: 1 | -1) => void;
}

export class SceneManager {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly controls: OrbitControls;
  public readonly board: BoardBuilder;
  public readonly cameraDirector: CameraDirector;
  public readonly diceController: DiceController;

  private readonly container: HTMLElement;
  private readonly clock = new THREE.Clock();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly onTileSelect?: (tile: TileData | null) => void;
  private readonly onPlayerStep?: (playerId: number, tileId: number, direction: 1 | -1) => void;

  private pieces: PlayerPiece[] = [];
  private activePlayerId = 0;
  private followingPiece: PlayerPiece | null = null;
  private speedMultiplier: 1 | 2 = 1;
  private moving = false;

  private autoRotateEnabled = false;
  private animationFrameId: number | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(options: SceneManagerOptions) {
    this.container = options.container;
    this.onTileSelect = options.onTileSelect;
    this.onPlayerStep = options.onPlayerStep;

    // 1. Warm oat-sandstone gallery tabletop scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xeee5d7);
    this.scene.fog = new THREE.Fog(0xeee5d7, 46, 92);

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

    // 7. 3D Monopoly board + Chinese sandbox centerpiece + 3D Dice
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.board = new BoardBuilder(maxAnisotropy);
    this.scene.add(this.board.group);

    this.diceController = new DiceController(maxAnisotropy);
    this.scene.add(this.diceController.group);

    // 8. Spawn initial 4 ceramic Q-version animal figurines
    this.resetPieces(CHARACTER_PRESETS);

    // 9. Events
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    // Start render loop
    this.animate();
  }

  public resetPieces(presets: CharacterPreset[]): void {
    for (const old of this.pieces) {
      this.scene.remove(old.group);
    }
    this.pieces = [];
    this.board.resetAllPropertyVisuals();

    const startDir = this.board.getTileForwardDirection(0);
    const startYaw = Math.atan2(startDir.x, startDir.z) + 0.65;

    for (const preset of presets) {
      const piece = new PlayerPiece(preset);
      piece.tileId = 0;
      piece.setFacingYaw(startYaw);
      this.scene.add(piece.group);
      this.pieces.push(piece);
      void piece.tryLoadExternalModel();
    }

    this.layoutTileOccupancy(0, true);
  }

  /**
   * Restores all 3D pieces (positions, facing, bankruptcy visibility) and 3D tile flags/buildings
   * from a localStorage save record without animation flicker.
   */
  public restoreSavedVisuals(
    players: Array<{ preset: CharacterPreset; tileId: number; bankrupt: boolean }>,
    properties: Record<number, { ownerId: number | null; level: 0 | 1 | 2 | 3 }>
  ): void {
    this.resetPieces(players.map((p) => p.preset));

    const touchedTiles = new Set<number>([0]);
    for (const pState of players) {
      const piece = this.pieces.find((p) => p.id === pState.preset.id);
      if (!piece) continue;
      piece.tileId = pState.tileId;
      piece.group.visible = !pState.bankrupt;
      const forward = this.board.getTileForwardDirection(pState.tileId);
      piece.setFacingYaw(Math.atan2(forward.x, forward.z));
      touchedTiles.add(pState.tileId);
    }

    for (const tileId of touchedTiles) {
      this.layoutTileOccupancy(tileId, true);
    }

    for (const [tileIdStr, prop] of Object.entries(properties)) {
      const tileId = Number(tileIdStr);
      if (prop.ownerId === null) continue;
      const owner = players.find((p) => p.preset.id === prop.ownerId);
      if (owner && !owner.bankrupt) {
        this.board.setTilePropertyVisual(tileId, owner.preset.color, prop.level, false);
      }
    }
  }

  /**
   * Gently orbits the board in overview mode for Title Screen and Setup Card backgrounds.
   */
  public enterShowcasePreview(): void {
    for (const p of this.pieces) {
      p.setActiveTurn(false);
    }
    this.cameraDirector.transitionTo(this.getOverviewPose(), 3.6, false);
    this.setAutoRotate(true);
  }

  private layoutTileOccupancy(tileId: number, immediate = false): void {
    const occupants = this.pieces.filter((p) => p.tileId === tileId && p.group.visible);
    const count = occupants.length;
    occupants.forEach((piece, index) => {
      const targetPos = this.board.getDynamicSlotPosition(tileId, index, count);
      piece.setSlotTarget(targetPos, immediate);
    });
  }

  private getOverviewPose(): CameraPose {
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    if (aspect < 0.85) {
      // Mobile portrait: shift lookAt slightly south (+Z) so the 3D board sits comfortably
      // in the upper 62% viewport above the bottom roster & control bar
      return {
        position: new THREE.Vector3(18.0, 32.8, 28.4),
        lookAt: new THREE.Vector3(0.2, 0.0, 2.5)
      };
    }
    // Desktop: shift lookAt slightly right so the full board centers cleanly left of the roster sidebar
    return {
      position: new THREE.Vector3(13.6, 20.6, 19.6),
      lookAt: new THREE.Vector3(1.5, 0.25, -0.3)
    };
  }

  private getDiceRollCameraPose(): CameraPose {
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    if (aspect < 0.85) {
      return {
        position: new THREE.Vector3(6.6, 21.0, 20.4),
        lookAt: new THREE.Vector3(1.3, 0.5, 3.8)
      };
    }
    // Elevated framing keeps both the celadon sea die landing and the Start corner fully visible
    return {
      position: new THREE.Vector3(5.8, 16.6, 15.8),
      lookAt: new THREE.Vector3(1.9, 0.7, 2.1)
    };
  }

  private computeTurnCameraPose(tileId: number, focusPoint?: THREE.Vector3): CameraPose {
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    const isPortrait = aspect < 0.85;
    const portraitScale = isPortrait ? 1.36 : 1.0;

    const tileCenter = focusPoint ? focusPoint.clone() : this.board.getTileWorldPosition(tileId);
    const outward = this.board.getTileOutwardNormal(tileId);
    const forward = this.board.getTileForwardDirection(tileId);

    const lookAt = tileCenter
      .clone()
      .multiplyScalar(0.66)
      .add(new THREE.Vector3(0, 0.35, 0).multiplyScalar(0.34))
      .addScaledVector(forward, 1.25);
    lookAt.y = 0.65;

    const position = lookAt
      .clone()
      .addScaledVector(outward, 11.8 * portraitScale)
      .addScaledVector(forward, -1.8 * portraitScale)
      .add(new THREE.Vector3(0, 10.6 * portraitScale, 0));

    // Compensate for UI HUD safe areas so the active animal stays in unobstructed visual center
    if (isPortrait) {
      // Push board upward on mobile portrait to clear the bottom roster & controls
      lookAt.addScaledVector(outward, 2.2);
      position.addScaledVector(outward, 2.2);
    } else {
      // Shift lookAt slightly toward camera-right so active player sits left-of-sidebar on desktop
      const viewDir = lookAt.clone().sub(position).setY(0).normalize();
      const camRight = new THREE.Vector3().crossVectors(viewDir, new THREE.Vector3(0, 1, 0)).normalize();
      lookAt.addScaledVector(camRight, 1.35);
      position.addScaledVector(camRight, 1.35);
    }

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
    const piece = this.pieces.find((p) => p.id === playerId);
    if (!piece) return;
    this.activePlayerId = playerId;

    for (const p of this.pieces) {
      p.setActiveTurn(p.id === playerId && p.group.visible);
    }

    if (focusCamera) {
      this.focusOnPlayer(playerId);
    }
  }

  public focusOnPlayer(playerId: number): void {
    const piece = this.pieces.find((p) => p.id === playerId);
    if (!piece || !piece.group.visible) return;
    this.setAutoRotate(false);
    const pose = this.computeTurnCameraPose(piece.tileId, piece.getWorldPosition());
    this.cameraDirector.transitionTo(pose, 4.8, false);
  }

  /**
   * Frames the central courtyard and throws a single 3D carved ivory die (1..6).
   */
  public async rollDice3D(value: number): Promise<void> {
    this.setAutoRotate(false);
    this.cameraDirector.transitionTo(this.getDiceRollCameraPose(), 5.5, false);
    await this.diceController.roll(value);
  }

  /**
   * Moves a player figurine step-by-step (forward = +1, backward = -1) with elastic hops,
   * dynamic 2x2 slot rearrangement, and smooth turn-tracking camera follow.
   */
  public async movePlayerSteps(
    playerId: number,
    steps: number,
    direction: 1 | -1 = 1
  ): Promise<number> {
    const piece = this.pieces.find((p) => p.id === playerId);
    if (!piece || steps <= 0) return piece?.tileId ?? 0;

    this.moving = true;
    this.setAutoRotate(false);
    this.followingPiece = piece;

    const totalTiles = BOARD_TILES.length;

    try {
      for (let i = 0; i < steps; i++) {
        const fromTileId = piece.tileId;
        const nextTileId = (fromTileId + direction + totalTiles) % totalTiles;

        piece.tileId = nextTileId;
        this.layoutTileOccupancy(fromTileId, false);

        const destOccupants = this.pieces.filter((p) => p.tileId === nextTileId && p.group.visible);
        const destIdx = destOccupants.indexOf(piece);
        const destPos = this.board.getDynamicSlotPosition(nextTileId, destIdx, destOccupants.length);

        destOccupants.forEach((other, idx) => {
          if (other !== piece) {
            const otherPos = this.board.getDynamicSlotPosition(nextTileId, idx, destOccupants.length);
            other.setSlotTarget(otherPos, false);
          }
        });

        await piece.hopTo(destPos, 0.34);
        this.onPlayerStep?.(playerId, nextTileId, direction);
      }

      const forwardDir = this.board.getTileForwardDirection(piece.tileId);
      piece.setFacingYaw(Math.atan2(forwardDir.x, forwardDir.z));
      this.layoutTileOccupancy(piece.tileId, false);

      const finalPose = this.computeTurnCameraPose(piece.tileId, piece.getWorldPosition());
      this.cameraDirector.stopFollow();
      this.cameraDirector.transitionTo(finalPose, 4.8, false);

      return piece.tileId;
    } finally {
      this.followingPiece = null;
      this.cameraDirector.stopFollow();
      this.moving = false;
    }
  }

  /**
   * High-arc direct teleport (used by Chance/Fate cards; does not trigger start salary).
   */
  public async teleportPlayer(playerId: number, targetTileId: number): Promise<void> {
    const piece = this.pieces.find((p) => p.id === playerId);
    if (!piece) return;

    this.moving = true;
    this.setAutoRotate(false);
    this.followingPiece = piece;

    try {
      const fromTileId = piece.tileId;
      piece.tileId = targetTileId;
      this.layoutTileOccupancy(fromTileId, false);

      const destOccupants = this.pieces.filter((p) => p.tileId === targetTileId && p.group.visible);
      const destIdx = destOccupants.indexOf(piece);
      const destPos = this.board.getDynamicSlotPosition(targetTileId, destIdx, destOccupants.length);

      destOccupants.forEach((other, idx) => {
        if (other !== piece) {
          const otherPos = this.board.getDynamicSlotPosition(targetTileId, idx, destOccupants.length);
          other.setSlotTarget(otherPos, false);
        }
      });

      await piece.hopTo(destPos, 0.65);

      const forwardDir = this.board.getTileForwardDirection(targetTileId);
      piece.setFacingYaw(Math.atan2(forwardDir.x, forwardDir.z));
      this.layoutTileOccupancy(targetTileId, false);

      const finalPose = this.computeTurnCameraPose(targetTileId, piece.getWorldPosition());
      this.cameraDirector.stopFollow();
      this.cameraDirector.transitionTo(finalPose, 4.6, false);
    } finally {
      this.followingPiece = null;
      this.cameraDirector.stopFollow();
      this.moving = false;
    }
  }

  public setTilePropertyVisual(
    tileId: number,
    ownerColorHex: string | null,
    level: 0 | 1 | 2 | 3,
    animate = true
  ): void {
    this.board.setTilePropertyVisual(tileId, ownerColorHex, level, animate);
  }

  public setDestinationBeacon(tileId: number | null): void {
    this.board.setDestinationBeacon(tileId);
  }

  public spawnGoldSparklesAtTile(tileId: number, count = 16): void {
    this.board.spawnGoldSparkles(tileId, count);
  }

  public setPlayerBankruptVisual(playerId: number, bankrupt: boolean): void {
    const piece = this.pieces.find((p) => p.id === playerId);
    if (!piece) return;
    piece.group.visible = !bankrupt;
    piece.setActiveTurn(false);
    this.layoutTileOccupancy(piece.tileId, false);
  }

  /**
   * Projects a player figurine's head position into viewport pixel coordinates
   * so floating +¥ / -¥ feedback tags rise right above the animal on the 3D board.
   */
  public projectPlayerScreenPos(playerId: number): { x: number; y: number } | null {
    const piece = this.pieces.find((p) => p.id === playerId);
    if (!piece || !piece.group.visible) return null;
    const worldPos = piece.getWorldPosition();
    worldPos.y += 1.28;
    worldPos.project(this.camera);
    if (worldPos.z > 1) return null;

    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    return {
      x: (worldPos.x * 0.5 + 0.5) * width,
      y: (-worldPos.y * 0.5 + 0.5) * height
    };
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

  public resetCamera(): void {
    this.setAutoRotate(false);
    const activePiece = this.pieces.find((p) => p.id === this.activePlayerId);
    if (activePiece && activePiece.group.visible) {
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
      this.cameraDirector.transitionTo(pose, 4.4 * this.speedMultiplier, true);
    }

    this.diceController.update(delta, this.speedMultiplier);
    this.cameraDirector.update(delta);
    this.controls.update();
    this.board.update(delta, elapsed, this.speedMultiplier);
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
