import * as THREE from 'three';
import { POOL_FEMALE_PROFILES, buildFemalePoolNPC } from '../entities/characters/FemaleNPCBuilder.js';

/**
 * Generates crisp pool mosaic tile CanvasTexture
 */
function createPoolTileTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 0, 128, 128);

  const step = 16;
  for (let y = 0; y < 128; y += step) {
    for (let x = 0; x < 128; x += step) {
      const shade = ((x + y) / step) % 2 === 0 ? '#0369a1' : '#0ea5e9';
      ctx.fillStyle = shade;
      ctx.fillRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 4);
  return tex;
}

/**
 * Generates travertine / marble resort deck stone texture
 */
function createResortDeckTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e7e0d2';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = 'rgba(148, 134, 114, 0.35)';
  ctx.lineWidth = 2;
  for (let y = 0; y <= 128; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
  }
  for (let x = 0; x <= 128; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 12);
  return tex;
}

/**
 * Generates illuminated Resort Entrance Sign texture
 */
function createResortSignTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, '#0c4a6e');
  grad.addColorStop(0.5, '#0369a1');
  grad.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#fef08a';
  ctx.font = '900 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HODAL ROYAL OASIS', 256, 54);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('LUXURY SWIMMING POOL & RESORT LOUNGE', 256, 94);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * SwimmingPoolZone: "HODAL ROYAL OASIS LUXURY POOL & RESORT"
 * ---------------------------------------------------------
 * Relocated to (X: -230, Z: -85) in West-Northwest Hodal — 346m away from Rickky Arena (45, 125).
 * Features:
 * - Spacious 78m x 68m resort complex with marble/travertine stone deck & entrance arch
 * - Large 32m x 16m Main Swimming Pool + Separate 14m x 11m Shallow Relaxation Pool w/ waterfall
 * - Poolside Lounge Bar, Changing Cabanas, Outdoor Showers, Sunbeds & Umbrellas, Palm Trees
 * - 10 Individually Distinguishable Adult Female NPCs (Elena, Kiara, Meera, Zara, Anaya, Riya, Sofia, Naina, Tara, Aisha)
 * - Activity-triggered NAAL NACHNA soundtrack (does NOT trigger merely by driving past outside)
 * - Distance-based LOD & animation culling for smooth 60 FPS on MX330 / Intel UHD
 */
export class SwimmingPoolZone {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.detailGroup = new THREE.Group(); // LOD-culled when player is > 160m away
    this.group.add(this.detailGroup);

    // Final relocated coordinates (far West-Northwest of town, ~346m from Rickky Arena)
    this.centerX = -230;
    this.centerZ = -85;
    this.deckY = 0.25;
    this.waterY = -0.05;

    // Estate dimensions (78m wide in X, 68m deep in Z)
    this.estateHalfW = 39;
    this.estateHalfD = 34;

    // Main Olympic/Resort Pool dimensions (32m x 16m)
    this.mainPool = {
      cx: this.centerX - 6,
      cz: this.centerZ - 6,
      w: 32,
      l: 16
    };

    // Separate Shallow Relaxation Pool (14m x 11m)
    this.relaxPool = {
      cx: this.centerX - 10,
      cz: this.centerZ + 18,
      w: 14,
      l: 11
    };

    // Backward-compatible accessors
    this.poolWidth = this.mainPool.w;
    this.poolLength = this.mainPool.l;

    // Key Interactive Locations
    this.entrancePos = new THREE.Vector3(this.centerX + 35, this.deckY, this.centerZ);
    this.receptionPos = new THREE.Vector3(this.centerX + 31, this.deckY, this.centerZ - 2);
    this.cabanaPos = new THREE.Vector3(this.centerX + 26, this.deckY, this.centerZ - 22);
    this.barPos = new THREE.Vector3(this.centerX + 22, this.deckY, this.centerZ + 18);

    this.colliders = [];
    this.rings = [];
    this.adultNPCs = [];
    this.sunbedSpots = [];
    this.walkWaypoints = [];
    this.time = 0;

    // Pool Activity & Music state
    this.isPoolActivityActive = false;
    this.isChallengeActive = false;
    this.collectedRings = 0;

    this.initResortFoundationAndPools();
    this.initArchitectureAndAmenities();
    this.initPalmsAndLighting();
    this.init10AdultFemaleNPCs();
    this.initPoolPartyChallengeRings();

