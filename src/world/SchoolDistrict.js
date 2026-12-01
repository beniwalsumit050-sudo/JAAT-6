import * as THREE from 'three';
import { buildWorldCharacterProfile } from '../entities/characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from '../entities/characters/WorldCharacterBuilder.js';

/**
 * Procedural texture helpers for Indian School signboards,
 * chalkboards, and noticeboards
 */
function createSchoolSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep school royal blue background
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(0, 0, 1024, 256);

  // Gold border
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(12, 12, 1000, 232);

  // Main Hindi title
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('राजकीय वरिष्ठ माध्यमिक विद्यालय, होडल', 512, 80);

  // English subtitle
  ctx.fillStyle = '#fde047';
  ctx.font = '900 40px sans-serif';
  ctx.fillText('GOVT. SENIOR SECONDARY SCHOOL, HODAL', 512, 145);

  // Affiliation / Palwal tag
  ctx.fillStyle = '#93c5fd';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('DISTT. PALWAL (HARYANA) • ESTD. 1974 • HBSE CODE: 12044', 512, 205);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

function createChalkboardTexture(title, equations = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Dark chalkboard green
  ctx.fillStyle = '#14532d';
  ctx.fillRect(0, 0, 512, 256);

  // Wooden frame
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);

  // Chalk heading
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 24px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 45);

  // Chalk line
  ctx.strokeStyle = 'rgba(255,255,255,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(40, 58);
  ctx.lineTo(472, 58);
  ctx.stroke();

  // Equations / notes
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'left';
  equations.forEach((eq, idx) => {
    ctx.fillText(eq, 45, 95 + idx * 34);
  });

  return new THREE.CanvasTexture(canvas);
}

function createNoticeboardTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Brown cork board
  ctx.fillStyle = '#92400e';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#451a03';
  ctx.lineWidth = 12;
  ctx.strokeRect(6, 6, 500, 244);

  // Pinned paper circulars
  const circulars = [
    { x: 30, y: 30, w: 125, h: 180, c: '#ffffff', title: 'EXAM', subtitle: 'SCHEDULE' },
    { x: 190, y: 35, w: 135, h: 175, c: '#fef08a', title: 'DISCIPLINE', subtitle: 'WARNING' },
    { x: 355, y: 30, w: 125, h: 180, c: '#fed7aa', title: 'SPORTS', subtitle: 'MEET 2026' }
  ];

  circulars.forEach((c) => {
    ctx.fillStyle = c.c;
    ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1;
    ctx.strokeRect(c.x, c.y, c.w, c.h);

    // Red pin
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.arc(c.x + c.w / 2, c.y + 10, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(c.title, c.x + c.w / 2, c.y + 40);
    ctx.font = '11px sans-serif';
    ctx.fillText(c.subtitle, c.x + c.w / 2, c.y + 65);

    // Ruled lines
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    for (let ly = c.y + 80; ly < c.y + c.h - 15; ly += 14) {
      ctx.beginPath();
      ctx.moveTo(c.x + 10, ly);
      ctx.lineTo(c.x + c.w - 10, ly);
      ctx.stroke();
    }
  });

  return new THREE.CanvasTexture(canvas);
}

/**
 * SchoolDistrict:
 * Complete, highly-optimized 4-storey accessible Indian school building
 * with walkable floors, physical staircases, classrooms, labs, library,
 * and the 4th-level Principal's Executive Suite.
 */
