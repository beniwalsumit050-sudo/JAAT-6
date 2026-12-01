import * as THREE from 'three';

let sharedHideTex = null;
let sharedMatSet = null;
let sharedGeoSet = null;

function getBuffaloHideTexture() {
  if (sharedHideTex) return sharedHideTex;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Authentic glossy charcoal-slate Murrah buffalo hide
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#1f2126');
  grad.addColorStop(0.5, '#16181c');
  grad.addColorStop(1, '#22252b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle dermal folds & coarse bristle texture
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = (i % 2 === 0) ? 'rgba(255,255,255,0.045)' : 'rgba(0,0,0,0.16)';
    ctx.fillRect(x, y, 2 + Math.random() * 4, 1);
  }
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
  ctx.lineWidth = 1.5;
  for (let y = 16; y < 256; y += 22) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.quadraticCurveTo(128, y + (y % 44 === 0 ? 4 : -4), 256, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  sharedHideTex = tex;
  return tex;
}

function getBuffaloSharedMaterials() {
  if (sharedMatSet) return sharedMatSet;
  const hideTex = getBuffaloHideTexture();
  sharedMatSet = {
    hideMat: new THREE.MeshStandardMaterial({ map: hideTex, color: 0xffffff, roughness: 0.62, metalness: 0.08 }),
    bellyMat: new THREE.MeshStandardMaterial({ color: 0x22252b, roughness: 0.78 }),
    hornMat: new THREE.MeshStandardMaterial({ color: 0x1e2024, roughness: 0.36, metalness: 0.22 }),
    hornRidgeMat: new THREE.MeshStandardMaterial({ color: 0x2d3036, roughness: 0.45, metalness: 0.15 }),
    hoofMat: new THREE.MeshStandardMaterial({ color: 0x0b0e13, roughness: 0.38, metalness: 0.25 }),
    snoutMat: new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.32, metalness: 0.14 }), // Wet muzzle sheen
    eyeScleraMat: new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.2 }),
    eyePupilMat: new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.06, metalness: 0.85 })
  };
  return sharedMatSet;
}

function getBuffaloSharedGeometries() {
  if (sharedGeoSet) return sharedGeoSet;

  // Sculpted organic barrel torso profile via LatheGeometry rotated along Z
  const torsoPts = [
    new THREE.Vector2(0.01, -0.96),
    new THREE.Vector2(0.32, -0.88),
    new THREE.Vector2(0.46, -0.62), // Rear haunches
    new THREE.Vector2(0.50, -0.15), // Broad barrel midsection
    new THREE.Vector2(0.48, 0.32),  // Deep chest
    new THREE.Vector2(0.42, 0.72),  // Muscular shoulders
    new THREE.Vector2(0.24, 0.90),  // Neck join
    new THREE.Vector2(0.01, 0.94)
  ];
  const barrelGeo = new THREE.LatheGeometry(torsoPts, 16);
  barrelGeo.rotateX(Math.PI / 2);
  barrelGeo.scale(1.02, 0.96, 1.0);

  // Curled Murrah Horn Curve (right side, mirror via scale.x = -1 on left)
  const hornCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.00, 0.00, 0.00),
    new THREE.Vector3(0.18, -0.02, -0.06),
    new THREE.Vector3(0.34, 0.02, -0.22),
    new THREE.Vector3(0.36, 0.18, -0.28),
    new THREE.Vector3(0.24, 0.30, -0.18),
    new THREE.Vector3(0.14, 0.26, -0.05)
  ]);
  const hornTubeGeo = new THREE.TubeGeometry(hornCurve, 18, 0.058, 8, false);

  sharedGeoSet = {
    barrelGeo,
    humpGeo: (() => { const g = new THREE.SphereGeometry(0.36, 12, 10); g.scale(1.05, 0.72, 1.35); return g; })(),
    shoulderGeo: (() => { const g = new THREE.SphereGeometry(0.32, 10, 8); g.scale(0.68, 1.12, 1.15); return g; })(),
    haunchGeo: (() => { const g = new THREE.SphereGeometry(0.32, 10, 8); g.scale(0.72, 1.10, 1.18); return g; })(),
    dewlapGeo: (() => { const g = new THREE.BoxGeometry(0.10, 0.26, 0.42); return g; })(),
    neckGeo: (() => { const g = new THREE.CylinderGeometry(0.24, 0.34, 0.58, 12); g.rotateX(Math.PI / 2); return g; })(),
    craniumGeo: (() => { const g = new THREE.SphereGeometry(0.26, 12, 10); g.scale(0.95, 0.88, 1.25); return g; })(),
    muzzleGeo: (() => { const g = new THREE.CylinderGeometry(0.14, 0.19, 0.36, 12); g.rotateX(Math.PI / 2); g.scale(1.15, 0.82, 1.0); return g; })(),
    jawGeo: (() => { const g = new THREE.BoxGeometry(0.20, 0.09, 0.32); return g; })(),
    earGeo: (() => { const g = new THREE.SphereGeometry(0.12, 8, 6); g.scale(1.85, 0.35, 0.72); return g; })(),
    hornTubeGeo,
    upperLegGeo: (() => { const g = new THREE.CylinderGeometry(0.145, 0.092, 0.45, 10); g.translate(0, -0.225, 0); return g; })(),
    lowerLegGeo: (() => { const g = new THREE.CylinderGeometry(0.082, 0.068, 0.37, 10); g.translate(0, -0.185, 0); return g; })(),
    hoofGeo: (() => { const g = new THREE.CylinderGeometry(0.072, 0.088, 0.09, 8); g.scale(0.85, 1.0, 1.28); return g; })(),
    tailStemGeo: (() => { const g = new THREE.CylinderGeometry(0.032, 0.022, 0.68, 6); g.translate(0, -0.34, 0); return g; })(),
    tailTuftGeo: (() => { const g = new THREE.ConeGeometry(0.075, 0.24, 7); g.rotateX(Math.PI); return g; })()
  };
  return sharedGeoSet;
}

