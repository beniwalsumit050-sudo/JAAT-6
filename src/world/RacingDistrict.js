import * as THREE from 'three';
import { buildWorldCharacterProfile } from '../entities/characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from '../entities/characters/WorldCharacterBuilder.js';

/**
 * Procedural texture helpers for the Grand Hodal Racing District
 */
function createAsphaltTrackTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Deep racing grade dark bitumen
  ctx.fillStyle = '#1c1f26';
  ctx.fillRect(0, 0, 256, 256);

  // Micro gravel aggregate noise
  for (let i = 0; i < 2000; i++) {
    const x = Math.floor(Math.random() * 256);
    const y = Math.floor(Math.random() * 256);
    const r = Math.random();
    ctx.fillStyle = r > 0.6 ? '#2d3340' : (r > 0.3 ? '#16181e' : '#252932');
    ctx.fillRect(x, y, 1, 1);
  }

  // Subtle tire rubber groove streaks
  ctx.fillStyle = 'rgba(10, 12, 16, 0.28)';
  for (let i = 0; i < 6; i++) {
    const rx = 30 + i * 36;
    ctx.fillRect(rx, 0, 14, 256);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createCheckeredTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  const s = 16;
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#ffffff' : '#0f172a';
      ctx.fillRect(c * s, r * s, s, s);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createRumbleKerbTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  const s = 16;
  for (let c = 0; c < 4; c++) {
    ctx.fillStyle = c % 2 === 0 ? '#dc2626' : '#ffffff';
    ctx.fillRect(c * s, 0, s, 32);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createRaceSponsorBannerTexture(title, sub, bgColor, fgColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = fgColor;
  ctx.font = '900 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 256, 58);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText(sub, 256, 102);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Grand Hodal Racing District:
 * Massive open-world circuit district expanding North from NH-19 (z: -260 to -580, x: -160 to +160).
 * Features:
 * - 1.4 km drivable racing circuit with straights, hairpins, S-curves, and chicanes
 * - Dedicated starting grid with 8 grid positions & start/finish gantry
 * - Spectator grandstands, pit lane garages, race control tower, lighting pylons
 * - Continuous safety barriers & tire walls
 * - Connected to NH-19 via grand expressway interchange
 * - Himanshu contact NPC stationed near entrance
 */
export class RacingDistrict {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.group = new THREE.Group();

    // 20 High-precision Circuit Centerline Waypoints (Clockwise layout)
    this.waypoints = [
      new THREE.Vector3(0, 0.12, -290),    // WP 0: Start/Finish Line
      new THREE.Vector3(0, 0.12, -340),    // WP 1: Main Straight - High-Speed Sector
      new THREE.Vector3(0, 0.12, -400),    // WP 2: Main Straight - Turn 1 Braking Marker
      new THREE.Vector3(26, 0.12, -450),   // WP 3: Turn 1 (Fast Right Sweeper Entry)
      new THREE.Vector3(68, 0.12, -485),   // WP 4: Turn 2 (Sweeper Apex)
      new THREE.Vector3(118, 0.12, -500),  // WP 5: Eastern Acceleration Straight
      new THREE.Vector3(146, 0.12, -470),  // WP 6: Approach to "Desi Hairpin"
      new THREE.Vector3(134, 0.12, -425),  // WP 7: "Desi Hairpin" Apex (Technical 180° Turn)
      new THREE.Vector3(82, 0.12, -420),   // WP 8: Hairpin Exit onto Mid Straight
      new THREE.Vector3(30, 0.12, -425),   // WP 9: Mid Straight
      new THREE.Vector3(-30, 0.12, -445),  // WP 10: Turn 4 (Left Entry into S-Curves)
      new THREE.Vector3(-76, 0.12, -480),  // WP 11: Yamuna S-Curve Crest
      new THREE.Vector3(-120, 0.12, -500), // WP 12: Turn 5 (Right Curve to North Chicane)
      new THREE.Vector3(-144, 0.12, -460), // WP 13: North Chicane Entry
      new THREE.Vector3(-132, 0.12, -410), // WP 14: North Chicane (Sharp Left-Right Transition)
      new THREE.Vector3(-108, 0.12, -370), // WP 15: Chicane Exit
      new THREE.Vector3(-78, 0.12, -330),  // WP 16: Turn 7 (South-West Long Sweeper)
      new THREE.Vector3(-46, 0.12, -300),  // WP 17: Final Corner Entry
      new THREE.Vector3(-20, 0.12, -286),  // WP 18: Final Corner Apex
      new THREE.Vector3(-4, 0.12, -286)    // WP 19: Straightening up for Finish Straight
    ];

    // Starting Grid Slots (8 Staggered Pole Positions on Main Straight)
    this.startingGridSlots = [
      { id: 1, pos: new THREE.Vector3(2.4, 0.15, -302), heading: Math.PI },   // Pole Position (Facing North, -Z)
      { id: 2, pos: new THREE.Vector3(-2.4, 0.15, -308), heading: Math.PI },
      { id: 3, pos: new THREE.Vector3(2.4, 0.15, -314), heading: Math.PI },
      { id: 4, pos: new THREE.Vector3(-2.4, 0.15, -320), heading: Math.PI },
      { id: 5, pos: new THREE.Vector3(2.4, 0.15, -326), heading: Math.PI },
      { id: 6, pos: new THREE.Vector3(-2.4, 0.15, -332), heading: Math.PI },
      { id: 7, pos: new THREE.Vector3(2.4, 0.15, -338), heading: Math.PI },
      { id: 8, pos: new THREE.Vector3(-2.4, 0.15, -344), heading: Math.PI }    // Slot 8
    ];

    this.initMaterials();
    this.initTerrainBase();
    this.initHighwayConnection();
    this.initCircuitTrack();
    this.initStartFinishGantry();
    this.initGrandstands();
    this.initPitLaneAndGarages();
    this.initRaceControlTower();
    this.initLightingTowers();
    this.initSponsorBanners();
    this.initHimanshuStation();

    this.scene.add(this.group);
  }

  initMaterials() {
    const trackTex = createAsphaltTrackTexture();
    trackTex.repeat.set(2, 8);
    this.trackMat = new THREE.MeshStandardMaterial({
      map: trackTex,
      color: 0x22262e,
      roughness: 0.78,
      metalness: 0.15
    });

    const checkeredTex = createCheckeredTexture();
    checkeredTex.repeat.set(8, 2);
    this.checkeredMat = new THREE.MeshStandardMaterial({
      map: checkeredTex,
      roughness: 0.5,
      metalness: 0.1
    });

    const kerbTex = createRumbleKerbTexture();
    kerbTex.repeat.set(6, 1);
    this.kerbMat = new THREE.MeshStandardMaterial({
      map: kerbTex,
      roughness: 0.65
    });

    this.barrierMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      metalness: 0.8,
      roughness: 0.25
    });

    this.tireWallMat = new THREE.MeshStandardMaterial({
      color: 0x18181b,
      roughness: 0.95
    });

    this.grassMat = new THREE.MeshStandardMaterial({
      color: 0x2d4f26,
      roughness: 0.95
    });

    this.concreteMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      roughness: 0.85
    });
  }

  initTerrainBase() {
    // Dedicated 420m x 420m green countryside ground plate covering the entire racing district
    const plateGeo = new THREE.PlaneGeometry(420, 420);
    plateGeo.rotateX(-Math.PI / 2);
    const plateMesh = new THREE.Mesh(plateGeo, this.grassMat);
    plateMesh.position.set(0, 0.05, -430);
    plateMesh.receiveShadow = true;
    this.group.add(plateMesh);

    // Peripheral agricultural plots surrounding the speedway
    const mustardMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.9 });
    const fields = [
      { x: -170, z: -320, w: 80, d: 90 },
      { x: -170, z: -520, w: 80, d: 110 },
      { x: 170, z: -340, w: 90, d: 100 },
      { x: 170, z: -530, w: 90, d: 110 },
      { x: 0, z: -630, w: 320, d: 80 }
    ];

    fields.forEach((f) => {
      const fGeo = new THREE.PlaneGeometry(f.w, f.d);
      fGeo.rotateX(-Math.PI / 2);
      const fMesh = new THREE.Mesh(fGeo, mustardMat);
      fMesh.position.set(f.x, 0.06, f.z);
      fMesh.receiveShadow = true;
      this.group.add(fMesh);
    });
  }

  initHighwayConnection() {
    // Connect NH-19 (ending around z: -240) to Circuit Gateway at z: -275
    const linkLen = 42;
    const linkWidth = 24;
    const linkGeo = new THREE.PlaneGeometry(linkWidth, linkLen);
    linkGeo.rotateX(-Math.PI / 2);
    const linkMesh = new THREE.Mesh(linkGeo, this.trackMat);
    linkMesh.position.set(0, 0.11, -258);
    linkMesh.receiveShadow = true;
    this.group.add(linkMesh);

    // Grand Entrance Arch across highway
    const archMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.6, metalness: 0.3 });
    const archPillarGeo = new THREE.BoxGeometry(1.6, 7.5, 1.6);

    const leftPillar = new THREE.Mesh(archPillarGeo, archMat);
    leftPillar.position.set(-13, 3.75, -265);
    this.group.add(leftPillar);

    const rightPillar = new THREE.Mesh(archPillarGeo, archMat);
    rightPillar.position.set(13, 3.75, -265);
    this.group.add(rightPillar);

    const topBeam = new THREE.Mesh(new THREE.BoxGeometry(28, 1.8, 1.8), archMat);
    topBeam.position.set(0, 7.2, -265);
    this.group.add(topBeam);

    // Welcome Banner
    const bannerTex = createRaceSponsorBannerTexture(
      'GRAND HODAL SPEEDWAY',
      'WELCOME TO HARYANA INTERNATIONAL RACING CIRCUIT',
      '#1e3a8a',
      '#ffffff'
    );
    const bannerMesh = new THREE.Mesh(
      new THREE.BoxGeometry(24, 2.2, 0.3),
      new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 })
    );
    bannerMesh.position.set(0, 5.4, -264.8);
    this.group.add(bannerMesh);

    // Colliders for entrance arch pillars
    this.colliders.push(
      { minX: -14.2, maxX: -11.8, minZ: -266.2, maxZ: -263.8 },
      { minX: 11.8, maxX: 14.2, minZ: -266.2, maxZ: -263.8 }
    );
  }

  initCircuitTrack() {
    const trackWidth = 15.0;
    const n = this.waypoints.length;

    // Generate asphalt road quads and safety barriers connecting each waypoint to the next
    for (let i = 0; i < n; i++) {
      const p1 = this.waypoints[i];
      const p2 = this.waypoints[(i + 1) % n];

      const dir = new THREE.Vector3().subVectors(p2, p1);
      const segLen = dir.length();
      dir.normalize();

      const normal = new THREE.Vector3(-dir.z, 0, dir.x); // Perpendicular lateral vector
      const angle = Math.atan2(dir.x, dir.z);
      const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);

      // 1. Asphalt Track Segment
      const segGeo = new THREE.PlaneGeometry(trackWidth, segLen + 0.5);
      segGeo.rotateX(-Math.PI / 2);
      const segMesh = new THREE.Mesh(segGeo, this.trackMat);
      segMesh.position.set(mid.x, 0.10, mid.z);
      segMesh.rotation.y = angle;
      segMesh.receiveShadow = true;
      this.group.add(segMesh);

      // White boundary lines
      [-trackWidth / 2 + 0.3, trackWidth / 2 - 0.3].forEach((offset) => {
        const lineGeo = new THREE.PlaneGeometry(0.25, segLen + 0.5);
        lineGeo.rotateX(-Math.PI / 2);
        const lineMesh = new THREE.Mesh(lineGeo, new THREE.MeshBasicMaterial({ color: 0xffffff }));
        lineMesh.position.set(mid.x + normal.x * offset, 0.12, mid.z + normal.z * offset);
        lineMesh.rotation.y = angle;
        this.group.add(lineMesh);
      });

      // 2. Continuous Armco Steel Crash Barriers along Outer and Inner perimeters
      [-trackWidth / 2 - 0.6, trackWidth / 2 + 0.6].forEach((offset) => {
        const barrierGeo = new THREE.BoxGeometry(0.35, 1.1, segLen + 0.4);
        const barrier = new THREE.Mesh(barrierGeo, this.barrierMat);
        barrier.position.set(mid.x + normal.x * offset, 0.55 + 0.1, mid.z + normal.z * offset);
        barrier.rotation.y = angle;
        barrier.castShadow = true;
        barrier.receiveShadow = true;
        this.group.add(barrier);

        // Add barrier segment to world colliders
        const bx = mid.x + normal.x * offset;
        const bz = mid.z + normal.z * offset;
        const pad = Math.max(2.5, segLen / 2);
        this.colliders.push({
          minX: bx - pad,
          maxX: bx + pad,
          minZ: bz - pad,
          maxZ: bz + pad,
          isBarrier: true
        });
      });

      // 3. Red & White Rumble Kerbs on corner entries
      const isCorner = (i >= 3 && i <= 8) || (i >= 10 && i <= 15) || (i >= 17 && i <= 19);
      if (isCorner) {
        [-trackWidth / 2 - 0.2, trackWidth / 2 + 0.2].forEach((offset) => {
          const kerbGeo = new THREE.PlaneGeometry(1.2, segLen);
          kerbGeo.rotateX(-Math.PI / 2);
          const kerbMesh = new THREE.Mesh(kerbGeo, this.kerbMat);
          kerbMesh.position.set(mid.x + normal.x * offset, 0.115, mid.z + normal.z * offset);
          kerbMesh.rotation.y = angle;
          this.group.add(kerbMesh);
        });

        // Stacked Tire Wall behind barrier on apex
        if (i === 4 || i === 7 || i === 11 || i === 14) {
          this.createTireWall(mid.x + normal.x * (trackWidth / 2 + 2.0), mid.z + normal.z * (trackWidth / 2 + 2.0), segLen * 0.8, angle);
        }
      }
    }
  }

  createTireWall(x, z, length, angle) {
    const group = new THREE.Group();
    group.position.set(x, 0.1, z);
    group.rotation.y = angle;

    const count = Math.max(3, Math.floor(length / 1.4));
    for (let i = 0; i < count; i++) {
      const tx = 0;
      const tz = -length / 2 + i * 1.4;

      // 3 stacked tires
      for (let ty = 0; ty < 3; ty++) {
        const tireGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.35, 12);
        const tire = new THREE.Mesh(tireGeo, this.tireWallMat);
        tire.position.set(tx, 0.2 + ty * 0.36, tz);
        tire.castShadow = true;
        group.add(tire);
      }
    }
    this.group.add(group);
  }

  initStartFinishGantry() {
    const gantry = new THREE.Group();
    gantry.position.set(0, 0, -290);

    // 1. Checkered Finish Line Strip on Asphalt
    const finishLineGeo = new THREE.PlaneGeometry(15.0, 3.2);
    finishLineGeo.rotateX(-Math.PI / 2);
    const finishLine = new THREE.Mesh(finishLineGeo, this.checkeredMat);
    finishLine.position.set(0, 0.13, 0);
    gantry.add(finishLine);

    // 2. High-Tech Overhead Start Gantry Arch
    const trussMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.2 });
    const postGeo = new THREE.CylinderGeometry(0.35, 0.4, 9.5, 8);

    const leftPost = new THREE.Mesh(postGeo, trussMat);
    leftPost.position.set(-8.8, 4.75, 0);
    leftPost.castShadow = true;
    gantry.add(leftPost);

    const rightPost = new THREE.Mesh(postGeo, trussMat);
    rightPost.position.set(8.8, 4.75, 0);
    rightPost.castShadow = true;
    gantry.add(rightPost);

    const crossTruss = new THREE.Mesh(new THREE.BoxGeometry(19.2, 1.4, 1.4), trussMat);
    crossTruss.position.set(0, 8.8, 0);
    crossTruss.castShadow = true;
    gantry.add(crossTruss);

    // 3. Five Start Light Pods (Formula 1 / MotoGP Style)
    this.startLights = [];
    for (let i = -2; i <= 2; i++) {
      const podGroup = new THREE.Group();
      podGroup.position.set(i * 1.8, 7.8, 0.2);

      const housing = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.8, 0.4), this.tireWallMat);
      podGroup.add(housing);

      const bulbGeo = new THREE.SphereGeometry(0.24, 12, 12);
      const bulbMat = new THREE.MeshBasicMaterial({ color: 0xef4444 }); // Default red
      const bulb = new THREE.Mesh(bulbGeo, bulbMat);
      bulb.position.set(0, 0, 0.22);
      podGroup.add(bulb);

      this.startLights.push(bulb);
      gantry.add(podGroup);
    }

    // 4. Staggered Starting Grid Boxes painted on track
    for (let slot = 0; slot < this.startingGridSlots.length; slot++) {
      const slotData = this.startingGridSlots[slot];
      const boxGeo = new THREE.PlaneGeometry(3.2, 5.5);
      boxGeo.rotateX(-Math.PI / 2);
      const boxMesh = new THREE.Mesh(boxGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.4 }));
      boxMesh.position.set(slotData.pos.x, 0.12, slotData.pos.z);
      this.group.add(boxMesh);
    }

    this.group.add(gantry);
  }

  initGrandstands() {
    // 1. Main Straight Grandstand (West side, opposite Pit Lane)
    this.createGrandstand(-18, -350, 65, 4, 0);

    // 2. Hairpin Grandstand (Turn 3 East)
    this.createGrandstand(145, -425, 45, 3, Math.PI / 2);

    // 3. Yamuna S-Curves Grandstand (Turn 5 North-West)
    this.createGrandstand(-135, -515, 50, 3, -Math.PI / 4);
  }

  createGrandstand(x, z, width, tiers, rotY) {
    const stand = new THREE.Group();
    stand.position.set(x, 0.1, z);
    stand.rotation.y = rotY;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.7 }); // Desi saffron seats
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }); // Blue canopy roof

    const tierDepth = 2.4;
    const tierHeight = 1.1;

    for (let t = 0; t < tiers; t++) {
      // Step riser
      const riserGeo = new THREE.BoxGeometry(width, (t + 1) * tierHeight, tierDepth);
      const riser = new THREE.Mesh(riserGeo, frameMat);
      riser.position.set(0, ((t + 1) * tierHeight) / 2, -t * tierDepth);
      riser.castShadow = true;
      stand.add(riser);

      // Seats row
      const seatGeo = new THREE.BoxGeometry(width - 1.0, 0.15, tierDepth * 0.7);
      const seatRow = new THREE.Mesh(seatGeo, seatMat);
      seatRow.position.set(0, (t + 1) * tierHeight + 0.08, -t * tierDepth);
      stand.add(seatRow);

      // Spectator dummies along row
      const spectatorCount = Math.floor(width / 3.2);
      for (let s = 0; s < spectatorCount; s++) {
        const sx = -width / 2 + 1.8 + s * 3.0 + (Math.random() - 0.5) * 0.8;
        const shirtColor = [0xdc2626, 0x16a34a, 0xfacc15, 0x9333ea, 0x0284c7][Math.floor(Math.random() * 5)];
        const specMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.48, 0.72, 0.35),
          new THREE.MeshStandardMaterial({ color: shirtColor })
        );
        specMesh.position.set(sx, (t + 1) * tierHeight + 0.44, -t * tierDepth);
        stand.add(specMesh);

        const headMesh = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 8),
          new THREE.MeshStandardMaterial({ color: 0xb97a38 })
        );
        headMesh.position.set(sx, (t + 1) * tierHeight + 0.90, -t * tierDepth);
        stand.add(headMesh);
      }
    }

    // Overhead protective canopy
    const canopyGeo = new THREE.BoxGeometry(width + 2, 0.2, tiers * tierDepth + 3);
    const canopy = new THREE.Mesh(canopyGeo, roofMat);
    canopy.position.set(0, tiers * tierHeight + 4.2, -(tiers * tierDepth) / 2);
    canopy.rotation.x = 0.08;
    canopy.castShadow = true;
    stand.add(canopy);

    this.group.add(stand);

    // Grandstand collider
    this.colliders.push({
      minX: x - width / 2 - 1.0,
      maxX: x + width / 2 + 1.0,
      minZ: z - tiers * tierDepth - 2.0,
      maxZ: z + 2.0
    });
  }

  initPitLaneAndGarages() {
    const pitGroup = new THREE.Group();
    pitGroup.position.set(16, 0.1, -340);

    // Pit Lane Asphalt Strip
    const pitLaneGeo = new THREE.PlaneGeometry(10, 80);
    pitLaneGeo.rotateX(-Math.PI / 2);
    const pitLane = new THREE.Mesh(pitLaneGeo, this.trackMat);
    pitLane.position.set(0, 0.02, 0);
    pitGroup.add(pitLane);

    // Pit Wall separating pit lane from main track
    const wallGeo = new THREE.BoxGeometry(0.8, 1.2, 80);
    const pitWall = new THREE.Mesh(wallGeo, this.concreteMat);
    pitWall.position.set(-5.4, 0.6, 0);
    pitWall.castShadow = true;
    pitGroup.add(pitWall);

    // 4 Pit Garages
    const garageMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
    const shutterMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 });

    for (let g = 0; g < 4; g++) {
      const gz = -30 + g * 20;

      // Garage structure
      const gMesh = new THREE.Mesh(new THREE.BoxGeometry(12, 5.2, 18), garageMat);
      gMesh.position.set(11, 2.6, gz);
      gMesh.castShadow = true;
      pitGroup.add(gMesh);

      // Rollup shutter
      const shutMesh = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3.8, 14), shutterMat);
      shutMesh.position.set(4.9, 1.9, gz);
      pitGroup.add(shutMesh);

      // Sponsor signboard over garage
      const sTex = createRaceSponsorBannerTexture(
        ['ROYAL BULLET WORKS', 'BMW M-PERFORMANCE', 'MURRAH DESI POWER', 'HODAL EXPRESS'][g],
        `PIT BAY 0${g + 1}`,
        ['#b91c1c', '#1d4ed8', '#15803d', '#d97706'][g],
        '#ffffff'
      );
      const signMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 1.4, 14),
        new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.4 })
      );
      signMesh.position.set(4.8, 4.4, gz);
      pitGroup.add(signMesh);
    }

    this.group.add(pitGroup);

    this.colliders.push({
      minX: 16 + 4.0,
      maxX: 16 + 18.0,
      minZ: -340 - 45,
      maxZ: -340 + 45
    });
  }

  initRaceControlTower() {
    const tower = new THREE.Group();
    tower.position.set(24, 0.1, -290);

    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, metalness: 0.9, transparent: true, opacity: 0.75 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6, metalness: 0.4 });

    // Ground Floor: Operations Office
    const gf = new THREE.Mesh(new THREE.BoxGeometry(10, 4.2, 10), steelMat);
    gf.position.set(0, 2.1, 0);
    gf.castShadow = true;
    tower.add(gf);

    // 1st Floor: Glass Observation Deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(11.2, 3.8, 11.2), glassMat);
    deck.position.set(0, 6.1, 0);
    tower.add(deck);

    // Roof & Broadcast Antenna
    const roof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.6, 12), steelMat);
    roof.position.set(0, 8.3, 0);
    tower.add(roof);

    const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 8.0, 8), steelMat);
    antenna.position.set(0, 12.3, 0);
    tower.add(antenna);

    this.group.add(tower);

    this.colliders.push({
      minX: 18,
      maxX: 30,
      minZ: -296,
      maxZ: -284
    });
  }

  initLightingTowers() {
    const towerPositions = [
      { x: -14, z: -300 },
      { x: -14, z: -400 },
      { x: 35, z: -480 },
      { x: 120, z: -520 },
      { x: 155, z: -440 },
      { x: 30, z: -405 },
      { x: -90, z: -460 },
      { x: -140, z: -360 }
    ];

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.8, roughness: 0.3 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    towerPositions.forEach((tp) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, 20.0, 8), poleMat);
      p.position.set(tp.x, 10.0, tp.z);
      p.castShadow = true;
      this.group.add(p);

      // Floodlight head rack
      const rack = new THREE.Mesh(new THREE.BoxGeometry(3.5, 1.2, 1.2), poleMat);
      rack.position.set(tp.x, 19.8, tp.z);
      this.group.add(rack);

      const lamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 0.3), lampMat);
      lamp.position.set(tp.x, 19.8, tp.z + 0.6);
      this.group.add(lamp);

      // Light beam
      const light = new THREE.PointLight(0xfff5ea, 1.2, 45);
      light.position.set(tp.x, 19.0, tp.z);
      this.group.add(light);
    });
  }

  initSponsorBanners() {
    const bannerConfigs = [
      { text: 'JAAT-6 CHAMPIONSHIP', sub: 'HARYANA SPEEDWAY 2026', x: 0, z: -370, rotY: 0 },
      { text: 'MURRAH MOTORS', sub: 'DESI HIGH TORQUE RACING', x: 110, z: -490, rotY: Math.PI / 4 },
      { text: 'ROYAL BULLET 350', sub: 'THE UNRIVALED THUMP', x: -100, z: -480, rotY: -Math.PI / 4 }
    ];

    bannerConfigs.forEach((cfg) => {
      const bTex = createRaceSponsorBannerTexture(cfg.text, cfg.sub, '#b91c1c', '#ffffff');
      const bridge = new THREE.Group();
      bridge.position.set(cfg.x, 0.1, cfg.z);
      bridge.rotation.y = cfg.rotY;

      // Overhead banner plate
      const banner = new THREE.Mesh(
        new THREE.BoxGeometry(16, 2.4, 0.4),
        new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.4 })
      );
      banner.position.set(0, 6.2, 0);
      bridge.add(banner);

      // Side steel support poles
      [-8.5, 8.5].forEach((px) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 6.5, 8), this.barrierMat);
        pole.position.set(px, 3.25, 0);
        bridge.add(pole);
      });

      this.group.add(bridge);
    });
  }

  /**
   * Himanshu - Grand Hodal Racing Championship Organizer
   * Stationed on the entrance plaza near the Speedway Welcome Arch (-15, 0.1, -270)
   */
  initHimanshuStation() {
    const station = new THREE.Group();
    station.position.set(-15, 0.1, -270);

    // 1. Cyan & Gold Glowing Championship Beacon
    const beamGeo = new THREE.CylinderGeometry(0.35, 0.35, 12, 16);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    });
    this.beaconMesh = new THREE.Mesh(beamGeo, beamMat);
    this.beaconMesh.position.set(0, 6.0, 0);
    station.add(this.beaconMesh);

    // Checkered Flag Crest
    const crestGeo = new THREE.OctahedronGeometry(0.65, 0);
    const crestMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      emissive: 0x0891b2,
      emissiveIntensity: 0.8,
      metalness: 0.8,
      roughness: 0.2
    });
    this.crestMesh = new THREE.Mesh(crestGeo, crestMat);
    this.crestMesh.position.set(0, 2.4, 0);
    station.add(this.crestMesh);

    // 2. Procedural Himanshu Character Model
    const npcGroup = new THREE.Group();
    npcGroup.position.set(0, 0, 0);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xba7b3b, roughness: 0.6 });
    const raceJacketMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.5 }); // Blue motorsport team jacket
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 }); // Black racing slacks
    const capMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 }); // Red team cap

    // Body / Jacket
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.32), raceJacketMat);
    body.position.set(0, 0.95, 0);
    body.castShadow = true;
    npcGroup.add(body);

    // Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), skinMat);
    head.position.set(0, 1.45, 0);
    npcGroup.add(head);

    // Racing Cap
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.12, 10), capMat);
    cap.position.set(0, 1.60, 0);
    npcGroup.add(cap);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.22), capMat);
    visor.position.set(0, 1.56, 0.18);
    npcGroup.add(visor);

    // Legs
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), pantsMat);
      leg.position.set(lx, 0.32, 0);
      npcGroup.add(leg);
    });

    // Arms with clipboard / race starter flag
    [-0.32, 0.32].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.12), raceJacketMat);
      arm.position.set(ax, 0.95, 0);
      npcGroup.add(arm);
    });

    // Clipboard in left hand
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.04), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    board.position.set(-0.35, 0.95, 0.22);
    board.rotation.x = -0.4;
    npcGroup.add(board);

    // 3D Name Badge Sprite: HIMANSHU - RACING ORGANIZER
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 384;
    badgeCanvas.height = 96;
    const bCtx = badgeCanvas.getContext('2d');
    bCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    bCtx.roundRect(12, 12, 360, 72, 16);
    bCtx.fill();
    bCtx.strokeStyle = '#06b6d4';
    bCtx.lineWidth = 4;
    bCtx.stroke();
    bCtx.fillStyle = '#ffffff';
    bCtx.font = 'bold 26px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.fillText('HIMANSHU', 192, 44);
    bCtx.fillStyle = '#06b6d4';
    bCtx.font = 'bold 16px sans-serif';
    bCtx.fillText('RACING ORGANIZER', 192, 68);

    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    const badgeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex, transparent: true }));
    badgeSprite.scale.set(3.4, 0.85, 1);
    badgeSprite.position.set(0, 2.15, 0);
    npcGroup.add(badgeSprite);

    station.add(npcGroup);
    this.group.add(station);
  }

  update(delta) {
    if (this.beaconMesh && this.crestMesh) {
      this.beaconMesh.rotation.y += delta * 0.8;
      this.crestMesh.rotation.y += delta * 1.5;
      this.crestMesh.position.y = 2.4 + Math.sin(performance.now() * 0.003) * 0.2;
    }
  }

  setStartLights(phase) {
    // phase: 0 = off, 1 = red 1, 2 = red 2, 3 = red 3, 4 = all green, 5 = cleared
    if (!this.startLights) return;

    if (phase === 4) {
      // All green! GO!
      this.startLights.forEach((bulb) => {
        bulb.material.color.setHex(0x22c55e);
      });
    } else if (phase === 0 || phase === 5) {
      // Off
      this.startLights.forEach((bulb) => {
        bulb.material.color.setHex(0x334155);
      });
    } else {
      // Red countdown
      this.startLights.forEach((bulb) => {
        bulb.material.color.setHex(0xef4444);
      });
    }
  }

  getWaypoints() {
    return this.waypoints;
  }

  getStartingGridSlots() {
    return this.startingGridSlots;
  }

  getColliders() {
    return this.colliders;
  }
}
