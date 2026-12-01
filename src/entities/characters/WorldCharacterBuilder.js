import * as THREE from 'three';

/**
 * Shared Geometry, Texture & Material caches for WorldCharacterBuilder.
 * Dramatically cuts GPU buffers and shader compilations across 40+ world NPCs
 * for smooth 60 FPS on Intel Core i5-10210U / NVIDIA MX330 / Intel UHD.
 */
const geoCache = new Map();
const texCache = new Map();
const matCache = new Map();

function getGeo(key, factory) {
  if (!geoCache.has(key)) geoCache.set(key, factory());
  return geoCache.get(key);
}

function getMat(key, factory) {
  if (!matCache.has(key)) matCache.set(key, factory());
  return matCache.get(key);
}

function getFabricTex(hexColor, pattern = 'WEAVE') {
  const key = `wfab_${hexColor}_${pattern}`;
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const col = new THREE.Color(hexColor);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 96, 96);

  if (pattern === 'SAFA') {
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    for (let y = 0; y < 96; y += 12) ctx.fillRect(0, y, 96, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 6; y < 96; y += 12) ctx.fillRect(0, y, 96, 2);
  } else if (pattern === 'FLORAL') {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    for (let y = 8; y < 96; y += 24) {
      for (let x = 8; x < 96; x += 24) {
        ctx.beginPath();
        ctx.arc(x, y, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.045)';
    for (let y = 0; y < 96; y += 4) ctx.fillRect(0, y, 96, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.05)';
    for (let x = 0; x < 96; x += 6) ctx.fillRect(x, 0, 1, 96);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  texCache.set(key, tex);
  return tex;
}

function getNameplateTex(text = 'HP') {
  const key = `np_${text}`;
  if (texCache.has(key)) return texCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 36;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 128, 36);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.strokeRect(2, 2, 124, 32);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.slice(0, 14), 64, 19);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

/**
 * buildWorldCharacterRig
 * ----------------------
 * Builds a properly proportioned, non-blocky articulated 3D human character rig
 * from any profile returned by `buildWorldCharacterProfile`.
 *
 * Joint hierarchy:
 *   mesh -> pelvis -> torso -> head / leftUpperArm -> leftForeArm / rightUpperArm -> rightForeArm
 *                   -> leftThigh -> leftShin
 *                   -> rightThigh -> rightShin
 */
export function buildWorldCharacterRig(profile, options = {}) {
  const {
    enableWeaponHolder = false,
    enableShadowBlob = true,
    castShadow = true,
    uniquePrimaryMaterial = false
  } = options;

  const isFemale = profile.gender === 'FEMALE';
  const bScale = profile.buildScale ?? 1.0;
  const hScale = profile.heightScale ?? 1.0;

  const root = new THREE.Group();
  root.name = `world_npc_${profile.id || 'char'}`;
  root.scale.set(bScale, hScale, bScale);

  // Materials (shared for static elements, dedicated primaryMat if hit flash is needed)
  const skinMat = getMat(`skin_${profile.skinColor}`, () => new THREE.MeshStandardMaterial({
    color: profile.skinColor,
    roughness: 0.56,
    metalness: 0.03
  }));

  const hairMat = getMat(`hair_${profile.hairColor}`, () => new THREE.MeshStandardMaterial({
    color: profile.hairColor,
    roughness: 0.84,
    metalness: 0.06
  }));

  const isPatternTop = profile.clothingStyle === 'SALWAR_DUPATTA' && profile.gender === 'FEMALE';
  const createTopMat = () => new THREE.MeshStandardMaterial({
    map: getFabricTex(profile.topColor, isPatternTop ? 'FLORAL' : 'WEAVE'),
    roughness: (profile.clothingStyle === 'GANG_JACKET' || profile.clothingStyle === 'TRENCH_BOSS') ? 0.50 : 0.72,
    metalness: 0.05
  });
  const topMat = uniquePrimaryMaterial
    ? createTopMat()
    : getMat(`top_${profile.topColor}_${profile.clothingStyle}`, createTopMat);

  const bottomMat = getMat(`bot_${profile.bottomColor}`, () => new THREE.MeshStandardMaterial({
    map: getFabricTex(profile.bottomColor, 'WEAVE'),
    roughness: 0.80,
    metalness: 0.03
  }));

  const accentMat = getMat(`acc_${profile.accentColor}`, () => new THREE.MeshStandardMaterial({
    color: profile.accentColor,
    roughness: 0.62
  }));

  const beltMat = getMat(`belt_${profile.beltColor}`, () => new THREE.MeshStandardMaterial({
    color: profile.beltColor ?? 0x111317,
    roughness: 0.55
  }));

  const shoeMat = getMat(`shoe_${profile.footwear}_${profile.footwearColor}`, () => new THREE.MeshStandardMaterial({
    color: profile.footwearColor ?? 0x18181b,
    roughness: profile.footwear === 'BOOTS' ? 0.42 : 0.68,
    metalness: profile.footwear === 'BOOTS' ? 0.15 : 0.04
  }));

  const soleMat = getMat('shoe_sole_dark', () => new THREE.MeshStandardMaterial({ color: 0x090b0f, roughness: 0.9 }));
  const whiteMat = getMat('eyeball_white', () => new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 }));
  const irisMat = getMat('iris_dark', () => new THREE.MeshStandardMaterial({ color: 0x1f140d, roughness: 0.15, metalness: 0.2 }));
  const lipMat = getMat(`lip_${isFemale ? 'f' : 'm'}`, () => new THREE.MeshStandardMaterial({
    color: isFemale ? 0xa34f4f : 0x915442,
    roughness: 0.48
  }));
  const brassMat = getMat('brass_hw', () => new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.20 }));
  const darkMetalMat = getMat('dark_hw', () => new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.78, roughness: 0.30 }));

  // -------------------------------------------------------
  // 1. PELVIS (y = 0.92 -> legs span 0.92 down to 0.00)
  // -------------------------------------------------------
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.92, 0);
  root.add(pelvis);

  const hipGeo = getGeo(isFemale ? 'hip_f' : 'hip_m', () => {
    const g = new THREE.CylinderGeometry(isFemale ? 0.155 : 0.175, isFemale ? 0.182 : 0.165, 0.17, 12);
    g.scale(isFemale ? 1.12 : 1.06, 1.0, 0.70);
    return g;
  });
  const hipMesh = new THREE.Mesh(hipGeo, (profile.clothingStyle === 'KURTA_PAJAMA' || profile.clothingStyle === 'SALWAR_DUPATTA' || profile.clothingStyle === 'TRENCH_BOSS') ? topMat : bottomMat);
  hipMesh.position.set(0, 0.01, 0);
  hipMesh.castShadow = castShadow;
  pelvis.add(hipMesh);

  // Leather belt & buckle for uniformed / street / trouser silhouettes
  if (profile.clothingStyle !== 'SAREE_TRADITIONAL' && profile.clothingStyle !== 'DHOTI_KURTA') {
    const beltGeo = getGeo('waist_belt', () => {
      const g = new THREE.CylinderGeometry(0.182, 0.180, 0.055, 12);
      g.scale(1.07, 1.0, 0.71);
      return g;
    });
    const beltMesh = new THREE.Mesh(beltGeo, beltMat);
    beltMesh.position.set(0, 0.06, 0);
    pelvis.add(beltMesh);

    const buckleMesh = new THREE.Mesh(getGeo('buckle_box', () => new THREE.BoxGeometry(0.055, 0.042, 0.025)), brassMat);
    buckleMesh.position.set(0, 0.06, 0.125);
    pelvis.add(buckleMesh);
  }

  // Uniform utility pouches & baton/radio holster
  if (profile.clothingStyle === 'POLICE_KHAKI' || profile.clothingStyle === 'POLICE_TRAFFIC' || profile.clothingStyle === 'SECURITY') {
    const pouchGeo = getGeo('belt_pouch', () => new THREE.BoxGeometry(0.065, 0.10, 0.085));
    const pouchL = new THREE.Mesh(pouchGeo, beltMat);
    pouchL.position.set(-0.185, 0.03, 0.02);
    pelvis.add(pouchL);

    const holsterR = new THREE.Mesh(getGeo('holster_r', () => new THREE.BoxGeometry(0.060, 0.13, 0.08)), beltMat);
    holsterR.position.set(0.185, 0.01, 0.02);
    pelvis.add(holsterR);
  }

  // Kurta / Kameez / Trench Coat lower skirt flare draping slightly below pelvis
  if (['KURTA_PAJAMA', 'DHOTI_KURTA', 'SALWAR_DUPATTA', 'SAREE_TRADITIONAL', 'TRENCH_BOSS'].includes(profile.clothingStyle)) {
    const skirtH = profile.clothingStyle === 'SAREE_TRADITIONAL' ? 0.56 : 0.25;
    const skirtGeo = getGeo(`skirt_${profile.clothingStyle}`, () => {
      const g = new THREE.CylinderGeometry(0.178, isFemale ? 0.215 : 0.198, skirtH, 12, 1, true);
      g.scale(1.08, 1.0, 0.72);
      return g;
    });
    const skirtMat = (profile.clothingStyle === 'SAREE_TRADITIONAL') ? bottomMat : topMat;
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.set(0, -skirtH / 2 + 0.03, 0);
    torso_attachment: skirt.castShadow = castShadow;
    pelvis.add(skirt);
  }

  // -------------------------------------------------------
  // 2. SCULPTED TORSO & FITTED CLOTHING
  // -------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.set(0, 0.05, 0);
  pelvis.add(torso);

  const chestGeo = getGeo(isFemale ? 'chest_f' : 'chest_m', () => {
    const topR = isFemale ? 0.195 : 0.232;
    const botR = isFemale ? 0.145 : 0.175;
    const g = new THREE.CylinderGeometry(topR, botR, 0.48, 14);
    g.scale(isFemale ? 1.04 : 1.12, 1.0, 0.68);
    return g;
  });
  const chestMesh = new THREE.Mesh(chestGeo, topMat);
  chestMesh.position.set(0, 0.26, 0);
  chestMesh.castShadow = castShadow;
  torso.add(chestMesh);

  // Feminine upper contour
  if (isFemale) {
    const bustGeo = getGeo('bust_contour', () => {
      const g = new THREE.SphereGeometry(0.115, 10, 8);
      g.scale(1.38, 0.78, 0.75);
      return g;
    });
    const bust = new THREE.Mesh(bustGeo, topMat);
    bust.position.set(0, 0.34, 0.068);
    torso.add(bust);
  }

  // Trapezius / Shoulders slope
  const trapGeo = getGeo(isFemale ? 'trap_f' : 'trap_m', () => {
    const g = new THREE.CylinderGeometry(0.11, isFemale ? 0.19 : 0.228, 0.085, 12);
    g.scale(1.12, 1.0, 0.68);
    return g;
  });
  const trap = new THREE.Mesh(trapGeo, topMat);
  trap.position.set(0, 0.51, 0);
  torso.add(trap);

  // Collars & Shirt / Uniform details
  if (['POLICE_KHAKI', 'POLICE_TRAFFIC', 'SECURITY', 'SHIRT_PANTS', 'GANG_JACKET', 'TRENCH_BOSS'].includes(profile.clothingStyle)) {
    const collarGeo = getGeo('shirt_collar', () => new THREE.CylinderGeometry(0.105, 0.112, 0.055, 12, 1, false, 0.6, Math.PI * 2 - 1.2));
    const collar = new THREE.Mesh(collarGeo, topMat);
    collar.position.set(0, 0.54, -0.005);
    torso.add(collar);
  }

  // High-visibility Traffic Police or Roadside Worker reflective vest
  if (profile.highVisVest) {
    const vestGeo = getGeo('high_vis_vest', () => {
      const g = new THREE.CylinderGeometry(0.242, 0.188, 0.43, 14);
      g.scale(1.13, 1.0, 0.72);
      return g;
    });
    const vest = new THREE.Mesh(vestGeo, accentMat);
    vest.position.set(0, 0.26, 0);
    torso.add(vest);

    const stripeMat = getMat('reflect_silver', () => new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 }));
    const stripeGeo = getGeo('reflect_band', () => {
      const g = new THREE.CylinderGeometry(0.215, 0.205, 0.05, 14);
      g.scale(1.14, 1.0, 0.74);
      return g;
    });
    const band = new THREE.Mesh(stripeGeo, stripeMat);
    band.position.set(0, 0.19, 0);
    torso.add(band);
  }

  // Police & Security Epaulettes, Brass Buttons, Nameplate & Shoulder Badges
  if (profile.badgeType !== 'NONE') {
    [-1, 1].forEach((side) => {
      const ep = new THREE.Mesh(getGeo('epaulette', () => new THREE.BoxGeometry(0.12, 0.022, 0.055)), beltMat);
      ep.position.set(side * 0.175, 0.52, 0);
      ep.rotation.z = side * -0.18;
      torso.add(ep);

      if (profile.badgeType === 'POLICE_SENIOR') {
        const star = new THREE.Mesh(getGeo('rank_pip', () => new THREE.OctahedronGeometry(0.015, 0)), brassMat);
        star.position.set(side * 0.18, 0.535, 0);
        torso.add(star);
      }
    });

    // Brass shirt buttons
    [0.16, 0.29, 0.42].forEach((by) => {
      const btn = new THREE.Mesh(getGeo('button_cyl', () => {
        const g = new THREE.CylinderGeometry(0.014, 0.014, 0.015, 8);
        g.rotateX(Math.PI / 2);
        return g;
      }), brassMat);
      btn.position.set(0, by, 0.148);
      torso.add(btn);
    });

    // Nameplate on chest
    if (profile.nameplateText) {
      const npMat = getMat(`npmat_${profile.nameplateText}`, () => new THREE.MeshStandardMaterial({
        map: getNameplateTex(profile.nameplateText),
        roughness: 0.35
      }));
      const np = new THREE.Mesh(getGeo('nameplate_plane', () => new THREE.BoxGeometry(0.088, 0.026, 0.01)), npMat);
      np.position.set(-0.095, 0.39, 0.145);
      np.rotation.y = -0.22;
      torso.add(np);
    }

    // Haryana Police pocket whistle cord / Sam Browne cross strap for senior officers
    if (profile.badgeType === 'POLICE_SENIOR') {
      const strap = new THREE.Mesh(getGeo('cross_strap', () => new THREE.BoxGeometry(0.042, 0.56, 0.29)), beltMat);
      strap.position.set(0, 0.28, 0);
      strap.rotation.z = 0.62;
      torso.add(strap);
    }
  }

  // Draped Dupatta / Saree Pallu / Merchant Gamcha
  if (profile.clothingStyle === 'SALWAR_DUPATTA' || profile.clothingStyle === 'SAREE_TRADITIONAL' || (profile.category === 'SHOPKEEPER' && !isFemale)) {
    const drape = new THREE.Mesh(getGeo('drape_scarf', () => new THREE.BoxGeometry(0.085, 0.54, 0.29)), accentMat);
    drape.position.set(-0.06, 0.28, 0.01);
    drape.rotation.z = -0.45;
    torso.add(drape);
  }

  // Gold Chain for Gang Leader Vikram "The Don"
  if (profile.goldChain) {
    const chain = new THREE.Mesh(getGeo('boss_chain', () => new THREE.TorusGeometry(0.092, 0.012, 8, 18)), brassMat);
    chain.rotation.x = Math.PI / 2 - 0.35;
    chain.position.set(0, 0.49, 0.045);
    torso.add(chain);
  }

  // -------------------------------------------------------
  // 3. DETAILED HEAD, FACE (EYES, NOSE, EARS, LIPS), HAIR & HEADWEAR
  // -------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 0.52, 0);
  torso.add(head);

  // Neck
  const neck = new THREE.Mesh(getGeo(isFemale ? 'neck_f' : 'neck_m', () => new THREE.CylinderGeometry(isFemale ? 0.056 : 0.066, isFemale ? 0.068 : 0.082, 0.13, 10)), skinMat);
  neck.position.set(0, 0.05, -0.004);
  neck.castShadow = castShadow;
  head.add(neck);

  // Cranium
  const cranium = new THREE.Mesh(getGeo('cranium', () => {
    const g = new THREE.SphereGeometry(0.126, 14, 10);
    g.scale(0.91, 1.04, 1.01);
    return g;
  }), skinMat);
  cranium.position.set(0, 0.215, 0);
  cranium.castShadow = castShadow;
  head.add(cranium);

  // Sculpted Jaw
  const jaw = new THREE.Mesh(getGeo(isFemale ? 'jaw_f' : 'jaw_m', () => {
    const g = new THREE.CylinderGeometry(isFemale ? 0.100 : 0.112, isFemale ? 0.064 : 0.078, 0.115, 12);
    g.scale(0.91, 1.0, 0.95);
    return g;
  }), skinMat);
  jaw.position.set(0, 0.140, 0.015);
  jaw.castShadow = castShadow;
  head.add(jaw);

  // Sculpted Nose
  const nose = new THREE.Mesh(getGeo('nose_bridge', () => new THREE.BoxGeometry(0.025, 0.046, 0.036)), skinMat);
  nose.position.set(0, 0.186, 0.122);
  nose.rotation.x = -0.22;
  head.add(nose);

  // Ears
  const earGeo = getGeo('ear_lobe', () => {
    const g = new THREE.SphereGeometry(0.025, 8, 6);
    g.scale(0.45, 1.15, 0.72);
    return g;
  });
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.position.set(side * 0.114, 0.194, -0.004);
    head.add(ear);
  });

  // Detailed Eyes (Sclera + Iris) & Eyebrows
  const scleraGeo = getGeo('eye_sclera', () => new THREE.SphereGeometry(0.018, 8, 6));
  const irisGeo = getGeo('eye_iris', () => new THREE.SphereGeometry(0.010, 6, 6));
  const browGeo = getGeo('eye_brow', () => new THREE.BoxGeometry(0.036, 0.010, 0.016));
  [-1, 1].forEach((side) => {
    const eye = new THREE.Mesh(scleraGeo, whiteMat);
    eye.scale.set(1.15, 0.72, 0.55);
    eye.position.set(side * 0.042, 0.214, 0.114);
    head.add(eye);

    const iris = new THREE.Mesh(irisGeo, irisMat);
    iris.position.set(side * 0.042, 0.214, 0.123);
    head.add(iris);

    const brow = new THREE.Mesh(browGeo, hairMat);
    brow.position.set(side * 0.043, 0.238, 0.116);
    brow.rotation.z = side * -0.06;
    head.add(brow);
  });

  // Lips
  const lips = new THREE.Mesh(getGeo('mouth_lips', () => new THREE.BoxGeometry(0.042, 0.013, 0.016)), lipMat);
  lips.position.set(0, 0.140, 0.112);
  head.add(lips);

  // Cultural detail: tiny bindi on traditional female villagers/devotees
  if (isFemale && (profile.clothingStyle === 'SALWAR_DUPATTA' || profile.clothingStyle === 'SAREE_TRADITIONAL')) {
    const bindi = new THREE.Mesh(getGeo('bindi_dot', () => new THREE.CircleGeometry(0.008, 8)), getMat('bindi_red', () => new THREE.MeshBasicMaterial({ color: 0xdc2626 })));
    bindi.position.set(0, 0.244, 0.123);
    head.add(bindi);
  }

  // Facial Hair Variations (Male)
  if (!isFemale && profile.facialHair !== 'NONE') {
    if (profile.facialHair === 'MUSTACHE' || profile.facialHair === 'TRIMMED_BEARD' || profile.facialHair === 'FULL_BEARD') {
      const stache = new THREE.Mesh(getGeo('stache_std', () => new THREE.BoxGeometry(0.064, 0.014, 0.018)), hairMat);
      stache.position.set(0, 0.156, 0.115);
      head.add(stache);
    }
    if (profile.facialHair === 'HANDLEBAR') {
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(getGeo('stache_wing', () => new THREE.BoxGeometry(0.042, 0.016, 0.020)), hairMat);
        wing.position.set(side * 0.022, 0.156, 0.115);
        wing.rotation.z = side * 0.24;
        head.add(wing);
      });
    }
    if (profile.facialHair === 'TRIMMED_BEARD' || profile.facialHair === 'FULL_BEARD') {
      const beardLen = profile.facialHair === 'FULL_BEARD' ? 0.088 : 0.054;
      const jawBeard = new THREE.Mesh(getGeo(`jbeard_${profile.facialHair}`, () => {
        const g = new THREE.CylinderGeometry(0.110, 0.072, beardLen, 12, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
        g.scale(0.92, 1.0, 0.99);
        return g;
      }), hairMat);
      jawBeard.position.set(0, 0.122 - (beardLen - 0.054) * 0.45, 0.017);
      head.add(jawBeard);
    }
  }

  // Hair Crown & Back
  const hairCap = new THREE.Mesh(getGeo('hair_cap', () => {
    const g = new THREE.SphereGeometry(0.130, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56);
    g.scale(0.93, 1.04, 1.03);
    return g;
  }), hairMat);
  hairCap.position.set(0, 0.224, -0.012);
  head.add(hairCap);

  if (profile.hairStyle === 'POMPADOUR' || profile.hairStyle === 'MESSY_CROP') {
    const crest = new THREE.Mesh(getGeo('hair_crest', () => {
      const g = new THREE.SphereGeometry(0.075, 8, 6);
      g.scale(1.1, 0.55, 1.25);
      return g;
    }), hairMat);
    crest.position.set(0, 0.326, 0.028);
    crest.rotation.x = 0.22;
    head.add(crest);
  } else if (profile.hairStyle === 'BUN') {
    const bun = new THREE.Mesh(getGeo('hair_bun', () => new THREE.SphereGeometry(0.068, 10, 8)), hairMat);
    bun.position.set(0, 0.23, -0.145);
    head.add(bun);
  } else if (profile.hairStyle === 'BRAID') {
    const braid = new THREE.Mesh(getGeo('hair_braid', () => new THREE.CylinderGeometry(0.032, 0.018, 0.34, 8)), hairMat);
    braid.position.set(0, 0.05, -0.135);
    braid.rotation.x = 0.15;
    head.add(braid);
  } else if (profile.hairStyle === 'WAVY_SHOULDER') {
    const backWaves = new THREE.Mesh(getGeo('hair_waves', () => new THREE.CylinderGeometry(0.122, 0.145, 0.24, 10, 1, false, Math.PI * 0.45, Math.PI * 1.1)), hairMat);
    backWaves.position.set(0, 0.14, -0.02);
    head.add(backWaves);
  }

  // Headwear (Haryanvi Safa Turban, Police Peaked Cap, Beret, Hardhat, Baseball Cap)
  const hwMat = getMat(`hw_${profile.headwear}_${profile.headwearColor}`, () => new THREE.MeshStandardMaterial({
    map: profile.headwear === 'SAFA_TURBAN' ? getFabricTex(profile.headwearColor, 'SAFA') : null,
    color: profile.headwear === 'SAFA_TURBAN' ? 0xffffff : profile.headwearColor,
    roughness: 0.72
  }));

  if (profile.headwear === 'SAFA_TURBAN') {
    const safaCrown = new THREE.Mesh(getGeo('safa_crown', () => new THREE.TorusGeometry(0.122, 0.058, 8, 16)), hwMat);
    safaCrown.rotation.x = Math.PI / 2 - 0.12;
    safaCrown.position.set(0, 0.275, -0.006);
    head.add(safaCrown);

    const safaTop = new THREE.Mesh(getGeo('safa_top', () => new THREE.SphereGeometry(0.125, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.5)), hwMat);
    safaTop.position.set(0, 0.27, -0.008);
    head.add(safaTop);

    const safaTail = new THREE.Mesh(getGeo('safa_tail', () => new THREE.BoxGeometry(0.075, 0.20, 0.022)), hwMat);
    safaTail.position.set(0.06, 0.16, -0.145);
    safaTail.rotation.z = -0.15;
    head.add(safaTail);
  } else if (profile.headwear === 'POLICE_PEAKED' || profile.headwear === 'POLICE_TRAFFIC_CAP') {
    const capCrown = new THREE.Mesh(getGeo('p_cap_crown', () => new THREE.CylinderGeometry(0.156, 0.130, 0.095, 14)), hwMat);
    capCrown.position.set(0, 0.305, 0.004);
    head.add(capCrown);

    const band = new THREE.Mesh(getGeo('p_cap_band', () => new THREE.CylinderGeometry(0.132, 0.132, 0.035, 14)), beltMat);
    band.position.set(0, 0.268, 0.004);
    head.add(band);

    const visor = new THREE.Mesh(getGeo('p_cap_visor', () => new THREE.CylinderGeometry(0.135, 0.135, 0.015, 12, 1, false, -Math.PI * 0.35, Math.PI * 0.7)), darkMetalMat);
    visor.position.set(0, 0.252, 0.042);
    visor.rotation.x = 0.20;
    head.add(visor);

    const badgeCrest = new THREE.Mesh(getGeo('p_crest', () => new THREE.OctahedronGeometry(0.018, 0)), brassMat);
    badgeCrest.position.set(0, 0.305, 0.145);
    head.add(badgeCrest);
  } else if (profile.headwear === 'POLICE_BERET' || profile.headwear === 'BERET') {
    const beret = new THREE.Mesh(getGeo('beret_mesh', () => new THREE.CylinderGeometry(0.142, 0.126, 0.065, 12)), hwMat);
    beret.position.set(0.022, 0.295, -0.004);
    beret.rotation.z = -0.18;
    head.add(beret);
  } else if (profile.headwear === 'POLICE_PATROL_CAP' || profile.headwear === 'BASEBALL_CAP') {
    const crown = new THREE.Mesh(getGeo('bcap_crown', () => new THREE.SphereGeometry(0.136, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), hwMat);
    crown.position.set(0, 0.238, -0.005);
    head.add(crown);

    const brim = new THREE.Mesh(getGeo('bcap_brim', () => new THREE.BoxGeometry(0.16, 0.014, 0.12)), hwMat);
    brim.position.set(0, 0.255, 0.145);
    brim.rotation.x = 0.16;
    head.add(brim);
  } else if (profile.headwear === 'HARDHAT') {
    const helmet = new THREE.Mesh(getGeo('hardhat_mesh', () => new THREE.SphereGeometry(0.146, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.54)), hwMat);
    helmet.position.set(0, 0.244, 0);
    head.add(helmet);

    const rim = new THREE.Mesh(getGeo('hardhat_rim', () => new THREE.CylinderGeometry(0.162, 0.162, 0.015, 14)), hwMat);
    rim.position.set(0, 0.246, 0.02);
    head.add(rim);
  }

  // Eyewear (Sunglasses / Optical Glasses)
  if (profile.sunglasses || profile.glasses) {
    const frameMat = getMat('glasses_frame', () => new THREE.MeshStandardMaterial({ color: 0x0b0d11, metalness: 0.5, roughness: 0.3 }));
    const lensMat = profile.sunglasses
      ? getMat('sunglass_lens', () => new THREE.MeshStandardMaterial({ color: 0x06080c, metalness: 0.88, roughness: 0.08 }))
      : getMat('clear_lens', () => new THREE.MeshStandardMaterial({ color: 0xcfe2f7, transparent: true, opacity: 0.35, roughness: 0.05 }));

    [-1, 1].forEach((side) => {
      const f = new THREE.Mesh(getGeo('gl_frame', () => new THREE.BoxGeometry(0.068, 0.036, 0.014)), frameMat);
      f.position.set(side * 0.045, 0.214, 0.122);
      head.add(f);

      const l = new THREE.Mesh(getGeo('gl_lens', () => new THREE.BoxGeometry(0.056, 0.026, 0.016)), lensMat);
      l.position.set(side * 0.045, 0.214, 0.124);
      head.add(l);
    });
    const bridge = new THREE.Mesh(getGeo('gl_bridge', () => new THREE.BoxGeometry(0.028, 0.010, 0.012)), frameMat);
    bridge.position.set(0, 0.220, 0.125);
    head.add(bridge);
  }

  // -------------------------------------------------------
  // 4. ARTICULATED ARMS (SHOULDER -> FOREARM -> WRIST & HAND)
  // -------------------------------------------------------
  const isLongSleeve = ['POLICE_KHAKI', 'SECURITY', 'GANG_JACKET', 'TRENCH_BOSS', 'KURTA_PAJAMA'].includes(profile.clothingStyle);
  const sleeveMat = isLongSleeve ? topMat : skinMat;
  const upperArmGeo = getGeo(isFemale ? 'uarm_f' : 'uarm_m', () => {
    const g = new THREE.CylinderGeometry(isFemale ? 0.052 : 0.064, isFemale ? 0.044 : 0.054, 0.27, 8);
    g.translate(0, -0.135, 0);
    return g;
  });
  const foreArmGeo = getGeo(isFemale ? 'farm_f' : 'farm_m', () => {
    const g = new THREE.CylinderGeometry(isFemale ? 0.042 : 0.052, isFemale ? 0.034 : 0.040, 0.23, 8);
    g.translate(0, -0.115, 0);
    return g;
  });

  const buildArm = (isRight) => {
    const side = isRight ? 1 : -1;
    const upperGroup = new THREE.Group();
    upperGroup.position.set(side * (isFemale ? 0.235 : 0.275), 0.475, 0);
    torso.add(upperGroup);

    const shoulderCap = new THREE.Mesh(getGeo(isFemale ? 'scap_f' : 'scap_m', () => new THREE.SphereGeometry(isFemale ? 0.056 : 0.068, 8, 6)), topMat);
    shoulderCap.castShadow = castShadow;
    upperGroup.add(shoulderCap);

    const upperMesh = new THREE.Mesh(upperArmGeo, (profile.clothingStyle === 'SALWAR_DUPATTA' || isLongSleeve) ? topMat : topMat);
    upperMesh.castShadow = castShadow;
    upperGroup.add(upperMesh);

    const foreGroup = new THREE.Group();
    foreGroup.position.set(0, -0.265, 0);
    upperGroup.add(foreGroup);

    const elbowCap = new THREE.Mesh(getGeo('ecap', () => new THREE.SphereGeometry(0.044, 6, 6)), isLongSleeve ? topMat : skinMat);
    foreGroup.add(elbowCap);

    const foreMesh = new THREE.Mesh(foreArmGeo, sleeveMat);
    foreMesh.castShadow = castShadow;
    foreGroup.add(foreMesh);

    // Wrist & Sculpted Hand
    const palm = new THREE.Mesh(getGeo('hand_palm', () => new THREE.BoxGeometry(0.046, 0.068, 0.064)), skinMat);
    palm.position.set(0, -0.262, 0.008);
    foreGroup.add(palm);

    const thumb = new THREE.Mesh(getGeo('hand_thumb', () => new THREE.BoxGeometry(0.018, 0.036, 0.022)), skinMat);
    thumb.position.set(side * -0.022, -0.252, 0.034);
    thumb.rotation.x = 0.32;
    foreGroup.add(thumb);

    return { upperGroup, foreGroup };
  };

  const leftArm = buildArm(false);
  const rightArm = buildArm(true);

  let weaponHolder = null;
  let muzzleFlashMesh = null;
  if (enableWeaponHolder) {
    weaponHolder = new THREE.Group();
    weaponHolder.position.set(0, -0.275, 0.045);
    rightArm.foreGroup.add(weaponHolder);

    muzzleFlashMesh = new THREE.Mesh(
      getGeo('muzzle_octa', () => new THREE.OctahedronGeometry(0.08, 0)),
      getMat('muzzle_flash_mat', () => new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.9 }))
    );
    muzzleFlashMesh.visible = false;
    weaponHolder.add(muzzleFlashMesh);
  }

  // -------------------------------------------------------
  // 5. ARTICULATED LEGS & FOOTWEAR (Soles cleanly at y = 0.00)
  //    pelvis y = 0.92 -> thigh -0.02 -> shin -0.43 -> sole bottom -0.47 => 0.00m
  // -------------------------------------------------------
  const thighGeo = getGeo(isFemale ? 'thigh_f' : 'thigh_m', () => {
    const g = new THREE.CylinderGeometry(isFemale ? 0.084 : 0.092, isFemale ? 0.064 : 0.072, 0.44, 10);
    g.translate(0, -0.22, 0);
    return g;
  });
  const shinGeo = getGeo(isFemale ? 'shin_f' : 'shin_m', () => {
    const g = new THREE.CylinderGeometry(isFemale ? 0.062 : 0.070, isFemale ? 0.046 : 0.052, 0.38, 10);
    g.translate(0, -0.19, 0);
    return g;
  });

  const buildLeg = (isRight) => {
    const side = isRight ? 1 : -1;
    const thighGroup = new THREE.Group();
    thighGroup.position.set(side * (isFemale ? 0.112 : 0.126), -0.02, 0);
    pelvis.add(thighGroup);

    const thighMesh = new THREE.Mesh(thighGeo, bottomMat);
    thighMesh.castShadow = castShadow;
    thighGroup.add(thighMesh);

    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.43, 0);
    thighGroup.add(shinGroup);

    const knee = new THREE.Mesh(getGeo('knee_cap', () => new THREE.SphereGeometry(0.064, 8, 6)), bottomMat);
    shinGroup.add(knee);

    const shinMesh = new THREE.Mesh(shinGeo, bottomMat);
    shinMesh.castShadow = castShadow;
    shinGroup.add(shinMesh);

    // Footwear (Sandals vs Boots vs Shoes/Sneakers) - bottom sits at y = -0.47
    if (profile.footwear === 'SANDALS') {
      const ankleSkin = new THREE.Mesh(getGeo('ankle_skin', () => new THREE.CylinderGeometry(0.044, 0.042, 0.06, 8)), skinMat);
      ankleSkin.position.set(0, -0.415, 0);
      shinGroup.add(ankleSkin);

      const footSkin = new THREE.Mesh(getGeo('foot_skin', () => new THREE.BoxGeometry(0.096, 0.044, 0.21)), skinMat);
      footSkin.position.set(0, -0.436, 0.042);
      shinGroup.add(footSkin);

      const strap = new THREE.Mesh(getGeo('sandal_strap', () => new THREE.BoxGeometry(0.102, 0.022, 0.048)), shoeMat);
      strap.position.set(0, -0.422, 0.065);
      shinGroup.add(strap);

      const sole = new THREE.Mesh(getGeo('sandal_sole', () => new THREE.BoxGeometry(0.106, 0.018, 0.235)), soleMat);
      sole.position.set(0, -0.461, 0.044);
      shinGroup.add(sole);
    } else {
      const shoeH = profile.footwear === 'BOOTS' ? 0.115 : 0.072;
      const shoeUpper = new THREE.Mesh(getGeo(`shup_${profile.footwear}`, () => new THREE.BoxGeometry(0.110, shoeH, 0.205)), shoeMat);
      shoeUpper.position.set(0, -0.45 + shoeH / 2, 0.036);
      shoeUpper.castShadow = castShadow;
      shinGroup.add(shoeUpper);

      const toeCap = new THREE.Mesh(getGeo('shoe_toecap', () => {
        const g = new THREE.SphereGeometry(0.054, 8, 6);
        g.scale(1.0, 0.56, 1.12);
        return g;
      }), shoeMat);
      toeCap.position.set(0, -0.432, 0.135);
      shinGroup.add(toeCap);

      const sole = new THREE.Mesh(getGeo('shoe_sole', () => new THREE.BoxGeometry(0.116, 0.020, 0.255)), profile.footwear === 'SNEAKERS' ? whiteMat : soleMat);
      sole.position.set(0, -0.460, 0.048);
      shinGroup.add(sole);
    }

    return { thighGroup, shinGroup };
  };

  const leftLeg = buildLeg(false);
  const rightLeg = buildLeg(true);

  let shadowBlob = null;
  if (enableShadowBlob) {
    const blobGeo = getGeo('npc_shadow_blob', () => {
      const g = new THREE.CircleGeometry(0.46, 14);
      g.rotateX(-Math.PI / 2);
      return g;
    });
    const blobMat = getMat('npc_shadow_mat', () => new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
    shadowBlob = new THREE.Mesh(blobGeo, blobMat);
    shadowBlob.position.set(0, 0.025, 0);
    root.add(shadowBlob);
  }

  return {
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
    rightShin: rightLeg.shinGroup,
    weaponHolder,
    muzzleFlashMesh,
    shadowBlob,
    primaryMat: topMat,
    profile
  };
}