/**
 * Buffalo represents an articulated procedural 3D Haryana Murrah Water Buffalo.
 * Features sculpted barrel musculature, wither hump, wet muzzle, nostrils, eyes, drooping ears,
 * coiled Murrah horns, 4 multi-jointed legs with split cloven hooves, and dynamic gait/grazing animations.
 * Preserves all mission rescue IDs, chaining, mount/dismount, and riding physics.
 */
export class Buffalo {
  constructor(scene, position, rotationY = 0, name = 'Murrah Buffalo') {
    this.scene = scene;
    this.name = name;
    this.initialPosition = position.clone();
    this.position = position.clone();
    this.rotationY = rotationY;

    this.isChained = true;
    this.wanderTimer = 0;
    this.grazeTimer = 0;
    this.isGrazing = false;
    this.wanderSpeed = 1.4;
    this.wanderAngle = rotationY;
    this.targetAngle = rotationY;
    this.animTime = Math.random() * 10;

    // Playable Buffalo Riding Kinematics
    this.heading = rotationY;
    this.cameraHeadingOffset = Math.PI; // Model faces +Z locally
    this.speed = 0;
    this.maxWalkSpeed = 4.2;
    this.maxTrotSpeed = 8.5;
    this.maxGallopSpeed = 12.8;
    this.reverseSpeed = 2.8;
    this.turnSpeed = 2.0;
    this.acceleration = 3.4;
    this.braking = 5.2;
    this.velocity = new THREE.Vector3();
    this.isMounted = false;
    this.mountedPlayer = null;
    this.groundY = position.y;
    this.isRideable = true;
    this.stamina = 100;
    this.lastHoofStepTime = 0;

    // Movement bounds within field (stay within wheat parcel around x: -120, z: 65)
    this.bounds = {
      minX: -150, maxX: -85,
      minZ: 30, maxZ: 100
    };

    this.mesh = new THREE.Group();
    this.riderAnchor = new THREE.Group();
    this.earMeshes = [];
    this.initModel();
    this.initChainsAndStake();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotationY;
    this.scene.add(this.mesh);
  }

  initModel() {
    const mats = getBuffaloSharedMaterials();
    const geos = getBuffaloSharedGeometries();

    // 1. Muscular Sculpted Torso, Shoulders, Hump & Haunches
    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.05, 0);

