import * as THREE from 'three';

/**
 * River manages the regional water geography of Hodal, Haryana:
 * 1. Eastern Yamuna river channel, wet shoreline, and boat dock
 * 2. Southeastern Agra Canal & regional agricultural drainage corridor
 * 3. Concrete roadway bridges with guardrails where Hasanpur road & village roads cross the canal
 * 4. Animated specular water waves reflecting the daylight and sunset
 */
export class River {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.time = 0;

    this.initWaterMaterial();
    this.initEasternRiver();
    this.initAgraCanalCorridor();
    this.initCanalBridges();
    this.initBoatDock();

    this.scene.add(this.group);
  }

  initWaterMaterial() {
    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7, // Flowing canal blue
      roughness: 0.12,
      metalness: 0.58,
      transparent: true,
      opacity: 0.88
    });

    this.concreteMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.78
    });

    this.railingMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      metalness: 0.8,
      roughness: 0.3
    });
  }

  /**
   * 1. Eastern Yamuna Channel:
   * 90m wide river channel along X = 195 with shoreline
   */
  initEasternRiver() {
    this.waterGeo = new THREE.PlaneGeometry(90, 800, 36, 64);
    this.waterGeo.rotateX(-Math.PI / 2);

    this.initialY = new Float32Array(this.waterGeo.attributes.position.count);
    const pos = this.waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      this.initialY[i] = pos.getY(i);
    }

    this.waterMesh = new THREE.Mesh(this.waterGeo, this.waterMat);
    this.waterMesh.position.set(195, -2.4, 0);
    this.waterMesh.receiveShadow = true;
    this.group.add(this.waterMesh);

    // Riverbank dry golden sand slope
    const sandGeo = new THREE.PlaneGeometry(28, 800);
    sandGeo.rotateX(-Math.PI / 2);
    const sandMat = new THREE.MeshStandardMaterial({ color: 0xd4b886, roughness: 0.92 });
    const sandMesh = new THREE.Mesh(sandGeo, sandMat);
    sandMesh.position.set(148, -1.5, 0);
    sandMesh.receiveShadow = true;
    this.group.add(sandMesh);

    // Wet sand shoreline strip
    const wetSandGeo = new THREE.PlaneGeometry(7.0, 800);
    wetSandGeo.rotateX(-Math.PI / 2);
    const wetSandMat = new THREE.MeshStandardMaterial({ color: 0x8a6237, roughness: 0.35, metalness: 0.25 });
    const wetSand = new THREE.Mesh(wetSandGeo, wetSandMat);
    wetSand.position.set(153, -2.2, 0);
    wetSand.receiveShadow = true;
    this.group.add(wetSand);
  }

  /**
   * 2. Agra Canal & Regional Drainage Corridor:
   * Prominent waterway identified in the reference maps running diagonally through the
   * southeastern agricultural zone between Hodal / Karwan and Hatana.
   * Runs from (X: 380, Z: 1100) to (X: 1080, Z: 180).
   */
  initAgraCanalCorridor() {
    const p1 = new THREE.Vector2(380, 1100);
    const p2 = new THREE.Vector2(1080, 180);
    const length = p1.distanceTo(p2);
    const angle = Math.atan2(p2.x - p1.x, p2.y - p1.y);
    const mid = new THREE.Vector2().addVectors(p1, p2).multiplyScalar(0.5);

    const canalWidth = 18.0;

    // Canal Water Surface
    const canalGeo = new THREE.PlaneGeometry(canalWidth, length);
    canalGeo.rotateX(-Math.PI / 2);

    const canalMesh = new THREE.Mesh(canalGeo, this.waterMat);
    canalMesh.position.set(mid.x, -1.4, mid.y);
    canalMesh.rotation.y = angle;
    canalMesh.receiveShadow = true;
    this.group.add(canalMesh);

    // Concrete Retaining Embankments on Left and Right of Canal
    [-canalWidth / 2 - 0.5, canalWidth / 2 + 0.5].forEach((sideOffset) => {
      const bankGeo = new THREE.BoxGeometry(1.6, 2.2, length);
      const bank = new THREE.Mesh(bankGeo, this.concreteMat);
      bank.position.set(sideOffset, -0.4, 0);
      bank.receiveShadow = true;

      const bankGroup = new THREE.Group();
      bankGroup.position.set(mid.x, 0, mid.y);
      bankGroup.rotation.y = angle;
      bankGroup.add(bank);
      this.group.add(bankGroup);
    });
  }

  /**
   * 3. Concrete Roadway Bridges over the Agra Canal:
   * - Bridge 1: Where Hodal-Hasanpur Road crosses the canal at (X: 920, Z: -110)
   * - Bridge 2: Where Hatana / Karwan rural road crosses at (X: 780, Z: 450)
   */
  initCanalBridges() {
    const bridgeLocations = [
      { x: 920, z: -110, rotY: 0, width: 14, length: 26 },
      { x: 780, z: 450, rotY: Math.PI / 4, width: 10, length: 24 }
    ];

    bridgeLocations.forEach((b) => {
      const group = new THREE.Group();

      // Bridge deck slab
      const deck = new THREE.Mesh(new THREE.BoxGeometry(b.width, 0.8, b.length), this.concreteMat);
      deck.position.set(0, 0.4, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      // Asphalt roadway overlay on bridge
      const roadGeo = new THREE.PlaneGeometry(b.width - 0.4, b.length);
      roadGeo.rotateX(-Math.PI / 2);
      const roadMesh = new THREE.Mesh(
        roadGeo,
        new THREE.MeshStandardMaterial({ color: 0x1f242b, roughness: 0.8 })
      );
      roadMesh.position.set(0, 0.81, 0);
      group.add(roadMesh);

      // Heavy concrete bridge piers underneath
      [-b.width * 0.35, b.width * 0.35].forEach((px) => {
        const pier = new THREE.Mesh(new THREE.BoxGeometry(1.4, 4.0, 3.2), this.concreteMat);
        pier.position.set(px, -1.8, 0);
        pier.castShadow = true;
        group.add(pier);
      });

      // Safety guardrails with yellow hazard stripes along both bridge sides
      [-b.width / 2 + 0.3, b.width / 2 - 0.3].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.35, 1.1, b.length), this.railingMat);
        rail.position.set(rx, 1.35, 0);
        rail.castShadow = true;
        group.add(rail);

        // Yellow reflective posts along rail
        for (let rz = -b.length / 2 + 2; rz <= b.length / 2 - 2; rz += 3.5) {
          const post = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08, 0.08, 1.2, 8),
            new THREE.MeshBasicMaterial({ color: 0xfacc15 })
          );
          post.position.set(rx, 1.35, rz);
          group.add(post);
        }
      });

      group.position.set(b.x, 0, b.z);
      group.rotation.y = b.rotY;
      this.group.add(group);
    });
  }

  /**
   * 4. Authentic River Boat Dock and Nautical Mooring (Preserved)
   */
  initBoatDock() {
    const dockGroup = new THREE.Group();

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x543319, roughness: 0.82 });
    const plankMat = new THREE.MeshStandardMaterial({ color: 0x6e4321, roughness: 0.78 });
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, metalness: 0.85, roughness: 0.25 });

    // Main walkway deck: 6m wide, 32m long extending from bank into river
    const deckGeo = new THREE.BoxGeometry(32, 0.45, 6.0);
    const deckMesh = new THREE.Mesh(deckGeo, woodMat);
    deckMesh.position.set(161, -1.2, 0);
    deckMesh.castShadow = true;
    deckMesh.receiveShadow = true;
    dockGroup.add(deckMesh);

    // Cross planks
    for (let x = 146; x <= 176; x += 1.2) {
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 5.8), plankMat);
      plank.position.set(x, -0.92, 0);
      plank.receiveShadow = true;
      dockGroup.add(plank);
    }

    // Pilings
    const pilingGeo = new THREE.CylinderGeometry(0.32, 0.35, 4.8, 12);
    for (let x = 148; x <= 176; x += 5.5) {
      [-2.6, 2.6].forEach((zOffset) => {
        const piling = new THREE.Mesh(pilingGeo, woodMat);
        piling.position.set(x, -2.6, zOffset);
        piling.castShadow = true;
        dockGroup.add(piling);
      });
    }

    // Steel mooring cleats
    const cleatGeo = new THREE.CylinderGeometry(0.18, 0.24, 0.7, 12);
    [154, 162, 170, 175].forEach((x) => {
      [-2.8, 2.8].forEach((zOffset) => {
        const cleat = new THREE.Mesh(cleatGeo, ironMat);
        cleat.position.set(x, -0.62, zOffset);
        cleat.castShadow = true;
        dockGroup.add(cleat);
      });
    });

    // Lifebuoy ring
    const ringGeo = new THREE.TorusGeometry(0.55, 0.15, 12, 24);
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(176, -0.35, 0);
    ring.rotation.y = Math.PI / 2;
    ring.castShadow = true;
    dockGroup.add(ring);

    this.group.add(dockGroup);
  }

  /**
   * Animate water ripple waves
   */
  update(delta) {
    this.time += delta * 1.8;
    if (!this.waterGeo || !this.initialY) return;

    const pos = this.waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const u = pos.getX(i);
      const v = pos.getZ(i);
      const wave = Math.sin(u * 0.12 + this.time) * Math.cos(v * 0.12 + this.time * 0.8) * 0.14;
      pos.setY(i, this.initialY[i] + wave);
    }
    pos.needsUpdate = true;
  }
}
