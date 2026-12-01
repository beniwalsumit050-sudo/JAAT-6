import * as THREE from 'three';

/**
 * Procedural asphalt texture with aggregate noise and subtle weathering
 */
function createAsphaltTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Deep bitumen charcoal
  ctx.fillStyle = '#22262d';
  ctx.fillRect(0, 0, 128, 128);

  // Aggregate stone flecks
  for (let i = 0; i < 800; i++) {
    const x = Math.floor(Math.random() * 128);
    const y = Math.floor(Math.random() * 128);
    const shade = Math.random();
    ctx.fillStyle = shade > 0.6 ? '#38404d' : (shade > 0.3 ? '#191c22' : '#2b313b');
    ctx.fillRect(x, y, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Hazard curb texture with alternating black and yellow angled stripes
 */
function createHazardCurbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 16;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#eab308'; // Safety yellow
  ctx.fillRect(0, 0, 64, 16);

  ctx.fillStyle = '#18181b'; // Black hazard stripes
  for (let x = -16; x < 64; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x + 10, 0);
    ctx.lineTo(x + 18, 0);
    ctx.lineTo(x + 8, 16);
    ctx.closePath();
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * RoadNetwork generates the expanded Hodal highway corridors, MDR district roads,
 * internal town street grid, central chowk, roundabouts, signage, and milestones.
 */
export class RoadNetwork {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.initRoadMaterials();
    this.initNH19Highway();
    this.initMDR131PunhanaRoad();
    this.initMDR132SondhadRoad();
    this.initHasanpurRoad();
    this.initTownStreetGrid();
    this.initCentralChowk();
    this.initSignage();

    this.scene.add(this.group);
  }

  initRoadMaterials() {
    const asphaltTex = createAsphaltTexture();
    asphaltTex.repeat.set(6, 48);

    this.asphaltMat = new THREE.MeshStandardMaterial({
      map: asphaltTex,
      color: 0x242830,
      roughness: 0.82,
      metalness: 0.12
    });

    this.curbMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.72
    });

    const hazardTex = createHazardCurbTexture();
    hazardTex.repeat.set(12, 1);
    this.hazardCurbMat = new THREE.MeshStandardMaterial({
      map: hazardTex,
      roughness: 0.65
    });

    this.stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.yellowStripeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
    this.skidMat = new THREE.MeshBasicMaterial({ color: 0x111317, transparent: true, opacity: 0.45 });
  }

  /**
   * Helper to create a straight road segment between any two world points (x1, z1) -> (x2, z2)
   */
  createRoadSegment(x1, z1, x2, z2, width = 12, elevation = 0.11, hasCenterLine = true) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const length = Math.hypot(dx, dz);
    if (length < 0.1) return;

    const angle = Math.atan2(dx, dz);
    const midX = (x1 + x2) / 2;
    const midZ = (z1 + z2) / 2;

    const geo = new THREE.PlaneGeometry(width, length);
    geo.rotateX(-Math.PI / 2);

    const mesh = new THREE.Mesh(geo, this.asphaltMat);
    mesh.position.set(midX, elevation, midZ);
    mesh.rotation.y = angle;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (hasCenterLine) {
      // Dashed yellow centerline
      const dashCount = Math.floor(length / 12);
      const dashLen = 5.5;
      const gap = 6.5;
      const startDist = -length / 2 + dashLen / 2;

      for (let i = 0; i < dashCount; i++) {
        const dOffset = startDist + i * (dashLen + gap);
        const dashGeo = new THREE.PlaneGeometry(0.24, dashLen);
        dashGeo.rotateX(-Math.PI / 2);

        const dashMesh = new THREE.Mesh(dashGeo, this.yellowStripeMat);
        dashMesh.position.set(0, 0.015, dOffset);

        // Group together with road rotation
        const dashAnchor = new THREE.Group();
        dashAnchor.position.set(midX, elevation, midZ);
        dashAnchor.rotation.y = angle;
        dashAnchor.add(dashMesh);
        this.group.add(dashAnchor);
      }
    }
  }

  /**
   * 1. NH-19 Highway Spine:
   * 4-lane divided grand highway spanning the entire 2400m world (Z: -1200 to +1200).
   * Features concrete median barrier, reflective edge lines, outer curbs, and town service lanes.
   */
  initNH19Highway() {
    const nh19Length = 2400;
    const nh19Width = 22;

    const nh19Geo = new THREE.PlaneGeometry(nh19Width, nh19Length);
    nh19Geo.rotateX(-Math.PI / 2);

    const nh19Mesh = new THREE.Mesh(nh19Geo, this.asphaltMat);
    nh19Mesh.position.set(0, 0.1, 0);
    nh19Mesh.receiveShadow = true;
    this.group.add(nh19Mesh);

    // Central concrete median barrier along NH-19 (with openings at Chowk)
    const medianWidth = 1.4;
    const medianHeight = 0.55;

    // North segment of median (skip 20m around chowk)
    const northLen = 1180;
    const northMedianGeo = new THREE.BoxGeometry(medianWidth, medianHeight, northLen);
    const northMedian = new THREE.Mesh(northMedianGeo, this.curbMat);
    northMedian.position.set(0, medianHeight / 2 + 0.1, -610);
    northMedian.receiveShadow = true;
    northMedian.castShadow = true;
    this.group.add(northMedian);

    // South segment of median
    const southLen = 1180;
    const southMedianGeo = new THREE.BoxGeometry(medianWidth, medianHeight, southLen);
    const southMedian = new THREE.Mesh(southMedianGeo, this.curbMat);
    southMedian.position.set(0, medianHeight / 2 + 0.1, 610);
    southMedian.receiveShadow = true;
    southMedian.castShadow = true;
    this.group.add(southMedian);

    // Continuous reflective yellow median edge lines
    [-0.95, 0.95].forEach((offsetX) => {
      [-610, 610].forEach((midZ) => {
        const lineGeo = new THREE.PlaneGeometry(0.24, 1180);
        lineGeo.rotateX(-Math.PI / 2);
        const lineMesh = new THREE.Mesh(lineGeo, this.yellowStripeMat);
        lineMesh.position.set(offsetX, 0.12, midZ);
        this.group.add(lineMesh);
      });
    });

    // Dashed reflective white lane dividers (North and South bound lanes)
    [-5.6, 5.6].forEach((offsetX) => {
      const dashLength = 6.5;
      const gap = 6.5;
      const totalDashes = Math.floor(2380 / (dashLength + gap));

      for (let i = 0; i < totalDashes; i++) {
        const z = -1190 + i * (dashLength + gap);
        if (Math.abs(z) < 22) continue; // Skip chowk
        const dashGeo = new THREE.PlaneGeometry(0.25, dashLength);
        dashGeo.rotateX(-Math.PI / 2);
        const dashMesh = new THREE.Mesh(dashGeo, this.stripeMat);
        dashMesh.position.set(offsetX, 0.12, z);
        this.group.add(dashMesh);
      }
    });

    // Outer concrete curbs along NH-19
    [-nh19Width / 2, nh19Width / 2].forEach((offsetX) => {
      const outerCurbGeo = new THREE.BoxGeometry(0.65, 0.38, nh19Length);
      const outerCurbMesh = new THREE.Mesh(outerCurbGeo, this.curbMat);
      outerCurbMesh.position.set(offsetX, 0.19 + 0.1, 0);
      outerCurbMesh.receiveShadow = true;
      this.group.add(outerCurbMesh);
    });

    // NH-19 Parallel Town Service Roads (Flanking core Hodal from Z: -220 to +220)
    [-18.5, 18.5].forEach((srvX) => {
      const srvGeo = new THREE.PlaneGeometry(7.0, 440);
      srvGeo.rotateX(-Math.PI / 2);
      const srvMesh = new THREE.Mesh(srvGeo, this.asphaltMat);
      srvMesh.position.set(srvX, 0.105, 0);
      srvMesh.receiveShadow = true;
      this.group.add(srvMesh);
    });
  }

  /**
   * 2. MDR-131 (Hodal to Punhana / Rajasthan border):
   * Major rural highway corridor branching Southwest from Hodal Chowk towards Bakasua Patti,
   * Ravia Patti, and Dadhka.
   */
  initMDR131PunhanaRoad() {
    // Branch 1: Chowk to West Town Exit (-24, 0) -> (-220, 25)
    this.createRoadSegment(-20, 0, -220, 25, 13, 0.11, true);

    // Branch 2: West Town Exit to Bakasua Patti Junction (-220, 25) -> (-550, 110)
    this.createRoadSegment(-220, 25, -550, 110, 12, 0.11, true);

    // Branch 3: Bakasua Patti to Ravia Patti Junction (-550, 110) -> (-820, 240)
    this.createRoadSegment(-550, 110, -820, 240, 11.5, 0.11, true);

    // Branch 4: Outer MDR-131 to Map Boundary (-820, 240) -> (-1180, 420)
    this.createRoadSegment(-820, 240, -1180, 420, 11, 0.11, true);

    // Feeder: Ravia Patti loop road (-550, 110) -> (-620, 220) -> (-820, 240)
    this.createRoadSegment(-550, 110, -620, 220, 8.5, 0.108, false);
    this.createRoadSegment(-620, 220, -820, 240, 8.5, 0.108, false);
  }

  /**
   * 3. MDR-132 (Hodal to Sondhad / Nuh):
   * Major road connection extending Northwest towards Sondhad Village, Ganesh Vatika, and Nuh.
   */
  initMDR132SondhadRoad() {
    // Branch 1: Chowk approach to Northern Town Exit (-15, -45) -> (-180, -210)
    this.createRoadSegment(-15, -45, -180, -210, 12.5, 0.11, true);

    // Branch 2: Outer town to Sondhad Approach (-180, -210) -> (-480, -480)
    this.createRoadSegment(-180, -210, -480, -480, 11.5, 0.11, true);

    // Branch 3: Sondhad Agricultural Sector to Map Edge (-480, -480) -> (-980, -960)
    this.createRoadSegment(-480, -480, -980, -960, 11, 0.11, true);

    // Feeder: Connection from MDR-132 towards Grand Hodal Racing District (-180, -210) -> (-15, -270)
    this.createRoadSegment(-180, -210, -15, -270, 9.5, 0.108, false);
  }

  /**
   * 4. Hodal–Hasanpur Road:
   * Eastern corridor connecting Hodal Chowk to Khirbi, Baptoili, Hatana, and the Yamuna river basin.
   */
  initHasanpurRoad() {
    // Branch 1: Chowk to Eastern Town Exit (20, 0) -> (240, -15)
    this.createRoadSegment(20, 0, 240, -15, 13, 0.11, true);

    // Branch 2: Eastern Town to Khirbi Junction (240, -15) -> (580, -65)
    this.createRoadSegment(240, -15, 580, -65, 12, 0.11, true);

    // Branch 3: Khirbi to Baptoili & Canal Bridge (580, -65) -> (920, -110)
    this.createRoadSegment(580, -65, 920, -110, 11.5, 0.11, true);

    // Branch 4: Outer Hasanpur Road to Map Edge (920, -110) -> (1180, -140)
    this.createRoadSegment(920, -110, 1180, -140, 11, 0.11, true);

    // Feeder: Branch to Hatana & Karwan Agricultural Belt (580, -65) -> (720, 280) -> (850, 620)
    this.createRoadSegment(580, -65, 720, 280, 9, 0.108, false);
    this.createRoadSegment(720, 280, 850, 620, 8.5, 0.108, false);
  }

  /**
   * 5. Internal Town Street Network:
   * Connected grid of commercial streets, residential lanes, and school approaches.
   */
  initTownStreetGrid() {
    // West Parallel Commercial Street (Jaat Dhaba, Automobile shops & Havelis)
    this.createRoadSegment(-45, -160, -45, 160, 10, 0.108, false);

    // East Parallel Residential Street (Govt High School & Misthan Bhandar sector)
    this.createRoadSegment(45, -160, 45, 160, 10, 0.108, false);

    // Cross Link Road North (Z = -80) connecting East town, West town, and Royal Oasis Pool Resort (-192, -80)
    this.createRoadSegment(-192, -80, 140, -80, 9.5, 0.108, false);

    // Cross Link Road South (Z = 80) connecting West and East town sectors
    this.createRoadSegment(-140, 80, 140, 80, 9.5, 0.108, false);

    // Far North Link (Z = -160) connecting to School District and Helipad
    this.createRoadSegment(-120, -160, 120, -160, 9, 0.108, false);

    // Far South Link (Z = 160) connecting to Farmland corrals and Rickky arena
    this.createRoadSegment(-120, 160, 120, 160, 9, 0.108, false);

    // School Compound Dedicated Approach Road (from X: 45, Z: -112 to School Gate X: 83, Z: -112)
    this.createRoadSegment(45, -112, 85, -112, 9, 0.11, false);

    // Buffalo Farmland Corral Access Road (from X: -45, Z: 65 to Corral X: -95, Z: 65)
    this.createRoadSegment(-45, 65, -95, 65, 8, 0.108, false);

    // Rickky Arena Access Track (from X: 45, Z: 80 to Arena Gate X: 45, Z: 95)
    this.createRoadSegment(45, 80, 45, 95, 7.5, 0.108, false);

    // Helipad Access Driveway (from NH-19 service road X: 18.5, Z: -26 to Helipad X: 32, Z: -26)
    this.createRoadSegment(18.5, -26, 32, -26, 7.5, 0.108, false);

    // Tire skid marks near major chowk and highway braking zones
    const skidConfigs = [
      { x: -5.6, z: -28, sx: 0.35, sz: 12 },
      { x: 5.6, z: 28, sx: 0.35, sz: 11 },
      { x: -28, z: 2.2, sx: 10, sz: 0.35 },
      { x: 28, z: -2.2, sx: 10, sz: 0.35 },
      { x: -5.6, z: -120, sx: 0.35, sz: 14 },
      { x: 5.6, z: 120, sx: 0.35, sz: 14 }
    ];
    skidConfigs.forEach((sc) => {
      const skidGeo = new THREE.PlaneGeometry(sc.sx, sc.sz);
      skidGeo.rotateX(-Math.PI / 2);
      const skid = new THREE.Mesh(skidGeo, this.skidMat);
      skid.position.set(sc.x, 0.125, sc.z);
      this.group.add(skid);
    });
  }

  /**
   * Central Hodal Chowk with hazard curb, landscaped garden & monumental victory pillar
   */
  initCentralChowk() {
    const chowkRadius = 14;

    // Raised circular curb with black and yellow hazard paint
    const curbGeo = new THREE.CylinderGeometry(chowkRadius, chowkRadius + 0.6, 0.55, 36);
    const curbMesh = new THREE.Mesh(curbGeo, this.hazardCurbMat);
    curbMesh.position.set(0, 0.275, 0);
    curbMesh.receiveShadow = true;
    curbMesh.castShadow = true;
    this.group.add(curbMesh);

    // Inner garden grass inside roundabout
    const gardenGeo = new THREE.CylinderGeometry(chowkRadius - 0.2, chowkRadius - 0.2, 0.6, 36);
    const gardenMat = new THREE.MeshStandardMaterial({ color: 0x3d6614, roughness: 0.92 });
    const gardenMesh = new THREE.Mesh(gardenGeo, gardenMat);
    gardenMesh.position.set(0, 0.3, 0);
    gardenMesh.receiveShadow = true;
    this.group.add(gardenMesh);

    // Tiered monumental pillar base
    const pillarBaseGeo = new THREE.CylinderGeometry(2.6, 3.4, 1.4, 20);
    const pillarBaseMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.6 });
    const pillarBase = new THREE.Mesh(pillarBaseGeo, pillarBaseMat);
    pillarBase.position.set(0, 1.0, 0);
    pillarBase.castShadow = true;
    this.group.add(pillarBase);

    // Fluted marble pillar shaft
    const pillarShaftGeo = new THREE.CylinderGeometry(1.5, 1.9, 6.8, 20);
    const pillarShaftMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.1 });
    const pillarShaft = new THREE.Mesh(pillarShaftGeo, pillarShaftMat);
    pillarShaft.position.set(0, 5.1, 0);
    pillarShaft.castShadow = true;
    this.group.add(pillarShaft);

    // Golden victory emblem crowning the monument
    const emblemGeo = new THREE.SphereGeometry(1.3, 20, 20);
    const emblemMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, metalness: 0.8, roughness: 0.2 });
    const emblem = new THREE.Mesh(emblemGeo, emblemMat);
    emblem.position.set(0, 8.8, 0);
    emblem.castShadow = true;
    this.group.add(emblem);

    // Pedestrian zebra crossings with warning chevron approaches
    const crossings = [
      { x: 0, z: -22, rot: 0 },
      { x: 0, z: 22, rot: 0 },
      { x: -22, z: 0, rot: Math.PI / 2 },
      { x: 22, z: 0, rot: Math.PI / 2 },
    ];

    crossings.forEach((c) => {
      const stripGroup = new THREE.Group();
      for (let s = -4.2; s <= 4.2; s += 1.2) {
        const stripGeo = new THREE.PlaneGeometry(0.65, 3.8);
        stripGeo.rotateX(-Math.PI / 2);
        const strip = new THREE.Mesh(stripGeo, this.stripeMat);
        strip.position.set(s, 0.125, 0);
        stripGroup.add(strip);
      }
      stripGroup.position.set(c.x, 0, c.z);
      stripGroup.rotation.y = c.rot;
      this.group.add(stripGroup);
    });
  }

  /**
   * Highway and MDR District Road Overhead Truss Gantries & Concrete Milestones
   */
  initSignage() {
    // 1. NH-19 Chowk Northern Approach Gantry
    this.createGantrySign(
      { x: 0, y: 0, z: -48 },
      'NH-19: HODAL CHOWK',
      '<- PUNHANA (MDR-131)   DELHI / PALWAL ->',
      0x059669
    );

    // 2. NH-19 Chowk Southern Approach Gantry
    this.createGantrySign(
      { x: 0, y: 0, z: 48 },
      'NH-19: HODAL BYPASS',
      '<- AGRA / MATHURA   HASANPUR ROAD ->',
      0x059669
    );

    // 3. NH-19 North Highway Gantry (Near Racing District)
    this.createGantrySign(
      { x: 0, y: 0, z: -240 },
      'NH-19: PALWAL 30 KM | DELHI 88 KM',
      '<- GRAND HODAL SPEEDWAY   SONDHAD (MDR-132) ->',
      0x059669
    );

    // 4. MDR-131 Punhana Road Entrance Board
    this.createGantrySign(
      { x: -75, y: 0, z: 12 },
      'MDR-131: HODAL – PUNHANA ROAD',
      '<- BAKASUA PATTI   RAVIA PATTI / DADHKA ->',
      0x0284c7
    );

    // 5. MDR-132 Sondhad Road Entrance Board
    this.createGantrySign(
      { x: -55, y: 0, z: -85 },
      'MDR-132: HODAL – SONDHAD / NUH ROAD',
      '<- SONDHAD VILLAGE (6 KM)   NUH (42 KM) ->',
      0x0284c7
    );

    // 6. Hodal-Hasanpur Road Entrance Board
    this.createGantrySign(
      { x: 75, y: 0, z: -10 },
      'HODAL – HASANPUR ROAD',
      '<- KHIRBI (4 KM)   BAPTOILI / AGRA CANAL ->',
      0x0284c7
    );

    // Concrete Milestones along routes
    this.createMilestoneSign({ x: 12.5, y: 0, z: -15 }, 'HODAL', '0 KM');
    this.createMilestoneSign({ x: -12.5, y: 0, z: 15 }, 'PALWAL', '30 KM');
    this.createMilestoneSign({ x: -12.5, y: 0, z: -200 }, 'DELHI', '88 KM');
    this.createMilestoneSign({ x: 12.5, y: 0, z: 200 }, 'MATHURA', '54 KM');
    this.createMilestoneSign({ x: -320, y: 0, z: 65 }, 'PUNHANA', '14 KM');
    this.createMilestoneSign({ x: -280, y: 0, z: -310 }, 'SONDHAD', '5 KM');
    this.createMilestoneSign({ x: 380, y: 0, z: -35 }, 'HASANPUR', '12 KM');
  }

  createGantrySign(pos, topText, bottomText, boardColor = 0x047857) {
    const group = new THREE.Group();
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.8, roughness: 0.25 });

    // Twin steel support towers
    [-11, 11].forEach((px) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 9.0, 12), steelMat);
      tower.position.set(px, 4.5, 0);
      tower.castShadow = true;
      group.add(tower);

      // Concrete foundation base
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 1.2), this.curbMat);
      base.position.set(px, 0.4, 0);
      base.castShadow = true;
      group.add(base);
    });

    // Double overhead steel truss crossbeams
    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.4, 0.4), steelMat);
    topBeam.position.set(0, 8.4, 0);
    topBeam.castShadow = true;
    group.add(topBeam);

    const bottomBeam = new THREE.Mesh(new THREE.BoxGeometry(23.2, 0.4, 0.4), steelMat);
    bottomBeam.position.set(0, 5.0, 0);
    bottomBeam.castShadow = true;
    group.add(bottomBeam);

    // Reflective highway signboard
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = boardColor === 0x0284c7 ? '#0284c7' : '#047857';
    ctx.fillRect(0, 0, 512, 128);
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(8, 8, 496, 112);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(topText, 256, 52);

    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 23px sans-serif';
    ctx.fillText(bottomText, 256, 96);

    const tex = new THREE.CanvasTexture(canvas);
    const boardMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(16.5, 3.2, 0.28), boardMat);
    board.position.set(0, 6.7, 0);
    board.castShadow = true;
    group.add(board);

    group.position.set(pos.x, pos.y, pos.z);
    this.group.add(group);
  }

  createMilestoneSign(pos, place, dist) {
    const group = new THREE.Group();

    const baseMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
    const baseMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.3, 0.45), baseMat);
    baseMesh.position.set(0, 0.65, 0);
    baseMesh.castShadow = true;
    group.add(baseMesh);

    const topMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 });
    const topMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.425, 0.425, 0.45, 16, 1, false, 0, Math.PI), topMat);
    topMesh.rotateZ(Math.PI / 2);
    topMesh.position.set(0, 1.3, 0);
    topMesh.castShadow = true;
    group.add(topMesh);

    group.position.set(pos.x, pos.y, pos.z);
    this.group.add(group);
  }
}
