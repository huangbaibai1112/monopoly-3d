import * as THREE from 'three';
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export interface CameraPose {
  position: THREE.Vector3;
  lookAt: THREE.Vector3;
}

/**
 * Choreographs silky, shortest-arc orbital camera transitions around the 3D board:
 * - Turn focus: sweeps around the perimeter to frame the active player and their forward path
 * - Hop tracking: smoothly tracks moving figurines and swings around corners
 * - Overview: pulls back gracefully to showcase the entire collector's tabletop board
 * Automatically yields control when the user drags with OrbitControls.
 */
export class CameraDirector {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;

  private active = false;
  private followMode = false;
  private transitionSpeed = 5.4;

  private readonly targetLookAt = new THREE.Vector3();
  private targetAzimuth = 0;
  private targetRadius = 16;
  private targetHeight = 14;

  constructor(camera: THREE.PerspectiveCamera, controls: OrbitControls) {
    this.camera = camera;
    this.controls = controls;
  }

  public isAnimating(): boolean {
    return this.active;
  }

  /**
   * Cancel active camera transition (e.g. when user starts dragging manually).
   */
  public releaseControl(): void {
    if (!this.followMode) {
      this.active = false;
    }
  }

  /**
   * Smoothly orbit to a target pose along the shortest azimuth arc.
   */
  public transitionTo(pose: CameraPose, speed = 5.2, follow = false): void {
    this.targetLookAt.copy(pose.lookAt);

    const offset = pose.position.clone().sub(pose.lookAt);
    this.targetAzimuth = Math.atan2(offset.x, offset.z);
    this.targetRadius = Math.hypot(offset.x, offset.z);
    this.targetHeight = offset.y;
    this.transitionSpeed = speed;
    this.followMode = follow;
    this.active = true;
  }

  public stopFollow(): void {
    this.followMode = false;
  }

  public update(deltaTime: number): void {
    if (!this.active) return;

    const alpha = 1 - Math.exp(-deltaTime * this.transitionSpeed);

    // 1. Read current orbital offset around current OrbitControls target
    const currOffset = this.camera.position.clone().sub(this.controls.target);
    const currAzimuth = Math.atan2(currOffset.x, currOffset.z);
    const currRadius = Math.hypot(currOffset.x, currOffset.z);
    const currHeight = currOffset.y;

    // 2. Interpolate target lookAt & cylindrical orbit coordinates along shortest angle
    this.controls.target.lerp(this.targetLookAt, alpha);

    const angleDiff = shortestAngleDelta(currAzimuth, this.targetAzimuth);
    const nextAzimuth = currAzimuth + angleDiff * alpha;
    const nextRadius = THREE.MathUtils.lerp(currRadius, this.targetRadius, alpha);
    const nextHeight = THREE.MathUtils.lerp(currHeight, this.targetHeight, alpha);

    // 3. Reconstruct camera world position
    this.camera.position.set(
      this.controls.target.x + Math.sin(nextAzimuth) * nextRadius,
      this.controls.target.y + nextHeight,
      this.controls.target.z + Math.cos(nextAzimuth) * nextRadius
    );

    // 4. Settle cleanly when close (unless in continuous hop-follow mode)
    if (
      !this.followMode &&
      Math.abs(angleDiff) < 0.004 &&
      Math.abs(currRadius - this.targetRadius) < 0.03 &&
      Math.abs(currHeight - this.targetHeight) < 0.03 &&
      this.controls.target.distanceTo(this.targetLookAt) < 0.03
    ) {
      this.controls.target.copy(this.targetLookAt);
      this.camera.position.set(
        this.targetLookAt.x + Math.sin(this.targetAzimuth) * this.targetRadius,
        this.targetLookAt.y + this.targetHeight,
        this.targetLookAt.z + Math.cos(this.targetAzimuth) * this.targetRadius
      );
      this.active = false;
    }
  }
}
