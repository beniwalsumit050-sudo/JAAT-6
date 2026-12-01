import * as THREE from 'three';
import { buildWorldCharacterProfile } from '../entities/characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from '../entities/characters/WorldCharacterBuilder.js';
import { CharacterAnimationController } from '../entities/characters/CharacterAnimationController.js';

/**
 * TempleZone creates the authentic, dedicated Kaali Murti Mandir campus in Hodal, Haryana.
 * Features:
 * - Walled sacred compound with red sandstone boundary walls, jaali lattice, and entrance gate.
 * - Traditional North Indian Shikhara spire, sanctum (Garbhagriha) with Maa Kaali idol.
 * - Pillared Mandapa hall with interactive hanging brass bells.
 * - Courtyard with sacred Peepal tree, Tulsi Chaura, marigold beds, and stone seating.
 * - Peaceful zone behavior, devotee NPCs, prayer blessing, and smooth ambient audio zone.
 */
export class TempleZone {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    // Center coordinates of temple compound
    this.centerX = 42;
    this.centerZ = -65;

    // Compound perimeter bounds
    this.bounds = {
      minX: 14,
      maxX: 70,
      minZ: -98,
      maxZ: -33
    };

    this.colliders = [];
    this.isPlayerInside = false;
    this.bellCooldown = 0;
    this.prayerCooldown = 0;
    this.bellSway = 0;
    this.time = 0;

    this.initMaterials();
    this.initCompoundWallsAndGate();
    this.initTempleStructure();
    this.initSanctumAndIdol();
    this.initCourtyardAndSacredGarden();
    this.initDevoteeNPCs();

