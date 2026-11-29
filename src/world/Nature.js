import * as THREE from 'three';

/**
 * Nature manages trees (Banyan with aerial roots, Neem, Peepal, Mango orchards, Kikar),
 * agricultural crops, and rural vegetation. Uses InstancedMesh for high performance on MX330.
 */
export class Nature {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.initTrees();
    this.scene.add(this.group);
  }

  initTrees() {
    // Wood trunk material & foliage materials
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5a3e2b, roughness: 0.88 });
    const neemFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x2e7d32, // Vibrant Neem / Peepal green
      roughness: 0.82,
      flatShading: true
    });
    const goldenFoliageMat = new THREE.MeshStandardMaterial({
      color: 0x65a30d, // Golden-hour illuminated foliage
      roughness: 0.82,
      flatShading: true
    });

    const trunkGeo = new THREE.CylinderGeometry(0.38, 0.72, 4.8, 8);
    trunkGeo.translate(0, 2.4, 0);

    const foliageGeo = new THREE.DodecahedronGeometry(3.0, 1);
    foliageGeo.translate(0, 4.8, 0);

    const treePositions = [];

    // 1. Chowk central Banyan trees with hanging aerial roots
    [-7, 7].forEach((tx) => {
      [-7, 7].forEach((tz) => {
        if (Math.hypot(tx, tz) < 13) {
          treePositions.push({ x: tx, z: tz, scale: 1.5, type: 'banyan' });
        }
      });
    });

    // 2. NH-19 Highway Avenue Trees (Full 2400m corridor from Z: -1150 to +1150)
    for (let z = -1150; z <= 1150; z += 24) {
      if (Math.abs(z) < 28) continue; // Skip chowk
      treePositions.push({ x: -14.5, z: z, scale: 0.95 + Math.random() * 0.35, type: 'avenue' });
      treePositions.push({ x: 14.5, z: z, scale: 0.95 + Math.random() * 0.35, type: 'avenue' });
    }

    // 3. MDR-131 Punhana Highway Trees (SW corridor towards Bakasua / Ravia)
    for (let step = 0; step < 30; step++) {
      const t = step / 30;
      const rx = -20 * (1 - t) + -1150 * t;
      const rz = 0 * (1 - t) + 400 * t;
      treePositions.push({ x: rx - 9, z: rz + 4, scale: 1.1 + Math.random() * 0.3, type: 'avenue' });
      treePositions.push({ x: rx + 4, z: rz - 9, scale: 1.05 + Math.random() * 0.3, type: 'avenue' });
    }

    // 4. MDR-132 Sondhad Highway Trees (NW corridor towards Sondhad)
    for (let step = 0; step < 26; step++) {
      const t = step / 26;
      const rx = -15 * (1 - t) + -950 * t;
      const rz = -45 * (1 - t) + -950 * t;
      treePositions.push({ x: rx - 8, z: rz + 6, scale: 1.0 + Math.random() * 0.3, type: 'avenue' });
      treePositions.push({ x: rx + 6, z: rz - 8, scale: 1.05 + Math.random() * 0.3, type: 'avenue' });
    }

    // 5. Hodal-Hasanpur Road Trees (East corridor towards Khirbi & Baptoili)
    for (let step = 0; step < 30; step++) {
      const t = step / 30;
      const rx = 20 * (1 - t) + 1150 * t;
      const rz = 0 * (1 - t) + -140 * t;
      treePositions.push({ x: rx, z: rz - 8, scale: 1.05 + Math.random() * 0.3, type: 'avenue' });
      treePositions.push({ x: rx, z: rz + 8, scale: 1.0 + Math.random() * 0.3, type: 'avenue' });
    }

    // 6. Rickky Boss Territory Dense Mango Orchard (Mission 2 Arena Perimeter at X: 45, Z: 125)
    for (let angle = 0; angle < Math.PI * 2; angle += Math.PI / 8) {
      const ox = 45 + Math.cos(angle) * 28;
      const oz = 125 + Math.sin(angle) * 28;
      treePositions.push({ x: ox, z: oz, scale: 1.35, type: 'mango' });
    }

    // 7. Village Chopal Ancient Banyan Trees
    const villageCenters = [
      { x: -550, z: 135 }, // Bakasua Patti
      { x: -620, z: 245 }, // Ravia Patti
      { x: -520, z: -475 }, // Sondhad
      { x: 620, z: -55 },  // Khirbi
      { x: 920, z: -95 },  // Baptoili
      { x: 750, z: 345 }   // Hatana
    ];
    villageCenters.forEach((vc) => {
      treePositions.push({ x: vc.x, z: vc.z, scale: 1.8, type: 'banyan' });
    });

    // 8. Agra Canal Riparian Trees
    for (let c = 0; c < 24; c++) {
      const t = c / 24;
      const cx = 380 * (1 - t) + 1080 * t;
      const cz = 1100 * (1 - t) + 180 * t;
      treePositions.push({ x: cx + 14, z: cz, scale: 1.25, type: 'canal' });
    }

    // Batch render via InstancedMesh for optimal 60 FPS performance
    const totalTrees = treePositions.length;
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, totalTrees);
    const foliageInst = new THREE.InstancedMesh(foliageGeo, neemFoliageMat, totalTrees);

    trunkInst.castShadow = true;
    trunkInst.receiveShadow = true;
    foliageInst.castShadow = true;
    foliageInst.receiveShadow = true;

    const dummy = new THREE.Object3D();

    treePositions.forEach((tp, i) => {
      dummy.position.set(tp.x, 0, tp.z);
      dummy.scale.set(tp.scale, tp.scale, tp.scale);
      dummy.rotation.y = Math.random() * Math.PI * 2;
      dummy.updateMatrix();

      trunkInst.setMatrixAt(i, dummy.matrix);
      foliageInst.setMatrixAt(i, dummy.matrix);
    });

    trunkInst.instanceMatrix.needsUpdate = true;
    foliageInst.instanceMatrix.needsUpdate = true;

    this.group.add(trunkInst);
    this.group.add(foliageInst);

    // Banyan aerial roots
    this.initBanyanRoots();
  }

  initBanyanRoots() {
    const rootGeo = new THREE.CylinderGeometry(0.12, 0.16, 5.0, 6);
    rootGeo.translate(0, 2.5, 0);
    const rootMat = new THREE.MeshStandardMaterial({ color: 0x4a3222, roughness: 0.95 });

    const rootPositions = [
      { x: -5.5, z: -5.5 }, { x: -8.5, z: -7.0 }, { x: -6.0, z: -8.5 },
      { x: 5.5, z: -5.5 }, { x: 8.5, z: -7.0 }, { x: 6.0, z: -8.5 },
      { x: -5.5, z: 5.5 }, { x: -8.5, z: 7.0 }, { x: -6.0, z: 8.5 },
      { x: 5.5, z: 5.5 }, { x: 8.5, z: 7.0 }, { x: 6.0, z: 8.5 },
      // Village Chopal Banyan roots
      { x: -552, z: 137 }, { x: -548, z: 133 },
      { x: -622, z: 247 }, { x: -618, z: 243 },
      { x: 622, z: -53 }, { x: 618, z: -57 }
    ];

    const rootInst = new THREE.InstancedMesh(rootGeo, rootMat, rootPositions.length);
    rootInst.castShadow = true;
    rootInst.receiveShadow = true;

    const dummy = new THREE.Object3D();
    rootPositions.forEach((rp, i) => {
      dummy.position.set(rp.x, 0, rp.z);
      dummy.rotation.z = (Math.random() - 0.5) * 0.15;
      dummy.rotation.x = (Math.random() - 0.5) * 0.15;
      dummy.updateMatrix();
      rootInst.setMatrixAt(i, dummy.matrix);
    });

    rootInst.instanceMatrix.needsUpdate = true;
    this.group.add(rootInst);
  }
}
