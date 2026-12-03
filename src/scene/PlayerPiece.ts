import * as THREE from 'three';
import { loadCharacterModel } from '../assets/modelLoader';
import type { CharacterPreset } from '../game/types';
import { createProceduralAnimalMesh } from './AnimalPieceFactory';
import { createBrassMaterial } from './ProceduralMaterials';

interface HopTask {
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startYaw: number;
  endYaw: number;
  elapsed: number;
  duration: number;
  peakHeight: number;
  resolve: () => void;
}

interface RippleEffect {
  mesh: THREE.Mesh;
  material: THREE.MeshBasicMaterial;
  elapsed: number;
  duration: number;
}

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export class PlayerPiece {
  public readonly id: number;
  public readonly preset: CharacterPreset;
  public readonly group = new THREE.Group();
  public tileId = 0;

  private readonly bodyPivot = new THREE.Group();
  private readonly avatarHolder = new THREE.Group();
  private readonly shadowDisc: THREE.Mesh;
  private readonly shadowMat: THREE.MeshBasicMaterial;
  private readonly activeHalo: THREE.Mesh;
  private readonly activeHaloMat: THREE.MeshBasicMaterial;
  private readonly ripples: RippleEffect[] = [];

  private readonly slotTarget = new THREE.Vector3();
  private isActiveTurn = false;
  private currentHop: HopTask | null = null;
  private landSquashTime = -1;
  private readonly idlePhase: number;
  private readonly pedestalTopY = 0.1;

  constructor(preset: CharacterPreset) {
    this.id = preset.id;
    this.preset = preset;
    this.idlePhase = preset.id * 1.57;
    this.group.name = `PlayerPiece_${preset.id}_${preset.kind}`;

    // 1. Soft grounding contact shadow under the pedestal
    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x4b3827,
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    });
    this.shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.37, 24), this.shadowMat);
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.y = 0.006;
    this.group.add(this.shadowDisc);

    // 2. Active-turn champagne-gold luminous halo on the tile surface
    this.activeHaloMat = new THREE.MeshBasicMaterial({
      color: 0xdcb464,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.activeHalo = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.45, 32), this.activeHaloMat);
    this.activeHalo.rotation.x = -Math.PI / 2;
    this.activeHalo.position.y = 0.012;
    this.group.add(this.activeHalo);

    // 3. Pivot group that receives jump vertical offset and squash-and-stretch scaling
    this.group.add(this.bodyPivot);

    // 4. Boutique turned-wood & brushed-brass chess pedestal
    this.buildPedestal();

    // 5. Procedural ceramic Q-version animal avatar seated atop the pedestal
    const avatar = createProceduralAnimalMesh(preset.kind, preset.color);
    this.avatarHolder.position.y = this.pedestalTopY;
    this.avatarHolder.add(avatar);
    this.bodyPivot.add(this.avatarHolder);

    // Collector blind-box figurine scale with crisp readability across overview and turn views
    this.group.scale.setScalar(0.98);
  }

  private buildPedestal(): void {
    const brassMat = createBrassMaterial();
    const woodBaseMat = new THREE.MeshStandardMaterial({
      color: 0xf4eadb,
      roughness: 0.46,
      metalness: 0.04
    });
    const enamelMat = new THREE.MeshStandardMaterial({
      color: this.preset.color,
      roughness: 0.34,
      metalness: 0.08
    });

    // Lower beveled ivory-wood disc
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.35, 0.07, 24), woodBaseMat);
    base.position.y = 0.035;
    base.castShadow = true;
    base.receiveShadow = true;
    this.bodyPivot.add(base);

    // Brushed brass perimeter ring
    const brassRing = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.016, 10, 28), brassMat);
    brassRing.rotation.x = Math.PI / 2;
    brassRing.position.y = 0.055;
    this.bodyPivot.add(brassRing);

    // Player-color glazed ceramic collar inlay
    const colorDisk = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.295, 0.035, 24), enamelMat);
    colorDisk.position.y = 0.085;
    colorDisk.castShadow = true;
    colorDisk.receiveShadow = true;
    this.bodyPivot.add(colorDisk);
  }

  /**
   * Optional hook for replacing the procedural animal figurine with an external .glb asset
   * placed under public/models/ while preserving pedestal, animations, and squash-and-stretch.
   */
  public async tryLoadExternalModel(glbPath = this.preset.glbPath): Promise<boolean> {
    try {
      const loaded = await loadCharacterModel(glbPath);
      const wrapper = new THREE.Group();
      wrapper.add(loaded);

      if (this.preset.modelYawOffset) {
        loaded.rotation.y = this.preset.modelYawOffset;
      }
      wrapper.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(wrapper);
      const size = new THREE.Vector3();
      box.getSize(size);

      const maxDim = Math.max(size.x, size.y, size.z, 0.001);
      const targetHeight = 1.08;
      const scale = targetHeight / maxDim;
      wrapper.scale.setScalar(scale);
      wrapper.updateMatrixWorld(true);

      // Re-measure scaled bounding box to seat bottom flush on pedestal
      const scaledBox = new THREE.Box3().setFromObject(wrapper);
      const scaledCenter = new THREE.Vector3();
      scaledBox.getCenter(scaledCenter);
      wrapper.position.x -= scaledCenter.x;
      wrapper.position.z -= scaledCenter.z;
      wrapper.position.y -= scaledBox.min.y;

      this.avatarHolder.clear();
      this.avatarHolder.add(wrapper);
      return true;
    } catch {
      return false;
    }
  }

  public setActiveTurn(active: boolean): void {
    this.isActiveTurn = active;
  }

  public setFacingYaw(yaw: number): void {
    this.bodyPivot.rotation.y = yaw;
  }

  public setSlotTarget(position: THREE.Vector3, immediate = false): void {
    this.slotTarget.copy(position);
    if (immediate) {
      this.group.position.copy(position);
    }
  }

  public getWorldPosition(): THREE.Vector3 {
    return this.group.position.clone();
  }

  public isHopping(): boolean {
    return this.currentHop !== null;
  }

  /**
   * Executes a single elastic parabolic hop to targetPos with yaw alignment and landing ripple.
   */
  public hopTo(targetPos: THREE.Vector3, durationSec = 0.36): Promise<void> {
    return new Promise((resolve) => {
      const startPos = this.group.position.clone();
      const endPos = targetPos.clone();
      this.slotTarget.copy(endPos);

      const dx = endPos.x - startPos.x;
      const dz = endPos.z - startPos.z;
      const endYaw = Math.hypot(dx, dz) > 0.02 ? Math.atan2(dx, dz) : this.bodyPivot.rotation.y;

      this.currentHop = {
        startPos,
        endPos,
        startYaw: this.bodyPivot.rotation.y,
        endYaw,
        elapsed: 0,
        duration: Math.max(0.12, durationSec),
        peakHeight: 0.78,
        resolve
      };
    });
  }

  private spawnLandingRipple(): void {
    const mat = new THREE.MeshBasicMaterial({
      color: this.preset.color,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.34, 28), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.015;
    this.group.add(ring);

    this.ripples.push({
      mesh: ring,
      material: mat,
      elapsed: 0,
      duration: 0.42
    });
  }

  public update(deltaTime: number, elapsedTime: number, timeScale = 1): void {
    const dt = deltaTime * timeScale;

    if (this.currentHop) {
      const hop = this.currentHop;
      hop.elapsed += dt;
      const t = Math.min(1, hop.elapsed / hop.duration);

      // Horizontal smooth ease-in-out movement
      const easeX = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      this.group.position.lerpVectors(hop.startPos, hop.endPos, easeX);

      // Parabolic jump arc
      const arc = 4 * hop.peakHeight * t * (1 - t);
      this.bodyPivot.position.y = arc;

      // Smooth yaw alignment toward travel direction
      const yawStep = shortestAngleDelta(hop.startYaw, hop.endYaw);
      this.bodyPivot.rotation.y = hop.startYaw + yawStep * Math.min(1, t * 2.4);

      // Midair vertical stretch + slight playful forward pitch
      const stretch = Math.sin(t * Math.PI);
      const sy = 1 + 0.14 * stretch;
      const sxz = 1 / Math.sqrt(sy);
      this.bodyPivot.scale.set(sxz, sy, sxz);
      this.bodyPivot.rotation.x = Math.sin(t * Math.PI) * 0.14;

      // Ground contact shadow softens as piece leaps up
      const heightRatio = Math.min(1, arc / hop.peakHeight);
      this.shadowDisc.scale.setScalar(1 - heightRatio * 0.35);
      this.shadowMat.opacity = 0.24 * (1 - heightRatio * 0.55);

      if (t >= 1) {
        this.group.position.copy(hop.endPos);
        this.bodyPivot.position.y = 0;
        this.bodyPivot.rotation.x = 0;
        this.bodyPivot.rotation.y = hop.endYaw;
        this.shadowDisc.scale.setScalar(1);
        this.shadowMat.opacity = 0.24;

        this.currentHop = null;
        this.landSquashTime = 0;
        this.spawnLandingRipple();
        hop.resolve();
      }
    } else {
      // Smoothly glide to updated 2x2 anti-overlap slot when tile occupancy changes
      if (this.group.position.distanceToSquared(this.slotTarget) > 0.0001) {
        const glideAlpha = 1 - Math.exp(-deltaTime * 11);
        this.group.position.lerp(this.slotTarget, glideAlpha);
      }

      // Elastic damped landing squash-and-stretch recovery
      if (this.landSquashTime >= 0) {
        this.landSquashTime += dt;
        const duration = 0.32;
        const u = Math.min(1, this.landSquashTime / duration);
        // Damped spring overshoot: compress -> rebound tall -> settle to 1.0
        const damping = Math.exp(-u * 6.5);
        const wave = -Math.cos(u * Math.PI * 2.2) * 0.18 * damping;
        const sy = 1 + wave;
        const sxz = 1 / Math.sqrt(Math.max(0.75, sy));
        this.bodyPivot.scale.set(sxz, sy, sxz);
        this.bodyPivot.position.y = 0;

        if (u >= 1) {
          this.landSquashTime = -1;
          this.bodyPivot.scale.set(1, 1, 1);
        }
      } else {
        // Organic idle breathing + livelier anticipation bounce on active player's turn
        const breathFreq = this.isActiveTurn ? 3.2 : 1.9;
        const breathAmp = this.isActiveTurn ? 0.032 : 0.018;
        const s = Math.sin(elapsedTime * breathFreq + this.idlePhase);
        const sy = 1 + s * breathAmp;
        const sxz = 1 - s * breathAmp * 0.45;
        this.bodyPivot.scale.set(sxz, sy, sxz);
        this.bodyPivot.position.y = this.isActiveTurn ? Math.max(0, s) * 0.045 : 0;
        this.bodyPivot.rotation.z = this.isActiveTurn
          ? Math.sin(elapsedTime * 2.2 + this.idlePhase) * 0.04
          : 0;
      }
    }

    // Active-turn champagne-gold pulsing halo
    const targetHaloOpacity = this.isActiveTurn
      ? 0.52 + Math.sin(elapsedTime * 3.6) * 0.22
      : 0;
    this.activeHaloMat.opacity = THREE.MathUtils.lerp(
      this.activeHaloMat.opacity,
      targetHaloOpacity,
      Math.min(1, deltaTime * 10)
    );
    if (this.activeHaloMat.opacity > 0.01) {
      const haloPulse = 1 + Math.sin(elapsedTime * 3.6) * 0.07;
      this.activeHalo.scale.setScalar(haloPulse);
    }

    // Update expanding landing ripples
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.elapsed += dt;
      const p = Math.min(1, r.elapsed / r.duration);
      const eased = 1 - Math.pow(1 - p, 3);
      r.mesh.scale.setScalar(1 + eased * 1.45);
      r.material.opacity = 0.58 * (1 - p);

      if (p >= 1) {
        this.group.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.material.dispose();
        this.ripples.splice(i, 1);
      }
    }
  }
}
