import * as THREE from 'three';

function createDiceFaceTexture(value: number, maxAnisotropy = 8): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  // Warm carved-ivory porcelain base
  const bg = ctx.createRadialGradient(size * 0.42, size * 0.38, 12, size * 0.5, size * 0.5, size * 0.72);
  bg.addColorStop(0, '#FFFDF9');
  bg.addColorStop(0.75, '#F8F0E3');
  bg.addColorStop(1, '#E8DAC4');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  // Soft beveled rim frame
  ctx.strokeStyle = 'rgba(196, 165, 118, 0.55)';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, size - 20, size - 20);

  // Subtle recessed inner bevel highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 3;
  ctx.strokeRect(18, 18, size - 36, size - 36);

  // Traditional Chinese dice palette: 1 & 4 in cinnabar red, others in warm espresso
  const isRed = value === 1 || value === 4;
  const pipColor = isRed ? '#C8564B' : '#3A2D24';
  const pipRadius = value === 1 ? 38 : 22;

  const q1 = size * 0.28;
  const q2 = size * 0.5;
  const q3 = size * 0.72;

  const layouts: Record<number, Array<[number, number]>> = {
    1: [[q2, q2]],
    2: [
      [q1, q1],
      [q3, q3]
    ],
    3: [
      [q1, q1],
      [q2, q2],
      [q3, q3]
    ],
    4: [
      [q1, q1],
      [q3, q1],
      [q1, q3],
      [q3, q3]
    ],
    5: [
      [q1, q1],
      [q3, q1],
      [q2, q2],
      [q1, q3],
      [q3, q3]
    ],
    6: [
      [q1, q1],
      [q3, q1],
      [q1, q2],
      [q3, q2],
      [q1, q3],
      [q3, q3]
    ]
  };

  for (const [px, py] of layouts[value] ?? []) {
    ctx.beginPath();
    ctx.arc(px + 2, py + 3, pipRadius + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fill();

    const pipGrad = ctx.createRadialGradient(px - pipRadius * 0.25, py - pipRadius * 0.25, 2, px, py, pipRadius);
    pipGrad.addColorStop(0, isRed ? '#DF6E62' : '#524136');
    pipGrad.addColorStop(1, pipColor);
    ctx.beginPath();
    ctx.arc(px, py, pipRadius, 0, Math.PI * 2);
    ctx.fillStyle = pipGrad;
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 16);
  return tex;
}

/**
 * Returns the exact Quaternion bringing face value (1..6) onto +Y (upward).
 * Face order on BoxGeometry: [+X: 3, -X: 4, +Y: 1, -Y: 6, +Z: 2, -Z: 5].
 */
function getFaceUpQuaternion(value: number, yawOffset: number): THREE.Quaternion {
  const faceEulerMap: Record<number, THREE.Euler> = {
    1: new THREE.Euler(0, 0, 0),
    2: new THREE.Euler(-Math.PI / 2, 0, 0),
    3: new THREE.Euler(0, 0, Math.PI / 2),
    4: new THREE.Euler(0, 0, -Math.PI / 2),
    5: new THREE.Euler(Math.PI / 2, 0, 0),
    6: new THREE.Euler(Math.PI, 0, 0)
  };
  const qFace = new THREE.Quaternion().setFromEuler(faceEulerMap[value] ?? faceEulerMap[1]);
  const qYaw = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yawOffset);
  return qYaw.multiply(qFace);
}

interface ActiveRoll {
  elapsed: number;
  throwDuration: number;
  holdDuration: number;
  fadeDuration: number;
  resolved: boolean;
  resolve: () => void;
}

/**
 * Single sculpted carved-ivory 3D die tailored to the 32-tile Chinese Journey board pacing (1..6 steps).
 */
export class DiceController {
  public readonly group = new THREE.Group();
  private readonly mesh: THREE.Mesh;
  private readonly shadow: THREE.Mesh;
  private readonly shadowMat: THREE.MeshBasicMaterial;

  private readonly startPos = new THREE.Vector3();
  private readonly endPos = new THREE.Vector3();
  private readonly startEuler = new THREE.Euler();
  private readonly spinTurns = new THREE.Vector3();
  private readonly finalQuat = new THREE.Quaternion();

  private activeRoll: ActiveRoll | null = null;
  private readonly dieSize = 1.04;
  /** Exact flush rest height atop the glazed celadon sea surface (y = 0.532) */
  private readonly restY = 1.052;
  private readonly shadowY = 0.538;