    const barrel = new THREE.Mesh(geos.barrelGeo, mats.hideMat);
    barrel.castShadow = true;
    barrel.receiveShadow = true;
    this.torso.add(barrel);

    // Wither / Shoulder hump characteristic of Murrah buffaloes
    const hump = new THREE.Mesh(geos.humpGeo, mats.hideMat);
    hump.position.set(0, 0.33, 0.34);
    hump.castShadow = true;
    this.torso.add(hump);

    // Muscular lateral shoulder & haunch plates
    [-1, 1].forEach((side) => {
      const shoulder = new THREE.Mesh(geos.shoulderGeo, mats.hideMat);
      shoulder.position.set(side * 0.25, -0.02, 0.45);
      shoulder.castShadow = true;
      this.torso.add(shoulder);

      const haunch = new THREE.Mesh(geos.haunchGeo, mats.hideMat);
      haunch.position.set(side * 0.25, -0.01, -0.58);
      haunch.castShadow = true;
      this.torso.add(haunch);
    });

    // Brisket / Dewlap under front chest
    const dewlap = new THREE.Mesh(geos.dewlapGeo, mats.bellyMat);
    dewlap.position.set(0, -0.34, 0.56);
    dewlap.rotation.x = 0.22;
    this.torso.add(dewlap);

    // Rider Mount Anchor (Positions seated rider naturally on back)
    this.riderAnchor.position.set(0, 0.44, -0.10);
    this.torso.add(this.riderAnchor);

    this.mesh.add(this.torso);

    // 2. Sculpted Neck, Cranium, Wet Muzzle, Ears & Curled Murrah Horns
    this.neckGroup = new THREE.Group();
    this.neckGroup.position.set(0, 0.14, 0.74);
    this.neckGroup.rotation.x = -0.22; // Lowered gracefully when tethered