    this.scene.add(this.group);
  }

  addBoxCollider(minX, maxX, minZ, maxZ, maxY = 4.0) {
    this.colliders.push({ minX, maxX, minY: 0, maxY, minZ, maxZ });
  }

  initResortFoundationAndPools() {
    const cx = this.centerX;
    const cz = this.centerZ;
    const hw = this.estateHalfW;
    const hd = this.estateHalfD;

    const deckMat = new THREE.MeshStandardMaterial({
      map: createResortDeckTexture(),
      roughness: 0.65,
      metalness: 0.05
    });
    const copingMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });
    const tileMat = new THREE.MeshStandardMaterial({
      map: createPoolTileTexture(),
      roughness: 0.22,
      metalness: 0.10
    });

    // 1. Stone Deck Aprons Framing Both Pools (4 crisp perimeter deck slabs around main pool & relax pool)
    // Full base grass/stone skirt underneath estate so terrain hills never poke through
    const foundationSkirt = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2 + 4, 0.9, hd * 2 + 4),
      new THREE.MeshStandardMaterial({ color: 0x948c7d, roughness: 0.85 })
    );
    foundationSkirt.position.set(cx, -0.46, cz);
    foundationSkirt.receiveShadow = true;
    this.group.add(foundationSkirt);

    // Raised Solid Stone Deck surrounding pool basins (carved cleanly with slabs)
    const addDeckSlab = (minX, maxX, minZ, maxZ) => {
      const w = maxX - minX;
      const d = maxZ - minZ;
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.50, d), deckMat);
      mesh.position.set((minX + maxX) / 2, this.deckY - 0.25, (minZ + maxZ) / 2);
      mesh.receiveShadow = true;
      this.group.add(mesh);
    };

    const mp = this.mainPool;
    const rp = this.relaxPool;
    const mpMinX = mp.cx - mp.w / 2;
    const mpMaxX = mp.cx + mp.w / 2;
    const mpMinZ = mp.cz - mp.l / 2;
    const mpMaxZ = mp.cz + mp.l / 2;

    const rpMinX = rp.cx - rp.w / 2;
    const rpMaxX = rp.cx + rp.w / 2;
    const rpMinZ = rp.cz - rp.l / 2;
    const rpMaxZ = rp.cz + rp.l / 2;

    // North deck, West deck, East Grand Patio, Middle promenade, South deck, Gap slabs
    addDeckSlab(cx - hw, cx + hw, cz - hd, mpMinZ);
    addDeckSlab(cx - hw, mpMinX, mpMinZ, mpMaxZ);
    addDeckSlab(mpMaxX, cx + hw, mpMinZ, mpMaxZ);
    addDeckSlab(cx - hw, cx + hw, mpMaxZ, rpMinZ);
    addDeckSlab(cx - hw, rpMinX, rpMinZ, rpMaxZ);
    addDeckSlab(rpMaxX, cx + hw, rpMinZ, rpMaxZ);
    addDeckSlab(cx - hw, cx + hw, rpMaxZ, cz + hd);

    // Entry Ramp & Parking Apron on East side connecting smoothly to Road (X: -191 -> -177)
    const entryApron = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.22, 18),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
    );
    entryApron.position.set(cx + hw + 7, 0.04, cz);
    entryApron.receiveShadow = true;
    this.group.add(entryApron);

    const entrySlope = new THREE.Mesh(
      new THREE.BoxGeometry(4.0, 0.24, 10),
      deckMat
    );
    entrySlope.position.set(cx + hw + 1.2, 0.13, cz);
    entrySlope.rotation.z = -0.06;
    this.group.add(entrySlope);

    // 2. Helper to build a tiled pool basin + steps + coping + animated water
    const buildPoolBasin = (poolCfg, depth, isShallow = false) => {
      const { cx: px, cz: pz, w, l } = poolCfg;

      const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, l), tileMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.set(px, -depth, pz);
      floor.receiveShadow = true;
      this.group.add(floor);

      const wallH = depth + this.deckY;
      const wallY = -depth + wallH / 2;

      const nWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.35), tileMat);
      nWall.position.set(px, wallY, pz - l / 2);
      this.group.add(nWall);

      const sWall = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, 0.35), tileMat);
      sWall.position.set(px, wallY, pz + l / 2);
      this.group.add(sWall);

      const wWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, wallH, l), tileMat);
      wWall.position.set(px - w / 2, wallY, pz);
      this.group.add(wWall);

      const eWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, wallH, l), tileMat);
      eWall.position.set(px + w / 2, wallY, pz);
      this.group.add(eWall);

      // Marble coping trim
      const rimThickness = 0.55;
      const copingN = new THREE.Mesh(new THREE.BoxGeometry(w + rimThickness * 2, 0.08, rimThickness), copingMat);
      copingN.position.set(px, this.deckY + 0.04, pz - l / 2 - rimThickness / 2);
      this.group.add(copingN);

      const copingS = new THREE.Mesh(new THREE.BoxGeometry(w + rimThickness * 2, 0.08, rimThickness), copingMat);
      copingS.position.set(px, this.deckY + 0.04, pz + l / 2 + rimThickness / 2);
      this.group.add(copingS);

      const copingW = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.08, l), copingMat);
      copingW.position.set(px - w / 2 - rimThickness / 2, this.deckY + 0.04, pz);
      this.group.add(copingW);

      const copingE = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.08, l), copingMat);
      copingE.position.set(px + w / 2 + rimThickness / 2, this.deckY + 0.04, pz);
      this.group.add(copingE);

      // Walk-in Submerged Stone Steps (East side)
      const stepCount = isShallow ? 3 : 4;
      for (let s = 0; s < stepCount; s++) {
        const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.25, 3.6), copingMat);
        stepMesh.position.set(px + w / 2 - 0.35 - s * 0.50, this.deckY - 0.25 - s * 0.22, pz);
        this.group.add(stepMesh);
      }

      // Stainless Steel Pool Ladders
      const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 });
      [-1, 1].forEach((sideZ) => {
        if (isShallow && sideZ < 0) return;
        const lz = pz + sideZ * (l / 2 - 0.15);
        const lx = px - w / 3;
        [-0.3, 0.3].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.35, 8), railMat);
          rail.position.set(lx + rx, this.deckY + 0.2, lz);
          this.group.add(rail);
        });
      });

      // Efficient Translucent Animated Water Mesh with Specular Sheen
      const waterMat = new THREE.MeshStandardMaterial({
        color: isShallow ? 0x22d3ee : 0x06b6d4,
        roughness: 0.08,
        metalness: 0.45,
        transparent: true,
        opacity: isShallow ? 0.72 : 0.78
      });
      const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.2, l - 0.2, 8, 4), waterMat);
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(px, this.waterY, pz);
      this.group.add(waterMesh);
      return waterMesh;
    };

    this.mainWaterMesh = buildPoolBasin(this.mainPool, 2.2, false);
    this.relaxWaterMesh = buildPoolBasin(this.relaxPool, 0.85, true);

    // 3. Cascading Waterfall Feature at West Edge of Relaxation Pool
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.75 });
    const waterfallWall = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 5.2), rockMat);
    waterfallWall.position.set(rp.cx - rp.w / 2 - 0.8, this.deckY + 1.2, rp.cz);
    waterfallWall.castShadow = true;
    this.group.add(waterfallWall);

    const cascadeMat = new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x0891b2,
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.72
    });
    this.waterfallSheet = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.0, 3.8), cascadeMat);
    this.waterfallSheet.position.set(rp.cx - rp.w / 2 + 0.05, this.deckY + 0.75, rp.cz);
    this.group.add(this.waterfallSheet);
  }

  initArchitectureAndAmenities() {
    const cx = this.centerX;
    const cz = this.centerZ;
    const hw = this.estateHalfW;
    const hd = this.estateHalfD;

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.62 });
    const cushionMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.72 });
    const umbrellaMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.55, side: THREE.DoubleSide });
    const umbrellaAltMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55, side: THREE.DoubleSide });
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });

    // 1. Perimeter Luxury Resort Walls (Leaving wide East Entrance open at Z: cz-7 .. cz+7)
    const wallH = 2.4;
    const addBoundaryWall = (x, z, w, d) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, wallH, d), wallMat);
      m.position.set(x, this.deckY + wallH / 2, z);
      m.castShadow = true;
      m.receiveShadow = true;
      this.group.add(m);

      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.25, d + 0.2), slateMat);
      trim.position.set(x, this.deckY + wallH + 0.12, z);
      this.group.add(trim);

      this.addBoxCollider(x - w / 2, x + w / 2, z - d / 2, z + d / 2, wallH + 1);
    };

    // North, West, South perimeter walls
    addBoundaryWall(cx, cz - hd + 0.4, hw * 2, 0.8);
    addBoundaryWall(cx - hw + 0.4, cz, 0.8, hd * 2);
    addBoundaryWall(cx, cz + hd - 0.4, hw * 2, 0.8);
    // East front walls flanking Grand Entrance Gate
    addBoundaryWall(cx + hw - 0.4, cz - hd + 13.5, 0.8, 27);
    addBoundaryWall(cx + hw - 0.4, cz + hd - 13.5, 0.8, 27);

    // 2. Grand Illuminated Entrance Archway & Marquee Sign
    const gateX = cx + hw;
    [-7.5, 7.5].forEach((oz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.2, 1.4), slateMat);
      pillar.position.set(gateX, this.deckY + 2.6, cz + oz);
      pillar.castShadow = true;
      this.group.add(pillar);
      this.addBoxCollider(gateX - 0.8, gateX + 0.8, cz + oz - 0.8, cz + oz + 0.8, 5);
    });

    const archHeader = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.2, 16.8), slateMat);
    archHeader.position.set(gateX, this.deckY + 5.2, cz);
    this.group.add(archHeader);

    const signBoard = new THREE.Mesh(
      new THREE.PlaneGeometry(14.5, 3.2),
      new THREE.MeshBasicMaterial({ map: createResortSignTexture() })
    );
    signBoard.rotation.y = Math.PI / 2;
    signBoard.position.set(gateX + 0.85, this.deckY + 5.2, cz);
    this.group.add(signBoard);

    // Reception Desk inside Entrance (Elena stands here)
    const recDesk = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.05, 4.2), woodMat);
    recDesk.position.set(cx + 30.2, this.deckY + 0.52, cz - 2);
    recDesk.castShadow = true;
    this.group.add(recDesk);
    this.addBoxCollider(cx + 29.4, cx + 31.0, cz - 4.2, cz + 0.2, 2);

    // 3. Modern Changing Rooms Pavilion & Outdoor Showers (North-East corner)
    const cabX = this.cabanaPos.x;
    const cabZ = this.cabanaPos.z;
    const cabanaBody = new THREE.Mesh(new THREE.BoxGeometry(11.0, 3.4, 6.2), woodMat);
    cabanaBody.position.set(cabX, this.deckY + 1.7, cabZ);
    cabanaBody.castShadow = true;
    this.group.add(cabanaBody);
    this.addBoxCollider(cabX - 5.6, cabX + 5.6, cabZ - 3.2, cabZ + 3.2, 3.8);

    const cabanaRoof = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.35, 7.8), slateMat);
    cabanaRoof.position.set(cabX, this.deckY + 3.55, cabZ);
    this.group.add(cabanaRoof);

    // Changing Room Warm LED Trim
    const ledStrip = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.10, 0.10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    ledStrip.position.set(cabX, this.deckY + 3.32, cabZ + 3.15);
    this.group.add(ledStrip);

    // 2 Outdoor Poolside Rain Showers next to Cabana
    [-2.0, 2.0].forEach((sx) => {
      const shPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.3, 8), poleMat);
      shPost.position.set(cabX - 8.5 + sx, this.deckY + 1.15, cabZ + 1.5);
      this.group.add(shPost);
      const shHead = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.08, 10), poleMat);
      shHead.position.set(cabX - 8.5 + sx, this.deckY + 2.3, cabZ + 1.9);
      this.group.add(shHead);
    });

    // 4. Poolside Oasis Bar & Lounge Pavilion (South-East corner)
    const barX = this.barPos.x;
    const barZ = this.barPos.z;
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(8.5, 1.1, 1.6), slateMat);
    barCounter.position.set(barX, this.deckY + 0.55, barZ);
    barCounter.castShadow = true;
    this.group.add(barCounter);
    this.addBoxCollider(barX - 4.4, barX + 4.4, barZ - 0.9, barZ + 0.9, 2);

    const barTop = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 2.0), woodMat);
    barTop.position.set(barX, this.deckY + 1.15, barZ);
    this.group.add(barTop);

    // Bar Pergola Roof & Backlit Shelf
    [-3.8, 3.8].forEach((px) => {
      [-2.2, 2.2].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 8), woodMat);
        post.position.set(barX + px, this.deckY + 1.7, barZ + pz);
        this.group.add(post);
      });
    });
    const barRoof = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.28, 5.8), woodMat);
    barRoof.position.set(barX, this.deckY + 3.45, barZ);
    this.group.add(barRoof);

    const bottleShelf = new THREE.Mesh(
      new THREE.BoxGeometry(6.8, 1.6, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x0c4a6e, emissive: 0x0284c7, emissiveIntensity: 0.45 })
    );
    bottleShelf.position.set(barX, this.deckY + 1.7, barZ + 2.1);
    this.group.add(bottleShelf);

    // 4 Bar Stools (detailGroup for LOD)
    for (let s = 0; s < 4; s++) {
      const sx = barX - 2.7 + s * 1.8;
      const stoolStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 0.72, 8), poleMat);
      stoolStem.position.set(sx, this.deckY + 0.36, barZ - 1.45);
      this.detailGroup.add(stoolStem);
      const stoolSeat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.10, 10), cushionMat);
      stoolSeat.position.set(sx, this.deckY + 0.74, barZ - 1.45);
      this.detailGroup.add(stoolSeat);
    }

    // 5. Sunbeds & Resort Umbrellas (10 Loungers along North & Middle Decks)
    const createSunbedSet = (lx, lz, rotY, altColor = false) => {
      const g = new THREE.Group();
      g.position.set(lx, this.deckY, lz);
      g.rotation.y = rotY;

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.24, 2.2), woodMat);
      frame.position.set(0, 0.22, 0);
      frame.castShadow = true;
      g.add(frame);

      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 2.1), cushionMat);
      pad.position.set(0, 0.38, 0);
      g.add(pad);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 0.75), cushionMat);
      backrest.position.set(0, 0.56, -0.78);
      backrest.rotation.x = 0.52;
      g.add(backrest);

      this.detailGroup.add(g);
      this.sunbedSpots.push({ x: lx, y: this.deckY, z: lz, rotY });
      this.addBoxCollider(lx - 0.65, lx + 0.65, lz - 1.15, lz + 1.15, 1.2);

      // Pair with Umbrella every second lounger
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.75, 8), poleMat);
      pole.position.set(lx + 0.95, this.deckY + 1.375, lz);
      this.detailGroup.add(pole);

      const canopy = new THREE.Mesh(
        new THREE.ConeGeometry(1.65, 0.55, 8),
        altColor ? umbrellaAltMat : umbrellaMat
      );
      canopy.position.set(lx + 0.95, this.deckY + 2.75, lz);
      canopy.castShadow = true;
      this.detailGroup.add(canopy);
    };

    // Row 1: North Sunbed Terrace (above Main Pool)
    for (let i = 0; i < 5; i++) {
      createSunbedSet(cx - 22 + i * 7.2, this.mainPool.cz - 13.5, 0, i % 2 === 1);
    }
    // Row 2: Central Sunbed Promenade (South of Main Pool, East of Relax Pool)
    for (let i = 0; i < 3; i++) {
      createSunbedSet(cx + 4 + i * 6.5, this.mainPool.cz + 13.5, Math.PI, i % 2 === 0);
    }
  }

  initPalmsAndLighting() {
    const cx = this.centerX;
    const cz = this.centerZ;
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.7, side: THREE.DoubleSide });
    const planterMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });
    const lampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const palmCoords = [
      { x: cx - 34, z: cz - 28 }, { x: cx - 34, z: cz + 28 },
      { x: cx + 33, z: cz - 28 }, { x: cx + 33, z: cz + 28 },
      { x: cx - 34, z: cz + 2 },  { x: cx + 10, z: cz - 28 },
      { x: cx + 12, z: cz + 28 }
    ];

    // Instanced trunks & planters for fast GPU batching
    const trunkGeo = new THREE.CylinderGeometry(0.20, 0.34, 5.2, 8);
    trunkGeo.translate(0, 2.6, 0);
    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, palmCoords.length);
    const dummy = new THREE.Object3D();

    palmCoords.forEach((p, idx) => {
      dummy.position.set(p.x, this.deckY, p.z);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(idx, dummy.matrix);

      const planter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 1.9), planterMat);
      planter.position.set(p.x, this.deckY + 0.32, p.z);
      this.group.add(planter);
      this.addBoxCollider(p.x - 1.0, p.x + 1.0, p.z - 1.0, p.z + 1.0, 5.5);

      // Crisp 6-frond crown
      for (let f = 0; f < 6; f++) {
        const frond = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.5, 4), leafMat);
        frond.position.set(p.x, this.deckY + 5.15, p.z);
        frond.rotation.z = Math.PI / 2.8;
        frond.rotation.y = (f / 6) * Math.PI * 2;
        this.group.add(frond);
      }

      // Warm Resort Bollard Lamp beside planter
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.85, 8), lampMat);
      bollard.position.set(p.x + (p.x > cx ? -1.4 : 1.4), this.deckY + 0.42, p.z);
      this.detailGroup.add(bollard);
    });
    this.group.add(trunkInst);

    // Single warm pool resort ambient light (MX330 friendly - no shadow cascade overhead)
    const resortGlow = new THREE.PointLight(0x38bdf8, 1.8, 55);
    resortGlow.position.set(this.mainPool.cx, this.deckY + 5.0, this.mainPool.cz);
    this.group.add(resortGlow);
  }

  init10AdultFemaleNPCs() {
    const cx = this.centerX;
    const cz = this.centerZ;
    const dy = this.deckY;
    const mp = this.mainPool;
    const rp = this.relaxPool;

    // Obstacle-free strolling loop around Main Pool outer stone promenade
    this.walkWaypoints = [
      new THREE.Vector3(mp.cx + mp.w / 2 + 2.6, dy, mp.cz - mp.l / 2 - 2.6),
      new THREE.Vector3(mp.cx - mp.w / 2 - 2.6, dy, mp.cz - mp.l / 2 - 2.6),
      new THREE.Vector3(mp.cx - mp.w / 2 - 2.6, dy, mp.cz + mp.l / 2 + 2.6),
      new THREE.Vector3(mp.cx + mp.w / 2 + 2.6, dy, mp.cz + mp.l / 2 + 2.6)
    ];

    POOL_FEMALE_PROFILES.forEach((profile, index) => {
      const npc = buildFemalePoolNPC(profile);
      npc.behavior = profile.role;
      npc.animSeed = index * 1.47;

      if (profile.id === 'elena') {
        // Welcome Host standing beside Entrance Reception Desk
        npc.pos = new THREE.Vector3(cx + 28.6, dy, cz - 2.0);
        npc.heading = Math.PI / 2; // Facing east toward arriving player
      } else if (profile.id === 'kiara') {
        // Swimmer 1 in Main Pool North Lane
        npc.pos = new THREE.Vector3(mp.cx - 8, this.waterY - 0.55, mp.cz - 3.5);
        npc.swimDir = 1;
        npc.laneZ = mp.cz - 3.5;
        npc.heading = Math.PI / 2;
      } else if (profile.id === 'riya') {
        // Swimmer 2 in Main Pool South Lane
        npc.pos = new THREE.Vector3(mp.cx + 8, this.waterY - 0.55, mp.cz + 3.5);
        npc.swimDir = -1;
        npc.laneZ = mp.cz + 3.5;
        npc.heading = -Math.PI / 2;
      } else if (profile.id === 'sofia') {
        // Reclining on Sunbed #1 (North Deck)
        const bed = this.sunbedSpots[0] || { x: cx - 22, y: dy, z: mp.cz - 13.5, rotY: 0 };
        npc.pos = new THREE.Vector3(bed.x, bed.y - 0.15, bed.z);
        npc.heading = bed.rotY;
        npc.torso.rotation.x = -0.65;
        npc.leftThigh.rotation.x = -1.15;
        npc.rightThigh.rotation.x = -1.15;
        npc.leftShin.rotation.x = 0.35;
        npc.rightShin.rotation.x = 0.35;
      } else if (profile.id === 'tara') {
        // Reclining on Sunbed #4 (North Deck)
        const bed = this.sunbedSpots[3] || { x: cx - 0.4, y: dy, z: mp.cz - 13.5, rotY: 0 };
        npc.pos = new THREE.Vector3(bed.x, bed.y - 0.15, bed.z);
        npc.heading = bed.rotY;
        npc.torso.rotation.x = -0.62;
        npc.leftThigh.rotation.x = -1.12;
        npc.rightThigh.rotation.x = -1.12;
        npc.leftShin.rotation.x = 0.30;
        npc.rightShin.rotation.x = 0.30;
      } else if (profile.id === 'meera') {
        // Talking in small group near Relaxation Pool East patio
        npc.pos = new THREE.Vector3(rp.cx + rp.w / 2 + 3.2, dy, rp.cz - 1.5);
        npc.heading = 0.25;
      } else if (profile.id === 'aisha') {
        // Facing Meera in conversation
        npc.pos = new THREE.Vector3(rp.cx + rp.w / 2 + 4.4, dy, rp.cz + 0.4);
        npc.heading = -Math.PI * 0.78;
      } else if (profile.id === 'naina') {
        // Standing casually at Oasis Lounge Bar Counter
        npc.pos = new THREE.Vector3(this.barPos.x - 1.2, dy, this.barPos.z - 2.1);
        npc.heading = 0; // Facing bar counter (+Z)
      } else if (profile.id === 'zara') {
        // Promenade Walker 1
        npc.pos = this.walkWaypoints[0].clone();
        npc.wpIndex = 1;
        npc.heading = -Math.PI / 2;
      } else if (profile.id === 'anaya') {
        // Promenade Walker 2 (opposite side of promenade so never colliding)
        npc.pos = this.walkWaypoints[2].clone();
        npc.wpIndex = 3;
        npc.heading = Math.PI / 2;
      } else {
        npc.pos = new THREE.Vector3(cx + 12, dy, cz);
        npc.heading = 0;
      }

      npc.mesh.position.copy(npc.pos);
      npc.mesh.rotation.y = npc.heading;
      this.detailGroup.add(npc.mesh);
      this.adultNPCs.push(npc);
    });
  }

  initPoolPartyChallengeRings() {
    const mp = this.mainPool;
    const ringGeo = new THREE.TorusGeometry(0.85, 0.12, 8, 20);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xeab308,
      emissiveIntensity: 0.75,
      metalness: 0.8,
      roughness: 0.2
    });

    const ringCoords = [
      [mp.cx - 10, mp.cz - 4],
      [mp.cx - 4, mp.cz + 4],
      [mp.cx + 2, mp.cz - 4],
      [mp.cx + 8, mp.cz + 4],
      [mp.cx + 12, mp.cz - 2],
      [this.relaxPool.cx - 2, this.relaxPool.cz],
      [this.relaxPool.cx + 3, this.relaxPool.cz + 2]
    ];

    ringCoords.forEach((rc, idx) => {
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(rc[0], this.waterY + 0.35, rc[1]);
      this.group.add(ring);
      this.rings.push({ mesh: ring, collected: false, id: idx });
    });
  }

  /**
   * Checks if a world position is inside the Main Pool or Relaxation Pool water
   */
  isInPoolWater(pos) {
    if (!pos) return false;
    const inMain = Math.abs(pos.x - this.mainPool.cx) < (this.mainPool.w / 2 - 0.3) &&
                   Math.abs(pos.z - this.mainPool.cz) < (this.mainPool.l / 2 - 0.3) &&
                   pos.y <= this.deckY + 0.35;
    const inRelax = Math.abs(pos.x - this.relaxPool.cx) < (this.relaxPool.w / 2 - 0.3) &&
                    Math.abs(pos.z - this.relaxPool.cz) < (this.relaxPool.l / 2 - 0.3) &&
                    pos.y <= this.deckY + 0.35;
    return inMain || inRelax;
  }

  /**
   * Checks if player is inside the resort compound boundary
   */
  isInsideResortCompound(pos) {
    if (!pos) return false;
    return Math.abs(pos.x - this.centerX) <= this.estateHalfW + 1.5 &&
           Math.abs(pos.z - this.centerZ) <= this.estateHalfD + 1.5;
  }

  /**
   * Context-sensitive interaction trigger inside pool resort
   */
  getNearbyTrigger(playerPos) {
    if (!playerPos || !this.isInsideResortCompound(playerPos)) return null;

    if (playerPos.distanceTo(this.cabanaPos) < 4.5) {
      return { type: 'CABANA', label: 'CHANGE OUTFIT / SWIMWEAR (E / TAP)' };
    }
    if (playerPos.distanceTo(this.receptionPos) < 4.0) {
      return {
        type: 'RECEPTION',
        label: this.isPoolActivityActive
          ? 'TALK TO ELENA / END POOL ACTIVITY (E / TAP)'
          : 'START POOL PARTY ACTIVITY & MUSIC (E / TAP)'
      };
    }
    if (playerPos.distanceTo(this.barPos) < 4.0) {
      return { type: 'BAR', label: 'ORDER OASIS MOCKTAIL AT POOL BAR (E / TAP)' };
    }

    // Closest talking/lounging adult NPC
    for (const npc of this.adultNPCs) {
      if (npc.pos && playerPos.distanceTo(npc.pos) < 2.8) {
        return { type: 'NPC', npc, label: `TALK TO ${npc.name.toUpperCase()} (E / TAP)` };
      }
    }
    return null;
  }

  handleInteract(trigger, player, audioManager, hud) {
    if (!trigger) return;

    if (trigger.type === 'CABANA') {
      this.changeOutfit(player, audioManager, hud);
      if (player.currentOutfit === 'SWIMWEAR') {
        this.startPoolActivity(audioManager, hud);
      }
    } else if (trigger.type === 'RECEPTION') {
      if (!this.isPoolActivityActive) {
        this.startPoolActivity(audioManager, hud);
        hud?.showNPCDialogue('ELENA (OASIS HOST)', 'Welcome to Hodal Royal Oasis! NAAL NACHNA is playing—collect all 7 golden pool rings or enjoy the resort!');
      } else {
        this.stopPoolActivity(player, audioManager, hud);
      }
    } else if (trigger.type === 'BAR') {
      audioManager?.playConfirm?.();
      player?.heal?.(25);
      hud?.showNotification('🍹 OASIS BAR: Refreshed with Chilled Mango Cooler (+25 HP)!', 'success');
    } else if (trigger.type === 'NPC' && trigger.npc) {
      audioManager?.playHover?.();
      hud?.showNPCDialogue(`${trigger.npc.name.toUpperCase()}`, trigger.npc.dialogue);
    }
  }

  startPoolActivity(audioManager, hud) {
    if (this.isPoolActivityActive) return;
    this.isPoolActivityActive = true;
    this.isChallengeActive = true;
    audioManager?.enterPoolAudioZone?.();
    hud?.showNotification('🏊 POOL PARTY ACTIVITY STARTED! NAAL NACHNA Playing — Collect 7 Golden Rings!', 'success');
  }

  stopPoolActivity(player, audioManager, hud) {
    if (!this.isPoolActivityActive) return;
    this.isPoolActivityActive = false;
    this.isChallengeActive = false;
    audioManager?.exitPoolAudioZone?.();

    // Restore player's normal outfit when leaving pool activity
    if (player && player.currentOutfit === 'SWIMWEAR' && typeof player.setOutfit === 'function') {
      player.setOutfit('DEFAULT');
      hud?.showNotification('👔 Left Pool Activity • Restored Sumit Streetwear Outfit!', 'info');
    }
  }

  changeOutfit(player, audioManager = null, hud = null) {
    if (!player) return;
    const newOutfit = player.currentOutfit === 'SWIMWEAR' ? 'DEFAULT' : 'SWIMWEAR';
    if (typeof player.setOutfit === 'function') {
      player.setOutfit(newOutfit);
    } else {
      player.currentOutfit = newOutfit;
    }
    audioManager?.playConfirm?.();
    const outfitLabel = newOutfit === 'SWIMWEAR' ? 'RESORT SWIM SHORTS' : 'SUMIT STREETWEAR (BLACK JACKET & CARGO)';
    hud?.showNotification(`👔 OUTFIT CHANGED TO: ${outfitLabel}!`, 'success');
  }

  update(delta, player, audioManager = null, hud = null) {
    this.time += delta;

    // Distance calculation for LOD & music exit rules
    const playerPos = player?.position;
    const distFromCenter = playerPos
      ? Math.hypot(playerPos.x - this.centerX, playerPos.z - this.centerZ)
      : 9999;

    // 1. LOD Detail Visibility Culling (>160m hides detailed loungers/NPCs cleanly for MX330 60 FPS)
    this.detailGroup.visible = distFromCenter <= 165;

    // 2. Water Ripples & Waterfall Cascade (only animate within 150m)
    if (distFromCenter <= 150) {
      if (this.mainWaterMesh) {
        this.mainWaterMesh.position.y = this.waterY + Math.sin(this.time * 2.2) * 0.035;
      }
      if (this.relaxWaterMesh) {
        this.relaxWaterMesh.position.y = this.waterY + Math.cos(this.time * 2.6) * 0.025;
      }
      if (this.waterfallSheet) {
        this.waterfallSheet.material.opacity = 0.65 + Math.sin(this.time * 8.0) * 0.12;
      }

      this.rings.forEach((r) => {
        if (!r.collected) {
          r.mesh.rotation.y += delta * 1.8;
          r.mesh.position.y = this.waterY + 0.35 + Math.sin(this.time * 3.0 + r.id) * 0.06;
        }
      });
    }

    // 3. Distance-culled Adult Female NPC Animations & Obstacle-Free Behaviors
    if (distFromCenter <= 75) {
      this.updateNPCBehaviors(delta);
    }

    if (!playerPos) return;

    // 4. Elevated Stone Deck Ground Support & Water Swimming Buoyancy
    const inWater = this.isInPoolWater(playerPos);
    const inCompound = this.isInsideResortCompound(playerPos);

    if (inCompound && !inWater) {
      // Gently keep player standing smoothly on elevated deck (y = deckY) if grounded
      if (playerPos.y < this.deckY && player.velocity && player.velocity.y <= 0 && !player.isRiding) {
        playerPos.y = this.deckY;
        player.isGrounded = true;
      }
    }

    if (inWater) {
      player.isSwimming = true;
      const targetWaterY = this.waterY + 0.05;
      playerPos.y = THREE.MathUtils.lerp(playerPos.y, targetWaterY, delta * 5.0);
      if (player.velocity) {
        player.velocity.y = 0;
        player.velocity.x *= 0.88;
        player.velocity.z *= 0.88;
      }

      // Entering the water directly starts Pool Activity + NAAL NACHNA
      if (!this.isPoolActivityActive) {
        this.startPoolActivity(audioManager, hud);
      }

      // Collect Golden Pool Rings
      this.rings.forEach((r) => {
        if (!r.collected && playerPos.distanceTo(r.mesh.position) < 1.8) {
          r.collected = true;
          r.mesh.visible = false;
          this.collectedRings++;
          audioManager?.playCheckpoint?.();
          hud?.showNotification(`🪙 POOL RING COLLECTED! (${this.collectedRings}/7)`, 'info');

          if (this.collectedRings >= 7) {
            audioManager?.playMissionSuccess?.();
            hud?.showNotification('🏆 OASIS POOL CHALLENGE COMPLETE! ₹7,500 CASH + 300 XP WON!', 'success');
            if (window.__JAAT6?.missionManager) {
              window.__JAAT6.missionManager.cash += 7500;
              window.__JAAT6.missionManager.xp += 300;
              window.__JAAT6.missionManager.saveGame?.();
              hud?.updateWallet?.(window.__JAAT6.missionManager.cash);
            }
          }
        }
      });
    } else {
      player.isSwimming = false;
    }

    // 5. Leaving Resort Compound -> Cleanly stop Pool Activity, fade out NAAL NACHNA & restore outfit
    if (!inCompound && this.isPoolActivityActive && distFromCenter > 46) {
      this.stopPoolActivity(player, audioManager, hud);
    }
  }

  updateNPCBehaviors(delta) {
    const mp = this.mainPool;
    this.adultNPCs.forEach((npc) => {
      const t = this.time + npc.animSeed;

      if (npc.behavior === 'SWIMMER') {
        // Horizontal swimming laps safely clamped inside main pool basin
        const minX = mp.cx - mp.w / 2 + 2.5;
        const maxX = mp.cx + mp.w / 2 - 2.5;
        npc.pos.x += npc.swimDir * 1.35 * delta;
        if (npc.pos.x > maxX) {
          npc.pos.x = maxX;
          npc.swimDir = -1;
        } else if (npc.pos.x < minX) {
          npc.pos.x = minX;
          npc.swimDir = 1;
        }
        npc.heading = npc.swimDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        npc.mesh.position.set(npc.pos.x, this.waterY - 0.12 + Math.sin(t * 2.5) * 0.03, npc.laneZ);
        npc.mesh.rotation.y = npc.heading;

        // Horizontal freestyle pose
        npc.torso.rotation.x = 1.25;
        npc.head.rotation.x = -0.85;
        const stroke = Math.sin(t * 4.5);
        npc.leftUpperArm.rotation.set(-Math.PI / 2 + stroke * 0.75, 0.25, 0.2);
        npc.rightUpperArm.rotation.set(-Math.PI / 2 - stroke * 0.75, -0.25, -0.2);
        npc.leftThigh.rotation.x = Math.sin(t * 7) * 0.30;
        npc.rightThigh.rotation.x = -Math.sin(t * 7) * 0.30;
      } else if (npc.behavior === 'WALKING') {
        // Promenade loop following obstacle-free stone deck waypoints
        const target = this.walkWaypoints[npc.wpIndex];
        if (target) {
          const dx = target.x - npc.pos.x;
          const dz = target.z - npc.pos.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.8) {
            npc.wpIndex = (npc.wpIndex + 1) % this.walkWaypoints.length;
          } else {
            const speed = 1.35;
            npc.pos.x += (dx / dist) * speed * delta;
            npc.pos.z += (dz / dist) * speed * delta;
            const targetAngle = Math.atan2(dx, dz);
            const diff = Math.atan2(Math.sin(targetAngle - npc.heading), Math.cos(targetAngle - npc.heading));
            npc.heading += diff * Math.min(1, delta * 6);
          }
          npc.mesh.position.copy(npc.pos);
          npc.mesh.rotation.y = npc.heading;

          const walkC = Math.sin(t * 5.2);
          npc.leftThigh.rotation.x = walkC * 0.42;
          npc.rightThigh.rotation.x = -walkC * 0.42;
          npc.leftShin.rotation.x = walkC < 0 ? Math.abs(walkC) * 0.45 : 0.05;
          npc.rightShin.rotation.x = walkC > 0 ? Math.abs(walkC) * 0.45 : 0.05;
          npc.leftUpperArm.rotation.x = -walkC * 0.32;
          npc.rightUpperArm.rotation.x = walkC * 0.32;
        }
      } else if (npc.behavior === 'SUNBED') {
        // Gentle sunbathing head turn & relaxed breathing
        npc.head.rotation.y = Math.sin(t * 0.6) * 0.18;
        npc.rightUpperArm.rotation.x = -0.25 + Math.sin(t * 0.8) * 0.06;
      } else if (npc.behavior === 'TALKING' || npc.behavior === 'BAR_LOUNGE' || npc.behavior === 'HOST') {
        // Natural conversational hand gestures & torso sway
        npc.torso.rotation.y = Math.sin(t * 1.1) * 0.06;
        npc.head.rotation.y = Math.sin(t * 1.4) * 0.16;
        npc.head.rotation.x = Math.sin(t * 2.1) * 0.05;
        npc.rightUpperArm.rotation.x = -0.35 + Math.sin(t * 2.4) * 0.18;
        npc.rightForeArm.rotation.x = -0.55 + Math.cos(t * 2.4) * 0.15;
        npc.leftUpperArm.rotation.x = -0.15 + Math.cos(t * 1.8) * 0.08;
        npc.leftForeArm.rotation.x = -0.35;
      }
    });
  }

  getColliders() {
    return this.colliders;
  }
}
