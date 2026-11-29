import * as THREE from 'three';

/**
 * Props generates streetlights, electricity poles, brick stacks,
 * plot boundary pegs, and village charpais (traditional woven cots)
 * across the expanded Hodal open world.
 */
export class Props {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.initStreetlights();
    this.initElectricityPoles();
    this.initPlotProps();
    this.initVillageFurniture();
    this.initDestructibleProps();

    this.scene.add(this.group);
  }

  initStreetlights() {
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a }); // Warm light bulb

    // Spaced along NH-19 highway median across 2400m corridor (Z: -1100 to +1100)
    for (let z = -1100; z <= 1100; z += 40) {
      if (Math.abs(z) < 20) continue; // Skip chowk center
      this.createStreetlight(0, z, metalMat, lampMat);
    }
  }

  createStreetlight(x, z, metalMat, lampMat) {
    const group = new THREE.Group();

    // Vertical pole (8.5m)
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 8.5, 12), metalMat);
    pole.position.set(0, 4.25, 0);
    pole.castShadow = true;
    group.add(pole);

    // Double curved arm on top for 4-lane highway
    [-1.6, 1.6].forEach((armX) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 8), metalMat);
      arm.position.set(armX * 0.6, 8.2, 0);
      arm.rotation.z = armX > 0 ? -Math.PI / 4 : Math.PI / 4;
      group.add(arm);

      // Lamp fixture head
      const fixture = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.2, 0.4), metalMat);
      fixture.position.set(armX * 1.5, 8.8, 0);
      fixture.castShadow = true;
      group.add(fixture);

      // Light lens
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.3), lampMat);
      lens.rotateX(Math.PI / 2);
      lens.position.set(armX * 1.5, 8.68, 0);
      group.add(lens);
    });

    group.position.set(x, 0.1, z);
    this.group.add(group);
  }

  /**
   * Concrete Electricity Poles with cross-arms along MDR-131 and MDR-132 rural corridors
   */
  initElectricityPoles() {
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    const wireMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });

    // Along MDR-131 towards Bakasua Patti
    for (let step = 0; step < 16; step++) {
      const t = step / 16;
      const px = -35 * (1 - t) + -750 * t;
      const pz = 15 * (1 - t) + 220 * t;

      const group = new THREE.Group();
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 7.5, 8), poleMat);
      pole.position.set(0, 3.75, 0);
      pole.castShadow = true;
      group.add(pole);

      const crossArm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.12), poleMat);
      crossArm.position.set(0, 6.8, 0);
      group.add(crossArm);

      // Ceramic insulators
      [-1.0, 0, 1.0].forEach((ix) => {
        const ins = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.08, 0.25, 6),
          new THREE.MeshStandardMaterial({ color: 0x854d0e })
        );
        ins.position.set(ix, 7.0, 0);
        group.add(ins);
      });

      group.position.set(px, 0.1, pz);
      this.group.add(group);
    }
  }

  /**
   * Props inside residential layout plots
   */
  initPlotProps() {
    const pegMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const brickMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.95 });

    const plotLocations = [
      { x: -35, z: -70, num: 'PLOT 101' },
      { x: -35, z: -35, num: 'PLOT 102' },
      { x: 35, z: -70, num: 'PLOT 103' },
      { x: 35, z: -35, num: 'PLOT 104' },
      { x: -65, z: -150, num: 'PLOT 201' },
      { x: 110, z: 45, num: 'PLOT 301' }
    ];

    plotLocations.forEach((p, idx) => {
      // 1. Stacked red construction bricks pile
      const pileGroup = new THREE.Group();
      for (let layer = 0; layer < 4; layer++) {
        const layerWidth = 2.4 - layer * 0.4;
        const layerDepth = 3.0 - layer * 0.4;
        const box = new THREE.Mesh(new THREE.BoxGeometry(layerWidth, 0.45, layerDepth), brickMat);
        box.position.set(0, layer * 0.45 + 0.22, 0);
        box.castShadow = true;
        box.receiveShadow = true;
        pileGroup.add(box);
      }
      pileGroup.position.set(p.x - 6, 0.08, p.z - 6);
      this.group.add(pileGroup);

      // 2. Yellow boundary corner peg
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.2, 8), pegMat);
      peg.position.set(p.x + 10, 0.6, p.z + 10);
      peg.castShadow = true;
      this.group.add(peg);

      // 3. Property signboard on first plot
      if (idx === 0) {
        this.createPlotSaleBoard(p.x, p.z + 12);
      }
    });
  }

  createPlotSaleBoard(x, z) {
    const group = new THREE.Group();

    const postMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 3.2), postMat);
    post.position.set(0, 1.6, 0);
    post.castShadow = true;
    group.add(post);

    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, 0, 512, 80);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('PLOTS FOR SALE', 256, 56);

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 80, 512, 176);
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('HODAL RESIDENTIAL SECTOR', 256, 130);
    ctx.font = 'bold 22px sans-serif';
    ctx.fillStyle = '#16a34a';
    ctx.fillText('REGISTRY & MUTATION READY', 256, 175);
    ctx.font = 'bold 20px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('CONTACT: HODAL REAL ESTATE', 256, 215);

    const tex = new THREE.CanvasTexture(canvas);
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 0.1), boardMat);
    board.position.set(0, 2.2, 0);
    board.castShadow = true;
    group.add(board);

    group.position.set(x, 0.08, z);
    this.group.add(group);
  }

  /**
   * Authentic rural village furniture: Charpais (woven cot) outside Dhabas and Chopals
   */
  initVillageFurniture() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.8 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });

    const charpaiLocations = [
      { x: -32, z: -32, rot: 0.2 },
      { x: -35, z: -30, rot: -0.1 },
      { x: -38, z: -32, rot: 0.3 },
      { x: -552, z: 125, rot: 0 },
      { x: -622, z: 235, rot: 0.4 },
      { x: 622, z: -65, rot: -0.2 }
    ];

    charpaiLocations.forEach((loc) => {
      const group = new THREE.Group();

      // 4 wooden turned legs
      [-0.9, 0.9].forEach((lx) => {
        [-0.5, 0.5].forEach((lz) => {
          const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.45, 8), woodMat);
          leg.position.set(lx, 0.225, lz);
          leg.castShadow = true;
          group.add(leg);
        });
      });

      // Wooden outer frame
      const frameMat = woodMat;
      const f1 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), frameMat);
      f1.position.set(0, 0.45, -0.5);
      group.add(f1);

      const f2 = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), frameMat);
      f2.position.set(0, 0.45, 0.5);
      group.add(f2);

      const f3 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.0), frameMat);
      f3.position.set(-0.9, 0.45, 0);
      group.add(f3);

      const f4 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.0), frameMat);
      f4.position.set(0.9, 0.45, 0);
      group.add(f4);

      // Woven jute / nawar cot surface
      const bedGeo = new THREE.PlaneGeometry(1.7, 0.9);
      bedGeo.rotateX(-Math.PI / 2);
      const bed = new THREE.Mesh(bedGeo, ropeMat);
      bed.position.set(0, 0.45, 0);
      group.add(bed);

      group.position.set(loc.x, 0.08, loc.z);
      group.rotation.y = loc.rot;
      this.group.add(group);
    });
  }

  /**
   * Destructible props across Hodal: roadside market stalls, fruit carts, wooden crates, and road barricades
   */
  initDestructibleProps() {
    this.destructibleProps = [];

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.85 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.8 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });

    // 1. Roadside Stalls (Chai / Sabzi / Fruit Thela)
    const stallLocations = [
      { x: -14, z: 22, rot: 0.2 },
      { x: 18, z: 24, rot: -0.3 },
      { x: -28, z: -15, rot: 0.8 },
      { x: 26, z: -18, rot: -0.6 },
      { x: -45, z: 55, rot: 0 },
      { x: 55, z: -45, rot: 1.2 }
    ];

    stallLocations.forEach((loc, idx) => {
      const group = new THREE.Group();

      // Wooden Table counter
      const counter = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.85, 1.2), woodMat);
      counter.position.set(0, 0.425, 0);
      counter.castShadow = true;
      group.add(counter);

      // 4 thin corner poles
      [-1.1, 1.1].forEach((px) => {
        [-0.5, 0.5].forEach((pz) => {
          const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6), woodMat);
          pole.position.set(px, 1.6, pz);
          group.add(pole);
        });
      });

      // Canvas canopy roof
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 1.4), clothMat);
      canopy.position.set(0, 2.4, 0);
      canopy.castShadow = true;
      group.add(canopy);

      group.position.set(loc.x, 0.1, loc.z);
      group.rotation.y = loc.rot;
      this.group.add(group);

      const propObj = {
        id: `stall_${idx}`,
        name: 'Roadside Wooden Stall',
        position: new THREE.Vector3(loc.x, 0.8, loc.z),
        radius: 1.5,
        health: 50,
        maxHealth: 50,
        materialType: 'wood',
        mesh: group,
        isDestroyed: false,
        takeDamage(amount, hitPoint = null, audioManager = null, damageFX = null) {
          if (this.isDestroyed) return;
          this.health -= amount;
          if (hitPoint && damageFX) {
            damageFX.spawnDebris(hitPoint, 6, 0x854d0e);
          }
          if (this.health <= 0) {
            this.isDestroyed = true;
            this.health = 0;
            group.rotation.z = (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 2.3);
            group.position.y = 0.2;
            audioManager?.playPropDestruction();
            if (damageFX) {
              damageFX.spawnDebris(this.position, 14, 0x854d0e);
            }
          }
        }
      };

      this.destructibleProps.push(propObj);
    });

    // 2. Stacked Cargo / Farm Crates
    const crateLocations = [
      { x: -18, z: 28 },
      { x: 22, z: 18 },
      { x: -35, z: 42 },
      { x: 38, z: -32 },
      { x: -85, z: 68 }
    ];

    crateLocations.forEach((loc, idx) => {
      const group = new THREE.Group();

      const box1 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
      box1.position.set(-0.4, 0.45, 0);
      box1.castShadow = true;
      group.add(box1);

      const box2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), crateMat);
      box2.position.set(0.4, 0.45, 0);
      box2.castShadow = true;
      group.add(box2);

      const box3 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.85, 0.85), crateMat);
      box3.position.set(0, 1.3, 0);
      box3.castShadow = true;
      group.add(box3);

      group.position.set(loc.x, 0.1, loc.z);
      this.group.add(group);

      const propObj = {
        id: `crates_${idx}`,
        name: 'Wooden Crates',
        position: new THREE.Vector3(loc.x, 0.7, loc.z),
        radius: 1.2,
        health: 35,
        maxHealth: 35,
        materialType: 'wood',
        mesh: group,
        isDestroyed: false,
        takeDamage(amount, hitPoint = null, audioManager = null, damageFX = null) {
          if (this.isDestroyed) return;
          this.health -= amount;
          if (hitPoint && damageFX) {
            damageFX.spawnDebris(hitPoint, 5, 0xa16207);
          }
          if (this.health <= 0) {
            this.isDestroyed = true;
            this.health = 0;
            group.scale.set(1.2, 0.3, 1.2);
            group.position.y = 0.15;
            audioManager?.playPropDestruction();
            if (damageFX) {
              damageFX.spawnDebris(this.position, 12, 0xa16207);
            }
          }
        }
      };

      this.destructibleProps.push(propObj);
    });
  }

  getDestructibleProps() {
    return this.destructibleProps || [];
  }
}
