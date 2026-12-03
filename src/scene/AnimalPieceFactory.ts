import * as THREE from 'three';
import type { AnimalKind } from '../game/types';
import { createBrassMaterial } from './ProceduralMaterials';

/**
 * Crafts collector-grade Q-version porcelain & carved-wood animal figurines
 * with Party-Animals style proportions (expressive big head, chubby torso,
 * glossy dark bead eyes with white catchlights, signature scarf, and brass accents).
 */
export function createProceduralAnimalMesh(kind: AnimalKind, scarfColorHex: string): THREE.Group {
  const root = new THREE.Group();
  root.name = `Animal_${kind}`;

  const brassMat = createBrassMaterial();
  const scarfMat = new THREE.MeshStandardMaterial({
    color: scarfColorHex,
    roughness: 0.52,
    metalness: 0.04
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x221b17,
    roughness: 0.12,
    metalness: 0.15
  });
  const catchlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshStandardMaterial({
    color: 0xf2a7a0,
    roughness: 0.65,
    transparent: true,
    opacity: 0.65
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d26,
    roughness: 0.25,
    metalness: 0.08
  });

  const addEyes = (parent: THREE.Group, y: number, z: number, spreadX: number, radius = 0.046) => {
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(radius, 12, 10), eyeMat);
      eye.position.set(side * spreadX, y, z);
      parent.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.34, 8, 8), catchlightMat);
      glint.position.set(side * spreadX + side * 0.012, y + radius * 0.34, z + radius * 0.78);
      parent.add(glint);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.92, 10, 8), blushMat);
      cheek.scale.set(1.25, 0.58, 0.35);
      cheek.position.set(side * (spreadX + 0.065), y - 0.062, z - 0.012);
      parent.add(cheek);
    }
  };

  const addScarfAndBell = (parent: THREE.Group, y: number, radius: number) => {
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.046, 10, 24), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = y;
    scarf.castShadow = true;
    parent.add(scarf);

    // Cute scarf knot tail resting on chest/front
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.085, 6, 8), scarfMat);
    tail.position.set(0.06, y - 0.065, radius + 0.01);
    tail.rotation.z = -0.35;
    tail.rotation.x = 0.2;
    tail.castShadow = true;
    parent.add(tail);

    // Miniature brushed-brass collar bell
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), brassMat);
    bell.position.set(0, y - 0.035, radius + 0.032);
    bell.castShadow = true;
    parent.add(bell);
  };

  if (kind === 'crocodile') {
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xd9ead9, roughness: 0.34, metalness: 0.03 });
    const inkMat = new THREE.MeshStandardMaterial({ color: 0x5c9475, roughness: 0.44, metalness: 0.04 });

    // Chubby pear-shaped torso
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.25, 18, 16), ivoryMat);
    body.scale.set(1.02, 1.06, 0.95);
    body.position.y = 0.25;
    body.castShadow = true;
    body.receiveShadow = true;
    root.add(body);

    // Charcoal shoulder band & rounded paws
    const shoulder = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.052, 10, 20), inkMat);
    shoulder.rotation.x = Math.PI / 2;
    shoulder.position.y = 0.36;
    root.add(shoulder);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.1, 6, 10), inkMat);
      arm.position.set(s * 0.23, 0.28, 0.05);
      arm.rotation.z = s * 0.52;
      arm.rotation.x = -0.25;
      arm.castShadow = true;
      root.add(arm);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), inkMat);
      foot.scale.set(0.95, 0.65, 1.25);
      foot.position.set(s * 0.12, 0.055, 0.07);
      foot.castShadow = true;
      root.add(foot);
    }

    // Little round tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 10), inkMat);
    tail.position.set(0, 0.14, -0.22);
    root.add(tail);

    addScarfAndBell(root, 0.45, 0.185);

    // Expressive oversized Q-version head
    const head = new THREE.Group();
    head.position.y = 0.7;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.295, 22, 18), ivoryMat);
    skull.scale.set(1.06, 0.96, 0.98);
    skull.castShadow = true;
    skull.receiveShadow = true;
    head.add(skull);

    // Iconic round panda ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 12), inkMat);
      ear.scale.set(1, 0.95, 0.65);
      ear.position.set(s * 0.23, 0.23, -0.02);
      ear.castShadow = true;
      head.add(ear);

      // Oval charcoal eye patches angled gently
      const patch = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), inkMat);
      patch.scale.set(1.08, 1.28, 0.42);
      patch.position.set(s * 0.115, 0.015, 0.255);
      patch.rotation.z = s * 0.24;
      head.add(patch);
    }

    addEyes(head, 0.025, 0.278, 0.112, 0.042);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), noseMat);
    nose.scale.set(1.25, 0.85, 0.85);
    nose.position.set(0, -0.055, 0.288);
    head.add(nose);

    root.add(head);
    return root;
  }

  if (kind === 'tiger') {
    const furMat = new THREE.MeshStandardMaterial({ color: 0xe39662, roughness: 0.38, metalness: 0.02 });
    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfbf5ea, roughness: 0.42, metalness: 0.02 });
    const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xf4c4b2, roughness: 0.55 });
    const pawMat = new THREE.MeshStandardMaterial({ color: 0x5c4234, roughness: 0.48 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.235, 18, 16), furMat);
    body.scale.set(0.96, 1.08, 0.94);
    body.position.y = 0.24;
    body.castShadow = true;
    root.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), creamMat);
    belly.scale.set(0.92, 1.0, 0.6);
    belly.position.set(0, 0.23, 0.145);
    root.add(belly);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.1, 6, 10), furMat);
      arm.position.set(s * 0.21, 0.27, 0.05);
      arm.rotation.z = s * 0.48;
      arm.castShadow = true;
      root.add(arm);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), pawMat);
      foot.scale.set(0.9, 0.62, 1.28);
      foot.position.set(s * 0.11, 0.05, 0.06);
      foot.castShadow = true;
      root.add(foot);
    }

    // Fluffy curved fox tail with cream tip
    const tailGroup = new THREE.Group();
    tailGroup.position.set(0, 0.16, -0.2);
    tailGroup.rotation.x = 0.68;
    const tailBase = new THREE.Mesh(new THREE.CapsuleGeometry(0.088, 0.18, 8, 12), furMat);
    tailBase.position.y = 0.1;
    tailBase.castShadow = true;
    tailGroup.add(tailBase);
    const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.16, 12), creamMat);
    tailTip.position.y = 0.26;
    tailTip.castShadow = true;
    tailGroup.add(tailTip);
    root.add(tailGroup);

    addScarfAndBell(root, 0.44, 0.175);

    const head = new THREE.Group();
    head.position.y = 0.68;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.275, 22, 18), furMat);
    skull.scale.set(1.12, 0.94, 0.98);
    skull.castShadow = true;
    head.add(skull);

    // Cream cheek fluff & tapered fox muzzle
    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), creamMat);
    muzzle.scale.set(1.25, 0.72, 1.05);
    muzzle.position.set(0, -0.07, 0.195);
    head.add(muzzle);

    // Large pointed perk fox ears
    for (const s of [-1, 1]) {
      const ear = new THREE.Group();
      ear.position.set(s * 0.18, 0.22, -0.02);
      ear.rotation.z = -s * 0.28;
      ear.rotation.x = 0.1;
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 12), furMat);
      outer.position.y = 0.1;
      outer.castShadow = true;
      ear.add(outer);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.18, 10), earInnerMat);
      inner.position.set(0, 0.08, 0.032);
      ear.add(inner);
      head.add(ear);
    }

    addEyes(head, 0.015, 0.252, 0.115, 0.044);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), noseMat);
    nose.position.set(0, -0.045, 0.338);
    head.add(nose);

    root.add(head);
    return root;
  }

  if (kind === 'bunny') {
    const porcelainMat = new THREE.MeshStandardMaterial({ color: 0xfdfaf4, roughness: 0.3, metalness: 0.03 });
    const innerEarMat = new THREE.MeshStandardMaterial({ color: 0xf4c5c4, roughness: 0.52 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.245, 18, 16), porcelainMat);
    body.scale.set(1.02, 1.06, 0.98);
    body.position.y = 0.245;
    body.castShadow = true;
    root.add(body);

    for (const s of [-1, 1]) {
      const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.09, 6, 10), porcelainMat);
      arm.position.set(s * 0.22, 0.27, 0.06);
      arm.rotation.z = s * 0.5;
      arm.castShadow = true;
      root.add(arm);

      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), porcelainMat);
      foot.scale.set(0.95, 0.62, 1.32);
      foot.position.set(s * 0.115, 0.052, 0.075);
      foot.castShadow = true;
      root.add(foot);
    }

    // Round fluffy cotton-ball rabbit tail
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), porcelainMat);
    tail.position.set(0, 0.16, -0.23);
    tail.castShadow = true;
    root.add(tail);

    addScarfAndBell(root, 0.445, 0.18);

    const head = new THREE.Group();
    head.position.y = 0.685;
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.28, 22, 18), porcelainMat);
    skull.scale.set(1.06, 0.96, 0.98);
    skull.castShadow = true;
    head.add(skull);

    // Tall gently asymmetric jade-rabbit ears (one slightly tilted for personality!)
    const earSpecs: Array<{ side: number; tiltZ: number; tiltX: number }> = [
      { side: -1, tiltZ: 0.18, tiltX: -0.05 },
      { side: 1, tiltZ: -0.26, tiltX: 0.08 }
    ];
    for (const es of earSpecs) {
      const ear = new THREE.Group();
      ear.position.set(es.side * 0.125, 0.24, -0.01);
      ear.rotation.z = es.tiltZ;
      ear.rotation.x = es.tiltX;
      const outer = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.28, 8, 12), porcelainMat);
      outer.scale.set(1, 1, 0.65);
      outer.position.y = 0.16;
      outer.castShadow = true;
      ear.add(outer);

      const inner = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.21, 6, 10), innerEarMat);
      inner.scale.set(1, 1, 0.45);
      inner.position.set(0, 0.15, 0.032);
      ear.add(inner);
      head.add(ear);
    }

    addEyes(head, 0.012, 0.258, 0.118, 0.044);

    // Delicate rose rabbit nose
    const pinkNose = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xe38f94, roughness: 0.35 })
    );
    pinkNose.scale.set(1.2, 0.85, 0.85);
    pinkNose.position.set(0, -0.048, 0.275);
    head.add(pinkNose);

    root.add(head);
    return root;
  }

  // Default: Golden Shiba Inu ('shiba')
  const goldenMat = new THREE.MeshStandardMaterial({ color: 0xe2b475, roughness: 0.38, metalness: 0.02 });
  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfdf8ee, roughness: 0.4, metalness: 0.02 });
  const earInnerMat = new THREE.MeshStandardMaterial({ color: 0xedd1b4, roughness: 0.55 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.248, 18, 16), goldenMat);
  body.scale.set(1.02, 1.05, 0.98);
  body.position.y = 0.245;
  body.castShadow = true;
  root.add(body);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), creamMat);
  chest.scale.set(0.95, 1.0, 0.62);
  chest.position.set(0, 0.23, 0.15);
  root.add(chest);

  for (const s of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.095, 6, 10), goldenMat);
    arm.position.set(s * 0.22, 0.27, 0.06);
    arm.rotation.z = s * 0.48;
    arm.castShadow = true;
    root.add(arm);

    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), creamMat);
    foot.scale.set(0.94, 0.62, 1.25);
    foot.position.set(s * 0.115, 0.052, 0.07);
    foot.castShadow = true;
    root.add(foot);
  }

  // Iconic curled Shiba doughnut tail
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.044, 10, 18, Math.PI * 1.45), goldenMat);
  tail.position.set(0, 0.25, -0.23);
  tail.rotation.y = Math.PI / 2;
  tail.rotation.z = 0.35;
  tail.castShadow = true;
  root.add(tail);

  addScarfAndBell(root, 0.445, 0.182);

  const head = new THREE.Group();
  head.position.y = 0.69;
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.285, 22, 18), goldenMat);
  skull.scale.set(1.08, 0.96, 0.98);
  skull.castShadow = true;
  head.add(skull);

  // Cream Shiba face mask + chubby snout
  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.155, 16, 12), creamMat);
  snout.scale.set(1.24, 0.78, 0.96);
  snout.position.set(0, -0.068, 0.195);
  head.add(snout);

  // Cute signature cream Shiba eyebrow dots
  for (const s of [-1, 1]) {
    const brow = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), creamMat);
    brow.scale.set(1.1, 0.85, 0.5);
    brow.position.set(s * 0.098, 0.105, 0.255);
    head.add(brow);

    // Triangular upright Shiba ears
    const ear = new THREE.Group();
    ear.position.set(s * 0.185, 0.22, -0.01);
    ear.rotation.z = -s * 0.34;
    ear.rotation.x = 0.16;
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.098, 0.21, 12), goldenMat);
    outer.position.y = 0.08;
    outer.castShadow = true;
    ear.add(outer);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.13, 10), earInnerMat);
    inner.position.set(0, 0.07, 0.032);
    ear.add(inner);
    head.add(ear);
  }

  addEyes(head, 0.016, 0.264, 0.114, 0.044);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), noseMat);
  nose.scale.set(1.18, 0.85, 0.85);
  nose.position.set(0, -0.038, 0.335);
  head.add(nose);

  root.add(head);
  return root;
}
