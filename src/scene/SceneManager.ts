import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { TileData } from '../game/types';
import { BoardBuilder } from './BoardBuilder';

export interface SceneManagerOptions {
  container: HTMLElement;
  onTileSelect?: (tile: TileData | null) => void;
}

export class SceneManager {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly controls: OrbitControls;
  public readonly board: BoardBuilder;

  private readonly container: HTMLElement;
  private readonly clock = new THREE.Clock();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private readonly onTileSelect?: (tile: TileData | null) => void;

  private readonly defaultTarget = new THREE.Vector3(0, 0.35, 0.0);
  private readonly targetCamPos = new THREE.Vector3();
  private readonly targetLookAt = new THREE.Vector3();
  private isTransitioningCamera = false;
  private autoRotateEnabled = false;
  private animationFrameId: number | null = null;
  private pointerDownPos = { x: 0, y: 0 };

  constructor(options: SceneManagerOptions) {
    this.container = options.container;
    this.onTileSelect = options.onTileSelect;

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
    const initialPos = this.getDefaultCameraPosition(width / height);
    this.camera.position.copy(initialPos);

    // 4. OrbitControls (user-friendly bounded tabletop orbit)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.copy(this.defaultTarget);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.07;
    this.controls.maxPolarAngle = Math.PI * 0.43;
    this.controls.minPolarAngle = Math.PI * 0.14;
    this.controls.minDistance = 11.5;
    this.controls.maxDistance = 50;
    this.controls.autoRotateSpeed = 0.48;
    this.controls.update();

    this.controls.addEventListener('start', () => {
      this.isTransitioningCamera = false;
    });

    // 5. Four-point warm daylight studio lighting for sculpted 3D relief and crisp specular highlights
    this.setupLighting();

    // 6. 3D Monopoly board + Chinese sandbox centerpiece
    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.board = new BoardBuilder(maxAnisotropy);
    this.scene.add(this.board.group);

    // 7. Events
    window.addEventListener('resize', this.handleResize);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);

    // Start loop
    this.animate();
  }

  private getDefaultCameraPosition(aspect: number): THREE.Vector3 {
    if (aspect < 0.85) {
      return new THREE.Vector3(17.5, 31.0, 26.0);
    }
    return new THREE.Vector3(12.6, 19.2, 18.8);
  }

  private setupLighting(): void {
    // Warm cream studio dome + oak table bounce
    const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0xead8c0, 1.08);
    hemiLight.position.set(0, 28, 0);
    this.scene.add(hemiLight);

    // Sculptural afternoon key sunlight casting crisp-soft board shadows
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

    // Cool-ivory sky fill from opposite side to carve topographic relief planes
    const fillLight = new THREE.DirectionalLight(0xf2f6fb, 0.56);
    fillLight.position.set(-16, 14, -14);
    this.scene.add(fillLight);

    // Warm champagne rim light catching bevels, glazed roofs, and brass brackets
    const rimLight = new THREE.DirectionalLight(0xffebd0, 0.48);
    rimLight.position.set(-10, 14, 18);
    this.scene.add(rimLight);
  }

  public setAutoRotate(enabled: boolean): void {
    this.autoRotateEnabled = enabled;
    this.controls.autoRotate = enabled;
  }

  public isAutoRotateEnabled(): boolean {
    return this.autoRotateEnabled;
  }

  public resetCamera(): void {
    const aspect = Math.max(1, this.container.clientWidth) / Math.max(1, this.container.clientHeight);
    this.targetCamPos.copy(this.getDefaultCameraPosition(aspect));
    this.targetLookAt.copy(this.defaultTarget);
    this.isTransitioningCamera = true;
  }

  /**
   * Smoothly transition camera to any custom target/position (used by Stage 2 turn focus).
   */
  public focusCameraOn(position: THREE.Vector3, lookAt: THREE.Vector3): void {
    this.targetCamPos.copy(position);
    this.targetLookAt.copy(lookAt);
    this.isTransitioningCamera = true;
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
      return; // User dragged camera, not a click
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

    if (this.isTransitioningCamera) {
      const alpha = 1 - Math.exp(-delta * 6.5);
      this.camera.position.lerp(this.targetCamPos, alpha);
      this.controls.target.lerp(this.targetLookAt, alpha);

      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.04 &&
        this.controls.target.distanceTo(this.targetLookAt) < 0.04
      ) {
        this.camera.position.copy(this.targetCamPos);
        this.controls.target.copy(this.targetLookAt);
        this.isTransitioningCamera = false;
      }
    }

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