  constructor(maxAnisotropy = 8) {
    this.group.name = 'DiceController';
    this.group.visible = false;

    // Face order: [+X: 3, -X: 4, +Y: 1, -Y: 6, +Z: 2, -Z: 5]
    const faceOrder = [3, 4, 1, 6, 2, 5];
    const materials = faceOrder.map(
      (v) =>
        new THREE.MeshStandardMaterial({
          map: createDiceFaceTexture(v, maxAnisotropy),
          roughness: 0.3,
          metalness: 0.04
        })
    );

    const dieGeo = new THREE.BoxGeometry(this.dieSize, this.dieSize, this.dieSize);
    this.mesh = new THREE.Mesh(dieGeo, materials);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.group.add(this.mesh);

    this.shadowMat = new THREE.MeshBasicMaterial({
      color: 0x3f3024,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    this.shadow = new THREE.Mesh(new THREE.CircleGeometry(0.74, 28), this.shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = this.shadowY;
    this.group.add(this.shadow);
  }

  /**
   * Launches a single carved-ivory 3D die into the open southern celadon courtyard clearing,
   * bouncing realistically and settling cleanly with the exact rolled value (1..6) face-up.
   */
  public roll(value: number): Promise<void> {
    return new Promise((resolve) => {
      this.startPos.set(-0.6 + (Math.random() - 0.5) * 0.8, 5.6, 5.4);
      this.endPos.set(
        1.5 + (Math.random() - 0.5) * 0.55,
        this.restY,
        3.5 + (Math.random() - 0.5) * 0.45
      );
      this.startEuler.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      this.spinTurns.set(
        (2 + Math.floor(Math.random() * 2)) * Math.PI * 2,
        (1 + Math.floor(Math.random() * 2)) * Math.PI * 2,
        (2 + Math.floor(Math.random() * 2)) * Math.PI * 2
      );
      this.finalQuat.copy(getFaceUpQuaternion(value, (Math.random() - 0.5) * 0.85));

      this.mesh.position.copy(this.startPos);
      this.mesh.scale.setScalar(1);
      this.shadow.position.set(this.startPos.x, this.shadowY, this.startPos.z);
      this.shadow.scale.setScalar(0.5);
      this.shadowMat.opacity = 0.08;

      this.group.visible = true;
      this.activeRoll = {
        elapsed: 0,
        throwDuration: 0.92,
        holdDuration: 0.48,
        fadeDuration: 0.24,
        resolved: false,
        resolve
      };
    });
  }

  private sampleBounceHeight(t: number, startHeight: number): number {
    if (t < 0.54) {
      const u = t / 0.54;
      return startHeight * (1 - u * u);
    }
    if (t < 0.78) {
      const u = (t - 0.54) / 0.24;
      return 1.2 * 4 * u * (1 - u);
    }
    if (t < 0.93) {
      const u = (t - 0.78) / 0.15;
      return 0.35 * 4 * u * (1 - u);
    }
    const u = (t - 0.93) / 0.07;
    return 0.06 * Math.sin(u * Math.PI);
  }

  public update(deltaTime: number, timeScale = 1): void {
    if (!this.activeRoll) return;

    const roll = this.activeRoll;
    roll.elapsed += deltaTime * timeScale;

    if (roll.elapsed <= roll.throwDuration) {
      const t = Math.min(1, roll.elapsed / roll.throwDuration);
      const horizEase = 1 - Math.pow(1 - t, 2.3);

      const x = THREE.MathUtils.lerp(this.startPos.x, this.endPos.x, horizEase);
      const z = THREE.MathUtils.lerp(this.startPos.z, this.endPos.z, horizEase);
      const lift = this.sampleBounceHeight(t, this.startPos.y - this.restY);
      this.mesh.position.set(x, this.restY + lift, z);

      if (t < 0.78) {
        const rotEase = 1 - Math.pow(1 - t / 0.78, 2);
        const tmpEuler = new THREE.Euler(
          this.startEuler.x + this.spinTurns.x * rotEase,
          this.startEuler.y + this.spinTurns.y * rotEase,
          this.startEuler.z + this.spinTurns.z * rotEase
        );
        this.mesh.quaternion.setFromEuler(tmpEuler);
      } else {
        const settleT = (t - 0.78) / 0.22;
        const smoothT = 1 - Math.pow(1 - settleT, 3);
        this.mesh.quaternion.slerp(this.finalQuat, Math.min(1, smoothT * 0.45 + 0.18));
      }

      this.shadow.position.set(x, this.shadowY, z);
      const airRatio = Math.min(1, lift / 4.2);
      this.shadow.scale.setScalar(1.0 - airRatio * 0.45);
      this.shadowMat.opacity = 0.28 * (1 - airRatio * 0.65);
      return;
    }

    if (roll.elapsed <= roll.throwDuration + roll.holdDuration) {
      this.mesh.position.copy(this.endPos);
      this.mesh.quaternion.copy(this.finalQuat);
      this.shadow.scale.setScalar(1);
      this.shadowMat.opacity = 0.28;

      if (!roll.resolved) {
        roll.resolved = true;
        roll.resolve();
      }
      return;
    }

    const fadeT = Math.min(
      1,
      (roll.elapsed - roll.throwDuration - roll.holdDuration) / roll.fadeDuration
    );
    const scale = Math.max(0.001, 1 - fadeT * fadeT);
    this.mesh.scale.setScalar(scale);
    this.shadow.scale.setScalar(scale);
    this.shadowMat.opacity = 0.28 * (1 - fadeT);

    if (fadeT >= 1) {
      this.group.visible = false;
      this.activeRoll = null;
    }
  }
}
