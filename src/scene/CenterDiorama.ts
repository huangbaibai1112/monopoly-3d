import * as THREE from 'three';
import {
  createBrassMaterial,
  createCeladonSeaTexture,
  createPlasterBumpTexture,
  createWaterRippleBumpTexture
} from './ProceduralMaterials';
import { createCenterPlaqueTexture } from './TileTextureFactory';

interface DriftingMist {
  mesh: THREE.Object3D;
  baseX: number;
  baseY: number;
  speed: number;
  phase: number;
}

export class CenterDiorama {
  public readonly group = new THREE.Group();
  private readonly mists: DriftingMist[] = [];
  private readonly brassMat: THREE.MeshStandardMaterial;
  private readonly plasterBump: THREE.CanvasTexture;

  constructor(maxAnisotropy = 8) {
    this.group.name = 'CenterDiorama';
    this.brassMat = createBrassMaterial();
    this.plasterBump = createPlasterBumpTexture(maxAnisotropy);

    this.buildSeaBasin(maxAnisotropy);
    this.buildSteppedChinaRelief();
    this.buildRivers();
    this.buildMountainRanges();
    this.buildTempleOfHeaven();
    this.buildRegionalLandmarks();
    this.buildGreatWall();
    this.buildScaleModelTrees();
    this.buildPlaque(maxAnisotropy);
    this.buildCarvedCloudRibbons();
  }

  private buildSeaBasin(maxAnisotropy: number): void {
    const seaTex = createCeladonSeaTexture(maxAnisotropy);
    const rippleBump = createWaterRippleBumpTexture(maxAnisotropy);

    // Satin-glazed Song-celadon ceramic basin with fine silk-water ripple texture (zero harsh glare)
    const seaGeo = new THREE.BoxGeometry(11.92, 0.12, 11.92);
    const seaMat = new THREE.MeshStandardMaterial({
      map: seaTex,
      bumpMap: rippleBump,
      bumpScale: 0.014,
      roughness: 0.36,
      metalness: 0.06
    });
    const seaMesh = new THREE.Mesh(seaGeo, seaMat);
    seaMesh.position.y = 0.24;
    seaMesh.receiveShadow = true;
    this.group.add(seaMesh);

    // Slim brushed-brass inlay framing the celadon water basin
    const span = 11.88;
    const thick = 0.06;
    const height = 0.05;
    const y = 0.325;
    const offset = span / 2 - thick / 2;

    const nsGeo = new THREE.BoxGeometry(span, height, thick);
    const ewGeo = new THREE.BoxGeometry(thick, height, span - thick * 2);

    const nBar = new THREE.Mesh(nsGeo, this.brassMat);
    nBar.position.set(0, y, -offset);
    const sBar = nBar.clone();
    sBar.position.set(0, y, offset);

    const wBar = new THREE.Mesh(ewGeo, this.brassMat);
    wBar.position.set(-offset, y, 0);
    const eBar = wBar.clone();
    eBar.position.set(offset, y, 0);

    this.group.add(nBar, sBar, wBar, eBar);
  }

