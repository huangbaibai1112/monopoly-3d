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
  const pipRadius = value === 1 ? 36 : 22;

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
    // Subtle concave pip indentation halo
    ctx.beginPath();
    ctx.arc(px + 2, py + 3, pipRadius + 2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.fill();

    // Main enamel pip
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
 * Returns the exact Euler rotation bringing face value (1..6) onto +Y (upward).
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

interface DieInstance {
  mesh: THREE.Mesh;
  shadow: THREE.Mesh;
  shadowMat: THREE.MeshBasicMaterial;
  startPos: THREE.Vector3;
  endPos: THREE.Vector3;
  startEuler: THREE.Euler;
  spinTurns: THREE.Vector3;
  finalQuat: THREE.Quaternion;
}

interface ActiveRoll {
  elapsed: number;
  throwDuration: number;
  holdDuration: number;
  fadeDuration: number;
  resolved: boolean;
  resolve: () => void;
}

export class DiceController {
  public readonly group = new THREE.Group();
  private readonly dice: DieInstance[] = [];
  private activeRoll: ActiveRoll | null = null;
  private readonly restY = 0.98; // Cleanly atop the celadon courtyard basin surface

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

    const dieGeo = new THREE.BoxGeometry(0.84, 0.84, 0.84);

    for (let i = 0; i < 2; i++) {
      const mesh = new THREE.Mesh(dieGeo, materials);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.group.add(mesh);

      const shadowMat = new THREE.MeshBasicMaterial({
        color: 0x3f3024,
        transparent: true,
        opacity: 0.26,
        depthWrite: false
      });
      const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.58, 24), shadowMat);
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = this.restY - 0.41;
      this.group.add(shadow);

      this.dice.push({
        mesh,
        shadow,
        shadowMat,
        startPos: new THREE.Vector3(),
        endPos: new THREE.Vector3(),
        startEuler: new THREE.Euler(),
        spinTurns: new THREE.Vector3(),
        finalQuat: new THREE.Quaternion()
      });
    }
  }

  /**
   * Launches two 3D ivory dice into the open southern celadon courtyard clearing,
   * bouncing realistically and settling cleanly with [d1, d2] face-up.
   */
  public roll(d1: number, d2: number): Promise<void> {
    return new Promise((resolve) => {
      const values = [d1, d2];
      // Open southern courtyard water clearing (well clear of plaque at x=-1.55 and Temple at z=-0.22)
      const targets = [
        new THREE.Vector3(0.85 + (Math.random() - 0.5) * 0.35, this.restY, 3.65 + (Math.random() - 0.5) * 0.3),
        new THREE.Vector3(2.25 + (Math.random() - 0.5) * 0.35, this.restY, 3.35 + (Math.random() - 0.5) * 0.3)
      ];
      const launches = [
        new THREE.Vector3(-0.9, 5.4, 5.4),
        new THREE.Vector3(3.4, 5.8, 5.1)
      ];

      this.dice.forEach((die, idx) => {
        die.startPos.copy(launches[idx]);
        die.endPos.copy(targets[idx]);
        die.startEuler.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        die.spinTurns.set(
          (2 + Math.floor(Math.random() * 2)) * Math.PI * 2,
          (1 + Math.floor(Math.random() * 2)) * Math.PI * 2,
          (2 + Math.floor(Math.random() * 2)) * Math.PI * 2
        );
        die.finalQuat.copy(getFaceUpQuaternion(values[idx], (Math.random() - 0.5) * 0.9));
        die.mesh.position.copy(die.startPos);
        die.mesh.scale.setScalar(1);
        die.shadow.position.set(die.startPos.x, this.restY - 0.41, die.startPos.z);
        die.shadow.scale.setScalar(0.5);
        die.shadowMat.opacity = 0.08;
      });

      this.group.visible = true;
      this.activeRoll = {
        elapsed: 0,
        throwDuration: 0.96,
        holdDuration: 0.52,
        fadeDuration: 0.24,
        resolved: false,
        resolve
      };
    });
  }

  /**
   * 3-bounce vertical trajectory from launch height down to restY (0 at rest).
   */
  private sampleBounceHeight(t: number, startHeight: number): number {
    if (t < 0.54) {
      // Initial parabolic fall
      const u = t / 0.54;
      return startHeight * (1 - u * u);
    }
    if (t < 0.78) {
      // First crisp bounce
      const u = (t - 0.54) / 0.24;
      return 1.18 * 4 * u * (1 - u);
    }
    if (t < 0.93) {
      // Second smaller bounce
      const u = (t - 0.78) / 0.15;
      return 0.34 * 4 * u * (1 - u);
    }
    // Tiny settling micro-bounce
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

      const qSpin = new THREE.Quaternion();
      const tmpEuler = new THREE.Euler();

      for (const die of this.dice) {
        const x = THREE.MathUtils.lerp(die.startPos.x, die.endPos.x, horizEase);
        const z = THREE.MathUtils.lerp(die.startPos.z, die.endPos.z, horizEase);
        const lift = this.sampleBounceHeight(t, die.startPos.y - this.restY);
        die.mesh.position.set(x, this.restY + lift, z);

        // Tumble rapidly during fall, smoothly converge onto exact face-up quaternion
        if (t < 0.78) {
          const rotEase = 1 - Math.pow(1 - t / 0.78, 2);
          tmpEuler.set(
            die.startEuler.x + die.spinTurns.x * rotEase,
            die.startEuler.y + die.spinTurns.y * rotEase,
            die.startEuler.z + die.spinTurns.z * rotEase
          );
          qSpin.setFromEuler(tmpEuler);
          die.mesh.quaternion.copy(qSpin);
        } else {
          const settleT = (t - 0.78) / 0.22;
          const smoothT = 1 - Math.pow(1 - settleT, 3);
          die.mesh.quaternion.slerp(die.finalQuat, Math.min(1, smoothT * 0.45 + 0.18));
        }

        // Dynamic contact shadow
        die.shadow.position.set(x, this.restY - 0.41, z);
        const airRatio = Math.min(1, lift / 4.2);
        die.shadow.scale.setScalar(1.0 - airRatio * 0.45);
        die.shadowMat.opacity = 0.28 * (1 - airRatio * 0.65);
      }
      return;
    }

    // Hold phase: lock cleanly on exact face-up result
    if (roll.elapsed <= roll.throwDuration + roll.holdDuration) {
      for (const die of this.dice) {
        die.mesh.position.copy(die.endPos);
        die.mesh.quaternion.copy(die.finalQuat);
        die.shadow.scale.setScalar(1);
        die.shadowMat.opacity = 0.28;
      }
      if (!roll.resolved) {
        roll.resolved = true;
        roll.resolve();
      }
      return;
    }

    // Graceful scale-out fade phase as player begins hopping
    const fadeT = Math.min(
      1,
      (roll.elapsed - roll.throwDuration - roll.holdDuration) / roll.fadeDuration
    );
    const scale = Math.max(0.001, 1 - fadeT * fadeT);
    for (const die of this.dice) {
      die.mesh.scale.setScalar(scale);
      die.shadow.scale.setScalar(scale);
      die.shadowMat.opacity = 0.28 * (1 - fadeT);
    }

    if (fadeT >= 1) {
      this.group.visible = false;
      this.activeRoll = null;
    }
  }
}