export class SchoolDistrict {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];

    // School Compound Coordinates
    this.center = new THREE.Vector3(85, 0, -145);
    this.bMinX = 70;
    this.bMaxX = 100; // 30m wide
    this.bMinZ = -162;
    this.bMaxZ = -132; // 30m deep

    // Floor Elevations
    this.floorHeights = [0.0, 3.6, 7.2, 10.8, 14.4];

    // Sagar Contact Coordinates (School Gate entrance)
    this.sagarLocation = new THREE.Vector3(83, 0.1, -112);

    this.group = new THREE.Group();
    this.initMaterials();
    this.initCompoundPerimeter();
    this.initSchoolStructure();
    this.initStaircases();
    this.initInteriors();
    this.initSagarNPC();

    this.scene.add(this.group);
  }

  initMaterials() {
    this.facadePlasterMat = new THREE.MeshStandardMaterial({ color: 0xf5f0e6, roughness: 0.85 }); // Warm cream
    this.plinthMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.75 }); // Terracotta plinth
    this.dadoWallMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 }); // Washable blue corridor dado
    this.floorMat = new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.65 }); // Polished kota terrazzo
    this.stairMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 }); // Concrete stairs
    this.woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 }); // Indian teak wood
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.45, roughness: 0.1 });
    this.metalRailingMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    this.metalSafeMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.25 });
    this.goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
  }

  /**
   * Compound perimeter boundary, courtyard, gate posts and school name arch
   */
  initCompoundPerimeter() {
    // 1. Compound courtyard ground plate
    const groundGeo = new THREE.PlaneGeometry(54, 62);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMesh = new THREE.Mesh(
      groundGeo,
      new THREE.MeshStandardMaterial({ color: 0xd6c7a1, roughness: 0.92 }) // Dry earthen school yard
    );
    groundMesh.position.set(85, 0.05, -141);
    groundMesh.receiveShadow = true;
    this.group.add(groundMesh);

    // 2. Concrete flag plinth in front courtyard
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.6, 4.5), this.stairMat);
    plinth.position.set(85, 0.3, -122);
    plinth.castShadow = true;
    this.group.add(plinth);

    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 10, 12), this.metalRailingMat);
    pole.position.set(85, 5.3, -122);
    pole.castShadow = true;
    this.group.add(pole);

    // Indian Tricolor Flag
    const flagGeo = new THREE.PlaneGeometry(2.4, 1.4);
    const flagCanvas = document.createElement('canvas');
    flagCanvas.width = 128;
    flagCanvas.height = 76;
    const fctx = flagCanvas.getContext('2d');
    fctx.fillStyle = '#ff9933'; fctx.fillRect(0, 0, 128, 25);
    fctx.fillStyle = '#ffffff'; fctx.fillRect(0, 25, 128, 26);
    fctx.fillStyle = '#138808'; fctx.fillRect(0, 51, 128, 25);
    fctx.fillStyle = '#000080'; fctx.beginPath(); fctx.arc(64, 38, 9, 0, Math.PI * 2); fctx.fill();
    const flagTex = new THREE.CanvasTexture(flagCanvas);
    const flagMesh = new THREE.Mesh(flagGeo, new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide }));
    flagMesh.position.set(86.2, 9.4, -122);
    this.group.add(flagMesh);

    // 3. Front Boundary Wall & Gate Pillars
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 });
    // Left boundary
    this.addStaticWall(62, 78, -114.5, -113.5, 0, 2.2, wallMat);
    // Right boundary
    this.addStaticWall(92, 108, -114.5, -113.5, 0, 2.2, wallMat);
    // West compound wall
    this.addStaticWall(61.5, 62.5, -170, -114, 0, 2.2, wallMat);
    // East compound wall
    this.addStaticWall(107.5, 108.5, -170, -114, 0, 2.2, wallMat);
    // North back wall
    this.addStaticWall(62, 108, -170.5, -169.5, 0, 2.2, wallMat);

    // Gate pillars
    [78, 92].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 1.6), this.plinthMat);
      pillar.position.set(px, 2.1, -114);
      pillar.castShadow = true;
      this.group.add(pillar);
    });

    // Grand Entrance Arch over Gate
    const archSignTex = createSchoolSignTexture();
    const archSign = new THREE.Mesh(
      new THREE.BoxGeometry(14.5, 2.4, 0.45),
      new THREE.MeshStandardMaterial({ map: archSignTex, roughness: 0.3 })
    );
    archSign.position.set(85, 4.8, -114);
    archSign.castShadow = true;
    this.group.add(archSign);
  }

  /**
   * Helper to create solid wall geometry and register 3D collider
   */
  addStaticWall(minX, maxX, minZ, maxZ, minY = 0, maxY = 3.6, mat = this.facadePlasterMat) {
    const w = maxX - minX;
    const h = maxY - minY;
    const d = maxZ - minZ;

    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(minX + w / 2, minY + h / 2, minZ + d / 2);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    this.colliders.push({ minX, maxX, minZ, maxZ, minY, maxY });
    return mesh;
  }

  /**
   * 4-Storey School Architecture (Floors, Facade & Partitions)
   */
  initSchoolStructure() {
    // 1. Floor Slabs (Ground, Floor 1, Floor 2, Floor 3, Rooftop)
    const floors = [
      { y: 0.0, name: 'Ground' },
      { y: 3.6, name: 'Floor 1' },
      { y: 7.2, name: 'Floor 2' },
      { y: 10.8, name: 'Floor 3' },
      { y: 14.4, name: 'Rooftop' }
    ];

    floors.forEach((f) => {
      const slabGeo = new THREE.BoxGeometry(30, 0.25, 30);
      const slab = new THREE.Mesh(slabGeo, this.floorMat);
      slab.position.set(85, f.y - 0.12, -147);
      slab.receiveShadow = true;
      this.group.add(slab);
    });

    // 2. Rooftop Parapet Safety Walls (at Y = 14.4 to 15.5)
    this.addStaticWall(70, 100, -132.5, -132, 14.4, 15.6, this.stairMat);
    this.addStaticWall(70, 100, -162, -161.5, 14.4, 15.6, this.stairMat);
    this.addStaticWall(70, 70.5, -162, -132, 14.4, 15.6, this.stairMat);
    this.addStaticWall(99.5, 100, -162, -132, 14.4, 15.6, this.stairMat);

    // Rooftop Mumty (Stair Kiosk at Y = 14.4 to 17.2)
    this.addStaticWall(71, 79, -153, -152.5, 14.4, 17.2, this.facadePlasterMat);
    this.addStaticWall(71, 71.5, -153, -141, 14.4, 17.2, this.facadePlasterMat);
    this.addStaticWall(78.5, 79, -153, -141, 14.4, 17.2, this.facadePlasterMat);

    // Mumty Roof
    const mumtyRoof = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.3, 12.5), this.stairMat);
    mumtyRoof.position.set(75, 17.2, -147);
    this.group.add(mumtyRoof);

    // Rooftop Sintex 2000L Water Tank
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(1.4, 1.4, 2.4, 16),
      new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.6 })
    );
    tank.position.set(88, 15.6, -155);
    tank.castShadow = true;
    this.group.add(tank);

    // Build floor-by-floor exterior walls and interior partitions
    this.buildGroundFloor();
    this.buildFirstFloor();
    this.buildSecondFloor();
    this.buildThirdFloor();
  }

  /**
   * FLOOR 0: GROUND FLOOR (Y = 0.0 to 3.6m)
   * Main entrance doors, reception lobby, staff room, Classroom 101
   */
  buildGroundFloor() {
    const y0 = 0.0;
    const y1 = 3.6;

    // Exterior East & West walls
    this.addStaticWall(69.5, 70.5, -162, -132, y0, y1, this.plinthMat);
    this.addStaticWall(99.5, 100.5, -162, -132, y0, y1, this.plinthMat);

    // Exterior North back wall
    this.addStaticWall(70, 100, -162.5, -161.5, y0, y1, this.plinthMat);

    // Exterior South Front Wall with Grand Entrance Opening at x: 82 to 88
    this.addStaticWall(70, 82, -132.5, -131.5, y0, y1, this.plinthMat);
    this.addStaticWall(88, 100, -132.5, -131.5, y0, y1, this.plinthMat);

    // Header over entrance doorway (Door height 2.8m, header 2.8 to 3.6)
    this.addStaticWall(82, 88, -132.5, -131.5, 2.8, y1, this.plinthMat);

    // Entrance Sign: "GROUND FLOOR: ADMISSION & ADMINISTRATION"
    const sign = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 0.6, 0.2),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a })
    );
    sign.position.set(85, 3.1, -131.3);
    this.group.add(sign);

    // Central Corridor Partitions:
    // West corridor wall (separates corridor from Classrooms & Staircase, leaves doorway into classroom at z: -154 to -156)
    this.addStaticWall(79.5, 80.5, -140, -132, y0, y1, this.dadoWallMat);
    this.addStaticWall(79.5, 80.5, -162, -156, y0, y1, this.dadoWallMat);
    this.addStaticWall(79.5, 80.5, -154, -142, y0, y1, this.dadoWallMat); // Entrance to staircase at z: -140 to -142

    // East corridor wall (separates corridor from Staff Room, leaves doorway at z: -138 to -140)
    this.addStaticWall(89.5, 90.5, -136, -132, y0, y1, this.dadoWallMat);
    this.addStaticWall(89.5, 90.5, -162, -140, y0, y1, this.dadoWallMat);

    // Noticeboard in reception lobby
    const nbTex = createNoticeboardTexture();
    const nbMesh = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.8, 0.1), new THREE.MeshStandardMaterial({ map: nbTex }));
    nbMesh.position.set(89.4, 1.8, -136);
    this.group.add(nbMesh);
  }

  /**
   * FLOOR 1: FIRST FLOOR (Y = 3.6 to 7.2m)
   * Science Lab, Classrooms 201 & 202, wide corridors
   */
  buildFirstFloor() {
    const y0 = 3.6;
    const y1 = 7.2;

    // Exterior Facade Walls
    this.addStaticWall(69.5, 70.5, -162, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(99.5, 100.5, -162, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(70, 100, -162.5, -161.5, y0, y1, this.facadePlasterMat);
    this.addStaticWall(70, 100, -132.5, -131.5, y0, y1, this.facadePlasterMat);

    // Corridor Partition Walls
    // West partition (leaves door opening at z: -153 to -155 into Science Lab)
    this.addStaticWall(79.5, 80.5, -142, -132, y0, y1, this.dadoWallMat);
    this.addStaticWall(79.5, 80.5, -153, -145, y0, y1, this.dadoWallMat);
    this.addStaticWall(79.5, 80.5, -162, -155, y0, y1, this.dadoWallMat);

    // East partition (leaves door opening into Classrooms at z: -140 to -142)
    this.addStaticWall(89.5, 90.5, -140, -132, y0, y1, this.dadoWallMat);
    this.addStaticWall(89.5, 90.5, -162, -142, y0, y1, this.dadoWallMat);

    // Dividing wall between Classroom 201 and 202
    this.addStaticWall(90, 100, -146.5, -145.5, y0, y1, this.dadoWallMat);
  }

  /**
   * FLOOR 2: SECOND FLOOR (Y = 7.2 to 10.8m)
   * School Library & Reading Room, Classrooms 301 & 302
   */
  buildSecondFloor() {
    const y0 = 7.2;
    const y1 = 10.8;

    // Exterior Facade Walls
    this.addStaticWall(69.5, 70.5, -162, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(99.5, 100.5, -162, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(70, 100, -162.5, -161.5, y0, y1, this.facadePlasterMat);
    this.addStaticWall(70, 100, -132.5, -131.5, y0, y1, this.facadePlasterMat);

    // West Partition Wall (doorway at z: -146 to -148 into Library)
    this.addStaticWall(79.5, 80.5, -146, -132, y0, y1, this.dadoWallMat);
    this.addStaticWall(79.5, 80.5, -162, -148, y0, y1, this.dadoWallMat);

    // East Partition Wall (doorway at z: -142 to -144 into Computer Lab)
    this.addStaticWall(89.5, 90.5, -142, -132, y0, y1, this.dadoWallMat);
    this.addStaticWall(89.5, 90.5, -162, -144, y0, y1, this.dadoWallMat);
  }

  /**
   * FLOOR 3: THIRD FLOOR / FOURTH LEVEL (Y = 10.8 to 14.4m)
   * Executive Suite, Conference Room, and The Principal's Cabin
   */
  buildThirdFloor() {
    const y0 = 10.8;
    const y1 = 14.4;

    // Exterior Facade Walls
    this.addStaticWall(69.5, 70.5, -162, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(99.5, 100.5, -162, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(70, 100, -162.5, -161.5, y0, y1, this.facadePlasterMat);
    this.addStaticWall(70, 100, -132.5, -131.5, y0, y1, this.facadePlasterMat);

    // Corridor & Suite Partitions:
    // West wall separating staircase from executive corridor
    this.addStaticWall(79.5, 80.5, -144, -132, y0, y1, this.facadePlasterMat);
    this.addStaticWall(79.5, 80.5, -162, -150, y0, y1, this.facadePlasterMat);

    // PRINCIPAL'S CABIN (East wing: x = 84 to 100, z = -146 to -162)
    // Front partition with double door breach opening at x: 89 to 92
    this.addStaticWall(83, 89, -146.5, -145.5, y0, y1, this.woodMat);
    this.addStaticWall(92, 100, -146.5, -145.5, y0, y1, this.woodMat);

    // Overhead lintel over Principal's door
    this.addStaticWall(89, 92, -146.5, -145.5, y0 + 2.7, y1, this.woodMat);

    // Brass Plaque over Cabin Door: "PRINCIPAL'S CABIN"
    const plaqueMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.45, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 })
    );
    plaqueMesh.position.set(90.5, y0 + 3.0, -145.4);
    this.group.add(plaqueMesh);
  }

  /**
   * 3D Physical Staircases connecting Ground -> Floor 1 -> Floor 2 -> Floor 3 -> Rooftop
   * Located at x: 72 to 78, z: -142 to -150
   */
  initStaircases() {
    const sx1 = 72.5;
    const sx2 = 77.5;
    const stairWidth = sx2 - sx1;
    const stairLen = 8.0; // from -142 to -150

    // Step dimensions
    const stepCount = 16;
    const stepHeight = 3.6 / stepCount;
    const stepDepth = stairLen / stepCount;

    // Flight 1: Ground -> Floor 1 (Y: 0 to 3.6m, ascending south to north: z = -142 to -150)
    for (let i = 0; i < stepCount; i++) {
      const stepY = i * stepHeight + stepHeight / 2;
      const stepZ = -142 - i * stepDepth - stepDepth / 2;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, stepHeight, stepDepth), this.stairMat);
      step.position.set(sx1 + stairWidth / 2, stepY, stepZ);
      step.receiveShadow = true;
      this.group.add(step);
    }

    // Flight 2: Floor 1 -> Floor 2 (Y: 3.6 to 7.2m, ascending north to south: z = -150 to -142)
    for (let i = 0; i < stepCount; i++) {
      const stepY = 3.6 + i * stepHeight + stepHeight / 2;
      const stepZ = -150 + i * stepDepth + stepDepth / 2;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, stepHeight, stepDepth), this.stairMat);
      step.position.set(sx1 + stairWidth / 2, stepY, stepZ);
      step.receiveShadow = true;
      this.group.add(step);
    }

    // Flight 3: Floor 2 -> Floor 3 (Y: 7.2 to 10.8m, ascending south to north: z = -142 to -150)
    for (let i = 0; i < stepCount; i++) {
      const stepY = 7.2 + i * stepHeight + stepHeight / 2;
      const stepZ = -142 - i * stepDepth - stepDepth / 2;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, stepHeight, stepDepth), this.stairMat);
      step.position.set(sx1 + stairWidth / 2, stepY, stepZ);
      step.receiveShadow = true;
      this.group.add(step);
    }

    // Flight 4: Floor 3 -> Rooftop (Y: 10.8 to 14.4m, ascending north to south: z = -150 to -142)
    for (let i = 0; i < stepCount; i++) {
      const stepY = 10.8 + i * stepHeight + stepHeight / 2;
      const stepZ = -150 + i * stepDepth + stepDepth / 2;
      const step = new THREE.Mesh(new THREE.BoxGeometry(stairWidth, stepHeight, stepDepth), this.stairMat);
      step.position.set(sx1 + stairWidth / 2, stepY, stepZ);
      step.receiveShadow = true;
      this.group.add(step);
    }

    // Staircase handrails along outer edge
    [0.0, 3.6, 7.2, 10.8].forEach((baseY) => {
      const railGeo = new THREE.CylinderGeometry(0.04, 0.04, 8.8, 8);
      const rail = new THREE.Mesh(railGeo, this.metalRailingMat);
      rail.position.set(sx2 - 0.1, baseY + 2.4, -146);
      rail.rotation.x = Math.PI / 8;
      this.group.add(rail);
    });
  }

  /**
   * Classroom, Lab, Library & Principal's Cabin Furniture
   */
  initInteriors() {
    // 1. Ground Floor Classrooms (Room 101)
    this.addStudentDesks(74, -158, 0.0);
    this.addBlackboard(77, 1.8, -161.4, 'MATHEMATICS - CLASS X', ['Pythagoras: a² + b² = c²', 'sin²θ + cos²θ = 1', 'Quadratic: ax² + bx + c = 0']);

    // 2. First Floor Science Lab
    this.addLabBenches(94, -154, 3.6);
    this.addBlackboard(94, 3.6 + 1.8, -161.4, 'CHEMISTRY & PHYSICS LAB', ['Photosynthesis: 6CO₂ + 6H₂O -> C₆H₁₂O₆ + 6O₂', 'Ohm\'s Law: V = I × R', 'F = m × a (Newton 2nd Law)']);

    // 3. Second Floor Library
    this.addLibraryShelves(94, -152, 7.2);
    this.addBlackboard(76, 7.2 + 1.8, -161.4, 'CENTRAL LIBRARY & STUDY ROOM', ['SILENCE PLEASE (कृपया शांति बनाए रखें)', 'Books issued: 14 Days limit', 'Daily Newspaper: Dainik Jagran / Tribune']);

    // 4. Third Floor Principal's Cabin Details & Final Safe Box
    this.initPrincipalCabin();
  }

  addStudentDesks(cx, cz, floorY) {
    [-2.2, 2.2].forEach((ox) => {
      [-1.8, 1.8].forEach((oz) => {
        // Wooden desk
        const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.75, 0.8), this.woodMat);
        desk.position.set(cx + ox, floorY + 0.38, cz + oz);
        desk.castShadow = true;
        this.group.add(desk);

        // Bench seat
        const bench = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.35), this.woodMat);
        bench.position.set(cx + ox, floorY + 0.22, cz + oz + 0.7);
        bench.castShadow = true;
        this.group.add(bench);
      });
    });
  }

  addLabBenches(cx, cz, floorY) {
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(6.5, 0.9, 1.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3 })
    );
    bench.position.set(cx, floorY + 0.45, cz);
    bench.castShadow = true;
    this.group.add(bench);

    // Beakers / Flasks
    [-2, 0, 2].forEach((bx) => {
      const flask = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 0.3, 10), this.glassMat);
      flask.position.set(cx + bx, floorY + 1.05, cz);
      this.group.add(flask);
    });
  }

  addLibraryShelves(cx, cz, floorY) {
    [-3.2, 3.2].forEach((ox) => {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.6, 5.5), this.woodMat);
      shelf.position.set(cx + ox, floorY + 1.3, cz);
      shelf.castShadow = true;
      this.group.add(shelf);
    });
  }

  addBlackboard(x, y, z, title, notes = []) {
    const tex = createChalkboardTexture(title, notes);
    const bb = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.0, 0.1), new THREE.MeshStandardMaterial({ map: tex }));
    bb.position.set(x, y, z);
    this.group.add(bb);
  }

  /**
   * Principal's Executive Suite on Floor 3
   */
  initPrincipalCabin() {
    const cabinY = 10.8;

    // 1. Executive Mahogany Desk
    const desk = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.82, 1.6),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.35 })
    );
    desk.position.set(91.5, cabinY + 0.41, -153);
    desk.castShadow = true;
    this.group.add(desk);

    // 2. High-Back Principal's Leather Chair
    const chair = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 1.4, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.5 })
    );
    chair.position.set(91.5, cabinY + 0.7, -154.5);
    chair.castShadow = true;
    this.group.add(chair);

    // 3. Visitor Armchairs
    [-0.9, 0.9].forEach((vx) => {
      const vChair = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.85, 0.7), this.woodMat);
      vChair.position.set(91.5 + vx, cabinY + 0.42, -151.2);
      this.group.add(vChair);
    });

    // 4. Trophy & Award Showcase on North Wall
    const showcase = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.4, 0.6), this.woodMat);
    showcase.position.set(91.5, cabinY + 1.6, -161.2);
    showcase.castShadow = true;
    this.group.add(showcase);

    // Gold Trophy Cups
    [-1.2, 0, 1.2].forEach((tx) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.08, 0.45, 12), this.goldMat);
      cup.position.set(91.5 + tx, cabinY + 2.0, -161.0);
      this.group.add(cup);
    });

    // 5. Final Safe Box (The Mission Objective) at (95, cabinY, -149)
    this.safeLocation = new THREE.Vector3(95, cabinY, -149);
    const safeBase = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.8, 1.0), this.woodMat);
    safeBase.position.set(95, cabinY + 0.4, -149);
    this.group.add(safeBase);

    this.safeBox = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.9, 0.8), this.metalSafeMat);
    this.safeBox.position.set(95, cabinY + 1.25, -149);
    this.safeBox.castShadow = true;
    this.group.add(this.safeBox);

    // Flashing green/red security LED diode
    this.safeDiode = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    this.safeDiode.position.set(95, cabinY + 1.55, -148.55);
    this.group.add(this.safeDiode);
  }

  /**
   * Sagar NPC (Mission Contact outside the school gate)
   */
  initSagarNPC() {
    this.sagarGroup = new THREE.Group();
    this.sagarGroup.position.copy(this.sagarLocation);

    // Character body
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }); // Bright orange jacket
    const denimMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.72, 0.35), jacketMat);
    torso.position.set(0, 1.25, 0);
    torso.castShadow = true;
    this.sagarGroup.add(torso);

    // Head & Glasses
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.28), skinMat);
    head.position.set(0, 1.82, 0);
    this.sagarGroup.add(head);

    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.08, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    glasses.position.set(0, 1.85, 0.16);
    this.sagarGroup.add(glasses);

    // Legs
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.24), denimMat);
      leg.position.set(lx, 0.45, 0);
      leg.castShadow = true;
      this.sagarGroup.add(leg);
    });

    // 3D Name Badge Sprite
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.roundRect(8, 8, 368, 112, 16);
    ctx.fill();
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 36px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SAGAR', 192, 54);

    ctx.fillStyle = '#f97316';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('MISSION 4 CONTACT', 192, 92);

    const spriteTex = new THREE.CanvasTexture(canvas);
    const spriteMat = new THREE.SpriteMaterial({ map: spriteTex, transparent: true });
    this.sagarBadge = new THREE.Sprite(spriteMat);
    this.sagarBadge.position.set(0, 2.5, 0);
    this.sagarBadge.scale.set(2.8, 0.95, 1);
    this.sagarGroup.add(this.sagarBadge);

    // Floating pulsing beacon ring
    const ringGeo = new THREE.RingGeometry(1.4, 1.8, 24);
    ringGeo.rotateX(-Math.PI / 2);
    this.sagarBeacon = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
    );
    this.sagarBeacon.position.set(0, 0.15, 0);
    this.sagarGroup.add(this.sagarBeacon);

    this.group.add(this.sagarGroup);
  }

  /**
   * Determine exact walkable ground / floor / stair height at (px, py, pz)
   */
  getGroundHeight(px, py, pz) {
    // Check if inside school compound building footprint (x: 70 to 100, z: -162 to -132)
    if (px >= 70 && px <= 100 && pz >= -162 && pz <= -132) {
      // 1. STAIRCASE WELL AT (x: 72.5 to 77.5, z: -142 to -150)
      if (px >= 72.0 && px <= 78.0 && pz <= -141.5 && pz >= -150.5) {
        // Flight 1: Ground -> Floor 1 (rising south to north from z = -142 to -150)
        if (py < 4.2) {
          const t = Math.max(0.0, Math.min(1.0, (-142 - pz) / 8.0));
          return t * 3.6;
        }
        // Flight 2: Floor 1 -> Floor 2 (rising north to south from z = -150 to -142)
        if (py >= 3.0 && py < 7.8) {
          const t = Math.max(0.0, Math.min(1.0, (pz - (-150)) / 8.0));
          return 3.6 + t * 3.6;
        }
        // Flight 3: Floor 2 -> Floor 3 (rising south to north from z = -142 to -150)
        if (py >= 6.8 && py < 11.4) {
          const t = Math.max(0.0, Math.min(1.0, (-142 - pz) / 8.0));
          return 7.2 + t * 3.6;
        }
        // Flight 4: Floor 3 -> Rooftop (rising north to south from z = -150 to -142)
        if (py >= 10.2) {
          const t = Math.max(0.0, Math.min(1.0, (pz - (-150)) / 8.0));
          return 10.8 + t * 3.6;
        }
      }

      // 2. HORIZONTAL FLOOR SLABS
      if (py >= 13.8) return 14.4; // Rooftop Terrace
      if (py >= 10.2) return 10.8; // Floor 3 (Principal's Suite)
      if (py >= 6.6)  return 7.2;  // Floor 2 (Library & Classrooms)
      if (py >= 3.0)  return 3.6;  // Floor 1 (Science Lab & Classrooms)
      return 0.0;                  // Floor 0 (Ground Floor)
    }

    return null;
  }

  getColliders() {
    return this.colliders;
  }

  getSagarLocation() {
    return this.sagarLocation;
  }

  getSafeLocation() {
    return this.safeLocation;
  }

  update(delta) {
    if (this.sagarBeacon) {
      const pulse = 1 + Math.sin(Date.now() * 0.005) * 0.18;
      this.sagarBeacon.scale.set(pulse, pulse, 1);
    }
    if (this.safeDiode) {
      this.safeDiode.visible = Math.sin(Date.now() * 0.008) > 0;
    }
  }
}
