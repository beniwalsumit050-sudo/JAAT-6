import * as THREE from 'three';

const npcTexCache = new Map();

/**
 * Generates lightweight 128x128 pattern/fabric textures for distinct resort outfits
 */
function getResortPatternTexture(type, c1, c2, c3 = '#ffffff') {
  const key = `resort_${type}_${c1}_${c2}_${c3}`;
  if (npcTexCache.has(key)) return npcTexCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 128, 128);

  if (type === 'TROPICAL') {
    ctx.fillStyle = c2;
    for (let i = 0; i < 18; i++) {
      const x = (i * 37) % 128;
      const y = (i * 53) % 128;
      ctx.beginPath();
      ctx.ellipse(x, y, 10, 4, (i * 0.7), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = c3;
    for (let i = 0; i < 10; i++) {
      ctx.beginPath();
      ctx.arc((i * 41) % 128, (i * 29) % 128, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'SPORT_STRIPE') {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 0, 16, 128);
    ctx.fillRect(112, 0, 16, 128);
    ctx.fillStyle = c3;
    ctx.fillRect(16, 0, 4, 128);
    ctx.fillRect(108, 0, 4, 128);
  } else if (type === 'SARONG_GOLD') {
    ctx.fillStyle = c2;
    ctx.fillRect(0, 96, 128, 14);
    ctx.fillStyle = c3;
    for (let x = 8; x < 128; x += 16) {
      ctx.beginPath();
      ctx.arc(x, 103, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (type === 'SHEER_SILK') {
    ctx.fillStyle = c2;
    for (let y = 0; y < 128; y += 8) {
      ctx.fillRect(0, y, 128, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  npcTexCache.set(key, tex);
  return tex;
}

/**
 * 10 Distinct Adult Female NPC Identities (Ages 21-30) for Hodal Royal Oasis Pool Complex
 */
export const POOL_FEMALE_PROFILES = [
  {
    id: 'elena',
    name: 'Elena',
    age: 26,
    role: 'HOST',
    skinColor: 0xd8a882,
    hairStyle: 'SUNHAT_BRUNETTE',
    hairColor: 0x4b2c1e,
    lipColor: 0xb85258,
    eyeColor: 0x2b3a2e,
    sunglasses: true,
    outfitType: 'COVER_UP_DRESS',
    primaryHex: 0xf8fafc,
    secondaryHex: 0x38bdf8,
    footwear: 'SANDALS',
    heightScale: 1.02,
    dialogue: 'Welcome to Hodal Royal Oasis Resort & Pool! Enjoy our Olympic lap pool, oasis bar, or enter the Pool Party Challenge!'
  },
  {
    id: 'kiara',
    name: 'Kiara',
    age: 23,
    role: 'SWIMMER',
    skinColor: 0xc28350,
    hairStyle: 'LONG_WAVY',
    hairColor: 0x111216,
    lipColor: 0xc2555d,
    eyeColor: 0x1e1612,
    sunglasses: false,
    outfitType: 'TWO_PIECE_SPORT',
    primaryHex: 0x14171f,
    secondaryHex: 0xf43f5e,
    footwear: 'BAREFOOT',
    heightScale: 0.99,
    dialogue: 'The turquoise water is perfect today! Swimming a few lengths keeps energy sky-high.'
  },
  {
    id: 'meera',
    name: 'Meera',
    age: 25,
    role: 'TALKING',
    skinColor: 0xb87642,
    hairStyle: 'BRAIDED_WAVY',
    hairColor: 0x121318,
    lipColor: 0xa63f4a,
    eyeColor: 0x1c1410,
    sunglasses: false,
    outfitType: 'SARONG_DRAPE',
    primaryHex: 0x0d9488,
    secondaryHex: 0xfacc15,
    footwear: 'SANDALS',
    heightScale: 0.98,
    dialogue: 'This luxury oasis looks incredible! So serene and peaceful compared to the busy NH-19 market.'
  },
  {
    id: 'zara',
    name: 'Zara',
    age: 24,
    role: 'WALKING',
    skinColor: 0xc99468,
    hairStyle: 'HIGH_PONYTAIL',
    hairColor: 0x241914,
    lipColor: 0xae4f57,
    eyeColor: 0x2a1f18,
    sunglasses: true,
    outfitType: 'WRAP_SWIMWEAR',
    primaryHex: 0x059669,
    secondaryHex: 0xfef3c7,
    footwear: 'SANDALS',
    heightScale: 1.01,
    dialogue: 'Walking the stone deck with NAAL NACHNA playing—this resort really has top-tier vibes!'
  },
  {
    id: 'anaya',
    name: 'Anaya',
    age: 22,
    role: 'WALKING',
    skinColor: 0xa5693c,
    hairStyle: 'CURLY_VOLUME',
    hairColor: 0x261812,
    lipColor: 0xb04850,
    eyeColor: 0x1a120d,
    sunglasses: false,
    outfitType: 'SUNDRESS',
    primaryHex: 0xf97316,
    secondaryHex: 0xfacc15,
    footwear: 'SANDALS',
    heightScale: 0.97,
    dialogue: 'Have you seen the waterfall relaxation pool? The resort landscaping is gorgeous!'
  },
  {
    id: 'riya',
    name: 'Riya',
    age: 24,
    role: 'SWIMMER',
    skinColor: 0xb97b49,
    hairStyle: 'ATHLETIC_BUN',
    hairColor: 0x15161b,
    lipColor: 0xaa4f52,
    eyeColor: 0x1f1611,
    sunglasses: false,
    outfitType: 'ONE_PIECE',
    primaryHex: 0x1e3a8a,
    secondaryHex: 0xf8fafc,
    footwear: 'BAREFOOT',
    heightScale: 1.00,
    dialogue: 'Doing 20 laps before sunset! Try diving in and collecting all 7 golden pool rings!'
  },
  {
    id: 'sofia',
    name: 'Sofia',
    age: 27,
    role: 'SUNBED',
    skinColor: 0xd7a884,
    hairStyle: 'LONG_WAVY',
    hairColor: 0x5e3422,
    lipColor: 0xc26569,
    eyeColor: 0x2d4a5a,
    sunglasses: true,
    outfitType: 'COVER_UP_DRESS',
    primaryHex: 0xfef3c7,
    secondaryHex: 0xfb7185,
    footwear: 'BAREFOOT',
    heightScale: 1.01,
    dialogue: 'Nothing beats relaxing under a parasol with cool drinks from the Oasis Lounge Bar.'
  },
  {
    id: 'naina',
    name: 'Naina',
    age: 22,
    role: 'BAR_LOUNGE',
    skinColor: 0xc18352,
    hairStyle: 'CHIC_BOB',
    hairColor: 0x181920,
    lipColor: 0xb64a58,
    eyeColor: 0x211812,
    sunglasses: false,
    outfitType: 'CROP_SHORTS',
    primaryHex: 0xa855f7,
    secondaryHex: 0xf8fafc,
    footwear: 'SANDALS',
    heightScale: 0.96,
    dialogue: 'The chilled mocktails at the Oasis counter are super refreshing after a swim!'
  },
  {
    id: 'tara',
    name: 'Tara',
    age: 25,
    role: 'SUNBED',
    skinColor: 0xb47444,
    hairStyle: 'SIDE_SWEPT_HEADBAND',
    hairColor: 0x52241a,
    lipColor: 0xb94d57,
    eyeColor: 0x2e2116,
    sunglasses: false,
    outfitType: 'ONE_PIECE',
    primaryHex: 0x06b6d4,
    secondaryHex: 0xfacc15,
    footwear: 'BAREFOOT',
    heightScale: 0.99,
    dialogue: 'Love how peaceful this place is—way out on the west side away from all the town chaos!'
  },
  {
    id: 'aisha',
    name: 'Aisha',
    age: 28,
    role: 'TALKING',
    skinColor: 0xad6f3f,
    hairStyle: 'LONG_WAVY',
    hairColor: 0x131419,
    lipColor: 0xa4424d,
    eyeColor: 0x1c1410,
    sunglasses: true,
    outfitType: 'PALAZZO_SET',
    primaryHex: 0x1f2937,
    secondaryHex: 0xfbbf24,
    footwear: 'SANDALS',
    heightScale: 1.00,
    dialogue: 'Meet up at the cabana if you want to switch into resort swimwear and dive right in!'
  }
];

/**
 * Shared lightweight geometry cache across all 10 NPCs to keep polygon/draw overhead minimal
 */
let sharedGeos = null;
function getSharedGeos() {
  if (sharedGeos) return sharedGeos;

  const cranium = new THREE.SphereGeometry(0.118, 12, 10);
  cranium.scale(0.90, 1.06, 1.00);

  const jaw = new THREE.CylinderGeometry(0.100, 0.068, 0.105, 10);
  jaw.scale(0.88, 1.0, 0.94);

  const neck = new THREE.CylinderGeometry(0.054, 0.066, 0.13, 10);

  const chestUpper = new THREE.CylinderGeometry(0.172, 0.132, 0.27, 12);
  chestUpper.scale(1.06, 1.0, 0.68);

  const waistLower = new THREE.CylinderGeometry(0.132, 0.158, 0.22, 12);
  waistLower.scale(1.04, 1.0, 0.70);

  const bust = new THREE.SphereGeometry(0.088, 10, 8);
  bust.scale(1.22, 0.85, 0.82);

  const pelvisMesh = new THREE.CylinderGeometry(0.165, 0.155, 0.15, 12);
  pelvisMesh.scale(1.08, 1.0, 0.74);

  const upperArm = new THREE.CylinderGeometry(0.050, 0.042, 0.26, 8);
  upperArm.translate(0, -0.13, 0);

  const foreArm = new THREE.CylinderGeometry(0.041, 0.032, 0.24, 8);
  foreArm.translate(0, -0.12, 0);

  const hand = new THREE.BoxGeometry(0.042, 0.062, 0.058);

  const thigh = new THREE.CylinderGeometry(0.084, 0.062, 0.42, 10);
  thigh.translate(0, -0.21, 0);

  const shin = new THREE.CylinderGeometry(0.060, 0.044, 0.40, 10);
  shin.translate(0, -0.20, 0);

  const foot = new THREE.BoxGeometry(0.082, 0.042, 0.20);

  sharedGeos = {
    cranium, jaw, neck, chestUpper, waistLower, bust, pelvisMesh,
    upperArm, foreArm, hand, thigh, shin, foot
  };
  return sharedGeos;
}

/**
 * Builds an individually tailored, articulated adult female 3D character instance
 */
export function buildFemalePoolNPC(profile) {
  const g = getSharedGeos();
  const root = new THREE.Group();
  root.name = `npc_female_${profile.id}`;
  root.scale.setScalar(profile.heightScale || 1.0);

  // Distinct PBR Materials per NPC
  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skinColor,
    roughness: 0.52,
    metalness: 0.03
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairColor,
    roughness: 0.72,
    metalness: 0.10
  });
  const lipMat = new THREE.MeshStandardMaterial({ color: profile.lipColor || 0xb85258, roughness: 0.42 });
  const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  const irisMat = new THREE.MeshBasicMaterial({ color: profile.eyeColor || 0x1e1612 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.85, roughness: 0.2 });

  // Outfit pattern texture
  const priColorHex = `#${new THREE.Color(profile.primaryHex).getHexString()}`;
  const secColorHex = `#${new THREE.Color(profile.secondaryHex).getHexString()}`;
  let outfitTex = null;
  if (profile.outfitType === 'SUNDRESS') {
    outfitTex = getResortPatternTexture('TROPICAL', priColorHex, secColorHex);
  } else if (profile.outfitType === 'SARONG_DRAPE') {
    outfitTex = getResortPatternTexture('SARONG_GOLD', priColorHex, secColorHex);
  } else if (profile.outfitType === 'ONE_PIECE' || profile.outfitType === 'TWO_PIECE_SPORT') {
    outfitTex = getResortPatternTexture('SPORT_STRIPE', priColorHex, secColorHex);
  } else if (profile.outfitType === 'COVER_UP_DRESS') {
    outfitTex = getResortPatternTexture('SHEER_SILK', priColorHex, secColorHex);
  }

  const primaryClothMat = new THREE.MeshStandardMaterial({
    color: outfitTex ? 0xffffff : profile.primaryHex,
    map: outfitTex,
    roughness: 0.56
  });
  const secondaryClothMat = new THREE.MeshStandardMaterial({
    color: profile.secondaryHex,
    roughness: 0.52
  });

  // 1. Pelvis (y = 0.89 -> feet touch 0.00)
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.89, 0);
  root.add(pelvis);

  const isPants = profile.outfitType === 'PALAZZO_SET';
  const isShorts = profile.outfitType === 'CROP_SHORTS';
  const isSkirtOrDress = ['COVER_UP_DRESS', 'SARONG_DRAPE', 'SUNDRESS', 'WRAP_SWIMWEAR'].includes(profile.outfitType);

  const pelvisBody = new THREE.Mesh(g.pelvisMesh, (isShorts || isPants) ? secondaryClothMat : primaryClothMat);
  pelvisBody.castShadow = true;
  pelvis.add(pelvisBody);

  // Flowing skirt / sarong / resort wrap geometry
  if (isSkirtOrDress) {
    const skirtLen = profile.outfitType === 'SARONG_DRAPE' ? 0.52 : (profile.outfitType === 'WRAP_SWIMWEAR' ? 0.30 : 0.38);
    const skirtGeo = new THREE.CylinderGeometry(0.168, 0.24, skirtLen, 12, 1, true);
    const skirtMat = new THREE.MeshStandardMaterial({
      color: outfitTex ? 0xffffff : (profile.outfitType === 'WRAP_SWIMWEAR' ? profile.secondaryHex : profile.primaryHex),
      map: outfitTex,
      roughness: 0.62,
      side: THREE.DoubleSide,
      transparent: profile.outfitType === 'COVER_UP_DRESS' || profile.outfitType === 'WRAP_SWIMWEAR',
      opacity: (profile.outfitType === 'COVER_UP_DRESS' || profile.outfitType === 'WRAP_SWIMWEAR') ? 0.88 : 1.0
    });
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(0, -skirtLen / 2 + 0.05, 0);
    pelvis.add(skirt);
  }

  // 2. Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.06, 0);
  pelvis.add(torso);

  const isTwoPiece = profile.outfitType === 'TWO_PIECE_SPORT' || profile.outfitType === 'CROP_SHORTS' || profile.outfitType === 'SARONG_DRAPE';

  const waistMesh = new THREE.Mesh(g.waistLower, isTwoPiece ? skinMat : primaryClothMat);
  waistMesh.position.set(0, 0.11, 0);
  waistMesh.castShadow = true;
  torso.add(waistMesh);

  const chestMesh = new THREE.Mesh(g.chestUpper, primaryClothMat);
  chestMesh.position.set(0, 0.34, 0);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Feminine upper torso contour + neckline skin reveal
  const bustLeft = new THREE.Mesh(g.bust, primaryClothMat);
  bustLeft.position.set(-0.068, 0.34, 0.072);
  torso.add(bustLeft);

  const bustRight = new THREE.Mesh(g.bust, primaryClothMat);
  bustRight.position.set(0.068, 0.34, 0.072);
  torso.add(bustRight);

  // Bare upper collar/shoulders for swimwear & summer styles
  const upperCollarSkin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.115, 0.165, 0.08, 12),
    skinMat
  );
  upperCollarSkin.scale.set(1.06, 1.0, 0.68);
  upperCollarSkin.position.set(0, 0.48, 0);
  torso.add(upperCollarSkin);

  // Subtle metallic necklace / belt accent for resort outfits
  if (profile.outfitType === 'PALAZZO_SET' || profile.outfitType === 'SARONG_DRAPE' || profile.outfitType === 'COVER_UP_DRESS') {
    const necklace = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.006, 6, 16), goldMat);
    necklace.rotation.x = Math.PI / 2 - 0.32;
    necklace.position.set(0, 0.485, 0.030);
    torso.add(necklace);
  }

  // 3. Head, Face Features, Distinct Hairstyles & Sunglasses
  const head = new THREE.Group();
  head.position.set(0, 0.51, 0);
  torso.add(head);

  const neck = new THREE.Mesh(g.neck, skinMat);
  neck.position.set(0, 0.055, -0.005);
  head.add(neck);

  const cranium = new THREE.Mesh(g.cranium, skinMat);
  cranium.position.set(0, 0.215, 0);
  cranium.castShadow = true;
  head.add(cranium);

  const jaw = new THREE.Mesh(g.jaw, skinMat);
  jaw.position.set(0, 0.140, 0.012);
  head.add(jaw);

  // Nose, Eyes, Lashes & Lips
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.038, 0.028), skinMat);
  nose.position.set(0, 0.184, 0.112);
  nose.rotation.x = -0.22;
  head.add(nose);

  const lips = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.013, 0.018), lipMat);
  lips.position.set(0, 0.136, 0.102);
  head.add(lips);

  [-1, 1].forEach((side) => {
    const sclera = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.015, 0.010), eyeWhiteMat);
    sclera.position.set(side * 0.040, 0.214, 0.104);
    sclera.rotation.y = side * 0.12;
    head.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), irisMat);
    iris.position.set(side * 0.040, 0.214, 0.108);
    head.add(iris);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.008, 0.012), hairMat);
    brow.position.set(side * 0.040, 0.236, 0.104);
    brow.rotation.z = side * -0.10;
    head.add(brow);
  });

  // Designer resort sunglasses
  if (profile.sunglasses) {
    const sgMat = new THREE.MeshStandardMaterial({ color: 0x090b10, roughness: 0.1, metalness: 0.85 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.8, roughness: 0.2 });
    [-1, 1].forEach((side) => {
      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.036, 0.016), sgMat);
      lens.position.set(side * 0.043, 0.214, 0.114);
      lens.rotation.y = side * -0.10;
      head.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.008, 0.014), frameMat);
    bridge.position.set(0, 0.220, 0.118);
    head.add(bridge);
  }

  // Distinct Hairstyles
  const hairBaseGeo = new THREE.SphereGeometry(0.124, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58);
  hairBaseGeo.scale(0.94, 1.06, 1.03);
  const hairBase = new THREE.Mesh(hairBaseGeo, hairMat);
  hairBase.position.set(0, 0.222, -0.010);
  head.add(hairBase);

  switch (profile.hairStyle) {
    case 'SUNHAT_BRUNETTE': {
      // Flowing wavy back hair + chic wide resort sunhat
      const backLocks = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.14, 0.22, 10), hairMat);
      backLocks.position.set(0, 0.14, -0.045);
      head.add(backLocks);

      const hatMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 });
      const ribbonMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 });
      const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.015, 16), hatMat);
      brim.position.set(0, 0.305, -0.005);
      brim.rotation.x = -0.10;
      head.add(brim);
      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.135, 0.10, 14), hatMat);
      hatCrown.position.set(0, 0.355, -0.010);
      hatCrown.rotation.x = -0.10;
      head.add(hatCrown);
      const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.136, 0.138, 0.025, 14), ribbonMat);
      ribbon.position.set(0, 0.320, -0.007);
      ribbon.rotation.x = -0.10;
      head.add(ribbon);
      break;
    }
    case 'HIGH_PONYTAIL': {
      const tail = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.26, 8), hairMat);
      tail.position.set(0, 0.21, -0.145);
      tail.rotation.x = 0.42;
      head.add(tail);
      const scrunchie = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12), secondaryClothMat);
      scrunchie.position.set(0, 0.28, -0.115);
      scrunchie.rotation.x = Math.PI / 2 + 0.4;
      head.add(scrunchie);
      break;
    }
    case 'ATHLETIC_BUN': {
      const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), hairMat);
      bun.position.set(0, 0.355, -0.055);
      head.add(bun);
      break;
    }
    case 'CURLY_VOLUME': {
      [
        [-0.095, 0.25, -0.02], [0.095, 0.25, -0.02],
        [-0.105, 0.18, -0.04], [0.105, 0.18, -0.04],
        [0, 0.31, -0.04], [-0.06, 0.32, 0.02], [0.06, 0.32, 0.02],
        [0, 0.20, -0.11]
      ].forEach((p) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 6), hairMat);
        puff.position.set(p[0], p[1], p[2]);
        head.add(puff);
      });
      break;
    }
    case 'CHIC_BOB': {
      [-1, 1].forEach((side) => {
        const bobSide = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.17, 0.14), hairMat);
        bobSide.position.set(side * 0.105, 0.18, -0.015);
        bobSide.rotation.z = side * -0.12;
        head.add(bobSide);
      });
      const bobBack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.16, 0.06), hairMat);
      bobBack.position.set(0, 0.18, -0.095);
      head.add(bobBack);
      break;
    }
    case 'BRAIDED_WAVY': {
      const braid = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.026, 0.32, 8), hairMat);
      braid.position.set(0.045, 0.10, -0.11);
      braid.rotation.z = -0.15;
      braid.rotation.x = 0.15;
      head.add(braid);
      // Floral hair accessory
      const flower = new THREE.Mesh(new THREE.SphereGeometry(0.026, 6, 6), new THREE.MeshBasicMaterial({ color: 0xf43f5e }));
      flower.position.set(0.095, 0.255, -0.045);
      head.add(flower);
      break;
    }
    case 'SIDE_SWEPT_HEADBAND': {
      const waveSide = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, 0.25, 8), hairMat);
      waveSide.position.set(0.095, 0.14, 0.01);
      waveSide.rotation.z = -0.18;
      head.add(waveSide);
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.120, 0.010, 6, 16), goldMat);
      band.position.set(0, 0.245, 0.008);
      band.rotation.x = 0.35;
      head.add(band);
      break;
    }
    case 'LONG_WAVY':
    default: {
      const backFlow = new THREE.Mesh(new THREE.CylinderGeometry(0.118, 0.142, 0.30, 10), hairMat);
      backFlow.position.set(0, 0.10, -0.052);
      head.add(backFlow);
      [-1, 1].forEach((side) => {
        const strand = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.24, 6), hairMat);
        strand.position.set(side * 0.105, 0.13, 0.02);
        head.add(strand);
      });
      break;
    }
  }

  // 4. Arms & Hands
  const buildArm = (isRight) => {
    const side = isRight ? 1 : -1;
    const upperGroup = new THREE.Group();
    upperGroup.position.set(side * 0.215, 0.45, 0);
    torso.add(upperGroup);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), skinMat);
    upperGroup.add(shoulder);

    const upperMesh = new THREE.Mesh(g.upperArm, skinMat);
    upperMesh.castShadow = true;
    upperGroup.add(upperMesh);

    const foreGroup = new THREE.Group();
    foreGroup.position.set(0, -0.25, 0);
    upperGroup.add(foreGroup);

    const foreMesh = new THREE.Mesh(g.foreArm, skinMat);
    foreGroup.add(foreMesh);

    const handMesh = new THREE.Mesh(g.hand, skinMat);
    handMesh.position.set(0, -0.255, 0.006);
    foreGroup.add(handMesh);

    if (profile.outfitType === 'PALAZZO_SET') {
      const bangle = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.006, 6, 12), goldMat);
      bangle.rotation.x = Math.PI / 2;
      bangle.position.set(0, -0.215, 0);
      foreGroup.add(bangle);
    }

    return { upperGroup, foreGroup };
  };

  const leftArm = buildArm(false);
  const rightArm = buildArm(true);

  // 5. Legs & Sandals / Feet (total drop from pelvis = 0.89m)
  const buildLeg = (isRight) => {
    const side = isRight ? 1 : -1;
    const thighGroup = new THREE.Group();
    thighGroup.position.set(side * 0.095, -0.02, 0);
    pelvis.add(thighGroup);

    const thighMat = isPants ? primaryClothMat : (isShorts ? secondaryClothMat : skinMat);
    const thighMesh = new THREE.Mesh(g.thigh, thighMat);
    thighMesh.castShadow = true;
    thighGroup.add(thighMesh);

    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.41, 0);
    thighGroup.add(shinGroup);

    const shinMesh = new THREE.Mesh(g.shin, isPants ? primaryClothMat : skinMat);
    shinMesh.castShadow = true;
    shinGroup.add(shinMesh);

    const footMesh = new THREE.Mesh(g.foot, profile.footwear === 'SANDALS' ? secondaryClothMat : skinMat);
    footMesh.position.set(0, -0.439, 0.036);
    shinGroup.add(footMesh);

    return { thighGroup, shinGroup };
  };

  const leftLeg = buildLeg(false);
  const rightLeg = buildLeg(true);

  return {
    id: profile.id,
    name: profile.name,
    age: profile.age,
    role: profile.role,
    dialogue: profile.dialogue,
    mesh: root,
    pelvis,
    torso,
    head,
    leftUpperArm: leftArm.upperGroup,
    leftForeArm: leftArm.foreGroup,
    rightUpperArm: rightArm.upperGroup,
    rightForeArm: rightArm.foreGroup,
    leftThigh: leftLeg.thighGroup,
    leftShin: leftLeg.shinGroup,
    rightThigh: rightLeg.thighGroup,
    rightShin: rightLeg.shinGroup
  };
}
