import * as THREE from 'three';

/**
 * CasinoZone: "CASA TOPKA" (X: -145, Z: 125)
 * --------------------------------------------
 * A world-class, opulent casino in JAAT-6:
 * - Grand exterior facade with obsidian granite, champagne gold pilasters, and red carpet portico
 * - Towering 3D neon illuminated billboard reading "CASA TOPKA" with flashing gold/cyan lights
 * - Tiered illuminated water fountain and illuminated luxury palm trees
 * - Fully accessible interior featuring:
 *   - 2 Detailed European Roulette tables with mahogany rims & brass turrets
 *   - 2 Semi-circular Blackjack tables with card shoes & chip trays
 *   - 2 Oval Poker tables with velvet rails & chip stacks
 *   - Bank of 6 glowing "HODAL GOLD 777" slot machines
 *   - Elevated VIP Lounge & illuminated Onyx Bar with cocktail glasses & bartender
 * - Glamorous adult female patrons in elegant evening dresses, high-rollers, and formal croupiers
 * - Interactive game triggers for Roulette, Blackjack, Poker, and Slots
 * - Seamless audio zone playing "CASA TOPKA ANTHEM" with smooth fade-in/fade-out
 */
export class CasinoZone {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.centerX = -145;
    this.centerZ = 125;
    this.floorY = 0.1;

    // Spatial bounding box for ambient audio zone & interior presence
    this.bounds = {
      minX: -175,
      maxX: -115,
      minZ: 98,
      maxZ: 155
    };

    this.colliders = [];
    this.tableTriggers = [];
    this.animatedLights = [];
    this.ambientNPCs = [];
    this.isPlayerInside = false;
    this.time = 0;

    // Contact NPC Elena's location (Entrance / VIP Lounge)
    this.elenaLocation = new THREE.Vector3(this.centerX, 0.1, this.centerZ + 16.5);
    this.vipElenaLocation = new THREE.Vector3(this.centerX + 12, 0.1, this.centerZ - 8);

    this.initSharedMaterials();
    this.initExteriorArchitecture();
    this.initEntrancePorticoAndFountain();
    this.initInteriorGamingFloor();
    this.initRouletteTables();
    this.initBlackjackTables();
    this.initPokerTables();
    this.initSlotMachines();
    this.initVIPLoungeAndBar();
    this.initAmbientNPCs();
    this.initInteractionTriggers();

