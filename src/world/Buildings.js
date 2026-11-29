import * as THREE from 'three';
import { TempleZone } from './TempleZone.js';

/**
 * Procedural texture helpers for brick courses with mortar lines
 * and authentic Indian shop signboards
 */
function createBrickMortarTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Mortar joint grey
  ctx.fillStyle = '#d1d5db';
  ctx.fillRect(0, 0, 128, 128);

  const rowHeight = 16;
  const brickWidth = 32;

  for (let y = 0; y < 128; y += rowHeight) {
    const isOdd = (y / rowHeight) % 2 === 1;
    const offset = isOdd ? brickWidth / 2 : 0;

    for (let x = -brickWidth; x < 128 + brickWidth; x += brickWidth) {
      // Natural red/terracotta brick tones
      const r = Math.random();
      ctx.fillStyle = r > 0.6 ? '#991b1b' : (r > 0.3 ? '#b91c1c' : '#7f1d1d');
      ctx.fillRect(x + offset + 1, y + 1, brickWidth - 2, rowHeight - 2);

      // Micro speckles on bricks
      for (let s = 0; s < 12; s++) {
        const sx = x + offset + 2 + Math.random() * (brickWidth - 4);
        const sy = y + 2 + Math.random() * (rowHeight - 4);
        ctx.fillStyle = Math.random() > 0.5 ? '#450a0a' : '#fca5a5';
        ctx.fillRect(sx, sy, 1, 1);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createShopBannerTexture(storeName, subText, bgColor, textColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = textColor;
  ctx.font = '900 38px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(storeName, 256, 54);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText(subText, 256, 98);

  return new THREE.CanvasTexture(canvas);
}

function createVillageWelcomeSignTexture(hindiName, englishName, tagline = 'हरियाणा सरकार') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Highway green / golden yellow arch banner
  ctx.fillStyle = '#047857';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 236);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('आपका हार्दिक स्वागत करता है', 256, 52);

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 46px sans-serif';
  ctx.fillText(hindiName, 256, 120);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(englishName, 256, 175);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText(tagline, 256, 222);

  return new THREE.CanvasTexture(canvas);
}

/**
 * Buildings handles the procedural generation of Central Hodal town,
 * authentic landmarks (Kaali Murti, Govindam Palace, Shri Radha Rani Palace,
 * Kishan Singh Hospital, Tehsil), high-density street market, havelis, dhabas,
 * and surrounding rural settlements (Bakasua Patti, Ravia Patti, Sondhad, Khirbi).
 */
export class Buildings {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.group = new THREE.Group();

    this.initCommonMaterials();
    this.initRoadsideShops();
    this.initCentralTownLandmarks();
    this.initExtendedTownBazaar();
    this.initResidentialHouses();
    this.initVillageHavelis();
    this.initBrickKiln();
    this.initSurroundingVillages();

    this.scene.add(this.group);
  }

  initCommonMaterials() {
    const brickTex = createBrickMortarTexture();
    brickTex.repeat.set(4, 3);

    this.brickMat = new THREE.MeshStandardMaterial({
      map: brickTex,
      color: 0xb91c1c,
      roughness: 0.88,
      metalness: 0.05
    });

    this.plasterCreamMat = new THREE.MeshStandardMaterial({ color: 0xf1ece1, roughness: 0.78 });
    this.plasterYellowMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.75 });
    this.plasterBlueMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.75 });
    this.plasterTerracottaMat = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.8 });
    this.concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
    this.tinRoofMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6, roughness: 0.4 });
    this.woodMat = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.75 });
    this.glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.85 });
    this.sintexMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.45 });
    this.shutterMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.7, roughness: 0.35 });
    this.marbleWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.1 });
    this.brassGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.2 });
  }

  /**
   * Roadside shops along NH-19 and Punhana road (Core Preserved)
   */
  initRoadsideShops() {
    // 1. JAAT DHABA
    this.createDhabaBuilding({
      x: -28,
      z: -35,
      w: 16,
      h: 5.6,
      d: 12,
      storeName: 'JAAT DHABA',
      subText: 'DESI GHEE ROTI & TANDOORI CHAI - HODAL',
      bgColor: '#b91c1c',
      textColor: '#ffffff',
      plasterMat: this.plasterYellowMat,
      rotY: Math.PI / 2
    });

    // 2. HODAL AUTOMOBILES & PUNCTURE SHOP
    this.createShopBuilding({
      x: -28,
      z: 35,
      w: 14,
      h: 5.2,
      d: 11,
      storeName: 'HODAL AUTO WORKS',
      subText: 'BULLET & BIKE REPAIR • 24 HR PUNCTURE',
      bgColor: '#1d4ed8',
      textColor: '#ffffff',
      plasterMat: this.plasterBlueMat,
      rotY: Math.PI / 2
    });

    // 3. HODAL SWEETS & CONFECTIONERY
    this.createShopBuilding({
      x: 28,
      z: -35,
      w: 15,
      h: 5.4,
      d: 12,
      storeName: 'HODAL MISTHAN BHANDAR',
      subText: 'PURE GHEE JALEBI & SPECIAL GHEVAR',
      bgColor: '#d97706',
      textColor: '#ffffff',
      plasterMat: this.plasterCreamMat,
      rotY: -Math.PI / 2
    });

    // 4. KISAN AGRO SEVA KENDRA
    this.createShopBuilding({
      x: 28,
      z: 35,
      w: 14,
      h: 5.2,
      d: 11,
      storeName: 'KISAN SEVA KENDRA',
      subText: 'CERTIFIED SEEDS & TRACTOR ACCESSORIES',
      bgColor: '#15803d',
      textColor: '#ffffff',
      plasterMat: this.brickMat,
      rotY: -Math.PI / 2
    });
  }

  /**
   * Named Central Hodal Landmarks based on provided map references:
   * - Kaali Murti Complex (Mandir / Monument)
   * - Govindam Palace (Grand Wedding & Banquet Palace)
   * - Shri Radha Rani Palace
   * - Kishan Singh Memorial Hospital & Mediscan Clinic
   * - Hodal Tehsil Complex
   */
  initCentralTownLandmarks() {
    // 1. KAALI MURTI TEMPLE COMPLEX & SACRED WALLED CAMPUS (X: 42, Z: -65)
    this.templeZone = new TempleZone(this.scene);
    this.colliders.push(...this.templeZone.getColliders());

    // 2. GOVINDAM PALACE (X: 30, Z: 85)
    this.createPalaceComplex(30, 85, 'गोविन्दम पैलेस', 'GOVINDAM PALACE & BANQUET', '#b45309');

    // 3. SHRI RADHA RANI PALACE (X: -60, Z: 75)
    this.createPalaceComplex(-60, 75, 'श्री राधा रानी पैलेस', 'SHRI RADHA RANI PALACE', '#047857');

    // 4. KISHAN SINGH HOSPITAL & DIAGNOSTIC CLINIC (X: 25, Z: 55)
    this.createHospitalBuilding(25, 55);

    // 5. HODAL TEHSIL & ADMINISTRATIVE COMPLEX (X: -70, Z: 25)
    this.createTehsilBuilding(-70, 25);
  }

  createTempleComplex(x, z, hindiName, engName) {
    const group = new THREE.Group();

    // 1. Raised white marble plinth
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 22), this.marbleWhiteMat);
    plinth.position.set(0, 0.6, 0);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    group.add(plinth);

    // 2. Sanctum Sanctorum (Garbhagriha) Body
    const sanctum = new THREE.Mesh(new THREE.BoxGeometry(12, 6.0, 12), this.marbleWhiteMat);
    sanctum.position.set(0, 4.2, 0);
    sanctum.castShadow = true;
    group.add(sanctum);

    // 3. Tiered Indian Shikhar (Pyramidal Temple Spire)
    for (let layer = 0; layer < 4; layer++) {
      const sw = 10.5 - layer * 2.2;
      const sh = 1.4;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sw), this.marbleWhiteMat);
      tier.position.set(0, 7.2 + layer * 1.4, 0);
      tier.castShadow = true;
      group.add(tier);
    }

    // 4. Golden Kalash & Flag on top of Shikhar
    const kalash = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.9, 1.8, 16), this.brassGoldMat);
    kalash.position.set(0, 13.5, 0);
    kalash.castShadow = true;
    group.add(kalash);

    const flagMat = new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide });
    const flagGeo = new THREE.BufferGeometry();
    const vertices = new Float32Array([0, 0, 0, 1.4, -0.4, 0, 0, -0.8, 0]);
    flagGeo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    const flag = new THREE.Mesh(flagGeo, flagMat);
    flag.position.set(0, 15.0, 0);
    group.add(flag);

    // 5. Front Mandapa / Pillared Hall
    const mandapaRoof = new THREE.Mesh(new THREE.BoxGeometry(14, 0.6, 8), this.concreteMat);
    mandapaRoof.position.set(0, 4.8, 10);
    mandapaRoof.castShadow = true;
    group.add(mandapaRoof);

    [-5.5, 5.5].forEach((px) => {
      [7.5, 12.5].forEach((pz) => {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.4, 4.2), this.marbleWhiteMat);
        pillar.position.set(px, 2.7, pz);
        pillar.castShadow = true;
        group.add(pillar);
      });
    });

    // 6. Temple Name Board
    const bannerTex = createShopBannerTexture(hindiName, engName, '#dc2626', '#ffffff');
    const banner = new THREE.Mesh(new THREE.BoxGeometry(10, 1.8, 0.3), new THREE.MeshStandardMaterial({ map: bannerTex }));
    banner.position.set(0, 5.2, 14.2);
    group.add(banner);

    group.position.set(x, 0, z);
    this.group.add(group);

    this.colliders.push({
      minX: x - 12,
      maxX: x + 12,
      minZ: z - 12,
      maxZ: z + 15
    });
  }

  createPalaceComplex(x, z, hindiName, engName, themeColor = '#b45309') {
    const group = new THREE.Group();
    const w = 26;
    const h = 10.5;
    const d = 20;

    // Main 3-Storey Palace Structure
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.plasterCreamMat);
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Ornamental Jharokhas / Balconies
    [-w * 0.3, w * 0.3].forEach((bx) => {
      const jharokha = new THREE.Mesh(new THREE.BoxGeometry(5.0, 3.2, 1.8), this.plasterYellowMat);
      jharokha.position.set(bx, 6.0, d / 2 + 0.9);
      jharokha.castShadow = true;
      group.add(jharokha);
    });

    // Grand Entrance Arch
    const archRoof = new THREE.Mesh(new THREE.BoxGeometry(12, 0.8, 6), this.concreteMat);
    archRoof.position.set(0, 5.2, d / 2 + 3.0);
    archRoof.castShadow = true;
    group.add(archRoof);

    [-4.5, 4.5].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 5.0, 16), this.concreteMat);
      pillar.position.set(px, 2.5, d / 2 + 5.5);
      pillar.castShadow = true;
      group.add(pillar);
    });

    // Palace Banner Board
    const bannerTex = createShopBannerTexture(hindiName, engName, themeColor, '#ffffff');
    const banner = new THREE.Mesh(new THREE.BoxGeometry(16, 2.2, 0.35), new THREE.MeshStandardMaterial({ map: bannerTex }));
    banner.position.set(0, 9.2, d / 2 + 0.2);
    banner.castShadow = true;
    group.add(banner);

    // Rooftop Decorative Chhatris (Domes)
    [-w / 2 + 2, w / 2 - 2].forEach((cx) => {
      const chhatriDome = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 16, 0, Math.PI * 2, 0, Math.PI / 2), this.brassGoldMat);
      chhatriDome.position.set(cx, h + 1.6, d / 2 - 2);
      group.add(chhatriDome);
    });

    group.position.set(x, 0, z);
    this.group.add(group);

    this.colliders.push({
      minX: x - w / 2 - 1,
      maxX: x + w / 2 + 1,
      minZ: z - d / 2 - 1,
      maxZ: z + d / 2 + 6
    });
  }

  createHospitalBuilding(x, z) {
    const group = new THREE.Group();
    const w = 22;
    const h = 11.0; // 3 Storeys
    const d = 16;

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.plasterCreamMat);
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Red Cross Emblem
    const crossGroup = new THREE.Group();
    const crossMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
    const c1 = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.7, 0.2), crossMat);
    const c2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 2.4, 0.2), crossMat);
    crossGroup.add(c1); crossGroup.add(c2);
    crossGroup.position.set(-w * 0.32, h - 1.8, d / 2 + 0.15);
    group.add(crossGroup);

    // Hospital Signboard
    const bannerTex = createShopBannerTexture('किशन सिंह हॉस्पिटल एवं ट्रॉमा सेंटर', 'KISHAN SINGH HOSPITAL & MEDISCAN', '#1e3a8a', '#ffffff');
    const banner = new THREE.Mesh(new THREE.BoxGeometry(14, 2.0, 0.3), new THREE.MeshStandardMaterial({ map: bannerTex }));
    banner.position.set(w * 0.15, h - 1.8, d / 2 + 0.2);
    group.add(banner);

    // Emergency Ambulance Portico
    const portico = new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 5.5), this.concreteMat);
    portico.position.set(0, 4.2, d / 2 + 2.75);
    portico.castShadow = true;
    group.add(portico);

    [-4.5, 4.5].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 4.2), this.concreteMat);
      col.position.set(px, 2.1, d / 2 + 5.2);
      group.add(col);
    });

    group.position.set(x, 0, z);
    this.group.add(group);

    this.colliders.push({
      minX: x - w / 2 - 1,
      maxX: x + w / 2 + 1,
      minZ: z - d / 2 - 1,
      maxZ: z + d / 2 + 6
    });
  }

  createTehsilBuilding(x, z) {
    const group = new THREE.Group();
    const w = 24;
    const h = 8.5; // 2 Storeys
    const d = 16;

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.brickMat);
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Tehsil Signboard
    const bannerTex = createShopBannerTexture('उपमंडल एवं तहसील कार्यालय, होडल', 'SUB DIVISIONAL MAGISTRATE & TEHSIL, HODAL', '#14532d', '#ffffff');
    const banner = new THREE.Mesh(new THREE.BoxGeometry(16, 2.0, 0.3), new THREE.MeshStandardMaterial({ map: bannerTex }));
    banner.position.set(0, h - 1.2, d / 2 + 0.2);
    group.add(banner);

    // Indian Tricolor on Rooftop
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 6.0), this.shutterMat);
    pole.position.set(0, h + 3.0, 0);
    group.add(pole);

    group.position.set(x, 0, z);
    this.group.add(group);

    this.colliders.push({
      minX: x - w / 2 - 1,
      maxX: x + w / 2 + 1,
      minZ: z - d / 2 - 1,
      maxZ: z + d / 2 + 1
    });
  }

  /**
   * Additional Commercial Stores along Town Grid (Bazaar corridor)
   */
  initExtendedTownBazaar() {
    const bazaarShops = [
      // Along West Commercial Street (X: -45)
      { x: -58, z: -110, w: 14, h: 5.4, d: 11, store: 'HARYANA SANITARY & TILES', sub: 'CEMENT, PIPES & BATH FITTINGS', bg: '#047857', rotY: Math.PI / 2 },
      { x: -58, z: -70, w: 15, h: 5.6, d: 11, store: 'SHARMA CLOTH STORE', sub: 'TRADITIONAL KURTA PAJAMA & SAREES', bg: '#7c2d12', rotY: Math.PI / 2 },
      { x: -58, z: -20, w: 14, h: 5.2, d: 11, store: 'PALWAL TRACTOR SPARES', sub: 'SWARAJ, MAHINDRA & SIKKA PARTS', bg: '#1e3a8a', rotY: Math.PI / 2 },
      { x: -58, z: 20, w: 14, h: 5.2, d: 11, store: 'DESI DAIRY & MILK CHILLER', sub: 'FRESH MURRAH BUFFALO MILK & GHEE', bg: '#0369a1', rotY: Math.PI / 2 },
      { x: -58, z: 110, w: 15, h: 5.4, d: 11, store: 'HODAL HARDWARE & ELECTRICAL', sub: 'PUMPS, MOTORS & SUBMERSIBLES', bg: '#b45309', rotY: Math.PI / 2 },

      // Along East Commercial Street (X: 45)
      { x: 58, z: -110, w: 14, h: 5.4, d: 11, store: 'SHREE GANESH AUTOMOBILES', sub: 'E-RICKSHAW SALES & SPARES', bg: '#1d4ed8', rotY: -Math.PI / 2 },
      { x: 58, z: -20, w: 14, h: 5.2, d: 11, store: 'HODAL GENERAL STORE', sub: 'PROVISIONS, GRAINS & SPICES', bg: '#b91c1c', rotY: -Math.PI / 2 },
      { x: 58, z: 20, w: 15, h: 5.4, d: 11, store: 'YADUVANSHI AGRO CHEMICALS', sub: 'PESTICIDES, FERTILIZERS & SEEDS', bg: '#15803d', rotY: -Math.PI / 2 },
      { x: 58, z: 110, w: 14, h: 5.2, d: 11, store: 'CHOUDHARY TYRE RETREADING', sub: 'TRUCK, TRACTOR & CAR TYRES', bg: '#334155', rotY: -Math.PI / 2 }
    ];

    bazaarShops.forEach((s) => {
      this.createShopBuilding({
        x: s.x,
        z: s.z,
        w: s.w,
        h: s.h,
        d: s.d,
        storeName: s.store,
        subText: s.sub,
        bgColor: s.bg,
        textColor: '#ffffff',
        plasterMat: (s.bg === '#047857' || s.bg === '#15803d') ? this.plasterCreamMat : this.plasterYellowMat,
        rotY: s.rotY
      });
    });
  }

  createDhabaBuilding(cfg) {
    const group = new THREE.Group();

    // 1. Main building
    const body = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), cfg.plasterMat);
    body.position.set(0, cfg.h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 2. Corrugated Tin Canopy overhang in front (where cots & benches sit)
    const canopyWidth = cfg.w + 2;
    const canopyDepth = 5.5;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(canopyWidth, 0.15, canopyDepth), this.tinRoofMat);
    canopy.position.set(0, 4.2, cfg.d / 2 + canopyDepth / 2 - 0.2);
    canopy.rotation.x = 0.08;
    canopy.castShadow = true;
    group.add(canopy);

    // Steel support pillars for canopy
    [-canopyWidth / 2 + 0.4, 0, canopyWidth / 2 - 0.4].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.0), this.shutterMat);
      pillar.position.set(px, 2.0, cfg.d / 2 + canopyDepth - 0.3);
      pillar.castShadow = true;
      group.add(pillar);
    });

    // 3. Outdoor Brick Tandoor (Clay oven)
    const tandoor = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.3, 16), this.brickMat);
    tandoor.position.set(-cfg.w / 2 + 2.2, 0.65, cfg.d / 2 + 2.5);
    tandoor.castShadow = true;
    group.add(tandoor);

    // Stacked firewood logs near tandoor
    const woodPile = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 1.0), this.woodMat);
    woodPile.position.set(-cfg.w / 2 + 4.0, 0.3, cfg.d / 2 + 2.5);
    woodPile.castShadow = true;
    group.add(woodPile);

    // 4. Signboard banner
    const bannerTex = createShopBannerTexture(cfg.storeName, cfg.subText, cfg.bgColor, cfg.textColor);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.85, 1.6, 0.3), new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 }));
    banner.position.set(0, cfg.h - 0.7, cfg.d / 2 + 0.2);
    banner.castShadow = true;
    group.add(banner);

    // 5. Rooftop Sintex tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 16), this.sintexMat);
    tank.position.set(cfg.w * 0.3, cfg.h + 0.9, -cfg.d * 0.25);
    tank.castShadow = true;
    group.add(tank);

    group.position.set(cfg.x, 0, cfg.z);
    group.rotation.y = cfg.rotY;
    this.group.add(group);

    this.colliders.push({
      minX: cfg.x - (cfg.rotY !== 0 ? cfg.d / 2 : cfg.w / 2) - 0.5,
      maxX: cfg.x + (cfg.rotY !== 0 ? cfg.d / 2 : cfg.w / 2) + 0.5,
      minZ: cfg.z - (cfg.rotY !== 0 ? cfg.w / 2 : cfg.d / 2) - 0.5,
      maxZ: cfg.z + (cfg.rotY !== 0 ? cfg.w / 2 : cfg.d / 2) + 0.5,
    });
  }

  createShopBuilding({ x, z, w, h, d, storeName, subText, bgColor, textColor, plasterMat, rotY = 0 }) {
    const group = new THREE.Group();

    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), plasterMat);
    body.position.set(0, h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Metal rolling shutter
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, h * 0.65, 0.2), this.shutterMat);
    shutter.position.set(0, h * 0.35, d / 2 + 0.05);
    group.add(shutter);

    // Signboard banner
    const bannerTex = createShopBannerTexture(storeName, subText, bgColor, textColor);
    const banner = new THREE.Mesh(new THREE.BoxGeometry(w * 0.85, 1.6, 0.3), new THREE.MeshStandardMaterial({ map: bannerTex, roughness: 0.4 }));
    banner.position.set(0, h - 0.7, d / 2 + 0.2);
    banner.castShadow = true;
    group.add(banner);

    // Rooftop Sintex tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 1.8, 16), this.sintexMat);
    tank.position.set(w * 0.3, h + 0.9, -d * 0.25);
    tank.castShadow = true;
    group.add(tank);

    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    this.group.add(group);

    this.colliders.push({
      minX: x - (rotY !== 0 ? d / 2 : w / 2) - 0.5,
      maxX: x + (rotY !== 0 ? d / 2 : w / 2) + 0.5,
      minZ: z - (rotY !== 0 ? w / 2 : d / 2) - 0.5,
      maxZ: z + (rotY !== 0 ? w / 2 : d / 2) + 0.5,
    });
  }

  initResidentialHouses() {
    const houseConfigs = [
      { x: -75, z: -40, w: 14, h: 6.5, d: 13, mat: this.brickMat },
      { x: -75, z: 40, w: 15, h: 6.0, d: 14, mat: this.plasterCreamMat },
      { x: -120, z: -40, w: 16, h: 7.0, d: 14, mat: this.plasterYellowMat },
      { x: 75, z: -40, w: 13, h: 6.2, d: 13, mat: this.plasterCreamMat },
      { x: 75, z: 40, w: 14, h: 6.5, d: 12, mat: this.brickMat },
      { x: 105, z: -40, w: 15, h: 6.8, d: 14, mat: this.plasterBlueMat },

      // Additional Residential Homes in Town Perimeter
      { x: -95, z: -110, w: 14, h: 6.4, d: 13, mat: this.plasterTerracottaMat },
      { x: -95, z: 110, w: 15, h: 6.2, d: 13, mat: this.plasterCreamMat },
      { x: 95, z: 110, w: 14, h: 6.5, d: 14, mat: this.plasterYellowMat },
      { x: 115, z: -110, w: 15, h: 6.8, d: 13, mat: this.brickMat }
    ];

    houseConfigs.forEach((cfg) => {
      this.createHouse(cfg);
    });
  }

  createHouse(cfg) {
    const group = new THREE.Group();

    // 1. House body
    const body = new THREE.Mesh(new THREE.BoxGeometry(cfg.w, cfg.h, cfg.d), cfg.mat);
    body.position.set(0, cfg.h / 2, 0);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // 2. Rooftop parapet walls
    const parapetHeight = 0.9;
    const parapetThickness = 0.35;
    const edges = [
      { x: 0, z: -cfg.d / 2 + parapetThickness / 2, sx: cfg.w, sz: parapetThickness },
      { x: 0, z: cfg.d / 2 - parapetThickness / 2, sx: cfg.w, sz: parapetThickness },
      { x: -cfg.w / 2 + parapetThickness / 2, z: 0, sx: parapetThickness, sz: cfg.d },
      { x: cfg.w / 2 - parapetThickness / 2, z: 0, sx: parapetThickness, sz: cfg.d },
    ];

    edges.forEach((e) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(e.sx, parapetHeight, e.sz), this.concreteMat);
      p.position.set(e.x, cfg.h + parapetHeight / 2, e.z);
      p.castShadow = true;
      group.add(p);
    });

    // 3. Roof Stairs Kiosk (Mumty)
    const mumty = new THREE.Mesh(new THREE.BoxGeometry(cfg.w * 0.35, 2.4, cfg.d * 0.35), cfg.mat);
    mumty.position.set(cfg.w * 0.2, cfg.h + 1.2, cfg.d * 0.2);
    mumty.castShadow = true;
    group.add(mumty);

    // 4. Rooftop Sintex tank
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.6, 16), this.sintexMat);
    tank.position.set(-cfg.w * 0.25, cfg.h + 0.8, -cfg.d * 0.25);
    tank.castShadow = true;
    group.add(tank);

    // 5. Windows with white frames
    const winGeo = new THREE.BoxGeometry(1.6, 1.8, 0.15);
    const win1 = new THREE.Mesh(winGeo, this.glassMat);
    win1.position.set(-cfg.w * 0.25, 2.2, cfg.d / 2 + 0.05);
    group.add(win1);

    const win2 = new THREE.Mesh(winGeo, this.glassMat);
    win2.position.set(cfg.w * 0.25, 2.2, cfg.d / 2 + 0.05);
    group.add(win2);

    const door = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 0.15), this.woodMat);
    door.position.set(0, 1.4, cfg.d / 2 + 0.05);
    group.add(door);

    group.position.set(cfg.x, 0, cfg.z);
    this.group.add(group);

    this.colliders.push({
      minX: cfg.x - cfg.w / 2 - 0.4,
      maxX: cfg.x + cfg.w / 2 + 0.4,
      minZ: cfg.z - cfg.d / 2 - 0.4,
      maxZ: cfg.z + cfg.d / 2 + 0.4,
    });
  }

  initVillageHavelis() {
    const haveliConfigs = [
      { x: -75, z: -100, rotY: 0 },
      { x: -75, z: 100, rotY: Math.PI }
    ];

    haveliConfigs.forEach((cfg) => {
      this.createHaveli(cfg.x, cfg.z, cfg.rotY);
    });
  }

  createHaveli(x, z, rotY = 0) {
    const group = new THREE.Group();
    const w = 22;
    const h = 9.5;
    const d = 18;

    const main = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.plasterCreamMat);
    main.position.set(0, h / 2, 0);
    main.castShadow = true;
    main.receiveShadow = true;
    group.add(main);

    // Shaded porch overhang
    const porchRoof = new THREE.Mesh(new THREE.BoxGeometry(w * 0.6, 0.4, 4.5), this.concreteMat);
    porchRoof.position.set(0, 4.2, d / 2 + 2.25);
    porchRoof.castShadow = true;
    group.add(porchRoof);

    // Porch pillars
    [-5, 5].forEach((px) => {
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 4.2), this.concreteMat);
      pillar.position.set(px, 2.1, d / 2 + 4.0);
      pillar.castShadow = true;
      group.add(pillar);
    });

    // 1st Floor wooden balcony
    const balcony = new THREE.Mesh(new THREE.BoxGeometry(w * 0.7, 1.1, 1.5), this.woodMat);
    balcony.position.set(0, 5.0, d / 2 + 0.8);
    balcony.castShadow = true;
    group.add(balcony);

    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    this.group.add(group);

    this.colliders.push({
      minX: x - w / 2 - 0.5,
      maxX: x + w / 2 + 0.5,
      minZ: z - d / 2 - 2.5,
      maxZ: z + d / 2 + 4.5,
    });
  }

  /**
   * Brick kiln (Eent Ka Bhatta) with chimney and soot rim (Core Preserved)
   */
  initBrickKiln() {
    const group = new THREE.Group();

    // Oval earthen kiln base
    const baseGeo = new THREE.CylinderGeometry(20, 24, 3.5, 24);
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.95 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    base.position.set(0, 1.75, 0);
    base.castShadow = true;
    base.receiveShadow = true;
    group.add(base);

    // Tapered tall red brick chimney
    const chimneyHeight = 36;
    const chimneyGeo = new THREE.CylinderGeometry(1.6, 3.2, chimneyHeight, 20);
    const chimney = new THREE.Mesh(chimneyGeo, this.brickMat);
    chimney.position.set(0, chimneyHeight / 2 + 3.5, 0);
    chimney.castShadow = true;
    group.add(chimney);

    // Soot-stained top lip
    const sootMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.9 });
    const lip = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 1.8, 1.2, 20), sootMat);
    lip.position.set(0, chimneyHeight + 4.1, 0);
    lip.castShadow = true;
    group.add(lip);

    const kilnX = -170;
    const kilnZ = -140;
    group.position.set(kilnX, 0, kilnZ);
    this.group.add(group);

    this.colliders.push({
      minX: kilnX - 16,
      maxX: kilnX + 16,
      minZ: kilnZ - 16,
      maxZ: kilnZ + 16,
    });
  }

  /**
   * Surrounding Rural Settlements inspired by reference maps:
   * - Bakasua Patti (West along MDR-131)
   * - Ravia Patti (Southwest along MDR-131)
   * - Sondhad Village (Northwest along MDR-132)
   * - Khirbi Village (Northeast along Hasanpur Road)
   * - Baptoili Village (East along Hasanpur Road)
   * - Hatana & Karwan (Southeast near canal)
   */
  initSurroundingVillages() {
    // 1. BAKASUA PATTI SETTLEMENT
    this.createVillageCluster({
      centerX: -550,
      centerZ: 110,
      hindiName: 'ग्राम बकासुआ पट्टी',
      engName: 'VILLAGE BAKASUA PATTI',
      tagline: 'पहलावानों का पावन गाँव • होडल'
    });

    // 2. RAVIA PATTI SETTLEMENT
    this.createVillageCluster({
      centerX: -620,
      centerZ: 220,
      hindiName: 'ग्राम राविया पट्टी',
      engName: 'VILLAGE RAVIA PATTI',
      tagline: 'तहसील होडल (पलवल)'
    });

    // 3. SONDHAD VILLAGE (Northwest)
    this.createVillageCluster({
      centerX: -520,
      centerZ: -500,
      hindiName: 'ग्राम सोंधद',
      engName: 'VILLAGE SONDHAD (MDR-132)',
      tagline: 'गणेश वाटिका एवं स्वास्थ्य केंद्र'
    });

    // 4. KHIRBI VILLAGE (Northeast)
    this.createVillageCluster({
      centerX: 620,
      centerZ: -80,
      hindiName: 'ग्राम खिरबी',
      engName: 'VILLAGE KHIRBI',
      tagline: 'हसनपुर रोड • होडल'
    });

    // 5. BAPTOILI VILLAGE (Far East)
    this.createVillageCluster({
      centerX: 920,
      centerZ: -120,
      hindiName: 'ग्राम बपतोली',
      engName: 'VILLAGE BAPTOLI',
      tagline: 'आगरा नहर क्षेत्र'
    });

    // 6. HATANA & KARWAN (Southeast)
    this.createVillageCluster({
      centerX: 750,
      centerZ: 320,
      hindiName: 'ग्राम हटाना - करवान',
      engName: 'VILLAGE HATANA & KARWAN',
      tagline: 'कृषि एवं नहर गलियारा'
    });
  }

  createVillageCluster({ centerX, centerZ, hindiName, engName, tagline }) {
    const group = new THREE.Group();

    // 1. Grand Village Welcome Arch over access road
    const archMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.3 });
    [-7, 7].forEach((px) => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 7.5, 12), archMat);
      col.position.set(px, 3.75, 0);
      col.castShadow = true;
      group.add(col);
    });

    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.5, 0.5), archMat);
    crossBeam.position.set(0, 7.2, 0);
    group.add(crossBeam);

    const signTex = createVillageWelcomeSignTexture(hindiName, engName, tagline);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(13.5, 3.2, 0.3), new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.4 }));
    signBoard.position.set(0, 5.8, 0);
    signBoard.castShadow = true;
    group.add(signBoard);

    // 2. Village Chopal (Traditional raised octagonal gathering platform under tree)
    const chopalBase = new THREE.Mesh(new THREE.CylinderGeometry(7.0, 7.5, 0.8, 8), this.concreteMat);
    chopalBase.position.set(0, 0.4, 25);
    chopalBase.castShadow = true;
    group.add(chopalBase);

    // Traditional wooden charpai cot on Chopal
    const cot = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.5, 1.4), this.woodMat);
    cot.position.set(0, 1.05, 25);
    group.add(cot);

    // 3. Cluster of authentic rural village homes
    const houseOffsets = [
      { x: -28, z: 20, w: 14, h: 5.6, d: 12, mat: this.brickMat },
      { x: 28, z: 20, w: 15, h: 5.8, d: 13, mat: this.plasterCreamMat },
      { x: -26, z: 50, w: 13, h: 5.5, d: 12, mat: this.plasterTerracottaMat },
      { x: 26, z: 50, w: 14, h: 5.6, d: 13, mat: this.plasterYellowMat },
      { x: 0, z: 65, w: 16, h: 6.2, d: 14, mat: this.brickMat }
    ];

    houseOffsets.forEach((h) => {
      const houseMesh = new THREE.Mesh(new THREE.BoxGeometry(h.w, h.h, h.d), h.mat);
      houseMesh.position.set(h.x, h.h / 2, h.z);
      houseMesh.castShadow = true;
      houseMesh.receiveShadow = true;
      group.add(houseMesh);

      // Simple flat roof parapet
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(h.w + 0.2, 0.5, h.d + 0.2), this.concreteMat);
      parapet.position.set(h.x, h.h + 0.25, h.z);
      group.add(parapet);

      // Register village house collider
      this.colliders.push({
        minX: centerX + h.x - h.w / 2 - 0.4,
        maxX: centerX + h.x + h.w / 2 + 0.4,
        minZ: centerZ + h.z - h.d / 2 - 0.4,
        maxZ: centerZ + h.z + h.d / 2 + 0.4
      });
    });

    group.position.set(centerX, 0, centerZ);
    this.group.add(group);
  }

  checkCollision(px, py, pz, radius = 0.5, height = 1.8) {
    let checkY = true;
    let actualPy = py;
    let actualPz = pz;
    let actualRadius = radius;

    // Handle backwards compatibility if called as checkCollision(px, pz, radius)
    if (typeof pz !== 'number') {
      actualPz = py;
      actualRadius = typeof radius === 'number' ? radius : 0.5;
      checkY = false;
    }

    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (checkY && c.minY !== undefined && c.maxY !== undefined) {
        if (actualPy + height <= c.minY || actualPy >= c.maxY) {
          continue;
        }
      }
      if (
        px + actualRadius > c.minX &&
        px - actualRadius < c.maxX &&
        actualPz + actualRadius > c.minZ &&
        actualPz - actualRadius < c.maxZ
      ) {
        return true;
      }
    }
    return false;
  }

  setGroundHeightProvider(provider) {
    this.groundHeightProvider = provider;
  }

  getGroundHeight(px, py, pz) {
    if (typeof this.groundHeightProvider === 'function') {
      return this.groundHeightProvider(px, py, pz);
    }
    return null;
  }

  getTempleZone() {
    return this.templeZone;
  }
}
