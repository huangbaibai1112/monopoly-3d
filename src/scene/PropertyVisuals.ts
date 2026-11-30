import * as THREE from 'three';
import { createBrassMaterial } from './ProceduralMaterials';

interface PopAnimation {
  object: THREE.Object3D;
  elapsed: number;
  duration: number;
}

interface BurstEffect {
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  motes: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3 }>;
  elapsed: number;
  duration: number;
}

/**
 * Manages boutique 3D ownership banners and Level 1-3 Chinese architectural buildings
 * on purchasable board tiles, complete with spring-overshoot pop-up animations and golden bursts.
 */
export class PropertyVisuals {
  private readonly brassMat = createBrassMaterial();
  private readonly holders = new Map<number, THREE.Group>();
  private readonly popAnimations: PopAnimation[] = [];
  private readonly bursts: BurstEffect[] = [];
  private readonly hotelCrowns = new Map<number, THREE.Mesh>();

  /**
   * Registers an anchor group positioned atop a tile's inner color-band edge.
   */
  public registerTileAnchor(tileId: number, anchorGroup: THREE.Group): void {
    this.holders.set(tileId, anchorGroup);
  }

  /**
   * Updates the 3D ownership flag & building tier (0=flag only, 1=cottage, 2=villa, 3=landmark hotel)
   * with a spring-overshoot pop animation and golden burst ring.
   */
  public setPropertyVisual(
    tileId: number,
    ownerColorHex: string | null,
    level: 0 | 1 | 2 | 3,
    animate = true
  ): void {
    const holder = this.holders.get(tileId);
    if (!holder) return;

    this.hotelCrowns.delete(tileId);
    // Clear previous meshes cleanly
    while (holder.children.length > 0) {
      holder.remove(holder.children[0]);
    }

    if (!ownerColorHex) return;

    const structure = new THREE.Group();
    const roofMat = new THREE.MeshStandardMaterial({
      color: ownerColorHex,
      roughness: 0.34,
      metalness: 0.1
    });
    const wallMat = new THREE.MeshStandardMaterial({
      color: 0xfbf6ec,
      roughness: 0.56,
      metalness: 0.02
    });
    const timberMat = new THREE.MeshStandardMaterial({
      color: 0x7b5a3e,
      roughness: 0.72
    });

    // Always include a refined ownership banner flag (shifted neatly to left side when buildings exist)
    const flag = this.buildFlag(roofMat);
    flag.position.set(level === 0 ? 0 : -0.5, 0, 0);
    structure.add(flag);

    if (level === 1) {
      const cottage = this.buildCottage(wallMat, roofMat, timberMat);
      cottage.position.set(0.14, 0, 0);
      structure.add(cottage);
    } else if (level === 2) {
      const villa = this.buildVilla(wallMat, roofMat, timberMat);
      villa.position.set(0.14, 0, 0);
      structure.add(villa);
    } else if (level === 3) {
      const hotel = this.buildLandmarkHotel(wallMat, roofMat, timberMat, tileId);
      hotel.position.set(0.14, 0, 0);
      structure.add(hotel);
    }

    holder.add(structure);

    if (animate) {
      structure.scale.set(0.01, 0.01, 0.01);
      this.popAnimations.push({
        object: structure,
        elapsed: 0,
        duration: 0.48
      });
      this.spawnGoldenBurst(holder, ownerColorHex);
    }
  }