    this.scene.add(this.group);
  }

  initSharedMaterials() {
    this.matObsidian = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.25 });
    this.matGold = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 });
    this.matChampagne = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.3, metalness: 0.6 });
    this.matRedCarpet = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.95 });
    this.matVelvetRope = new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.6 });
    this.matFeltGreen = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.9 });
    this.matFeltEmerald = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.9 });
    this.matFeltNavy = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.9 });
    this.matMahogany = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.4, metalness: 0.1 });
    this.matBrass = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.25, metalness: 0.9 });
    this.matMirrorGlass = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.75 });
    this.matMarbleBlack = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2, metalness: 0.3 });
  }

  initExteriorArchitecture() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // Main casino structure shell: 42m wide x 36m deep x 11m high
    const mainShell = new THREE.Mesh(new THREE.BoxGeometry(42, 10.5, 36), this.matObsidian);
    mainShell.position.set(cx, 5.25, cz);
    mainShell.castShadow = true;
    mainShell.receiveShadow = true;
    this.group.add(mainShell);

    // Building colliders split to leave a 7m-wide walkable front entrance (cx - 3.5 .. cx + 3.5)
    this.colliders.push(
      { minX: cx - 21.5, maxX: cx - 3.5, minZ: cz - 18.5, maxZ: cz + 18.5, height: 11 },
      { minX: cx + 3.5,  maxX: cx + 21.5, minZ: cz - 18.5, maxZ: cz + 18.5, height: 11 },
      { minX: cx - 3.5,  maxX: cx + 3.5,  minZ: cz - 18.5, maxZ: cz + 10.0, height: 11 }
    );

    // Gold Cornice & Crown Parapet along roofline
    const crown = new THREE.Mesh(new THREE.BoxGeometry(43.2, 0.9, 37.2), this.matGold);
    crown.position.set(cx, 10.8, cz);
    crown.castShadow = true;
    this.group.add(crown);

    // Four corner gold obelisk finials
    const corners = [
      [-21, -17.5], [21, -17.5], [-21, 17.5], [21, 17.5]
    ];
    corners.forEach(([ox, oz]) => {
      const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.8, 3.2, 8), this.matGold);
      finial.position.set(cx + ox, 12.4, cz + oz);
      this.group.add(finial);
    });

    // Fluted architectural pilasters along South front facade
    [-18, -12, -6, 6, 12, 18].forEach(ox => {
      const pilaster = new THREE.Mesh(new THREE.BoxGeometry(1.2, 10.0, 0.8), this.matChampagne);
      pilaster.position.set(cx + ox, 5.0, cz + 18.2);
      pilaster.castShadow = true;
      this.group.add(pilaster);
    });

    // Massive illuminated 3D Rooftop Marquee: "CASA TOPKA"
    this.createRooftopMarquee(cx, cz + 18.3);
  }

  createRooftopMarquee(x, z) {
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');

    // Rich dark gradient backing
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, '#090d16');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#090d16');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    // Outer gold marquee frame
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 1004, 236);

    // Inner neon cyan border
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(26, 26, 972, 204);

    // Glowing main title: CASA TOPKA
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 86px Arial, sans-serif';

    // Golden glow shadow
    ctx.shadowColor = '#facc15';
    ctx.shadowBlur = 30;
    ctx.fillStyle = '#fef08a';
    ctx.fillText('CASA TOPKA', 512, 105);

    // Subtitle
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#38bdf8';
    ctx.fillStyle = '#bae6fd';
    ctx.font = '700 32px Arial, sans-serif';
    ctx.fillText('ROYAL CASINO & VIP LOUNGE • HODAL', 512, 175);

    const texture = new THREE.CanvasTexture(canvas);
    const signGeo = new THREE.PlaneGeometry(22, 5.5);
    const signMat = new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide });
    const signMesh = new THREE.Mesh(signGeo, signMat);
    signMesh.position.set(x, 14.0, z);
    this.group.add(signMesh);

    // Marquee backing frame
    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(22.6, 5.9, 0.4), this.matGold);
    frameMesh.position.set(x, 14.0, z - 0.22);
    this.group.add(frameMesh);
  }

  initEntrancePorticoAndFountain() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // Grand entrance portico roof (extended canopy)
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.6, 8), this.matObsidian);
    canopy.position.set(cx, 6.2, cz + 22);
    canopy.castShadow = true;
    this.group.add(canopy);

    const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.4, 8.4), this.matGold);
    canopyTrim.position.set(cx, 6.4, cz + 22);
    this.group.add(canopyTrim);

    // Supporting golden columns
    [-7, 7].forEach(ox => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 6.2, 12), this.matGold);
      col.position.set(cx + ox, 3.1, cz + 25.5);
      col.castShadow = true;
      this.group.add(col);
    });

    // Crimson VIP Red Carpet Runway (South Entrance facing road)
    const redCarpet = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 16.0), this.matRedCarpet);
    redCarpet.rotation.x = -Math.PI / 2;
    redCarpet.position.set(cx, 0.05, cz + 24);
    redCarpet.receiveShadow = true;
    this.group.add(redCarpet);

    // Brass velvet stanchions along the red carpet
    [-3.0, 3.0].forEach(ox => {
      for (let oz = 17; oz <= 31; oz += 3.2) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.2, 8), this.matBrass);
        post.position.set(cx + ox, 0.6, cz + oz);
        post.castShadow = true;
        this.group.add(post);

        const ball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), this.matBrass);
        ball.position.set(cx + ox, 1.25, cz + oz);
        this.group.add(ball);
      }

      // Continuous velvet rope line
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 14.0, 8), this.matVelvetRope);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(cx + ox, 0.92, cz + 24);
      this.group.add(rope);
    });

    // Tiered illuminated luxury water fountain in front forecourt (X: -145, Z: 160)
    const fX = cx;
    const fZ = cz + 36;

    // Fountain basin
    const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.4, 1.0, 24), this.matMarbleBlack);
    basin.position.set(fX, 0.5, fZ);
    basin.castShadow = true;
    this.group.add(basin);

    // Glowing water pool
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.85
    });
    const water = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 0.1, 24), waterMat);
    water.position.set(fX, 0.95, fZ);
    this.group.add(water);

    // Center fountain pedestal & tiered tiers
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.0, 2.8, 16), this.matGold);
    pedestal.position.set(fX, 1.9, fZ);
    this.group.add(pedestal);

    const tier2 = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.4, 16), this.matGold);
    tier2.position.set(fX, 2.5, fZ);
    this.group.add(tier2);

    const waterSpout = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    waterSpout.position.set(fX, 3.4, fZ);
    this.group.add(waterSpout);

    // Palm trees in planters flanking the entrance
    [[-14, 26], [14, 26], [-14, 34], [14, 34]].forEach(([ox, oz]) => {
      this.createPalmTree(cx + ox, cz + oz);
    });
  }

  createPalmTree(x, z) {
    const planter = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 2.2), this.matMarbleBlack);
    planter.position.set(x, 0.45, z);
    planter.castShadow = true;
    this.group.add(planter);

    const planterGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.15, 2.35), this.matGold);
    planterGoldTrim.position.set(x, 0.85, z);
    this.group.add(planterGoldTrim);

    // Trunk
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.35, 4.5, 8), trunkMat);
    trunk.position.set(x, 3.0, z);
    trunk.rotation.z = (Math.random() - 0.5) * 0.12;
    trunk.castShadow = true;
    this.group.add(trunk);

    // Fronds
    const frondMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2.8), frondMat);
      frond.position.set(x + Math.cos(angle) * 0.8, 5.1, z + Math.sin(angle) * 0.8);
      frond.rotation.y = angle;
      frond.rotation.x = Math.PI / 4;
      this.group.add(frond);
    }
  }

  initInteriorGamingFloor() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // Patterned Royal Burgundy Casino Carpet (38m x 32m)
    const carpetCanvas = document.createElement('canvas');
    carpetCanvas.width = 256;
    carpetCanvas.height = 256;
    const ctx = carpetCanvas.getContext('2d');

    ctx.fillStyle = '#4c0519'; // Deep royal burgundy
    ctx.fillRect(0, 0, 256, 256);

    // Gold diamond lattice pattern
    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 3;
    for (let y = 0; y < 256; y += 64) {
      for (let x = 0; x < 256; x += 64) {
        ctx.strokeRect(x + 8, y + 8, 48, 48);
        ctx.fillStyle = '#d97706';
        ctx.fillRect(x + 28, y + 28, 8, 8);
      }
    }

    const carpetTex = new THREE.CanvasTexture(carpetCanvas);
    carpetTex.wrapS = THREE.RepeatWrapping;
    carpetTex.wrapT = THREE.RepeatWrapping;
    carpetTex.repeat.set(6, 5);

    const floorMat = new THREE.MeshStandardMaterial({ map: carpetTex, roughness: 0.8 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(38, 32), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(cx, 0.08, cz);
    floor.receiveShadow = true;
    this.group.add(floor);

    // Warm ambient chandelier lights
    const chandelierGeo = new THREE.CylinderGeometry(1.4, 0.6, 0.8, 12);
    const chandelierMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, roughness: 0.2 });

    [-10, 0, 10].forEach(ox => {
      [-6, 6].forEach(oz => {
        const ch = new THREE.Mesh(chandelierGeo, chandelierMat);
        ch.position.set(cx + ox, 8.5, cz + oz);
        this.group.add(ch);

        const light = new THREE.PointLight(0xffedd5, 1.2, 18);
        light.position.set(cx + ox, 7.8, cz + oz);
        this.group.add(light);
      });
    });
  }

  initRouletteTables() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // 2 European Roulette Tables located on the West side of the gaming floor
    [cz - 6, cz + 6].forEach((tz, idx) => {
      const tx = cx - 11;
      const tableGroup = new THREE.Group();

      // Main mahogany table base (6m long x 2.8m wide)
      const base = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.85, 2.6), this.matMahogany);
      base.position.set(tx, 0.45, tz);
      base.castShadow = true;
      tableGroup.add(base);

      // Green felt betting grid top
      const felt = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.12, 2.3), this.matFeltGreen);
      felt.position.set(tx, 0.92, tz);
      tableGroup.add(felt);

      // Roulette Wheel Turret (Brass and polished wood bowl)
      const wheelBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.95, 0.25, 24), this.matMahogany);
      wheelBowl.position.set(tx + 2.0, 1.05, tz);
      tableGroup.add(wheelBowl);

      const wheelTurret = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.28, 24), this.matBrass);
      wheelTurret.position.set(tx + 2.0, 1.08, tz);
      tableGroup.add(wheelTurret);

      // Central spinning turret cone
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.35, 12), this.matGold);
      cone.position.set(tx + 2.0, 1.35, tz);
      tableGroup.add(cone);

      // Digital winning number display marquee post
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.6, 8), this.matBrass);
      post.position.set(tx + 2.0, 1.8, tz + 1.2);
      tableGroup.add(post);

      const display = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.15), this.matObsidian);
      display.position.set(tx + 2.0, 2.5, tz + 1.2);
      tableGroup.add(display);

      this.group.add(tableGroup);

      // Interactive Trigger Zone for Roulette
      this.tableTriggers.push({
        type: 'ROULETTE',
        label: 'PLAY EUROPEAN ROULETTE',
        pos: new THREE.Vector3(tx, 0.1, tz),
        radius: 3.2
      });
    });
  }

  initBlackjackTables() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // 2 Semi-circular Blackjack Tables in Central-North floor
    [-4, 4].forEach((ox, idx) => {
      const tx = cx + ox;
      const tz = cz - 7;
      const tableGroup = new THREE.Group();

      // Semi-circular felt table
      const felt = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 0.85, 16, 1, false, 0, Math.PI), this.matFeltEmerald);
      felt.rotation.y = Math.PI;
      felt.position.set(tx, 0.45, tz);
      felt.castShadow = true;
      tableGroup.add(felt);

      // Mahogany padded armrest bumper
      const bumper = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.55, 0.18, 16, 1, false, 0, Math.PI), this.matMahogany);
      bumper.rotation.y = Math.PI;
      bumper.position.set(tx, 0.9, tz);
      tableGroup.add(bumper);

      // Dealer card shoe (acrylic black wedge)
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.22, 0.6), this.matObsidian);
      shoe.position.set(tx + 0.8, 1.0, tz - 0.3);
      tableGroup.add(shoe);

      // Dealer chip rack (brass tray)
      const chipRack = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.1, 0.3), this.matBrass);
      chipRack.position.set(tx, 0.95, tz - 0.4);
      tableGroup.add(chipRack);

      this.group.add(tableGroup);

      // Interactive Trigger Zone for Blackjack
      this.tableTriggers.push({
        type: 'BLACKJACK',
        label: 'PLAY BLACKJACK (21)',
        pos: new THREE.Vector3(tx, 0.1, tz + 1.2),
        radius: 2.8
      });
    });
  }

  initPokerTables() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // 2 Oval Poker Tables in Central-South floor
    [-4, 4].forEach((ox, idx) => {
      const tx = cx + ox;
      const tz = cz + 6;
      const tableGroup = new THREE.Group();

      // Oval felt table (scaled cylinder)
      const felt = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.85, 20), this.matFeltNavy);
      felt.scale.set(1.4, 1.0, 0.85);
      felt.position.set(tx, 0.45, tz);
      felt.castShadow = true;
      tableGroup.add(felt);

      // Velvet padded rail
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.15, 20), this.matMahogany);
      rail.scale.set(1.4, 1.0, 0.85);
      rail.position.set(tx, 0.9, tz);
      tableGroup.add(rail);

      // Stacks of poker chips
      [[-0.6, -0.4], [0.6, -0.4], [-0.8, 0.3], [0.8, 0.3]].forEach(([cxo, czo]) => {
        const chip = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 8), this.matGold);
        chip.position.set(tx + cxo, 0.98, tz + czo);
        tableGroup.add(chip);
      });

      this.group.add(tableGroup);

      // Interactive Trigger Zone for Poker
      this.tableTriggers.push({
        type: 'POKER',
        label: 'PLAY TEXAS HOLD\'EM POKER',
        pos: new THREE.Vector3(tx, 0.1, tz),
        radius: 3.0
      });
    });
  }

  initSlotMachines() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // Bank of 6 illuminated Slot Machines along East wall (X: -133)
    const sx = cx + 12;
    for (let i = 0; i < 6; i++) {
      const sz = cz - 10 + i * 3.4;
      const slotGroup = new THREE.Group();

      // Main cabinet
      const cabinet = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.6, 1.2), this.matObsidian);
      cabinet.position.set(sx, 1.3, sz);
      cabinet.castShadow = true;
      slotGroup.add(cabinet);

      // Gold chrome side trim
      const trim = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.65, 1.25), this.matGold);
      trim.position.set(sx - 0.82, 1.3, sz);
      slotGroup.add(trim);

      // Glowing video screen / reel display (Canvas)
      const reelCanvas = document.createElement('canvas');
      reelCanvas.width = 128;
      reelCanvas.height = 128;
      const rCtx = reelCanvas.getContext('2d');
      rCtx.fillStyle = '#172554';
      rCtx.fillRect(0, 0, 128, 128);
      rCtx.fillStyle = '#facc15';
      rCtx.font = 'bold 36px Arial';
      rCtx.textAlign = 'center';
      rCtx.fillText('7 7 7', 64, 60);
      rCtx.font = 'bold 18px Arial';
      rCtx.fillStyle = '#38bdf8';
      rCtx.fillText('HODAL GOLD', 64, 100);

      const reelTex = new THREE.CanvasTexture(reelCanvas);
      const screenMat = new THREE.MeshBasicMaterial({ map: reelTex });
      const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), screenMat);
      screen.rotation.y = -Math.PI / 2;
      screen.position.set(sx - 0.61, 1.55, sz);
      slotGroup.add(screen);

      // Glowing Top Marquee
      const marquee = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.8), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      marquee.position.set(sx, 2.8, sz);
      slotGroup.add(marquee);

      // Pull lever arm on side
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), this.matBrass);
      arm.rotation.z = Math.PI / 4;
      arm.position.set(sx - 0.3, 1.6, sz + 0.65);
      slotGroup.add(arm);

      const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
      knob.position.set(sx - 0.5, 1.8, sz + 0.65);
      slotGroup.add(knob);

      this.group.add(slotGroup);

      // Interactive Trigger Zone for Slots
      this.tableTriggers.push({
        type: 'SLOTS',
        label: 'PLAY HODAL GOLD 777 SLOTS',
        pos: new THREE.Vector3(sx - 1.2, 0.1, sz),
        radius: 2.2
      });
    }
  }

  initVIPLoungeAndBar() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // Elevated Mezzanine VIP Lounge in the North-East corner (X: -133, Z: 113)
    const lx = cx + 10;
    const lz = cz - 12;

    // Backlit Onyx Bar Counter (6m long curved bar)
    const barMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2, metalness: 0.8 });
    const bar = new THREE.Mesh(new THREE.BoxGeometry(6.0, 1.1, 1.4), barMat);
    bar.position.set(lx, 0.55, lz);
    bar.castShadow = true;
    this.group.add(bar);

    // Glowing golden bar countertop
    const barTop = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.12, 1.6), this.matGold);
    barTop.position.set(lx, 1.15, lz);
    this.group.add(barTop);

    // Back bar shelving with illuminated bottles
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.8, 0.4), this.matObsidian);
    shelf.position.set(lx, 2.5, lz - 1.5);
    this.group.add(shelf);

    // Rows of colorful glowing spirit bottles
    const bottleColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xf59e0b, 0xa855f7];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 8; c++) {
        const bCol = bottleColors[(r * 8 + c) % bottleColors.length];
        const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.35, 8), new THREE.MeshBasicMaterial({ color: bCol }));
        bottle.position.set(lx - 2.2 + c * 0.6, 1.6 + r * 0.7, lz - 1.2);
        this.group.add(bottle);
      }
    }

    // VIP Lounge Seating (Burgundy leather banquettes & low cocktail tables)
    const banquetteMat = new THREE.MeshStandardMaterial({ color: 0x881337, roughness: 0.8 });
    [lz + 4.5, lz + 9.0].forEach(bz => {
      const sofa = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.6, 1.2), banquetteMat);
      sofa.position.set(lx, 0.3, bz);
      sofa.castShadow = true;
      this.group.add(sofa);

      const table = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.45, 16), this.matGold);
      table.position.set(lx, 0.25, bz + 1.2);
      this.group.add(table);

      // Champagne flutes on cocktail table
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.22, 8), this.matChampagne);
      glass.position.set(lx + 0.15, 0.58, bz + 1.2);
      this.group.add(glass);
    });
  }

  initAmbientNPCs() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // 1. Elena - Glamorous Casino Hostess & Contact (Gold sequin gown)
    const elena = this.createGlamorousFemaleNPC(this.elenaLocation.x, this.elenaLocation.z, 0xfacc15, 'Elena (Casino Hostess)');
    this.ambientNPCs.push(elena);
    this.elenaMesh = elena.group;

    // Golden VIP mission beacon indicator above Elena
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.35), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    beacon.position.set(this.elenaLocation.x, 2.6, this.elenaLocation.z);
    this.group.add(beacon);
    this.elenaBeacon = beacon;

    // 2. Croupiers / Dealers at Roulette & Blackjack tables
    const croupier1 = this.createCroupierNPC(cx - 11, cz - 6 - 1.5, 0);
    const croupier2 = this.createCroupierNPC(cx - 11, cz + 6 - 1.5, 0);
    const dealerBJ1 = this.createCroupierNPC(cx - 4, cz - 7 - 1.2, 0);
    const dealerBJ2 = this.createCroupierNPC(cx + 4, cz - 7 - 1.2, 0);
    this.ambientNPCs.push(croupier1, croupier2, dealerBJ1, dealerBJ2);

    // 3. Bartender at Onyx Bar
    const bartender = this.createBartenderNPC(cx + 10, cz - 12 - 0.6);
    this.ambientNPCs.push(bartender);

    // 4. Glamorous adult female casino patrons (alluring, fashionable dresses: Emerald, Ruby, Sapphire, Black Velvet)
    const patronLadies = [
      { x: cx - 9.0, z: cz - 6 + 1.5, color: 0x059669, name: 'Sonia (High Roller)' }, // Emerald
      { x: cx - 13.0, z: cz - 6 + 1.5, color: 0xdc2626, name: 'Pooja (VIP Guest)' },    // Ruby
      { x: cx - 9.0, z: cz + 6 + 1.5, color: 0x2563eb, name: 'Ritu (Glamour VIP)' },    // Sapphire
      { x: cx + 10, z: cz - 7.5, color: 0xe11d48, name: 'Natasha (Lounge VIP)' },       // Rose
      { x: cx + 10, z: cz - 3.0, color: 0x9333ea, name: 'Kavita (VIP Patron)' }         // Amethyst
    ];

    patronLadies.forEach(p => {
      const lady = this.createGlamorousFemaleNPC(p.x, p.z, p.color, p.name);
      this.ambientNPCs.push(lady);
    });

    // 5. High-Roller gentlemen in sharp tailored suits
    const gentlemanPatrons = [
      { x: cx - 11, z: cz - 6 + 1.6, suitCol: 0x1e293b },
      { x: cx - 11, z: cz + 6 + 1.6, suitCol: 0x0f172a },
      { x: cx - 4, z: cz - 5.5, suitCol: 0x334155 },
      { x: cx + 4, z: cz - 5.5, suitCol: 0x1e1b4b }
    ];

    gentlemanPatrons.forEach(g => {
      const gent = this.createGentlemanNPC(g.x, g.z, g.suitCol);
      this.ambientNPCs.push(gent);
    });
  }

  createGlamorousFemaleNPC(x, z, dressColor, name) {
    const group = new THREE.Group();
    group.position.set(x, 0.1, z);

    // Head
    const headMat = new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.6 });
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), headMat);
    head.position.y = 1.65;
    group.add(head);

    // Stylish hair
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 12), hairMat);
    hair.position.set(0, 1.72, -0.04);
    group.add(hair);

    // Elegant Evening Dress (Chest & flowing skirt)
    const dressMat = new THREE.MeshStandardMaterial({ color: dressColor, roughness: 0.35, metalness: 0.3 });
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.55, 12), dressMat);
    torso.position.y = 1.25;
    group.add(torso);

    const gownSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.95, 16), dressMat);
    gownSkirt.position.y = 0.55;
    group.add(gownSkirt);

    // Cocktail glass in right hand
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.02, 0.18, 8), this.matChampagne);
    glass.position.set(0.28, 1.15, 0.2);
    group.add(glass);

    this.group.add(group);

    return {
      group,
      type: 'GLAMOUR_LADY',
      name,
      baseY: 0.1,
      swayOffset: Math.random() * Math.PI * 2,
      update: (time) => {
        // Subtle realistic idle sway and cocktail sipping animation
        group.rotation.y = Math.sin(time * 0.8 + group.position.x) * 0.08;
        head.position.y = 1.65 + Math.sin(time * 1.5 + group.position.z) * 0.012;
      }
    };
  }

  createCroupierNPC(x, z, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0.1, z);
    group.rotation.y = rotY;

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.6 }));
    head.position.y = 1.68;
    group.add(head);

    // Formal White Shirt & Black Tuxedo Vest
    const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.65, 0.26), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    shirt.position.y = 1.28;
    group.add(shirt);

    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.58, 0.28), this.matObsidian);
    vest.position.y = 1.25;
    group.add(vest);

    // Red bow tie
    const bow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    bow.position.set(0, 1.52, 0.15);
    group.add(bow);

    // Slacks
    const slacks = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 0.28), this.matObsidian);
    slacks.position.y = 0.5;
    group.add(slacks);

    this.group.add(group);

    return {
      group,
      type: 'CROUPIER',
      update: (time) => {
        // Dealing motion (arm forward/back)
        group.rotation.y = rotY + Math.sin(time * 1.2) * 0.12;
      }
    };
  }

  createBartenderNPC(x, z) {
    const croupier = this.createCroupierNPC(x, z, Math.PI);
    // Cocktail shaker in hands
    const shaker = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.25, 8), this.matBrass);
    shaker.position.set(0.15, 1.25, -0.25);
    croupier.group.add(shaker);

    croupier.type = 'BARTENDER';
    croupier.update = (time) => {
      // Shaking cocktail motion
      shaker.position.y = 1.25 + Math.sin(time * 6.0) * 0.06;
      shaker.rotation.z = Math.sin(time * 6.0) * 0.25;
    };
    return croupier;
  }

  createGentlemanNPC(x, z, suitColor) {
    const group = new THREE.Group();
    group.position.set(x, 0.1, z);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 12), new THREE.MeshStandardMaterial({ color: 0xfcd34d, roughness: 0.6 }));
    head.position.y = 1.68;
    group.add(head);

    // Tailored Suit Jacket
    const suitMat = new THREE.MeshStandardMaterial({ color: suitColor, roughness: 0.5 });
    const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.68, 0.28), suitMat);
    jacket.position.y = 1.28;
    group.add(jacket);

    // Tie
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.03), this.matGold);
    tie.position.set(0, 1.3, 0.15);
    group.add(tie);

    // Suit trousers
    const trousers = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.95, 0.28), suitMat);
    trousers.position.y = 0.5;
    group.add(trousers);

    this.group.add(group);

    return {
      group,
      type: 'GENTLEMAN',
      update: (time) => {
        group.rotation.y = Math.sin(time * 0.5 + group.position.z) * 0.06;
      }
    };
  }

  initInteractionTriggers() {
    // Elena interaction trigger for The Casino Mission
    this.tableTriggers.push({
      type: 'ELENA_MISSION',
      label: 'TALK TO ELENA (CASA TOPKA HOSTESS)',
      pos: this.elenaLocation,
      radius: 3.5
    });
  }

  /**
   * Get active interactive trigger near player position
   */
  getNearbyTrigger(playerPos) {
    if (!playerPos) return null;
    for (const trig of this.tableTriggers) {
      const dist = trig.pos.distanceTo(playerPos);
      if (dist <= trig.radius) {
        return trig;
      }
    }
    return null;
  }

  /**
   * Return colliders for world collision checking
   */
  getColliders() {
    return this.colliders;
  }

  /**
   * Main per-frame update loop
   */
  update(delta, player, audioManager, hud) {
    this.time += delta;

    // 1. Animate ambient NPCs
    for (const npc of this.ambientNPCs) {
      if (npc.update) npc.update(this.time);
    }

    // 2. Animate Elena mission beacon
    if (this.elenaBeacon) {
      this.elenaBeacon.rotation.y += delta * 1.5;
      this.elenaBeacon.position.y = 2.6 + Math.sin(this.time * 2.5) * 0.12;
    }

    // 3. Audio Zone Detection & Ambient Music Switching
    if (player && player.position) {
      const px = player.position.x;
      const pz = player.position.z;

      const inside = (
        px >= this.bounds.minX &&
        px <= this.bounds.maxX &&
        pz >= this.bounds.minZ &&
        pz <= this.bounds.maxZ
      );

      if (inside && !this.isPlayerInside) {
        this.isPlayerInside = true;
        audioManager?.enterCasinoAudioZone();
        if (hud && hud.showLocationBanner) {
          hud.showLocationBanner('CASA TOPKA', 'ROYAL CASINO & VIP LOUNGE • HIGH STAKES GAMING');
        }
      } else if (!inside && this.isPlayerInside) {
        this.isPlayerInside = false;
        audioManager?.exitCasinoAudioZone();
      }
    }
  }
}