    this.scene.add(this.group);
  }

  initMaterials() {
    this.marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.05 });
    this.sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 });
    this.goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.88, roughness: 0.18 });
    this.brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, metalness: 0.82, roughness: 0.25 });
    this.flagMat = new THREE.MeshBasicMaterial({ color: 0xea580c, side: THREE.DoubleSide });
    this.leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    this.barkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    this.marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
    this.blackStoneMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.4 });
  }

  /**
   * 1. Special Walled Temple Area & Entrance Torana Gate
   */
  initCompoundWallsAndGate() {
    const wallHeight = 2.4;
    const wallThickness = 0.6;
    const { minX, maxX, minZ, maxZ } = this.bounds;
    const width = maxX - minX;
    const depth = maxZ - minZ;

    // North Wall (Z = minZ)
    const northWall = new THREE.Mesh(new THREE.BoxGeometry(width, wallHeight, wallThickness), this.sandstoneMat);
    northWall.position.set(this.centerX, wallHeight / 2, minZ);
    northWall.castShadow = true;
    northWall.receiveShadow = true;
    this.group.add(northWall);

    // West Wall (X = minX)
    const westWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth), this.sandstoneMat);
    westWall.position.set(minX, wallHeight / 2, this.centerZ);
    westWall.castShadow = true;
    this.group.add(westWall);

    // East Wall (X = maxX)
    const eastWall = new THREE.Mesh(new THREE.BoxGeometry(wallThickness, wallHeight, depth), this.sandstoneMat);
    eastWall.position.set(maxX, wallHeight / 2, this.centerZ);
    eastWall.castShadow = true;
    this.group.add(eastWall);

    // South Wall with Grand Main Entrance Opening
    const gateWidth = 10;
    const sideWallWidth = (width - gateWidth) / 2;

    const southWallLeft = new THREE.Mesh(new THREE.BoxGeometry(sideWallWidth, wallHeight, wallThickness), this.sandstoneMat);
    southWallLeft.position.set(minX + sideWallWidth / 2, wallHeight / 2, maxZ);
    this.group.add(southWallLeft);

    const southWallRight = new THREE.Mesh(new THREE.BoxGeometry(sideWallWidth, wallHeight, wallThickness), this.sandstoneMat);
    southWallRight.position.set(maxX - sideWallWidth / 2, wallHeight / 2, maxZ);
    this.group.add(southWallRight);

    // Grand Ceremonial Entrance Arch (Torana Gate)
    const gatePillars = [-gateWidth / 2, gateWidth / 2];
    gatePillars.forEach((gx) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.2, 5.5, 1.2), this.sandstoneMat);
      p.position.set(this.centerX + gx, 2.75, maxZ);
      p.castShadow = true;
      this.group.add(p);

      const finial = new THREE.Mesh(new THREE.ConeGeometry(0.7, 1.4, 8), this.sandstoneMat);
      finial.position.set(this.centerX + gx, 6.2, maxZ);
      this.group.add(finial);
    });

    const gateArch = new THREE.Mesh(new THREE.BoxGeometry(gateWidth + 1.2, 1.2, 1.4), this.sandstoneMat);
    gateArch.position.set(this.centerX, 5.2, maxZ);
    gateArch.castShadow = true;
    this.group.add(gateArch);

    // Ornamental Temple Signboard
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 512;
    signCanvas.height = 128;
    const sCtx = signCanvas.getContext('2d');
    sCtx.fillStyle = '#991b1b';
    sCtx.fillRect(0, 0, 512, 128);
    sCtx.fillStyle = '#fef08a';
    sCtx.font = 'bold 34px sans-serif';
    sCtx.textAlign = 'center';
    sCtx.fillText('श्री माँ काली मूर्ति मन्दिर', 256, 50);
    sCtx.font = 'bold 24px sans-serif';
    sCtx.fillStyle = '#ffffff';
    sCtx.fillText('KAALI MURTI MANDIR - HODAL', 256, 95);

    const signTex = new THREE.CanvasTexture(signCanvas);
    const signBoard = new THREE.Mesh(new THREE.BoxGeometry(7.5, 1.4, 0.2), new THREE.MeshStandardMaterial({ map: signTex }));
    signBoard.position.set(this.centerX, 5.2, maxZ + 0.75);
    this.group.add(signBoard);

    // Compound colliders
    this.colliders.push(
      { minX: minX - 0.5, maxX: maxX + 0.5, minZ: minZ - 0.5, maxZ: minZ + 0.5 },
      { minX: minX - 0.5, maxX: minX + 0.5, minZ: minZ, maxZ: maxZ },
      { minX: maxX - 0.5, maxX: maxX + 0.5, minZ: minZ, maxZ: maxZ },
      { minX: minX, maxX: this.centerX - 4.5, minZ: maxZ - 0.5, maxZ: maxZ + 0.5 },
      { minX: this.centerX + 4.5, maxX: maxX, minZ: maxZ - 0.5, maxZ: maxZ + 0.5 }
    );
  }

  /**
   * 2. Grand Temple Architecture & Tiered Shikhara
   */
  initTempleStructure() {
    const tx = this.centerX;
    const tz = this.centerZ - 8;

    // Raised white marble plinth (26m x 26m)
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(26, 1.4, 26), this.marbleMat);
    plinth.position.set(tx, 0.7, tz);
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    this.group.add(plinth);

    // Front approach marble steps
    const steps = new THREE.Mesh(new THREE.BoxGeometry(10, 0.7, 4.0), this.marbleMat);
    steps.position.set(tx, 0.35, tz + 14.5);
    steps.receiveShadow = true;
    this.group.add(steps);

    // Mandapa (Pillared Hallway in front of sanctum)
    const mandapaRoof = new THREE.Mesh(new THREE.BoxGeometry(16, 0.8, 12), this.sandstoneMat);
    mandapaRoof.position.set(tx, 5.6, tz + 5);
    mandapaRoof.castShadow = true;
    this.group.add(mandapaRoof);

    // Carved Pillars
    const pillarPositions = [
      { x: -6.5, z: 0 }, { x: 6.5, z: 0 },
      { x: -6.5, z: 5 }, { x: 6.5, z: 5 },
      { x: -6.5, z: 10 }, { x: 6.5, z: 10 },
      { x: -2.5, z: 10 }, { x: 2.5, z: 10 }
    ];

    pillarPositions.forEach(p => {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.45, 4.8, 12), this.marbleMat);
      col.position.set(tx + p.x, 3.1, tz + p.z);
      col.castShadow = true;
      this.group.add(col);

      // Carved capital
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.3, 1.0), this.sandstoneMat);
      cap.position.set(tx + p.x, 5.2, tz + p.z);
      this.group.add(cap);
    });

    // Hanging Interactive Brass Temple Bell
    this.bellGroup = new THREE.Group();
    const bellChain = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), this.brassMat);
    bellChain.position.set(0, 0.7, 0);
    this.bellGroup.add(bellChain);

    const bellBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.55, 0.75, 16), this.brassMat);
    bellBody.position.set(0, 0, 0);
    bellBody.castShadow = true;
    this.bellGroup.add(bellBody);

    this.bellGroup.position.set(tx, 4.4, tz + 9);
    this.group.add(this.bellGroup);
    this.bellWorldPos = new THREE.Vector3(tx, 2.0, tz + 9);

    // Multi-tiered Pyramidal Shikhara Spire (18m high)
    for (let layer = 0; layer < 6; layer++) {
      const sw = 14 - layer * 2.1;
      const sh = 1.6;
      const tier = new THREE.Mesh(new THREE.BoxGeometry(sw, sh, sw), this.sandstoneMat);
      tier.position.set(tx, 6.2 + layer * 1.6, tz - 5);
      tier.castShadow = true;
      this.group.add(tier);
    }

    // Amalaka (Circular fluted stone disc)
    const amalaka = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 0.8, 24), this.sandstoneMat);
    amalaka.position.set(tx, 16.2, tz - 5);
    this.group.add(amalaka);

    // Golden Kalash Finial
    const kalash = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.1, 2.2, 16), this.goldMat);
    kalash.position.set(tx, 17.5, tz - 5);
    kalash.castShadow = true;
    this.group.add(kalash);

    // Saffron Dhwaja (Temple Flag) fluttering on top
    const flagStaff = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 4.5), this.brassMat);
    flagStaff.position.set(tx, 19.8, tz - 5);
    this.group.add(flagStaff);

    const flagGeo = new THREE.BufferGeometry();
    const flagVerts = new Float32Array([
      0, 0, 0,
      2.4, -0.6, 0,
      0, -1.2, 0
    ]);
    flagGeo.setAttribute('position', new THREE.BufferAttribute(flagVerts, 3));
    this.templeFlag = new THREE.Mesh(flagGeo, this.flagMat);
    this.templeFlag.position.set(tx, 21.4, tz - 5);
    this.group.add(this.templeFlag);

    // Plinth & Sanctum Collider
    this.colliders.push({
      minX: tx - 13,
      maxX: tx + 13,
      minZ: tz - 13,
      maxZ: tz + 13
    });
  }

  /**
   * 3. Inner Sanctum (Garbhagriha) with Maa Kaali Idol & Aarti Diyas
   */
  initSanctumAndIdol() {
    const tx = this.centerX;
    const tz = this.centerZ - 13;

    // Deity Pedestal (Singhasan)
    const altar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.8, 2.8), this.marbleMat);
    altar.position.set(tx, 1.8, tz);
    this.group.add(altar);

    // Maa Kaali Murti (Sculpted Black Stone Idol)
    const idolTorso = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.8, 0.5), this.blackStoneMat);
    idolTorso.position.set(tx, 3.1, tz);
    this.group.add(idolTorso);

    const idolHead = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), this.blackStoneMat);
    idolHead.position.set(tx, 4.2, tz);
    this.group.add(idolHead);

    // Golden Mukut (Crown)
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.8, 8), this.goldMat);
    crown.position.set(tx, 4.8, tz);
    this.group.add(crown);

    // Golden Trishul & Divine Halo (Prabhavali)
    const halo = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.2, 24), this.goldMat);
    halo.position.set(tx, 4.1, tz - 0.2);
    this.group.add(halo);

    // Aarti Diya Oil Lamps with warm golden glow
    [-1.2, 1.2].forEach(dx => {
      const diyaStand = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.25, 0.6, 8), this.brassMat);
      diyaStand.position.set(tx + dx, 2.5, tz + 0.6);
      this.group.add(diyaStand);

      const diyaLight = new THREE.PointLight(0xf59e0b, 1.8, 7.0);
      diyaLight.position.set(tx + dx, 2.9, tz + 0.6);
      this.group.add(diyaLight);
    });

    this.prayerSpot = new THREE.Vector3(tx, 1.4, tz + 4.5);
  }

  /**
   * 4. Courtyard, Sacred Peepal Tree, Tulsi Chaura & Landscaping
   */
  initCourtyardAndSacredGarden() {
    const cx = this.centerX;

    // Sacred Peepal Tree in Western Courtyard
    const treeX = cx - 16;
    const treeZ = this.centerZ + 6;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.2, 6.0, 10), this.barkMat);
    trunk.position.set(treeX, 3.0, treeZ);
    trunk.castShadow = true;
    this.group.add(trunk);

    const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(5.2, 1), this.leafMat);
    foliage.position.set(treeX, 7.5, treeZ);
    foliage.castShadow = true;
    this.group.add(foliage);

    // Circular stone platform (Chabutra) around tree base
    const chabutra = new THREE.Mesh(new THREE.CylinderGeometry(4.2, 4.4, 0.6, 16), this.sandstoneMat);
    chabutra.position.set(treeX, 0.3, treeZ);
    chabutra.receiveShadow = true;
    this.group.add(chabutra);

    // Tulsi Chaura Planter in Eastern Courtyard
    const tulsiX = cx + 15;
    const tulsiZ = this.centerZ + 5;
    const tulsiBase = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), this.sandstoneMat);
    tulsiBase.position.set(tulsiX, 0.7, tulsiZ);
    this.group.add(tulsiBase);

    const tulsiPlant = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 8), this.leafMat);
    tulsiPlant.position.set(tulsiX, 1.8, tulsiZ);
    this.group.add(tulsiPlant);

    // Stone Benches for visiting elders & devotees
    const benchPositions = [
      { x: cx - 18, z: this.centerZ - 10, rot: Math.PI / 2 },
      { x: cx + 18, z: this.centerZ - 10, rot: -Math.PI / 2 }
    ];
    benchPositions.forEach(b => {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.45, 0.8), this.sandstoneMat);
      bench.position.set(b.x, 0.5, b.z);
      bench.rotation.y = b.rot;
      bench.castShadow = true;
      this.group.add(bench);
    });

    // Landscaped Marigold Floral Beds
    [-9, 9].forEach(mx => {
      const bed = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.3, 1.8), this.marigoldMat);
      bed.position.set(cx + mx, 0.15, this.centerZ + 16);
      this.group.add(bed);
    });
  }

  /**
   * 5. Ambient Devotee NPCs & Pandit Ji
   */
  initDevoteeNPCs() {
    this.devotees = [
      { name: 'Pandit Sharma Ji', x: this.centerX - 1.8, z: this.centerZ - 11, role: 'priest', cat: 'PRIEST' },
      { name: 'Devotee Radha Devi', x: this.centerX + 5.0, z: this.centerZ - 2, role: 'praying', cat: 'VILLAGER_FEMALE' },
      { name: 'Elder Chander Singh', x: this.centerX - 18, z: this.centerZ - 10, role: 'sitting', cat: 'VILLAGER_ELDER' },
      { name: 'Devotee Sunita', x: this.centerX - 14, z: this.centerZ + 6, role: 'parikrama', cat: 'WORKING_WOMAN' }
    ];

    this.devotees.forEach((d, idx) => {
      const profile = buildWorldCharacterProfile(d.cat, d.name);
      const rig = buildWorldCharacterRig(profile, { enableShadowBlob: true });
      const npcGroup = rig.mesh;
      npcGroup.position.set(d.x, 0.2, d.z);
      npcGroup.rotation.y = (idx % 2 === 0) ? 0.3 : -0.4;
      this.group.add(npcGroup);
      d.mesh = npcGroup;
      d.anim = new CharacterAnimationController(rig);
    });
  }

  isInsideCompound(position) {
    if (!position) return false;
    return (
      position.x >= this.bounds.minX &&
      position.x <= this.bounds.maxX &&
      position.z >= this.bounds.minZ &&
      position.z <= this.bounds.maxZ
    );
  }

  update(delta, player, audioManager = null, hud = null) {
    this.time += delta;
    if (this.bellCooldown > 0) this.bellCooldown -= delta;
    if (this.prayerCooldown > 0) this.prayerCooldown -= delta;

    // Flutter temple flag in breeze
    if (this.templeFlag) {
      this.templeFlag.rotation.y = Math.sin(this.time * 3.5) * 0.25;
    }

    // Bell sway decay
    if (this.bellSway > 0) {
      this.bellSway = Math.max(0, this.bellSway - delta * 1.8);
      this.bellGroup.rotation.z = Math.sin(this.time * 14.0) * this.bellSway;
    }

    // Animate temple devotees subtly (idle / sitting / prayer)
    if (this.devotees) {
      this.devotees.forEach((d) => {
        if (!d.anim) return;
        const st = d.role === 'sitting' ? 'SITTING' : (d.role === 'praying' ? 'TALKING' : 'IDLE');
        d.anim.update(delta, st, 0);
      });
    }

    if (!player || !player.position) return;

    const inside = this.isInsideCompound(player.position);

    // Audio Zone Transition
    if (inside && !this.isPlayerInside) {
      this.isPlayerInside = true;
      audioManager?.enterTempleAudioZone('/audio/temple.mp3');
      hud?.showNotification('🛕 ENTERED KAALI MURTI TEMPLE (PEACEFUL ZONE)', 'info');
      // Holster weapons for peaceful sanctity
      player.holsterWeapons?.();
    } else if (!inside && this.isPlayerInside) {
      this.isPlayerInside = false;
      audioManager?.exitTempleAudioZone();
    }

    // Interactive Bell proximity check
    const distToBell = player.position.distanceTo(this.bellWorldPos);
    if (distToBell < 3.2 && inside) {
      hud?.setInteractionPrompt(true, 'RING MANDIR BELL (E / TAP)');
    }

    // Interactive Darshan / Prayer proximity check
    const distToPrayer = player.position.distanceTo(this.prayerSpot);
    if (distToPrayer < 3.0 && inside) {
      hud?.setInteractionPrompt(true, 'OFFER PRAYER & PRASAD (E / TAP)');
    }
  }

  ringBell(audioManager = null, hud = null) {
    if (this.bellCooldown > 0) return;
    this.bellCooldown = 1.2;
    this.bellSway = 0.35;
    audioManager?.playTempleBell();
    hud?.showNotification('🔔 JAI MAA KAALI! SACRED BELL CHIMED', 'success');
  }

  offerPrayer(player, audioManager = null, hud = null) {
    if (this.prayerCooldown > 0) {
      hud?.showNotification('Prasad already received. Om Namah Shivaya!', 'info');
      return;
    }
    this.prayerCooldown = 15.0; // 15 sec cooldown
    audioManager?.playTempleBell();
    if (player && typeof player.heal === 'function') {
      player.heal(25);
    }
    hud?.showNotification('🙏 DARSHAN COMPLETE: +25 HP TEMPLE BLESSING!', 'success');
  }

  getColliders() {
    return this.colliders;
  }
}