  private buildFlag(pennantMat: THREE.MeshStandardMaterial): THREE.Group {
    const g = new THREE.Group();

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.05, 12), this.brassMat);
    plinth.position.y = 0.025;
    plinth.castShadow = true;
    g.add(plinth);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.56, 10), this.brassMat);
    pole.position.y = 0.3;
    pole.castShadow = true;
    g.add(pole);

    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), this.brassMat);
    finial.position.y = 0.59;
    g.add(finial);

    // Sculpted pennant banner
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.lineTo(0.28, -0.04);
    shape.lineTo(0.22, -0.11);
    shape.lineTo(0.28, -0.18);
    shape.lineTo(0, -0.2);
    shape.closePath();

    const bannerGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.024,
      bevelEnabled: false
    });
    const banner = new THREE.Mesh(bannerGeo, pennantMat);
    banner.position.set(0.01, 0.54, -0.012);
    banner.castShadow = true;
    g.add(banner);

    return g;
  }

  private buildCottage(
    wallMat: THREE.MeshStandardMaterial,
    roofMat: THREE.MeshStandardMaterial,
    timberMat: THREE.MeshStandardMaterial
  ): THREE.Group {
    const g = new THREE.Group();

    const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.32), wallMat);
    base.position.y = 0.025;
    base.castShadow = true;
    g.add(base);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.26), wallMat);
    body.position.y = 0.17;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 0.02), timberMat);
    door.position.set(0, 0.12, 0.13);
    g.add(door);

    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.18, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.37;
    roof.castShadow = true;
    g.add(roof);

    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), this.brassMat);
    ridge.position.y = 0.46;
    g.add(ridge);

    return g;
  }

  private buildVilla(
    wallMat: THREE.MeshStandardMaterial,
    roofMat: THREE.MeshStandardMaterial,
    timberMat: THREE.MeshStandardMaterial
  ): THREE.Group {
    const g = new THREE.Group();

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.06, 0.36), wallMat);
    plinth.position.y = 0.03;
    plinth.castShadow = true;
    g.add(plinth);

    // Lower story
    const lower = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.24, 0.3), wallMat);
    lower.position.y = 0.18;
    lower.castShadow = true;
    g.add(lower);

    // First eave skirt
    const eave1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.38), roofMat);
    eave1.position.y = 0.31;
    eave1.castShadow = true;
    g.add(eave1);

    // Upper pavilion story
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.2, 0.24), wallMat);
    upper.position.y = 0.43;
    upper.castShadow = true;
    g.add(upper);

    // Upper pitched roof
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.18, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 0.61;
    roof.castShadow = true;
    g.add(roof);

    const door = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.02), timberMat);
    door.position.set(0, 0.13, 0.15);
    g.add(door);

    const spire = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), this.brassMat);
    spire.position.y = 0.71;
    g.add(spire);

    return g;
  }

  private buildLandmarkHotel(
    wallMat: THREE.MeshStandardMaterial,
    roofMat: THREE.MeshStandardMaterial,
    timberMat: THREE.MeshStandardMaterial,
    tileId: number
  ): THREE.Group {
    const g = new THREE.Group();

    // Marble terraced base
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.4), wallMat);
    base.position.y = 0.04;
    base.castShadow = true;
    g.add(base);

    const baseTrim = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.02, 0.42), this.brassMat);
    baseTrim.position.y = 0.085;
    g.add(baseTrim);

    // Grand 3-tier Chinese landmark pavilion hotel
    const tiers = [
      { y: 0.09, w: 0.48, d: 0.32, h: 0.24, roofR: 0.42, roofH: 0.12 },
      { y: 0.38, w: 0.38, d: 0.26, h: 0.22, roofR: 0.34, roofH: 0.12 },
      { y: 0.64, w: 0.28, d: 0.2, h: 0.18, roofR: 0.26, roofH: 0.16 }
    ];

    for (const t of tiers) {
      const story = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), wallMat);
      story.position.y = t.y + t.h / 2;
      story.castShadow = true;
      story.receiveShadow = true;
      g.add(story);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(t.roofR, t.roofH, 4), roofMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.y = t.y + t.h + t.roofH * 0.44;
      roof.castShadow = true;
      g.add(roof);
    }

    const portal = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.025), timberMat);
    portal.position.set(0, 0.17, 0.165);
    g.add(portal);

    // Tall brushed-brass hotel crown finial + gently spinning golden emblem
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.16, 10), this.brassMat);
    finial.position.y = 1.04;
    g.add(finial);

    const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), this.brassMat);
    crown.position.y = 1.24;
    crown.scale.set(0.85, 1.15, 0.85);
    g.add(crown);
    this.hotelCrowns.set(tileId, crown);

    return g;
  }

  private spawnGoldenBurst(parent: THREE.Group, colorHex: string): void {
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.28, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    parent.add(ring);

    const motes: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3 }> = [];
    const moteGeo = new THREE.OctahedronGeometry(0.038, 0);
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI * 2) / 6;
      const mote = new THREE.Mesh(moteGeo, this.brassMat);
      mote.position.set(Math.cos(angle) * 0.12, 0.12, Math.sin(angle) * 0.12);
      parent.add(mote);
      motes.push({
        mesh: mote,
        vel: new THREE.Vector3(Math.cos(angle) * 0.9, 1.35 + Math.random() * 0.45, Math.sin(angle) * 0.9)
      });
    }

    this.bursts.push({
      ring,
      ringMat,
      motes,
      elapsed: 0,
      duration: 0.56
    });
  }

  public update(deltaTime: number, timeScale = 1): void {
    const dt = deltaTime * timeScale;

    // Gentle spin and bob for Level 3 Landmark Hotel golden crowns
    for (const [tileId, crown] of this.hotelCrowns.entries()) {
      crown.rotation.y += deltaTime * 1.45;
      crown.position.y = 1.24 + Math.sin(performance.now() * 0.0024 + tileId) * 0.035;
    }

    // Update spring-overshoot pop-up animations
    for (let i = this.popAnimations.length - 1; i >= 0; i--) {
      const anim = this.popAnimations[i];
      anim.elapsed += dt;
      const t = Math.min(1, anim.elapsed / anim.duration);

      // Overshoot easeOutBack spring curve
      const c1 = 2.1;
      const c3 = c1 + 1;
      const scale = 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
      anim.object.scale.set(
        Math.max(0.01, scale),
        Math.max(0.01, scale),
        Math.max(0.01, scale)
      );

      if (t >= 1) {
        anim.object.scale.set(1, 1, 1);
        this.popAnimations.splice(i, 1);
      }
    }

    // Update expanding rings & golden sparkle motes
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.elapsed += dt;
      const t = Math.min(1, b.elapsed / b.duration);
      const eased = 1 - Math.pow(1 - t, 3);

      b.ring.scale.setScalar(1 + eased * 2.2);
      b.ringMat.opacity = 0.72 * (1 - t);

      for (const m of b.motes) {
        m.mesh.position.addScaledVector(m.vel, dt);
        m.vel.y -= 2.8 * dt;
        m.mesh.scale.setScalar(Math.max(0.01, 1 - t));
        m.mesh.rotation.y += dt * 6;
      }

      if (t >= 1) {
        b.ring.parent?.remove(b.ring);
        b.ring.geometry.dispose();
        b.ringMat.dispose();
        for (const m of b.motes) {
          m.mesh.parent?.remove(m.mesh);
          m.mesh.geometry.dispose();
        }
        this.bursts.splice(i, 1);
      }
    }
  }
}
