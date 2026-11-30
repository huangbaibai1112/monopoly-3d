import * as THREE from 'three';
import { createCenterPlaqueTexture } from './TileTextureFactory';

interface FloatingCloud {
  group: THREE.Group;
  baseY: number;
  baseX: number;
  speed: number;
  amplitude: number;
  phase: number;
}

export class CenterDiorama {
  public readonly group = new THREE.Group();
  private readonly clouds: FloatingCloud[] = [];

  constructor(maxAnisotropy = 8) {
    this.group.name = 'CenterDiorama';
    this.buildCourtyardBasin();
    this.buildChinaReliefMap();
    this.buildRivers();
    this.buildMountains();
    this.buildPagodaLandmark();
    this.buildGreatWallRidge();
    this.buildFoliage();
    this.buildPlaque(maxAnisotropy);
    this.buildFloatingClouds();
  }

  private buildCourtyardBasin(): void {
    // Soft celadon-aqua sea bed inside the board courtyard, sitting cleanly above the board deck
    const seaGeo = new THREE.BoxGeometry(11.96, 0.14, 11.96);
    const seaMat = new THREE.MeshStandardMaterial({
      color: 0xdceceb,
      roughness: 0.72,
      metalness: 0.02
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.position.y = 0.23;
    seaMesh.receiveShadow = true;
    this.group.add(seaMesh);

    // Subtle concentric coastal ripple ring in warm pale cream-aqua
    const rippleGeo = new THREE.RingGeometry(4.55, 4.74, 64);
    const rippleMat = new THREE.MeshBasicMaterial({
      color: 0xf1f8f7,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    const ripple = new THREE.Mesh(rippleGeo, rippleMat);
    ripple.rotation.x = -Math.PI / 2;
    ripple.position.y = 0.305;
    this.group.add(ripple);
  }

  private buildChinaReliefMap(): void {
    // Stylized, recognizable China silhouette in local 2D (mapped to XZ plane: +X east, -Z north)
    // Note: Shape Y maps to -Z after rotating X by -PI/2
    const outline = new THREE.Shape();
    outline.moveTo(-4.4, 0.8); // Xinjiang west
    outline.bezierCurveTo(-4.6, 1.9, -3.5, 2.8, -2.2, 2.7); // Northern Xinjiang
    outline.bezierCurveTo(-1.3, 2.6, -0.5, 2.1, 0.5, 2.2); // Inner Mongolia arc
    outline.bezierCurveTo(1.5, 2.3, 2.1, 3.6, 3.1, 3.8); // Heilongjiang / Northeast head
    outline.bezierCurveTo(4.1, 3.9, 4.5, 2.9, 3.9, 2.1); // Northeast east tip
    outline.bezierCurveTo(3.4, 1.6, 2.9, 1.4, 2.8, 0.9); // Liaodong / Bohai bay
    outline.bezierCurveTo(3.5, 0.6, 3.7, -0.2, 3.3, -0.9); // Shandong & Jiangsu coast
    outline.bezierCurveTo(3.1, -1.6, 2.4, -2.3, 1.5, -2.7); // Zhejiang / Fujian / Guangdong coast
    outline.bezierCurveTo(0.7, -3.0, -0.2, -2.8, -0.9, -2.5); // Guangxi / Yunnan
    outline.bezierCurveTo(-1.8, -2.2, -2.8, -1.9, -3.7, -1.2); // Tibet south
    outline.bezierCurveTo(-4.4, -0.6, -4.5, 0.1, -4.4, 0.8); // Back to west

    const baseGeo = new THREE.ExtrudeGeometry(outline, {
      depth: 0.24,
      bevelEnabled: true,
      bevelThickness: 0.12,
      bevelSize: 0.14,
      bevelSegments: 4,
      curveSegments: 18
    });
    baseGeo.rotateX(-Math.PI / 2);

    const baseMat = new THREE.MeshStandardMaterial({
      color: 0xd9e6cc, // Soft pastel sage-cream lowland
      roughness: 0.82,
      metalness: 0.02
    });
    const mainland = new THREE.Mesh(baseGeo, baseMat);
    mainland.position.set(0.1, 0.14, -0.25);
    mainland.castShadow = true;
    mainland.receiveShadow = true;
    this.group.add(mainland);

    // Warm cream-ochre central terrace (second step)
    const centralTerrace = new THREE.Shape();
    centralTerrace.moveTo(-3.4, 0.5);
    centralTerrace.bezierCurveTo(-3.2, 1.7, -1.6, 2.0, -0.1, 1.6);
    centralTerrace.bezierCurveTo(1.1, 1.3, 1.8, 0.4, 1.5, -0.6);
    centralTerrace.bezierCurveTo(1.1, -1.6, -0.3, -1.9, -1.6, -1.5);
    centralTerrace.bezierCurveTo(-2.8, -1.1, -3.6, -0.3, -3.4, 0.5);

    const terraceGeo = new THREE.ExtrudeGeometry(centralTerrace, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.1,
      bevelSegments: 3,
      curveSegments: 14
    });
    terraceGeo.rotateX(-Math.PI / 2);

    const terraceMat = new THREE.MeshStandardMaterial({
      color: 0xebd9be, // Warm parchment ochre plateau
      roughness: 0.85,
      metalness: 0.01
    });
    const terraceMesh = new THREE.Mesh(terraceGeo, terraceMat);
    terraceMesh.position.set(-0.05, 0.36, -0.35);
    terraceMesh.castShadow = true;
    terraceMesh.receiveShadow = true;
    this.group.add(terraceMesh);

    // Miniature Taiwan & Hainan islands for charming geographical completeness
    const islandMat = new THREE.MeshStandardMaterial({
      color: 0xcbe0be,
      roughness: 0.8
    });

    const taiwanGeo = new THREE.CapsuleGeometry(0.22, 0.5, 4, 10);
    const taiwan = new THREE.Mesh(taiwanGeo, islandMat);
    taiwan.rotation.set(Math.PI / 2, 0, -0.28);
    taiwan.scale.set(1, 1, 0.55);
    taiwan.position.set(3.45, 0.34, 1.65);
    taiwan.castShadow = true;
    taiwan.receiveShadow = true;
    this.group.add(taiwan);

    const hainanGeo = new THREE.SphereGeometry(0.32, 14, 10);
    const hainan = new THREE.Mesh(hainanGeo, islandMat);
    hainan.scale.set(1.05, 0.48, 0.85);
    hainan.position.set(1.0, 0.33, 3.05);
    hainan.castShadow = true;
    hainan.receiveShadow = true;
    this.group.add(hainan);
  }

  private buildRivers(): void {
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x8cc9cf,
      roughness: 0.35,
      metalness: 0.05
    });

    // Stylized Yangtze River (west plateau -> southeast coast)
    const yangtzeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.35, 0.56, 0.3),
      new THREE.Vector3(-1.1, 0.55, 0.72),
      new THREE.Vector3(0.35, 0.53, 0.55),
      new THREE.Vector3(1.65, 0.49, 0.85),
      new THREE.Vector3(2.95, 0.47, 0.58)
    ]);
    const yangtzeGeo = new THREE.TubeGeometry(yangtzeCurve, 32, 0.095, 8, false);
    const yangtze = new THREE.Mesh(yangtzeGeo, riverMat);
    yangtze.scale.y = 0.4;
    yangtze.position.y = 0.34;
    yangtze.receiveShadow = true;
    this.group.add(yangtze);

    // Stylized Yellow River (north loop -> Bohai bay)
    const yellowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.9, 0.56, -0.45),
      new THREE.Vector3(-0.9, 0.55, -1.25),
      new THREE.Vector3(0.4, 0.54, -1.28),
      new THREE.Vector3(1.15, 0.51, -0.58),
      new THREE.Vector3(2.4, 0.47, -0.78)
    ]);
    const yellowGeo = new THREE.TubeGeometry(yellowCurve, 32, 0.085, 8, false);
    const yellow = new THREE.Mesh(yellowGeo, riverMat);
    yellow.scale.y = 0.4;
    yellow.position.y = 0.34;
    yellow.receiveShadow = true;
    this.group.add(yellow);
  }

  private buildMountains(): void {
    // Western snow-capped peaks (Qinghai-Tibet / Tianshan vibe)
    const peaks: Array<{ x: number; z: number; r: number; h: number; color: number; snow: boolean }> = [
      { x: -2.95, z: -0.25, r: 0.92, h: 1.45, color: 0xb5ccd6, snow: true },
      { x: -2.1, z: -0.95, r: 0.75, h: 1.15, color: 0xc2d4dc, snow: true },
      { x: -2.45, z: 0.68, r: 0.78, h: 1.18, color: 0xb8cfca, snow: true },
      { x: -1.45, z: 0.25, r: 0.58, h: 0.82, color: 0xb9cfb8, snow: false },
      { x: -3.45, z: -1.3, r: 0.72, h: 1.05, color: 0xc4d3db, snow: true },
      // Gentle misty green hills in Southwest & South
      { x: -0.75, z: 1.4, r: 0.62, h: 0.72, color: 0xaec9b3, snow: false },
      { x: 0.55, z: 1.55, r: 0.52, h: 0.58, color: 0xb8d3b8, snow: false },
      // Northeast rolling hills
      { x: 2.75, z: -2.55, r: 0.64, h: 0.78, color: 0xadc9b6, snow: false },
      { x: 3.35, z: -2.05, r: 0.5, h: 0.62, color: 0xb9d1be, snow: false }
    ];

    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf9,
      roughness: 0.68
    });

    for (const p of peaks) {
      const peakGroup = new THREE.Group();
      const baseGeo = new THREE.ConeGeometry(p.r, p.h, 7);
      const baseMat = new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: 0.84,
        flatShading: true
      });
      const cone = new THREE.Mesh(baseGeo, baseMat);
      cone.position.y = p.h / 2;
      cone.rotation.y = p.x * 1.3;
      cone.castShadow = true;
      cone.receiveShadow = true;
      peakGroup.add(cone);

      if (p.snow) {
        const capH = p.h * 0.36;
        const capR = p.r * 0.37;
        const capGeo = new THREE.ConeGeometry(capR, capH, 7);
        const cap = new THREE.Mesh(capGeo, snowMat);
        cap.position.y = p.h - capH / 2 + 0.02;
        cap.rotation.y = p.x * 1.3;
        cap.castShadow = true;
        peakGroup.add(cap);
      }

      peakGroup.position.set(p.x, 0.52, p.z);
      this.group.add(peakGroup);
    }
  }

  private buildPagodaLandmark(): void {
    // Charming tiered Chinese pavilion perched at central-east hill
    const pagoda = new THREE.Group();
    pagoda.position.set(0.35, 0.56, -0.32);

    const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff7ea, roughness: 0.72 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6d6c1, roughness: 0.85 });
    const roofMat = new THREE.MeshStandardMaterial({
      color: 0xdf887a, // Warm coral-terracotta roof
      roughness: 0.62,
      flatShading: true
    });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xebc36e, roughness: 0.4, metalness: 0.25 });

    // Stone pedestal
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.72, 0.16, 8), stoneMat);
    plinth.position.y = 0.08;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    pagoda.add(plinth);

    // Two cozy stories with tiered upturned eaves
    const tiers = [
      { y: 0.16, bodyR: 0.42, bodyH: 0.4, roofR: 0.74, roofH: 0.28 },
      { y: 0.62, bodyR: 0.31, bodyH: 0.34, roofR: 0.58, roofH: 0.25 }
    ];

    for (const t of tiers) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(t.bodyR, t.bodyR * 1.04, t.bodyH, 8), creamMat);
      body.position.y = t.y + t.bodyH / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      pagoda.add(body);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(t.roofR, t.roofH, 8), roofMat);
      roof.position.y = t.y + t.bodyH + t.roofH / 2 - 0.04;
      roof.castShadow = true;
      roof.receiveShadow = true;
      pagoda.add(roof);
    }

    // Golden finial spire
    const spire = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), goldMat);
    spire.position.y = 1.24;
    spire.castShadow = true;
    pagoda.add(spire);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 8), goldMat);
    tip.position.y = 1.38;
    pagoda.add(tip);

    this.group.add(pagoda);
  }

  private buildGreatWallRidge(): void {
    // Stylized sandstone wall segments curving along the northern ridge
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe7d6bf, roughness: 0.82 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xd9c2a4, roughness: 0.78 });

    const points = [
      new THREE.Vector3(-0.3, 0.55, -1.78),
      new THREE.Vector3(0.5, 0.56, -1.92),
      new THREE.Vector3(1.3, 0.55, -1.75),
      new THREE.Vector3(1.95, 0.52, -1.42)
    ];

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b);
      const angle = Math.atan2(b.x - a.x, b.z - a.z);

      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, len), wallMat);
      seg.position.set(mid.x, mid.y + 0.12, mid.z);
      seg.rotation.y = angle;
      seg.castShadow = true;
      seg.receiveShadow = true;
      this.group.add(seg);
    }

    // Two miniature beacon towers along the wall
    for (const pt of [points[0], points[2]]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.28), wallMat);
      tower.position.set(pt.x, pt.y + 0.18, pt.z);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const top = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.07, 0.32), capMat);
      top.position.set(pt.x, pt.y + 0.38, pt.z);
      top.castShadow = true;
      this.group.add(top);
    }
  }

  private buildFoliage(): void {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0xb78f6d, roughness: 0.85 });
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x8dbe9c, roughness: 0.78 });
    const peachMat = new THREE.MeshStandardMaterial({ color: 0xf4b9c2, roughness: 0.72 });

    const trees: Array<{ x: number; z: number; scale: number; blossom?: boolean }> = [
      { x: 1.55, z: -0.35, scale: 1.0, blossom: true },
      { x: 2.05, z: 0.15, scale: 0.85 },
      { x: 1.25, z: 1.35, scale: 0.92, blossom: true },
      { x: 2.35, z: 1.2, scale: 0.88 },
      { x: -0.9, z: -0.8, scale: 0.9 },
      { x: -1.35, z: 1.15, scale: 0.85 },
      { x: 2.25, z: -2.2, scale: 0.95 },
      { x: 3.15, z: -1.35, scale: 0.8, blossom: true }
    ];

    for (const t of trees) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.24, 6), trunkMat);
      trunk.position.y = 0.12;
      trunk.castShadow = true;
      tree.add(trunk);

      const crown = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.22, 1),
        t.blossom ? peachMat : pineMat
      );
      crown.position.y = 0.34;
      crown.scale.set(1, 0.9, 1);
      crown.castShadow = true;
      crown.receiveShadow = true;
      tree.add(crown);

      tree.scale.setScalar(t.scale);
      tree.position.set(t.x, 0.5, t.z);
      this.group.add(tree);
    }
  }

  private buildPlaque(maxAnisotropy: number): void {
    const tex = createCenterPlaqueTexture(maxAnisotropy);
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(-1.35, 0.35, 4.35);

    const frame = new THREE.Mesh(
      new THREE.BoxGeometry(3.65, 0.12, 1.28),
      new THREE.MeshStandardMaterial({ color: 0xe2ceb2, roughness: 0.78 })
    );
    frame.castShadow = true;
    frame.receiveShadow = true;
    plaqueGroup.add(frame);

    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 1.12),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 })
    );
    face.rotation.x = -Math.PI / 2;
    face.position.y = 0.065;
    face.receiveShadow = true;
    plaqueGroup.add(face);

    this.group.add(plaqueGroup);
  }

  private buildFloatingClouds(): void {
    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf9,
      roughness: 0.88,
      metalness: 0
    });

    const configs = [
      { x: -2.8, y: 2.35, z: -0.9, scale: 0.95, speed: 0.45, amp: 0.1, phase: 0 },
      { x: 2.4, y: 2.15, z: -2.4, scale: 0.8, speed: 0.52, amp: 0.08, phase: 2.1 },
      { x: -1.4, y: 2.05, z: 2.0, scale: 0.72, speed: 0.38, amp: 0.09, phase: 4.2 }
    ];

    for (const c of configs) {
      const cloud = new THREE.Group();
      const puffs: Array<[number, number, number, number]> = [
        [0, 0, 0, 0.34],
        [-0.28, -0.05, 0.04, 0.25],
        [0.29, -0.04, -0.02, 0.26],
        [0.06, 0.06, -0.14, 0.22]
      ];
      for (const [px, py, pz, r] of puffs) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.y = 0.76;
        puff.castShadow = true;
        cloud.add(puff);
      }

      cloud.scale.setScalar(c.scale);
      cloud.position.set(c.x, c.y, c.z);
      this.group.add(cloud);

      this.clouds.push({
        group: cloud,
        baseY: c.y,
        baseX: c.x,
        speed: c.speed,
        amplitude: c.amp,
        phase: c.phase
      });
    }
  }

  public update(elapsedTime: number): void {
    for (const cloud of this.clouds) {
      cloud.group.position.y = cloud.baseY + Math.sin(elapsedTime * cloud.speed + cloud.phase) * cloud.amplitude;
      cloud.group.position.x = cloud.baseX + Math.cos(elapsedTime * cloud.speed * 0.55 + cloud.phase) * 0.16;
    }
  }
}