  private createContourLayer(
    shape: THREE.Shape,
    depth: number,
    colorHex: number,
    yPos: number,
    offsetX = 0.1,
    offsetZ = -0.3
  ): THREE.Mesh {
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: 0.032,
      bevelSize: 0.035,
      bevelSegments: 3,
      curveSegments: 24
    });
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      bumpMap: this.plasterBump,
      bumpScale: 0.008,
      roughness: 0.74,
      metalness: 0.02
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(offsetX, yPos, offsetZ);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  private buildSteppedChinaRelief(): void {
    // Tier 1: Full stylized China mainland coastal shelf (warm jade-ivory)
    const tier1 = new THREE.Shape();
    tier1.moveTo(-4.55, 0.75);
    tier1.bezierCurveTo(-4.72, 1.92, -3.55, 2.86, -2.2, 2.74);
    tier1.bezierCurveTo(-1.25, 2.62, -0.45, 2.1, 0.55, 2.24);
    tier1.bezierCurveTo(1.55, 2.38, 2.2, 3.68, 3.22, 3.86);
    tier1.bezierCurveTo(4.18, 3.96, 4.55, 2.92, 3.94, 2.12);
    tier1.bezierCurveTo(3.45, 1.56, 2.94, 1.38, 2.86, 0.88);
    tier1.bezierCurveTo(3.56, 0.55, 3.74, -0.22, 3.34, -0.96);
    tier1.bezierCurveTo(3.14, -1.68, 2.42, -2.38, 1.48, -2.76);
    tier1.bezierCurveTo(0.66, -3.05, -0.25, -2.84, -0.98, -2.54);
    tier1.bezierCurveTo(-1.92, -2.22, -2.92, -1.9, -3.82, -1.2);
    tier1.bezierCurveTo(-4.52, -0.62, -4.64, 0.08, -4.55, 0.75);
    this.group.add(this.createContourLayer(tier1, 0.12, 0xe3ebd8, 0.3));

    // Tier 2: Interior hills & river plains (soft celadon sage)
    const tier2 = new THREE.Shape();
    tier2.moveTo(-4.15, 0.65);
    tier2.bezierCurveTo(-4.2, 1.65, -3.15, 2.45, -1.9, 2.32);
    tier2.bezierCurveTo(-0.9, 2.2, 0.1, 1.85, 1.25, 2.02);
    tier2.bezierCurveTo(2.15, 2.16, 2.75, 3.12, 3.35, 3.02);
    tier2.bezierCurveTo(3.7, 2.92, 3.5, 2.05, 2.7, 1.5);
    tier2.bezierCurveTo(2.25, 1.18, 2.65, 0.25, 2.55, -0.58);
    tier2.bezierCurveTo(2.42, -1.35, 1.62, -2.02, 0.72, -2.22);
    tier2.bezierCurveTo(-0.22, -2.42, -1.35, -2.02, -2.48, -1.58);
    tier2.bezierCurveTo(-3.55, -1.16, -4.25, -0.22, -4.15, 0.65);
    this.group.add(this.createContourLayer(tier2, 0.11, 0xcadcc4, 0.43));

    // Tier 3: Central Loess & Sichuan rim terrace (warm sandstone parchment)
    const tier3 = new THREE.Shape();
    tier3.moveTo(-3.75, 0.52);
    tier3.bezierCurveTo(-3.65, 1.52, -2.4, 2.08, -1.05, 1.88);
    tier3.bezierCurveTo(0.2, 1.7, 1.35, 1.15, 1.48, 0.2);
    tier3.bezierCurveTo(1.6, -0.75, 0.9, -1.55, -0.35, -1.68);
    tier3.bezierCurveTo(-1.55, -1.8, -2.8, -1.32, -3.45, -0.62);
    tier3.bezierCurveTo(-3.82, -0.2, -3.86, 0.16, -3.75, 0.52);
    this.group.add(this.createContourLayer(tier3, 0.12, 0xe8d9be, 0.55));

    // Tier 4: Western Qinghai-Tibet Highland shelf (pale misty porcelain slate)
    const tier4 = new THREE.Shape();
    tier4.moveTo(-3.45, 0.35);
    tier4.bezierCurveTo(-3.28, 1.22, -2.25, 1.52, -1.42, 1.16);
    tier4.bezierCurveTo(-0.88, 0.92, -0.78, 0.08, -1.18, -0.58);
    tier4.bezierCurveTo(-1.62, -1.24, -2.62, -1.2, -3.18, -0.65);
    tier4.bezierCurveTo(-3.55, -0.28, -3.55, 0.02, -3.45, 0.35);
    this.group.add(this.createContourLayer(tier4, 0.14, 0xcfdce0, 0.68));

    // Miniature Taiwan & Hainan stepped reliefs
    const islandMat = new THREE.MeshStandardMaterial({
      color: 0xd5e3cb,
      roughness: 0.72
    });

    const taiwanShape = new THREE.Shape();
    taiwanShape.ellipse(0, 0, 0.24, 0.52, 0, Math.PI * 2, false, 0);
    const taiwanGeo = new THREE.ExtrudeGeometry(taiwanShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.028,
      bevelSize: 0.028,
      bevelSegments: 3
    });
    taiwanGeo.rotateX(-Math.PI / 2);
    const taiwan = new THREE.Mesh(taiwanGeo, islandMat);
    taiwan.rotation.y = 0.3;
    taiwan.position.set(3.52, 0.3, 1.68);
    taiwan.castShadow = true;
    taiwan.receiveShadow = true;
    this.group.add(taiwan);

    const hainanShape = new THREE.Shape();
    hainanShape.ellipse(0, 0, 0.32, 0.26, 0, Math.PI * 2, false, 0);
    const hainanGeo = new THREE.ExtrudeGeometry(hainanShape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.025,
      bevelSegments: 3
    });
    hainanGeo.rotateX(-Math.PI / 2);
    const hainan = new THREE.Mesh(hainanGeo, islandMat);
    hainan.position.set(1.05, 0.3, 3.02);
    hainan.castShadow = true;
    hainan.receiveShadow = true;
    this.group.add(hainan);
  }

  private buildRivers(): void {
    const riverMat = new THREE.MeshStandardMaterial({
      color: 0x7cbac3,
      roughness: 0.14,
      metalness: 0.12
    });

    // Yangtze River ribbon inlaid gracefully across tiers
    const yangtzeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-2.15, 0.84, 0.16),
      new THREE.Vector3(-1.12, 0.72, 0.62),
      new THREE.Vector3(0.15, 0.69, 0.62),
      new THREE.Vector3(1.52, 0.58, 0.84),
      new THREE.Vector3(2.96, 0.45, 0.56)
    ]);
    const yangtze = new THREE.Mesh(new THREE.TubeGeometry(yangtzeCurve, 44, 0.08, 10, false), riverMat);
    yangtze.scale.y = 0.38;
    yangtze.position.y = 0.43;
    yangtze.receiveShadow = true;
    this.group.add(yangtze);

    // Yellow River sweeping northern arc
    const yellowCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.82, 0.84, -0.45),
      new THREE.Vector3(-0.88, 0.71, -1.28),
      new THREE.Vector3(0.45, 0.7, -1.32),
      new THREE.Vector3(1.22, 0.58, -0.64),
      new THREE.Vector3(2.42, 0.46, -0.82)
    ]);
    const yellow = new THREE.Mesh(new THREE.TubeGeometry(yellowCurve, 44, 0.072, 10, false), riverMat);
    yellow.scale.y = 0.38;
    yellow.position.y = 0.43;
    yellow.receiveShadow = true;
    this.group.add(yellow);
  }

  /**
   * Sculpted multi-ridge architectural mountain massifs (replaces toy-like single cones).
   */
  private buildMountainRanges(): void {
    const rockBlueMat = new THREE.MeshStandardMaterial({
      color: 0xaec2cc,
      roughness: 0.74,
      flatShading: true
    });
    const rockSageMat = new THREE.MeshStandardMaterial({
      color: 0xb1c7b6,
      roughness: 0.76,
      flatShading: true
    });
    const snowPorcelainMat = new THREE.MeshStandardMaterial({
      color: 0xfbf8f2,
      roughness: 0.48,
      metalness: 0.02,
      flatShading: true
    });

    const buildMassif = (
      cx: number,
      cz: number,
      baseY: number,
      mainH: number,
      mainR: number,
      mat: THREE.MeshStandardMaterial,
      snow: boolean,
      rotY: number
    ) => {
      const massif = new THREE.Group();
      massif.position.set(cx, baseY, cz);
      massif.rotation.y = rotY;

      // Primary faceted ridge spire (blunted flat-top crest for sculpted craft look)
      const mainGeo = new THREE.CylinderGeometry(mainR * 0.06, mainR, mainH, 6);
      const mainMesh = new THREE.Mesh(mainGeo, mat);
      mainMesh.position.y = mainH * 0.5;
      mainMesh.scale.set(1.22, 1, 0.84);
      mainMesh.castShadow = true;
      mainMesh.receiveShadow = true;
      massif.add(mainMesh);

      // Flanking shoulder ridges merged into one natural massif silhouette
      const shoulders: Array<[number, number, number, number, number]> = [
        [-mainR * 0.48, mainR * 0.16, mainR * 0.62, mainH * 0.66, 0.6],
        [mainR * 0.46, -mainR * 0.18, mainR * 0.58, mainH * 0.58, -0.5],
        [mainR * 0.08, mainR * 0.42, mainR * 0.5, mainH * 0.48, 1.1]
      ];
      for (const [sx, sz, sr, sh, sRot] of shoulders) {
        const sGeo = new THREE.CylinderGeometry(sr * 0.08, sr, sh, 5);
        const sMesh = new THREE.Mesh(sGeo, mat);
        sMesh.position.set(sx, sh * 0.5, sz);
        sMesh.rotation.y = sRot;
        sMesh.scale.set(1.15, 1, 0.85);
        sMesh.castShadow = true;
        sMesh.receiveShadow = true;
        massif.add(sMesh);
      }

      if (snow) {
        const capH = mainH * 0.34;
        const capR = mainR * 0.38;
        const capGeo = new THREE.CylinderGeometry(capR * 0.14, capR, capH, 6);
        const cap = new THREE.Mesh(capGeo, snowPorcelainMat);
        cap.position.y = mainH - capH * 0.48;
        cap.scale.set(1.22, 1, 0.84);
        cap.castShadow = true;
        massif.add(cap);
      }

      this.group.add(massif);
    };

    // Himalayan & Kunlun snow massifs on Tier 4 western plateau
    buildMassif(-2.75, -0.15, 0.82, 1.18, 0.72, rockBlueMat, true, 0.35);
    buildMassif(-2.05, -0.85, 0.82, 0.94, 0.62, rockBlueMat, true, 1.2);
    buildMassif(-2.22, 0.58, 0.82, 0.88, 0.58, rockBlueMat, true, -0.5);
    buildMassif(-3.28, -1.05, 0.7, 0.82, 0.56, rockBlueMat, true, 0.8);

    // Lower misty karst / Yunnan & Changbai ranges in soft celadon stone
    buildMassif(-0.72, 1.48, 0.55, 0.54, 0.48, rockSageMat, false, 0.2);
    buildMassif(2.92, -2.52, 0.54, 0.62, 0.52, rockSageMat, false, -0.4);
  }

  /**
   * Museum-grade miniature Hall of Prayer (天坛祈年殿) on a 3-tier white-marble circular altar.
   */
  private buildTempleOfHeaven(): void {
    const temple = new THREE.Group();
    temple.position.set(0.32, 0.67, -0.22);

    const marbleMat = new THREE.MeshStandardMaterial({
      color: 0xf7f2e7,
      roughness: 0.52,
      metalness: 0.04
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xc96c60, // Refined warm cinnabar-rose lacquer
      roughness: 0.55,
      metalness: 0.05
    });
    const glazedRoofMat = new THREE.MeshStandardMaterial({
      color: 0x5c859e, // Subtle imperial porcelain-celadon blue glaze
      roughness: 0.2,
      metalness: 0.16,
      flatShading: true
    });

    // Triple-tiered white marble circular altar with delicate brass trim rings
    const altarTiers = [
      { r: 0.88, h: 0.09, y: 0.045 },
      { r: 0.73, h: 0.09, y: 0.135 },
      { r: 0.58, h: 0.09, y: 0.225 }
    ];
    for (const a of altarTiers) {
      const disk = new THREE.Mesh(new THREE.CylinderGeometry(a.r, a.r * 1.03, a.h, 24), marbleMat);
      disk.position.y = a.y;
      disk.castShadow = true;
      disk.receiveShadow = true;
      temple.add(disk);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(a.r - 0.015, 0.012, 8, 32), this.brassMat);
      trim.rotation.x = Math.PI / 2;
      trim.position.y = a.y + a.h / 2;
      temple.add(trim);
    }

    // Main circular hall drum + 12 delicate perimeter columns
    const baseY = 0.27;
    const hallWall = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.42, 0.34, 24), wallMat);
    hallWall.position.y = baseY + 0.17;
    hallWall.castShadow = true;
    hallWall.receiveShadow = true;
    temple.add(hallWall);

    const colGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.33, 8);
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI * 2) / 12;
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.position.set(Math.cos(angle) * 0.45, baseY + 0.165, Math.sin(angle) * 0.45);
      col.castShadow = true;
      temple.add(col);
    }

    // Triple-eave glazed conical roofs separated by ivory clerestory rings
    const eaves = [
      { y: baseY + 0.34, rTop: 0.34, rBot: 0.62, h: 0.16 },
      { y: baseY + 0.56, rTop: 0.24, rBot: 0.5, h: 0.16 },
      { y: baseY + 0.78, rTop: 0.04, rBot: 0.38, h: 0.24 }
    ];

    // Clerestory drums between roof tiers
    const drum1 = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.33, 0.1, 20), marbleMat);
    drum1.position.y = baseY + 0.51;
    temple.add(drum1);

    const drum2 = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.24, 0.1, 20), marbleMat);
    drum2.position.y = baseY + 0.73;
    temple.add(drum2);

    for (const e of eaves) {
      const roof = new THREE.Mesh(new THREE.CylinderGeometry(e.rTop, e.rBot, e.h, 18), glazedRoofMat);
      roof.position.y = e.y + e.h * 0.5;
      roof.castShadow = true;
      roof.receiveShadow = true;
      temple.add(roof);

      const eaveGold = new THREE.Mesh(new THREE.TorusGeometry(e.rBot, 0.01, 8, 28), this.brassMat);
      eaveGold.rotation.x = Math.PI / 2;
      eaveGold.position.y = e.y + 0.01;
      temple.add(eaveGold);
    }

    // Brushed satin-brass imperial rooftop finial
    const finialBase = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 12), this.brassMat);
    finialBase.position.y = baseY + 1.04;
    finialBase.castShadow = true;
    temple.add(finialBase);

    const finialSpire = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 12), this.brassMat);
    finialSpire.position.y = baseY + 1.15;
    temple.add(finialSpire);

    // Miniature south marble ceremonial approach steps on the circular altar
    const stair1 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.36), marbleMat);
    stair1.position.set(0, 0.05, 0.82);
    stair1.castShadow = true;
    const stair2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.16, 0.24), marbleMat);
    stair2.position.set(0, 0.1, 0.72);
    stair2.castShadow = true;
    temple.add(stair1, stair2);

    this.group.add(temple);
  }

  /**
   * Regional architectural micro-landmarks so every corner of the China relief rewards close inspection:
   * Potala-style highland palace (West), Jiangnan arched bridge + Oriental Pearl spire (East),
   * Guilin karst cluster (Southwest), and brushed-brass geographic studs.
   */
  private buildRegionalLandmarks(): void {
    const ivoryMat = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, roughness: 0.56 });
    const cinnabarMat = new THREE.MeshStandardMaterial({ color: 0xbf6358, roughness: 0.54 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xe6dac7, roughness: 0.68 });
    const karstMat = new THREE.MeshStandardMaterial({ color: 0x9ebaa6, roughness: 0.72 });

    // 1. Potala-style terraced highland palace on the Tibetan plateau slope
    const potala = new THREE.Group();
    potala.position.set(-1.55, 0.82, 0.28);
    potala.rotation.y = 0.22;

    const whiteBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.24, 0.34), ivoryMat);
    whiteBase.position.y = 0.12;
    whiteBase.castShadow = true;
    whiteBase.receiveShadow = true;
    potala.add(whiteBase);

    const whiteMid = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.26), ivoryMat);
    whiteMid.position.set(0.02, 0.31, -0.02);
    whiteMid.castShadow = true;
    potala.add(whiteMid);

    const redPalace = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.22, 0.2), cinnabarMat);
    redPalace.position.set(0, 0.48, -0.02);
    redPalace.castShadow = true;
    potala.add(redPalace);

    const goldRoof = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.04, 0.23), this.brassMat);
    goldRoof.position.set(0, 0.6, -0.02);
    potala.add(goldRoof);

    this.group.add(potala);

    // 2. Sleek Oriental Pearl-inspired porcelain & brass coastal spire (Shanghai / East Coast)
    const pearl = new THREE.Group();
    pearl.position.set(2.74, 0.44, 0.22);

    const pearlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.08, 12), stoneMat);
    pearlBase.position.y = 0.04;
    pearlBase.castShadow = true;
    pearl.add(pearlBase);

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.042, 0.82, 10), ivoryMat);
    shaft.position.y = 0.45;
    shaft.castShadow = true;
    pearl.add(shaft);

    const lowerSphere = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), ivoryMat);
    lowerSphere.position.y = 0.3;
    lowerSphere.castShadow = true;
    pearl.add(lowerSphere);

    const lowerBand = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.012, 8, 20), this.brassMat);
    lowerBand.rotation.x = Math.PI / 2;
    lowerBand.position.y = 0.3;
    pearl.add(lowerBand);

    const upperSphere = new THREE.Mesh(new THREE.SphereGeometry(0.072, 14, 12), ivoryMat);
    upperSphere.position.y = 0.64;
    upperSphere.castShadow = true;
    pearl.add(upperSphere);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.28, 8), this.brassMat);
    antenna.position.y = 0.88;
    pearl.add(antenna);

    this.group.add(pearl);

    // 3. Delicate Jiangnan arched stone bridge spanning the lower Yangtze ribbon
    const bridge = new THREE.Group();
    bridge.position.set(1.92, 0.56, 0.78);
    bridge.rotation.y = 0.32;
    const arch = new THREE.Mesh(
      new THREE.TorusGeometry(0.18, 0.036, 8, 18, Math.PI),
      stoneMat
    );
    arch.scale.set(1.1, 0.65, 1.4);
    arch.castShadow = true;
    bridge.add(arch);
    this.group.add(bridge);

    // 4. Guilin Karst rounded limestone peaks in Southwest lowland
    const karstGroup = new THREE.Group();
    const karsts: Array<[number, number, number, number]> = [
      [0.35, 1.56, 0.16, 0.48],
      [0.62, 1.72, 0.13, 0.38],
      [0.14, 1.82, 0.14, 0.36],
      [0.86, 1.48, 0.12, 0.32]
    ];
    for (const [kx, kz, kr, kh] of karsts) {
      const mound = new THREE.Mesh(new THREE.CapsuleGeometry(kr, kh * 0.55, 6, 10), karstMat);
      mound.position.set(kx, 0.54 + kh * 0.28, kz);
      mound.castShadow = true;
      mound.receiveShadow = true;
      karstGroup.add(mound);
    }
    this.group.add(karstGroup);

    // 5. Minimal brushed-brass geographic survey studs marking iconic hub regions
    const studGeo = new THREE.CylinderGeometry(0.055, 0.065, 0.05, 14);
    const studs: Array<[number, number, number]> = [
      [1.38, 0.58, -1.1], // Beijing / Bohai
      [2.12, 0.57, 1.52], // Southeast coast
      [0.85, 0.56, 2.02], // Greater Bay / Guangzhou
      [-0.42, 0.69, 0.32], // Chengdu / Sichuan basin
      [2.65, 0.56, -2.18] // Harbin / Northeast
    ];
    for (const [sx, sy, sz] of studs) {
      const stud = new THREE.Mesh(studGeo, this.brassMat);
      stud.position.set(sx, sy, sz);
      stud.castShadow = true;
      this.group.add(stud);
    }
  }

  private buildGreatWall(): void {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xdfd0ba, roughness: 0.78 });
    const parapetMat = new THREE.MeshStandardMaterial({ color: 0xcab699, roughness: 0.74 });

    const points = [
      new THREE.Vector3(-0.35, 0.67, -1.78),
      new THREE.Vector3(0.45, 0.67, -1.94),
      new THREE.Vector3(1.24, 0.65, -1.76),
      new THREE.Vector3(1.92, 0.57, -1.38)
    ];

    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b);
      const angle = Math.atan2(b.x - a.x, b.z - a.z);

      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, len), stoneMat);
      seg.position.set(mid.x, mid.y + 0.09, mid.z);
      seg.rotation.y = angle;
      seg.castShadow = true;
      seg.receiveShadow = true;
      this.group.add(seg);
    }

    // Crisp square watchtowers with brass roof accents
    for (const pt of [points[0], points[2]]) {
      const tower = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.22), stoneMat);
      tower.position.set(pt.x, pt.y + 0.14, pt.z);
      tower.castShadow = true;
      tower.receiveShadow = true;
      this.group.add(tower);

      const crown = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.05, 0.25), parapetMat);
      crown.position.set(pt.x, pt.y + 0.29, pt.z);
      crown.castShadow = true;
      this.group.add(crown);
    }
  }

  /**
   * Fine architectural scale-model cypress trees (proportionate and refined, not cartoon lollipops).
   */
  private buildScaleModelTrees(): void {
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x9b7a5a, roughness: 0.85 });
    const cypressMat = new THREE.MeshStandardMaterial({
      color: 0x7da68b,
      roughness: 0.72,
      flatShading: true
    });
    const cypressLightMat = new THREE.MeshStandardMaterial({
      color: 0x92b89d,
      roughness: 0.72,
      flatShading: true
    });

    const placements: Array<{ x: number; y: number; z: number; s: number; light?: boolean }> = [
      { x: 1.56, y: 0.56, z: -0.32, s: 0.92 },
      { x: 1.88, y: 0.55, z: 0.12, s: 0.76, light: true },
      { x: 1.18, y: 0.56, z: 1.32, s: 0.82 },
      { x: 2.15, y: 0.48, z: 1.18, s: 0.78, light: true },
      { x: -0.82, y: 0.67, z: -0.78, s: 0.84 },
      { x: -1.16, y: 0.66, z: 0.96, s: 0.74, light: true },
      { x: 2.24, y: 0.54, z: -2.14, s: 0.86 },
      { x: 2.66, y: 0.54, z: -1.68, s: 0.72, light: true }
    ];

    for (const t of placements) {
      const tree = new THREE.Group();
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.14, 6), trunkMat);
      trunk.position.y = 0.07;
      tree.add(trunk);

      const mat = t.light ? cypressLightMat : cypressMat;
      const tier1 = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.22, 7), mat);
      tier1.position.y = 0.2;
      tier1.castShadow = true;
      tree.add(tier1);

      const tier2 = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.2, 7), mat);
      tier2.position.y = 0.33;
      tier2.castShadow = true;
      tree.add(tier2);

      const tier3 = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.16, 7), mat);
      tier3.position.y = 0.44;
      tier3.castShadow = true;
      tree.add(tier3);

      tree.scale.setScalar(t.s);
      tree.position.set(t.x, t.y, t.z);
      this.group.add(tree);
    }
  }

  private buildPlaque(maxAnisotropy: number): void {
    const tex = createCenterPlaqueTexture(maxAnisotropy);
    const plaqueGroup = new THREE.Group();
    plaqueGroup.position.set(-1.55, 0.34, 4.28);

    // Chamfered brushed-brass outer bezel
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(3.84, 0.09, 1.38), this.brassMat);
    bezel.castShadow = true;
    bezel.receiveShadow = true;
    plaqueGroup.add(bezel);

    // Ivory porcelain tablet face
    const face = new THREE.Mesh(
      new THREE.BoxGeometry(3.66, 0.05, 1.22),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.48,
        metalness: 0.04
      })
    );
    face.position.y = 0.045;
    face.receiveShadow = true;
    plaqueGroup.add(face);

    this.group.add(plaqueGroup);
  }

  /**
   * Sculpted slender translucent porcelain cloud ribbons (祥云薄片), replacing puffy snowman clouds.
   */
  private buildCarvedCloudRibbons(): void {
    const cloudShape = new THREE.Shape();
    cloudShape.moveTo(-0.55, -0.06);
    cloudShape.quadraticCurveTo(-0.62, 0.08, -0.38, 0.1);
    cloudShape.quadraticCurveTo(-0.22, 0.26, 0.04, 0.22);
    cloudShape.quadraticCurveTo(0.24, 0.28, 0.4, 0.12);
    cloudShape.quadraticCurveTo(0.6, 0.1, 0.56, -0.05);
    cloudShape.quadraticCurveTo(0.32, -0.1, 0, -0.08);
    cloudShape.quadraticCurveTo(-0.3, -0.1, -0.55, -0.06);

    const cloudGeo = new THREE.ExtrudeGeometry(cloudShape, {
      depth: 0.055,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 2
    });
    cloudGeo.rotateX(-Math.PI / 2);

    const cloudMat = new THREE.MeshStandardMaterial({
      color: 0xfffdf9,
      roughness: 0.42,
      metalness: 0.02,
      transparent: true,
      opacity: 0.84
    });

    const configs = [
      { x: -2.95, y: 2.24, z: -0.78, scale: 1.05, rotY: 0.25, speed: 0.35, phase: 0 },
      { x: 2.35, y: 1.98, z: -2.45, scale: 0.85, rotY: -0.35, speed: 0.4, phase: 2.4 }
    ];

    for (const c of configs) {
      const mesh = new THREE.Mesh(cloudGeo, cloudMat);
      mesh.position.set(c.x, c.y, c.z);
      mesh.rotation.y = c.rotY;
      mesh.scale.setScalar(c.scale);
      this.group.add(mesh);
      this.mists.push({
        mesh,
        baseX: c.x,
        baseY: c.y,
        speed: c.speed,
        phase: c.phase
      });
    }
  }

  public update(elapsedTime: number): void {
    for (const m of this.mists) {
      m.mesh.position.y = m.baseY + Math.sin(elapsedTime * m.speed + m.phase) * 0.05;
      m.mesh.position.x = m.baseX + Math.cos(elapsedTime * m.speed * 0.5 + m.phase) * 0.12;
    }
  }
}
