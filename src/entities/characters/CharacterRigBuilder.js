import * as THREE from 'three';

// Shared lightweight texture caches to minimize memory & GPU allocations across spawns
const textureCache = new Map();

/**
 * Generates a crisp high-contrast sporty chest emblem texture (e.g. white 'H')
 */
function getEmblemTexture(letter = 'H', color = '#f8fafc') {
  const key = `emblem_${letter}_${color}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 128, 128);

  // Subtle dark backing patch edge for clean legibility on dark fabric
  ctx.fillStyle = 'rgba(10, 12, 16, 0.55)';
  ctx.beginPath();
  ctx.roundRect(12, 12, 104, 104, 16);
  ctx.fill();

  // Crisp white border accent
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.25)';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Bold athletic 'H' monogram
  ctx.fillStyle = color;
  ctx.font = '900 84px "Arial Black", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, 64, 67);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates a lightweight woven athletic fabric texture for subtle realistic shading
 */
function getFabricTexture(baseHex, weaveAlpha = 0.08) {
  const key = `fabric_${baseHex}_${weaveAlpha}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const c = new THREE.Color(baseHex);
  ctx.fillStyle = `#${c.getHexString()}`;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle micro-weave pattern so dark jackets & cargo pants retain 3D form
  ctx.fillStyle = `rgba(255, 255, 255, ${weaveAlpha})`;
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 128, 1);
  }
  ctx.fillStyle = `rgba(0, 0, 0, ${weaveAlpha * 1.1})`;
  for (let x = 0; x < 128; x += 6) {
    ctx.fillRect(x, 0, 1, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  textureCache.set(key, tex);
  return tex;
}

/**
 * Generates a lightweight watch dial CanvasTexture
 */
function getWatchDialTexture() {
  const key = 'watch_dial_sport';
  if (textureCache.has(key)) return textureCache.get(key);

  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(32, 32, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.stroke();

  // Subtle clock hands
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(32, 32);
  ctx.lineTo(32, 14);
  ctx.moveTo(32, 32);
  ctx.lineTo(44, 34);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

/**
 * buildArticulatedCharacterRig
 * ----------------------------
 * Builds an optimized, anatomically proportioned 3D character rig from a CharacterProfile.
 * Maintains the exact joint hierarchy used by Player & combat/vehicle systems:
 *   mesh -> pelvis -> torso -> head / leftUpperArm / rightUpperArm
 *                   -> leftThigh -> leftShin
 *                   -> rightThigh -> rightShin
 *
 * Designed for smooth 60 FPS performance on laptop GPUs (MX330 / Intel UHD).
 */
export function buildArticulatedCharacterRig(profile, options = {}) {
  const { enableWeaponHolder = true, enableShadowBlob = true } = options;

  const root = new THREE.Group();
  root.name = `character_${profile.id || 'default'}`;

  // -------------------------------------------------------
  // 1. SHARED OPTIMIZED PBR MATERIALS
  // -------------------------------------------------------
  const skinMat = new THREE.MeshStandardMaterial({
    color: profile.skinColor,
    roughness: profile.skinRoughness ?? 0.56,
    metalness: 0.04
  });

  const hairMat = new THREE.MeshStandardMaterial({
    color: profile.hairColor,
    roughness: 0.84,
    metalness: 0.08
  });

  const beardMat = new THREE.MeshStandardMaterial({
    color: profile.beardColor ?? profile.hairColor,
    roughness: 0.88,
    metalness: 0.04
  });

  const jacketTex = getFabricTexture(profile.jacket.color, 0.045);
  const jacketMat = new THREE.MeshStandardMaterial({
    map: jacketTex,
    roughness: profile.jacket.roughness ?? 0.54,
    metalness: 0.08
  });

  const jacketTrimMat = new THREE.MeshStandardMaterial({
    color: profile.jacket.trimColor ?? 0x20252f,
    roughness: 0.68,
    metalness: 0.05
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: profile.jacket.stripeColor ?? 0xf8fafc,
    roughness: 0.42,
    metalness: 0.05
  });

  const innerTeeMat = new THREE.MeshStandardMaterial({
    color: profile.innerTee.color ?? 0xf3f5f8,
    roughness: profile.innerTee.roughness ?? 0.72
  });

  const cargoTex = getFabricTexture(profile.pants.color, 0.035);
  const pantsMat = new THREE.MeshStandardMaterial({
    map: cargoTex,
    roughness: profile.pants.roughness ?? 0.78,
    metalness: 0.04
  });

  const pocketMat = new THREE.MeshStandardMaterial({
    color: profile.pants.pocketColor ?? 0x1d212a,
    roughness: 0.80
  });

  const beltMat = new THREE.MeshStandardMaterial({
    color: profile.pants.beltColor ?? 0x111317,
    roughness: 0.65
  });

  const silverMetalMat = new THREE.MeshStandardMaterial({
    color: profile.accessories?.chainColor ?? 0xe2e8f0,
    metalness: 0.90,
    roughness: 0.20
  });

  const frameMat = new THREE.MeshStandardMaterial({
    color: profile.sunglasses?.frameColor ?? 0x0b0d11,
    roughness: 0.30,
    metalness: 0.45
  });

  const lensMat = new THREE.MeshStandardMaterial({
    color: profile.sunglasses?.lensColor ?? 0x05070b,
    roughness: profile.sunglasses?.lensRoughness ?? 0.08,
    metalness: profile.sunglasses?.lensMetalness ?? 0.88
  });

  const shoePrimaryMat = new THREE.MeshStandardMaterial({
    color: profile.shoes?.primaryColor ?? 0xf8fafc,
    roughness: 0.42
  });

  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: profile.shoes?.accentColor ?? 0x14171d,
    roughness: 0.58
  });

  const swimShortsMat = new THREE.MeshStandardMaterial({
    color: profile.swimwear?.shortsColor ?? 0x06b6d4,
    roughness: 0.52
  });

  const emblemMat = new THREE.MeshStandardMaterial({
    map: getEmblemTexture(profile.jacket.emblemLetter || 'H', profile.jacket.emblemColor || '#f8fafc'),
    transparent: true,
    roughness: 0.35,
    depthWrite: false
  });

  const watchDialMat = new THREE.MeshStandardMaterial({
    map: getWatchDialTexture(),
    roughness: 0.25,
    metalness: 0.3
  });

  const materials = {
    skinMat, hairMat, beardMat, jacketMat, jacketTrimMat, stripeMat,
    innerTeeMat, pantsMat, pocketMat, beltMat, silverMetalMat,
    frameMat, lensMat, shoePrimaryMat, shoeAccentMat, swimShortsMat
  };

  // Track streetwear-only overlays for clean outfit swapping (Default <-> Swimwear)
  const streetwearOnlyMeshes = [];
  const registerStreetwear = (m) => {
    streetwearOnlyMeshes.push(m);
    return m;
  };

  // -------------------------------------------------------
  // 2. PELVIS / HIPS & WAISTBAND (y = 0.94 -> feet touch 0.00)
  // -------------------------------------------------------
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.94, 0);
  root.add(pelvis);

  const hipGeo = new THREE.CylinderGeometry(0.185, 0.172, 0.17, 12);
  hipGeo.scale(1.08, 1.0, 0.68);
  const hipMesh = new THREE.Mesh(hipGeo, pantsMat);
  hipMesh.position.set(0, 0.01, 0);
  hipMesh.castShadow = true;
  pelvis.add(hipMesh);

  // Waistband / Belt & silver buckle
  const beltGeo = new THREE.CylinderGeometry(0.190, 0.186, 0.065, 12);
  beltGeo.scale(1.08, 1.0, 0.70);
  const beltMesh = registerStreetwear(new THREE.Mesh(beltGeo, beltMat));
  beltMesh.position.set(0, 0.065, 0);
  pelvis.add(beltMesh);

  const buckleMesh = registerStreetwear(new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.048, 0.025), silverMetalMat));
  buckleMesh.position.set(0, 0.065, 0.128);
  pelvis.add(buckleMesh);

  // -------------------------------------------------------
  // 3. ATHLETIC TORSO, SPORTY ZIP JACKET, WHITE TEE, STRIPES & 'H' EMBLEM
  // -------------------------------------------------------
  const torso = new THREE.Group();
  torso.position.set(0, 0.05, 0);
  pelvis.add(torso);

  // Main Sculpted V-Taper Chest (rounded cylinders instead of harsh brick boxes)
  const chestGeo = new THREE.CylinderGeometry(0.242, 0.182, 0.50, 14);
  chestGeo.scale(1.12, 1.0, 0.70);
  const chestMesh = new THREE.Mesh(chestGeo, jacketMat);
  chestMesh.position.set(0, 0.27, 0);
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Upper Trapezius / Shoulder Bridge
  const trapGeo = new THREE.CylinderGeometry(0.135, 0.235, 0.09, 12);
  trapGeo.scale(1.16, 1.0, 0.68);
  const trapMesh = registerStreetwear(new THREE.Mesh(trapGeo, jacketMat));
  trapMesh.position.set(0, 0.535, 0);
  torso.add(trapMesh);

  // Ribbed Jacket Waist Trim + White Tee peeking lightly underneath
  const jacketHemGeo = new THREE.CylinderGeometry(0.186, 0.184, 0.055, 14);
  jacketHemGeo.scale(1.12, 1.0, 0.71);
  const jacketHem = registerStreetwear(new THREE.Mesh(jacketHemGeo, jacketTrimMat));
  jacketHem.position.set(0, 0.045, 0);
  torso.add(jacketHem);

  const teeHemGeo = new THREE.CylinderGeometry(0.184, 0.182, 0.032, 14);
  teeHemGeo.scale(1.12, 1.0, 0.715);
  const teeHem = registerStreetwear(new THREE.Mesh(teeHemGeo, innerTeeMat));
  teeHem.position.set(0, 0.015, 0);
  torso.add(teeHem);

  // Open V-Neck Inner White T-Shirt Front Panel
  const vNeckTees = new THREE.Mesh(
    new THREE.CylinderGeometry(0.088, 0.025, 0.24, 8),
    innerTeeMat
  );
  vNeckTees.scale.set(1.25, 1.0, 0.45);
  vNeckTees.position.set(0, 0.43, 0.125);
  registerStreetwear(vNeckTees);
  torso.add(vNeckTees);

  // Subtle dark jacket lapel fold flanking the V-opening
  [-1, 1].forEach((side) => {
    const lapel = registerStreetwear(new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.22, 0.024),
      jacketTrimMat
    ));
    lapel.position.set(side * 0.052, 0.43, 0.145);
    lapel.rotation.z = side * -0.22;
    torso.add(lapel);
  });

  // Sporty Stand-Up Open Collar wrapping sides & back of neck
  const collarGeo = new THREE.CylinderGeometry(0.112, 0.118, 0.075, 14, 1, false, 0.65, Math.PI * 2 - 1.3);
  const collar = registerStreetwear(new THREE.Mesh(collarGeo, jacketTrimMat));
  collar.position.set(0, 0.565, -0.005);
  torso.add(collar);

  // Metallic Front Zipper Track & Slider Pull (below open V)
  const zipTrack = registerStreetwear(new THREE.Mesh(
    new THREE.BoxGeometry(0.016, 0.29, 0.014),
    silverMetalMat
  ));
  zipTrack.position.set(0, 0.185, 0.144);
  zipTrack.rotation.x = -0.08;
  torso.add(zipTrack);

  const zipSlider = registerStreetwear(new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.026, 0.020),
    silverMetalMat
  ));
  zipSlider.position.set(0, 0.32, 0.156);
  torso.add(zipSlider);

  // White Twin Sport Stripes across Left & Right Shoulders
  [-1, 1].forEach((side) => {
    [-0.018, 0.018].forEach((zOff) => {
      const shoulderStripe = registerStreetwear(new THREE.Mesh(
        new THREE.BoxGeometry(0.165, 0.016, 0.020),
        stripeMat
      ));
      shoulderStripe.position.set(side * 0.195, 0.528, zOff);
      shoulderStripe.rotation.z = side * -0.18;
      torso.add(shoulderStripe);
    });
  });

  // White 'H' Emblem on Left Chest (wearer's left = +X when facing +Z)
  const emblemPlane = registerStreetwear(new THREE.Mesh(
    new THREE.PlaneGeometry(0.105, 0.105),
    emblemMat
  ));
  emblemPlane.position.set(0.112, 0.395, 0.158);
  emblemPlane.rotation.y = 0.22; // Hugs curved pectoral surface
  emblemPlane.rotation.x = -0.08;
  torso.add(emblemPlane);

  // Silver Curb Chain resting around upper chest / collarbone
  if (profile.accessories?.silverChain) {
    const chainGroup = new THREE.Group();
    const chainRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.082, 0.0085, 8, 22),
      silverMetalMat
    );
    chainRing.rotation.x = Math.PI / 2 - 0.36;
    chainRing.position.set(0, 0.525, 0.042);
    chainGroup.add(chainRing);

    // Subtle chain link clasp resting on upper tee
    const pendantBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.022, 0.024, 0.012),
      silverMetalMat
    );
    pendantBar.position.set(0, 0.49, 0.118);
    chainGroup.add(pendantBar);

    registerStreetwear(chainGroup);
    torso.add(chainGroup);
  }

  // -------------------------------------------------------
  // 4. HEAD, FACIAL STRUCTURE, HAIR, BEARD & SUNGLASSES
  // -------------------------------------------------------
  const head = new THREE.Group();
  head.position.set(0, 0.54, 0);
  torso.add(head);

  // Neck (athletic male proportions)
  const neckMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.068, 0.084, 0.14, 12),
    skinMat
  );
  neckMesh.position.set(0, 0.055, -0.005);
  neckMesh.castShadow = true;
  head.add(neckMesh);

  // Upper Cranium & Temple
  const craniumGeo = new THREE.SphereGeometry(0.132, 14, 12);
  craniumGeo.scale(0.92, 1.05, 1.02);
  const cranium = new THREE.Mesh(craniumGeo, skinMat);
  cranium.position.set(0, 0.228, 0.002);
  cranium.castShadow = true;
  head.add(cranium);

  // Sculpted Jaw / Lower Face
  const jawGeo = new THREE.CylinderGeometry(0.115, 0.078, 0.12, 12);
  jawGeo.scale(0.92, 1.0, 0.96);
  const jaw = new THREE.Mesh(jawGeo, skinMat);
  jaw.position.set(0, 0.148, 0.015);
  jaw.castShadow = true;
  head.add(jaw);

  // Subtle Sculpted Nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.048, 0.036), skinMat);
  nose.position.set(0, 0.192, 0.128);
  nose.rotation.x = -0.20;
  head.add(nose);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), skinMat);
    ear.scale.set(0.45, 1.15, 0.72);
    ear.position.set(side * 0.118, 0.202, -0.004);
    head.add(ear);
  });

  // Short, Well-Groomed Beard + Mustache + Lips + Sideburns
  const jawBeardGeo = new THREE.CylinderGeometry(0.114, 0.079, 0.056, 14, 1, false, -Math.PI * 0.42, Math.PI * 0.84);
  jawBeardGeo.scale(0.93, 1.0, 0.99);
  const jawBeard = new THREE.Mesh(jawBeardGeo, beardMat);
  jawBeard.position.set(0, 0.122, 0.017);
  head.add(jawBeard);

  // Chin goatee wrap underneath chin
  const chinBeardGeo = new THREE.SphereGeometry(0.068, 10, 8);
  chinBeardGeo.scale(0.88, 0.50, 0.92);
  const chinBeard = new THREE.Mesh(chinBeardGeo, beardMat);
  chinBeard.position.set(0, 0.098, 0.044);
  head.add(chinBeard);

  // Subtle Natural Lips between mustache & beard
  const lips = new THREE.Mesh(
    new THREE.BoxGeometry(0.044, 0.014, 0.018),
    new THREE.MeshStandardMaterial({ color: profile.lipColor || 0x9b5d47, roughness: 0.5 })
  );
  lips.position.set(0, 0.144, 0.116);
  head.add(lips);

  // Trimmed Mustache
  const mustache = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.013, 0.020), beardMat);
  mustache.position.set(0, 0.160, 0.120);
  head.add(mustache);

  // Sideburns connecting hair to jawline beard
  [-1, 1].forEach((side) => {
    const sideburn = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.085, 0.032), beardMat);
    sideburn.position.set(side * 0.106, 0.192, 0.042);
    head.add(sideburn);
  });

  // Subtle Eyebrows above sunglasses
  [-1, 1].forEach((side) => {
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.012, 0.020), hairMat);
    brow.position.set(side * 0.046, 0.262, 0.118);
    brow.rotation.z = side * -0.06;
    head.add(brow);
  });

  // Thick, Slightly Messy Styled Black Hair (sculpted layered crown + messy locks + tapered back)
  const hairBaseGeo = new THREE.SphereGeometry(0.136, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56);
  hairBaseGeo.scale(0.94, 1.05, 1.04);
  const hairBase = new THREE.Mesh(hairBaseGeo, hairMat);
  hairBase.position.set(0, 0.238, -0.014);
  hairBase.castShadow = true;
  head.add(hairBase);

  // Tapered Back Hair Fade
  const backHairGeo = new THREE.CylinderGeometry(0.122, 0.098, 0.115, 12, 1, false, Math.PI * 0.55, Math.PI * 0.90);
  backHairGeo.scale(0.92, 1.0, 1.0);
  const backHair = new THREE.Mesh(backHairGeo, hairMat);
  backHair.position.set(0, 0.192, -0.020);
  head.add(backHair);

  // Textured Messy Styled Hair Locks on Crown & Swept-Forward Front
  const messyLocks = [
    { pos: [0.00, 0.345, 0.035], scale: [0.095, 0.055, 0.095], rot: [0.22, 0.15, -0.10] },
    { pos: [-0.048, 0.335, 0.042], scale: [0.075, 0.052, 0.088], rot: [0.28, -0.25, 0.25] },
    { pos: [0.048, 0.338, 0.040], scale: [0.078, 0.054, 0.090], rot: [0.24, 0.28, -0.22] },
    { pos: [0.015, 0.352, -0.028], scale: [0.095, 0.055, 0.105], rot: [-0.10, 0.12, 0.08] },
    { pos: [-0.055, 0.322, -0.032], scale: [0.075, 0.050, 0.090], rot: [-0.15, -0.20, 0.28] },
    { pos: [0.055, 0.324, -0.030], scale: [0.075, 0.050, 0.090], rot: [-0.12, 0.20, -0.28] },
    // Messy slightly swept front fringe tuft above brow
    { pos: [-0.022, 0.305, 0.092], scale: [0.058, 0.038, 0.068], rot: [0.45, -0.22, 0.15] },
    { pos: [0.034, 0.302, 0.090], scale: [0.052, 0.036, 0.064], rot: [0.42, 0.26, -0.18] }
  ];
  messyLocks.forEach((lk) => {
    const lockGeo = new THREE.SphereGeometry(1, 8, 6);
    lockGeo.scale(lk.scale[0], lk.scale[1], lk.scale[2]);
    const lock = new THREE.Mesh(lockGeo, hairMat);
    lock.position.set(lk.pos[0], lk.pos[1], lk.pos[2]);
    lock.rotation.set(lk.rot[0], lk.rot[1], lk.rot[2]);
    head.add(lock);
  });

  // Black Sport / Wayfarer Sunglasses
  if (profile.sunglasses?.enabled !== false) {
    const glassesGroup = new THREE.Group();

    // Left & Right Lenses + Frames
    [-1, 1].forEach((side) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.048, 0.016), frameMat);
      frame.position.set(side * 0.050, 0.226, 0.126);
      frame.rotation.y = side * -0.10;
      glassesGroup.add(frame);

      const lens = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.036, 0.018), lensMat);
      lens.position.set(side * 0.050, 0.225, 0.128);
      lens.rotation.y = side * -0.10;
      glassesGroup.add(lens);

      // Temple arms hugging head sides back to ears
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.012, 0.125), frameMat);
      arm.position.set(side * 0.095, 0.232, 0.068);
      arm.rotation.y = side * 0.06;
      glassesGroup.add(arm);
    });

    // Sleek Nose Bridge & Brow Bar
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.014, 0.016), frameMat);
    bridge.position.set(0, 0.235, 0.130);
    glassesGroup.add(bridge);

    head.add(glassesGroup);
  }

  // -------------------------------------------------------
  // 5. ARMS, WHITE SLEEVE STRIPES, HANDS & WRISTWATCH
  // -------------------------------------------------------
  const upperArmGeo = new THREE.CylinderGeometry(0.070, 0.058, 0.28, 10);
  upperArmGeo.translate(0, -0.14, 0);

  const foreArmGeo = new THREE.CylinderGeometry(0.056, 0.044, 0.23, 10);
  foreArmGeo.translate(0, -0.115, 0);

  const cuffGeo = new THREE.CylinderGeometry(0.048, 0.046, 0.035, 10);
  cuffGeo.translate(0, -0.228, 0);

  const buildArm = (isRightSide) => {
    const side = isRightSide ? 1 : -1;
    const upperGroup = new THREE.Group();
    upperGroup.position.set(side * 0.295, 0.495, 0);
    torso.add(upperGroup);

    // Sculpted deltoid shoulder cap
    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(0.074, 10, 8), jacketMat);
    shoulderCap.castShadow = true;
    upperGroup.add(shoulderCap);

    // Upper sleeve
    const upperMesh = new THREE.Mesh(upperArmGeo, jacketMat);
    upperMesh.castShadow = true;
    upperGroup.add(upperMesh);

    // Twin White Stripes along outer Upper Sleeve & Shoulder Cap
    [-0.017, 0.017].forEach((zOff) => {
      const sStripe = registerStreetwear(new THREE.Mesh(
        new THREE.BoxGeometry(0.014, 0.28, 0.016),
        stripeMat
      ));
      sStripe.position.set(side * 0.064, -0.135, zOff);
      upperGroup.add(sStripe);

      const capStripe = registerStreetwear(new THREE.Mesh(
        new THREE.BoxGeometry(0.065, 0.022, 0.016),
        stripeMat
      ));
      capStripe.position.set(side * 0.044, 0.056, zOff);
      capStripe.rotation.z = side * -0.58;
      upperGroup.add(capStripe);
    });

    // Elbow & Forearm
    const foreGroup = new THREE.Group();
    foreGroup.position.set(0, -0.275, 0);
    upperGroup.add(foreGroup);

    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), jacketMat);
    foreGroup.add(elbowCap);

    const foreMesh = new THREE.Mesh(foreArmGeo, jacketMat);
    foreMesh.castShadow = true;
    foreGroup.add(foreMesh);

    // Twin White Stripes along outer Forearm Sleeve
    [-0.015, 0.015].forEach((zOff) => {
      const fStripe = registerStreetwear(new THREE.Mesh(
        new THREE.BoxGeometry(0.013, 0.21, 0.014),
        stripeMat
      ));
      fStripe.position.set(side * 0.050, -0.105, zOff);
      foreGroup.add(fStripe);
    });

    // Ribbed cuff
    const cuff = registerStreetwear(new THREE.Mesh(cuffGeo, jacketTrimMat));
    foreGroup.add(cuff);

    // Wrist & Sculpted Hand (skin)
    const wrist = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.034, 0.04, 8), skinMat);
    wrist.position.set(0, -0.245, 0);
    foreGroup.add(wrist);

    const handPalm = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.072, 0.074), skinMat);
    handPalm.position.set(0, -0.285, 0.008);
    handPalm.castShadow = true;
    foreGroup.add(handPalm);

    const thumb = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.042, 0.025), skinMat);
    thumb.position.set(side * -0.024, -0.272, 0.038);
    thumb.rotation.x = 0.35;
    foreGroup.add(thumb);

    return { upperGroup, foreGroup, shoulderCap, upperMesh, elbowCap, foreMesh };
  };

  const leftArm = buildArm(false);
  const rightArm = buildArm(true);

  // Sporty Wristwatch on left wrist (leftForeArm)
  if (profile.accessories?.wristwatch) {
    const watchGroup = new THREE.Group();
    watchGroup.position.set(0, -0.242, 0);

    const strap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.042, 0.024, 12),
      new THREE.MeshStandardMaterial({ color: profile.accessories.watchStrapColor ?? 0x14171d, roughness: 0.65 })
    );
    watchGroup.add(strap);

    const bezel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.023, 0.023, 0.014, 12),
      silverMetalMat
    );
    bezel.rotation.z = Math.PI / 2;
    bezel.position.set(-0.040, 0, 0.005);
    watchGroup.add(bezel);

    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), watchDialMat);
    dial.rotation.y = -Math.PI / 2;
    dial.position.set(-0.048, 0, 0.005);
    watchGroup.add(dial);

    leftArm.foreGroup.add(watchGroup);
  }

  // Weapon Holder mounted in right hand
  let weaponHolder = null;
  let muzzleFlashMesh = null;
  if (enableWeaponHolder) {
    weaponHolder = new THREE.Group();
    weaponHolder.position.set(0, -0.295, 0.048);
    rightArm.foreGroup.add(weaponHolder);

    const flashGeo = new THREE.OctahedronGeometry(0.08, 0);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.9 });
    muzzleFlashMesh = new THREE.Mesh(flashGeo, flashMat);
    muzzleFlashMesh.visible = false;
    weaponHolder.add(muzzleFlashMesh);
  }

  // -------------------------------------------------------
  // 6. BLACK CARGO PANTS & WHITE-AND-BLACK SNEAKERS
  //    pelvis y = 0.94 -> thigh -0.02 -> shin -0.44 -> sole bottom -0.48 => 0.00m!
  // -------------------------------------------------------
  const thighGeo = new THREE.CylinderGeometry(0.096, 0.076, 0.45, 10);
  thighGeo.translate(0, -0.225, 0);

  const shinGeo = new THREE.CylinderGeometry(0.074, 0.056, 0.39, 10);
  shinGeo.translate(0, -0.195, 0);

  const buildLeg = (isRightSide) => {
    const side = isRightSide ? 1 : -1;
    const thighGroup = new THREE.Group();
    thighGroup.position.set(side * 0.132, -0.02, 0);
    pelvis.add(thighGroup);

    const thighMesh = new THREE.Mesh(thighGeo, pantsMat);
    thighMesh.castShadow = true;
    thighGroup.add(thighMesh);

    // 3D Cargo Side Pocket on outer thigh + Pocket Flap
    const pocket = registerStreetwear(new THREE.Mesh(
      new THREE.BoxGeometry(0.034, 0.155, 0.105),
      pocketMat
    ));
    pocket.position.set(side * 0.084, -0.22, 0.005);
    thighGroup.add(pocket);

    const pocketFlap = registerStreetwear(new THREE.Mesh(
      new THREE.BoxGeometry(0.038, 0.042, 0.108),
      beltMat
    ));
    pocketFlap.position.set(side * 0.086, -0.155, 0.005);
    thighGroup.add(pocketFlap);

    // Shin & Knee Joint
    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.44, 0);
    thighGroup.add(shinGroup);

    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 8), pantsMat);
    shinGroup.add(kneeCap);

    const shinMesh = new THREE.Mesh(shinGeo, pantsMat);
    shinMesh.castShadow = true;
    shinGroup.add(shinMesh);

    // Tapered Cargo Ankle Cuff
    const ankleCuff = registerStreetwear(new THREE.Mesh(
      new THREE.CylinderGeometry(0.059, 0.057, 0.038, 10),
      jacketTrimMat
    ));
    ankleCuff.position.set(0, -0.375, 0);
    shinGroup.add(ankleCuff);

    // White-and-Black Sneaker (sole bottom sits at y = -0.48)
    const shoeGroup = new THREE.Group();
    shinGroup.add(shoeGroup);

    // Main white sneaker upper
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.078, 0.215), shoePrimaryMat);
    shoeUpper.position.set(0, -0.422, 0.038);
    shoeUpper.castShadow = true;
    shoeGroup.add(shoeUpper);

    // Sculpted white toe cap
    const toeCapGeo = new THREE.SphereGeometry(0.058, 10, 8);
    toeCapGeo.scale(1.0, 0.56, 1.15);
    const toeCap = new THREE.Mesh(toeCapGeo, shoePrimaryMat);
    toeCap.position.set(0, -0.438, 0.145);
    shoeGroup.add(toeCap);

    // Crisp white cushioned midsole
    const midsole = new THREE.Mesh(new THREE.BoxGeometry(0.124, 0.030, 0.275), shoePrimaryMat);
    midsole.position.set(0, -0.456, 0.052);
    shoeGroup.add(midsole);

    // Black grippy outsole (bottom at -0.471 - 0.009 = -0.480)
    const outsole = new THREE.Mesh(new THREE.BoxGeometry(0.126, 0.018, 0.280), shoeAccentMat);
    outsole.position.set(0, -0.471, 0.052);
    shoeGroup.add(outsole);

    // Black sporty heel counter, tongue & side accents
    const heelTab = new THREE.Mesh(new THREE.BoxGeometry(0.122, 0.072, 0.055), shoeAccentMat);
    heelTab.position.set(0, -0.415, -0.055);
    shoeGroup.add(heelTab);

    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.048, 0.068), shoeAccentMat);
    tongue.position.set(0, -0.386, 0.052);
    tongue.rotation.x = -0.35;
    shoeGroup.add(tongue);

    [-1, 1].forEach((lat) => {
      const sidePanel = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.036, 0.115), shoeAccentMat);
      sidePanel.position.set(lat * 0.060, -0.422, 0.038);
      sidePanel.rotation.x = -0.12;
      shoeGroup.add(sidePanel);
    });

    return { thighGroup, shinGroup, thighMesh, shinMesh, kneeCap };
  };

  const leftLeg = buildLeg(false);
  const rightLeg = buildLeg(true);

  // -------------------------------------------------------
  // 7. GROUND CONTACT SHADOW BLOB (single instance)
  // -------------------------------------------------------
  let shadowBlob = null;
  if (enableShadowBlob) {
    const blobGeo = new THREE.CircleGeometry(0.58, 18);
    blobGeo.rotateX(-Math.PI / 2);
    const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.34 });
    shadowBlob = new THREE.Mesh(blobGeo, blobMat);
    shadowBlob.position.set(0, 0.035, 0);
    root.add(shadowBlob);
  }

  // -------------------------------------------------------
  // 8. DYNAMIC OUTFIT TOGGLER (DEFAULT <-> SWIMWEAR)
  //    Preserves hair, beard, sunglasses, wristwatch & proportions
  // -------------------------------------------------------
  const toggleOutfit = (outfitName) => {
    const isSwim = outfitName === 'SWIMWEAR';
    streetwearOnlyMeshes.forEach((m) => {
      m.visible = !isSwim;
    });

    chestMesh.material = isSwim ? skinMat : jacketMat;
    leftArm.shoulderCap.material = isSwim ? skinMat : jacketMat;
    leftArm.upperMesh.material = isSwim ? skinMat : jacketMat;
    leftArm.elbowCap.material = isSwim ? skinMat : jacketMat;
    leftArm.foreMesh.material = isSwim ? skinMat : jacketMat;

    rightArm.shoulderCap.material = isSwim ? skinMat : jacketMat;
    rightArm.upperMesh.material = isSwim ? skinMat : jacketMat;
    rightArm.elbowCap.material = isSwim ? skinMat : jacketMat;
    rightArm.foreMesh.material = isSwim ? skinMat : jacketMat;

    hipMesh.material = isSwim ? swimShortsMat : pantsMat;
    leftLeg.thighMesh.material = isSwim ? swimShortsMat : pantsMat;
    rightLeg.thighMesh.material = isSwim ? swimShortsMat : pantsMat;
    leftLeg.kneeCap.material = isSwim ? skinMat : pantsMat;
    rightLeg.kneeCap.material = isSwim ? skinMat : pantsMat;
    leftLeg.shinMesh.material = isSwim ? skinMat : pantsMat;
    rightLeg.shinMesh.material = isSwim ? skinMat : pantsMat;
  };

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
    materials,
    toggleOutfit
  };
}