    const neckMesh = new THREE.Mesh(geos.neckGeo, mats.hideMat);
    neckMesh.position.set(0, 0.05, 0.22);
    neckMesh.castShadow = true;
    this.neckGroup.add(neckMesh);

    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.08, 0.48);

    const cranium = new THREE.Mesh(geos.craniumGeo, mats.hideMat);
    cranium.castShadow = true;
    this.headGroup.add(cranium);

    // Forehead brow crest
    const muzzle = new THREE.Mesh(geos.muzzleGeo, mats.snoutMat);
    muzzle.position.set(0, -0.08, 0.30);
    muzzle.rotation.x = 0.36;
    muzzle.castShadow = true;
    this.headGroup.add(muzzle);

    // Lower jaw (articulates during grazing)
    this.jawMesh = new THREE.Mesh(geos.jawGeo, mats.bellyMat);
    this.jawMesh.position.set(0, -0.18, 0.24);
    this.jawMesh.rotation.x = 0.32;
    this.headGroup.add(this.jawMesh);

    // Wide flared dark nostrils on wet nose tip
    [-0.075, 0.075].forEach((nx) => {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), mats.hoofMat);
      nostril.scale.set(1.2, 0.7, 0.8);
      nostril.position.set(nx, -0.14, 0.47);
      this.headGroup.add(nostril);
    });

    // Expressive dark eyes under brow ridges
    [-1, 1].forEach((side) => {
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.10), mats.hideMat);
      brow.position.set(side * 0.19, 0.11, 0.11);
      brow.rotation.z = side * -0.18;
      this.headGroup.add(brow);

      const eyeWhite = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), mats.eyeScleraMat);
      eyeWhite.position.set(side * 0.20, 0.075, 0.11);
      this.headGroup.add(eyeWhite);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), mats.eyePupilMat);
      pupil.position.set(side * 0.215, 0.075, 0.125);
      this.headGroup.add(pupil);

      // Drooping wide leaf-shaped ear
      const ear = new THREE.Mesh(geos.earGeo, mats.hideMat);
      ear.position.set(side * 0.26, 0.06, -0.06);
      ear.rotation.z = side * -0.38;
      ear.rotation.y = side * -0.22;
      this.headGroup.add(ear);
      this.earMeshes.push({ mesh: ear, side });

      // Iconic Coiled Murrah Horn (thick base spiraling back, up & inward)
      const hornWrap = new THREE.Group();
      hornWrap.position.set(side * 0.16, 0.17, 0.02);
      const hornMesh = new THREE.Mesh(geos.hornTubeGeo, mats.hornMat);
      hornMesh.scale.x = side;
      hornMesh.castShadow = true;
      hornWrap.add(hornMesh);
      this.headGroup.add(hornWrap);
    });

    this.neckGroup.add(this.headGroup);
    this.torso.add(this.neckGroup);

    // 3. Four Multi-Jointed Legs (Upper + Knee Joint + Lower Cannon + Split Cloven Hooves -> y = 0.00)
    // Leg root sits at y = 0.88: upper(-0.43) + lower(-0.36) + hoof(-0.09) = -0.88 -> hooves rest at y = 0.00!
    this.legs = {};
    const legConfigs = [
      { id: 'FL', x: -0.30, z: 0.52 },
      { id: 'FR', x: 0.30, z: 0.52 },
      { id: 'RL', x: -0.30, z: -0.60 },
      { id: 'RR', x: 0.30, z: -0.60 }
    ];

    legConfigs.forEach((cfg) => {
      const legRoot = new THREE.Group();
      legRoot.position.set(cfg.x, 0.88, cfg.z);

      const upperMesh = new THREE.Mesh(geos.upperLegGeo, mats.hideMat);
      upperMesh.castShadow = true;
      legRoot.add(upperMesh);

      const kneeJoint = new THREE.Group();
      kneeJoint.position.set(0, -0.43, 0);
      legRoot.add(kneeJoint);

      const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(0.088, 8, 6), mats.hideMat);
      kneeJoint.add(kneeCap);

      const lowerMesh = new THREE.Mesh(geos.lowerLegGeo, mats.hideMat);
      lowerMesh.castShadow = true;
      kneeJoint.add(lowerMesh);

      // Split cloven hoof bottom rests at y = -0.45 in knee space -> 0.88 - 0.43 - 0.45 = 0.00
      [-0.032, 0.032].forEach((toeOff) => {
        const hoof = new THREE.Mesh(geos.hoofGeo, mats.hoofMat);
        hoof.scale.x = 0.48;
        hoof.position.set(toeOff, -0.405, 0.025);
        hoof.castShadow = true;
        kneeJoint.add(hoof);
      });

      this.mesh.add(legRoot);
      legRoot.kneeJoint = kneeJoint;
      this.legs[cfg.id] = legRoot;
    });

    // 4. Articulated Swishing Tail
    this.tailGroup = new THREE.Group();
    this.tailGroup.position.set(0, 0.24, -0.88);
    this.tailGroup.rotation.x = 0.18;

    const tailMesh = new THREE.Mesh(geos.tailStemGeo, mats.hideMat);
    this.tailGroup.add(tailMesh);

    const tuftMesh = new THREE.Mesh(geos.tailTuftGeo, mats.hoofMat);
    tuftMesh.position.set(0, -0.74, 0);
    this.tailGroup.add(tuftMesh);

    this.torso.add(this.tailGroup);
  }

  initChainsAndStake() {
    this.chainGroup = new THREE.Group();

    const stakeMat = new THREE.MeshStandardMaterial({ color: 0x4a3319, roughness: 0.9 });
    const stakeMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.15, 8), stakeMat);
    stakeMesh.position.set(0, 0.55, 1.55);
    stakeMesh.castShadow = true;
    this.chainGroup.add(stakeMesh);

    const ironMat = new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.85, roughness: 0.3 });
    const ringGeo = new THREE.TorusGeometry(0.12, 0.03, 8, 16);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, ironMat);
    ringMesh.position.set(0, 0.65, 1.55);
    this.chainGroup.add(ringMesh);

    this.chainLinks = [];
    const linkCount = 7;
    for (let i = 0; i < linkCount; i++) {
      const linkGeo = new THREE.TorusGeometry(0.065, 0.02, 6, 12);
      if (i % 2 === 1) linkGeo.rotateY(Math.PI / 2);
      const linkMesh = new THREE.Mesh(linkGeo, ironMat);
      const t = i / (linkCount - 1);
      linkMesh.position.set(
        0,
        THREE.MathUtils.lerp(1.08, 0.65, t) - Math.sin(t * Math.PI) * 0.22,
        THREE.MathUtils.lerp(1.02, 1.55, t)
      );
      this.chainGroup.add(linkMesh);
      this.chainLinks.push(linkMesh);
    }

    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.95 });
    const halterMesh = new THREE.Mesh(new THREE.TorusGeometry(0.20, 0.028, 6, 14), ropeMat);
    halterMesh.position.set(0, 0.92, 1.44);
    halterMesh.rotation.x = 0.32;
    this.chainGroup.add(halterMesh);

    this.mesh.add(this.chainGroup);
  }

  release() {
    if (!this.isChained) return false;
    this.isChained = false;

    if (this.chainGroup) {
      this.scene.remove(this.chainGroup);
      this.mesh.remove(this.chainGroup);
    }

    if (this.neckGroup) {
      this.neckGroup.rotation.x = 0.06;
    }

    this.wanderAngle = this.rotationY + (Math.random() - 0.5) * 1.5;
    this.targetAngle = this.wanderAngle;
    this.wanderTimer = 3.0;
    return true;
  }

  canInteract(playerPos, radius = 2.8) {
    if (!this.isChained) return false;
    return Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z) <= radius;
  }

  canMount(playerPos, radius = 3.2) {
    if (this.isChained || this.isMounted) return false;
    return Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z) <= radius;
  }

  canExit() {
    return true;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getDriveStatus() {
    if (!this.isMounted) return 'IDLE';
    const s = Math.abs(this.speed);
    if (s > 9.5) return 'GALLOP';
    if (s > 4.5) return 'TROT';
    if (s > 0.3) return 'WALK';
    if (this.speed < -0.2) return 'REVERSE';
    return 'STAND';
  }

  mount(player) {
    this.isMounted = true;
    this.mountedPlayer = player;
    this.isGrazing = false;
    this.speed = 0;
    this.velocity.set(0, 0, 0);

    if (player.mesh.parent) {
      player.mesh.parent.remove(player.mesh);
    }
    player.mesh.position.set(0, 0, 0);
    player.mesh.rotation.set(0, 0, 0);
    this.riderAnchor.add(player.mesh);

    player.setBuffaloRidingPose(true);
    player.mesh.visible = true;
  }

  dismount(player, scene) {
    this.isMounted = false;
    this.mountedPlayer = null;
    this.speed = 0;
    this.velocity.set(0, 0, 0);

    this.riderAnchor.remove(player.mesh);
    scene.add(player.mesh);

    const dismountOffset = new THREE.Vector3(-1.8, 0, 0);
    dismountOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.heading);

    player.position.set(this.position.x + dismountOffset.x, this.groundY, this.position.z + dismountOffset.z);
    player.mesh.position.copy(player.position);
    player.mesh.rotation.set(0, this.heading, 0);
    player.velocity.set(0, 0, 0);

    player.setBuffaloRidingPose(false);
    player.mesh.visible = true;

    this.wanderTimer = 2.0;
  }

  reset() {
    this.isChained = true;
    this.isMounted = false;
    this.isGrazing = false;
    this.speed = 0;
    this.velocity.set(0, 0, 0);
    this.position.copy(this.initialPosition);
    this.mesh.position.copy(this.position);
    this.heading = this.rotationY;
    this.mesh.rotation.y = this.rotationY;
    this.wanderAngle = this.rotationY;
    this.targetAngle = this.rotationY;

    if (this.chainGroup && !this.mesh.children.includes(this.chainGroup)) {
      this.mesh.add(this.chainGroup);
    }
    if (this.neckGroup) {
      this.neckGroup.rotation.x = -0.22;
    }
  }

  takeDamage(amount, hitPoint = null) {
    this.speed *= 0.3;
  }

  applyImpact(impactVelocity, pushDirection = null, audioManager = null) {
    this.speed *= 0.2;
    audioManager?.playGuardGroan();
    if (pushDirection) {
      this.position.addScaledVector(pushDirection, 0.4);
      this.mesh.position.copy(this.position);
    }
  }

  animateGait(delta, moveSpeed, isGallop = false, steerInput = 0) {
    const absSpeed = Math.abs(moveSpeed);
    const earTwitch = Math.sin(this.animTime * 4.2) > 0.92 ? Math.sin(this.animTime * 22.0) * 0.22 : 0;
    this.earMeshes.forEach(({ mesh, side }) => {
      mesh.rotation.z = side * (-0.38) + earTwitch * side;
    });

    if (absSpeed > 0.2) {
      const gaitFreq = isGallop ? 12.5 : (absSpeed > 4.5 ? 8.8 : 5.4);
      const phase = this.animTime * gaitFreq;
      const swing = Math.sin(phase) * (isGallop ? 0.65 : (absSpeed > 4.5 ? 0.48 : 0.32));
      const kneeBendA = Math.max(0, Math.cos(phase)) * (isGallop ? 0.62 : 0.38);
      const kneeBendB = Math.max(0, -Math.cos(phase)) * (isGallop ? 0.62 : 0.38);

      if (this.legs.FL) { this.legs.FL.rotation.x = swing; if (this.legs.FL.kneeJoint) this.legs.FL.kneeJoint.rotation.x = kneeBendA; }
      if (this.legs.RR) { this.legs.RR.rotation.x = swing; if (this.legs.RR.kneeJoint) this.legs.RR.kneeJoint.rotation.x = kneeBendA; }
      if (this.legs.FR) { this.legs.FR.rotation.x = -swing; if (this.legs.FR.kneeJoint) this.legs.FR.kneeJoint.rotation.x = kneeBendB; }
      if (this.legs.RL) { this.legs.RL.rotation.x = -swing; if (this.legs.RL.kneeJoint) this.legs.RL.kneeJoint.rotation.x = kneeBendB; }

      const bounceAmount = isGallop ? 0.10 : (absSpeed > 4.5 ? 0.06 : 0.03);
      this.torso.position.y = 1.05 + Math.abs(Math.sin(phase)) * bounceAmount;
      this.torso.rotation.x = isGallop ? 0.09 : 0.03;

      if (this.neckGroup) {
        this.neckGroup.rotation.x = THREE.MathUtils.lerp(
          this.neckGroup.rotation.x,
          0.06 + Math.sin(phase) * (isGallop ? 0.14 : 0.06),
          delta * 8.0
        );
        this.neckGroup.rotation.y = THREE.MathUtils.lerp(
          this.neckGroup.rotation.y,
          -steerInput * 0.28,
          delta * 6.0
        );
      }

      this.tailGroup.rotation.z = Math.sin(this.animTime * (gaitFreq * 1.4)) * 0.52;
    } else {
      // Stationary: Reset legs cleanly and animate grazing / head sway / breathing
      ['FL', 'FR', 'RL', 'RR'].forEach((id) => {
        if (this.legs[id]) {
          this.legs[id].rotation.x = THREE.MathUtils.lerp(this.legs[id].rotation.x, 0, delta * 8.0);
          if (this.legs[id].kneeJoint) {
            this.legs[id].kneeJoint.rotation.x = THREE.MathUtils.lerp(this.legs[id].kneeJoint.rotation.x, 0, delta * 8.0);
          }
        }
      });

      this.torso.position.y = 1.05 + Math.sin(this.animTime * 2.0) * 0.015;
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0, delta * 6.0);

      if (this.neckGroup) {
        const targetPitch = this.isGrazing ? 0.65 + Math.sin(this.animTime * 3.8) * 0.08 : 0.04;
        this.neckGroup.rotation.x = THREE.MathUtils.lerp(this.neckGroup.rotation.x, targetPitch, delta * 4.5);
        this.neckGroup.rotation.y = THREE.MathUtils.lerp(
          this.neckGroup.rotation.y,
          Math.sin(this.animTime * 0.7) * 0.14,
          delta * 3.0
        );
      }
      if (this.jawMesh) {
        this.jawMesh.rotation.x = this.isGrazing ? 0.32 + Math.abs(Math.sin(this.animTime * 7.5)) * 0.16 : 0.32;
      }

      this.tailGroup.rotation.z = Math.sin(this.animTime * 3.4) * 0.36;
    }
  }

  update(delta, inputManager = null, buildingsManager = null, audioManager = null) {
    this.animTime += delta;

    // 1. Chained state: subtle breathing, head shifts, jaw chewing, ear flicks, tail swish
    if (this.isChained) {
      const breath = Math.sin(this.animTime * 2.2) * 0.018;
      this.torso.scale.set(1 + breath, 1 + breath, 1);
      this.neckGroup.rotation.y = Math.sin(this.animTime * 0.75) * 0.10;
      this.neckGroup.rotation.x = -0.22 + Math.sin(this.animTime * 1.4) * 0.04;
      this.tailGroup.rotation.z = Math.sin(this.animTime * 3.4) * 0.25;
      return;
    }

    // 2. Player-Mounted Active Riding State
    if (this.isMounted && inputManager) {
      const move = inputManager.getMovement();
      const steer = move.x;
      const throttle = move.y;
      const isSprint = Boolean(inputManager.keys?.sprint || inputManager.keys?.jump || inputManager.touchBoost);

      if (Math.abs(steer) > 0.05) {
        const steerDir = this.speed >= -0.1 ? 1 : -1;
        this.heading -= steer * this.turnSpeed * delta * steerDir;
        this.mesh.rotation.y = this.heading;
      }

      if (throttle > 0.05) {
        const targetSpeed = isSprint ? this.maxGallopSpeed : (throttle > 0.6 ? this.maxTrotSpeed : this.maxWalkSpeed);
        this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, delta * this.acceleration);
      } else if (throttle < -0.05) {
        this.speed = THREE.MathUtils.lerp(this.speed, -this.reverseSpeed, delta * this.braking);
      } else {
        this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 3.2);
      }

      const stepX = Math.sin(this.heading) * this.speed * delta;
      const stepZ = Math.cos(this.heading) * this.speed * delta;

      const nextX = this.position.x + stepX;
      const nextZ = this.position.z + stepZ;

      if (buildingsManager) {
        if (!buildingsManager.checkCollision(nextX, this.position.z, 0.9)) {
          this.position.x = nextX;
        } else {
          this.speed *= 0.4;
        }
        if (!buildingsManager.checkCollision(this.position.x, nextZ, 0.9)) {
          this.position.z = nextZ;
        } else {
          this.speed *= 0.4;
        }
      } else {
        this.position.x = nextX;
        this.position.z = nextZ;
      }

      this.velocity.set(stepX / (delta || 0.016), 0, stepZ / (delta || 0.016));
      this.mesh.position.copy(this.position);

      this.animateGait(delta, this.speed, isSprint, steer);
      return;
    }

    // 3. Autonomous Wandering & Grazing AI when Unmounted
    this.wanderTimer -= delta;
    if (this.wanderTimer <= 0) {
      if (!this.isGrazing && Math.random() < 0.45) {
        // Pause to graze peacefully
        this.isGrazing = true;
        this.wanderSpeed = 0;
        this.wanderTimer = 3.0 + Math.random() * 3.5;
      } else {
        this.isGrazing = false;
        this.wanderTimer = 3.5 + Math.random() * 4.5;
        this.targetAngle += (Math.random() - 0.5) * 1.8;
        this.wanderSpeed = 1.1 + Math.random() * 0.7;
      }
    }

    if (!this.isGrazing) {
      let diff = this.targetAngle - this.wanderAngle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.wanderAngle += diff * delta * 2.0;
      this.mesh.rotation.y = this.wanderAngle;
      this.heading = this.wanderAngle;

      const nextX = this.position.x + Math.sin(this.wanderAngle) * this.wanderSpeed * delta;
      const nextZ = this.position.z + Math.cos(this.wanderAngle) * this.wanderSpeed * delta;

      if (nextX < this.bounds.minX || nextX > this.bounds.maxX ||
          nextZ < this.bounds.minZ || nextZ > this.bounds.maxZ) {
        this.targetAngle += Math.PI * 0.75;
      } else {
        this.position.x = nextX;
        this.position.z = nextZ;
        this.mesh.position.copy(this.position);
      }
    }

    this.animateGait(delta, this.isGrazing ? 0 : this.wanderSpeed, false, 0);
  }
}
