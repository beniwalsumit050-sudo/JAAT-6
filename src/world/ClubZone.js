import * as THREE from 'three';

/**
 * ClubZone creates "CLUB HODAL NIGHTS" at (X: 85, Z: -120):
 * - Exterior nightlife facade with bold neon signage and VIP velvet stanchions.
 * - Multi-colored illuminated dance floor with pulsing floor tiles.
 * - DJ booth with dual turntables, mixer console, giant subwoofers, and DJ NPC.
 * - Full bar counter with shelves, glassware, and bartender NPC.
 * - Devoted adult party-goers dancing to the beat.
 * - Dynamic disco club lights (strobes and rotating colored spots).
 * - Dedicated ambient music zone with smooth fade-in / fade-out (/audio/club.mp3).
 */
export class ClubZone {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.centerX = 85;
    this.centerZ = -120;
    this.floorY = 0.1;

    // Bounds for ambient audio zone
    this.bounds = {
      minX: 68,
      maxX: 102,
      minZ: -138,
      maxZ: -102
    };

    this.colliders = [];
    this.danceTiles = [];
    this.partyNPCs = [];
    this.isPlayerInside = false;
    this.time = 0;

    this.initClubStructure();
    this.initDanceFloor();
    this.initDJBooth();
    this.initBar();
    this.initLightingAndEffects();
    this.initAdultDancers();

    this.scene.add(this.group);
  }

  initClubStructure() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // Sleek obsidian / dark slate modern building facade
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.8, transparent: true, opacity: 0.8 });
    const carpetMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 }); // Crimson VIP Carpet

    // Main club shell (32m x 32m x 7m)
    const shell = new THREE.Mesh(new THREE.BoxGeometry(32, 6.5, 32), wallMat);
    shell.position.set(cx, 3.25, cz);
    shell.castShadow = true;
    shell.receiveShadow = true;
    this.group.add(shell);

    // VIP Red Carpet Entrance (South Entrance facing roadway)
    const redCarpet = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 10.0), carpetMat);
    redCarpet.rotation.x = -Math.PI / 2;
    redCarpet.position.set(cx, 0.05, cz + 18);
    this.group.add(redCarpet);

    // Velvet Rope Stanchions
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 });

    [-2.2, 2.2].forEach(ox => {
      for (let oz = 14; oz <= 22; oz += 2.6) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.1, 8), brassMat);
        post.position.set(cx + ox, 0.55, cz + oz);
        this.group.add(post);

        const finial = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), brassMat);
        finial.position.set(cx + ox, 1.15, cz + oz);
        this.group.add(finial);
      }

      // Hanging velvet rope
      const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 8.0, 8), ropeMat);
      rope.rotation.x = Math.PI / 2;
      rope.position.set(cx + ox, 0.85, cz + 18);
      this.group.add(rope);
    });

    // Bold Neon Club Signboard
    this.createNeonSign(cx, cz + 16.2);
  }

  createNeonSign(x, z) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');

    // Deep dark backing with neon pink & cyan glow
    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, 512, 128);

    ctx.strokeStyle = '#ec4899';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);

    ctx.fillStyle = '#06b6d4';
    ctx.font = '900 42px sans-serif';
    ctx.textAlign = 'center';
    ctx.shadowColor = '#06b6d4';
    ctx.shadowBlur = 15;
    ctx.fillText('CLUB HODAL NIGHTS', 256, 58);

    ctx.fillStyle = '#f43f5e';
    ctx.font = 'bold 22px sans-serif';
    ctx.shadowColor = '#f43f5e';
    ctx.shadowBlur = 10;
    ctx.fillText('VIP LOUNGE & DANCE ARENA', 256, 100);

    const tex = new THREE.CanvasTexture(canvas);
    const signMat = new THREE.MeshBasicMaterial({ map: tex });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(12, 3.2), signMat);
    sign.position.set(x, 5.2, z);
    this.group.add(sign);
  }

  initDanceFloor() {
    const cx = this.centerX;
    const cz = this.centerZ;
    const floorSize = 14;
    const tileSize = 1.75;
    const count = floorSize / tileSize;

    const colors = [0xec4899, 0x8b5cf6, 0x06b6d4, 0x10b981, 0xf59e0b];

    for (let ix = -count / 2; ix < count / 2; ix++) {
      for (let iz = -count / 2; iz < count / 2; iz++) {
        const mat = new THREE.MeshBasicMaterial({
          color: colors[Math.floor(Math.random() * colors.length)],
          transparent: true,
          opacity: 0.85
        });
        const tile = new THREE.Mesh(new THREE.PlaneGeometry(tileSize - 0.08, tileSize - 0.08), mat);
        tile.rotation.x = -Math.PI / 2;
        tile.position.set(cx + (ix + 0.5) * tileSize, this.floorY + 0.04, cz + (iz + 0.5) * tileSize);
        this.group.add(tile);
        this.danceTiles.push({ mesh: tile, baseColor: mat.color.clone(), phase: Math.random() * Math.PI * 2 });
      }
    }
  }

  initDJBooth() {
    const cx = this.centerX;
    const cz = this.centerZ - 9.5; // North wall DJ riser

    const woodMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0x3b82f6, metalness: 0.8, roughness: 0.2 });
    const speakerMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 });

    // Elevated DJ Stage
    const stage = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.8, 3.8), woodMat);
    stage.position.set(cx, 0.4, cz);
    this.group.add(stage);

    // DJ Console Desk
    const desk = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.1, 1.2), deckMat);
    desk.position.set(cx, 1.35, cz);
    this.group.add(desk);

    // Massive Concert Subwoofer Towers
    [-4.5, 4.5].forEach(ox => {
      const spk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.2, 1.4), speakerMat);
      spk.position.set(cx + ox, 1.6, cz);
      this.group.add(spk);
    });

    // DJ NPC
    this.djNPC = this.createPersonMesh(0x06b6d4, 0x18181b, true);
    this.djNPC.position.set(cx, 0.8, cz - 0.7);
    this.group.add(this.djNPC);
  }

  initBar() {
    const cx = this.centerX - 10.5; // West side bar
    const cz = this.centerZ;

    const marbleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.15, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.1, transparent: true, opacity: 0.6 });

    // L-shaped luxury bar counter
    const barCounter = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.15, 12.0), marbleMat);
    barCounter.position.set(cx, 0.575, cz);
    this.group.add(barCounter);

    // Barstools
    for (let bz = -5; bz <= 5; bz += 2.2) {
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 16), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      seat.position.set(cx + 1.2, 0.85, cz + bz);
      this.group.add(seat);

      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.85, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.8 }));
      leg.position.set(cx + 1.2, 0.425, cz + bz);
      this.group.add(leg);
    }

    // Bartender NPC
    const bartender = this.createPersonMesh(0xffffff, 0x0f172a);
    bartender.position.set(cx - 0.8, 0, cz);
    this.group.add(bartender);
  }

  initLightingAndEffects() {
    // Dynamic Disco Spotlights
    this.spotLight1 = new THREE.SpotLight(0xec4899, 4.0, 24, Math.PI / 4, 0.5);
    this.spotLight1.position.set(this.centerX - 4, 6.0, this.centerZ);
    this.spotLight1.target.position.set(this.centerX, 0, this.centerZ);
    this.group.add(this.spotLight1);
    this.group.add(this.spotLight1.target);

    this.spotLight2 = new THREE.SpotLight(0x06b6d4, 4.0, 24, Math.PI / 4, 0.5);
    this.spotLight2.position.set(this.centerX + 4, 6.0, this.centerZ);
    this.spotLight2.target.position.set(this.centerX, 0, this.centerZ);
    this.group.add(this.spotLight2);
    this.group.add(this.spotLight2.target);
  }

  initAdultDancers() {
    const dancerConfigs = [
      { x: 82, z: -118, shirt: 0xf43f5e, pants: 0x18181b },
      { x: 88, z: -118, shirt: 0x8b5cf6, pants: 0x1e3a8a },
      { x: 84, z: -122, shirt: 0xfacc15, pants: 0x09090b },
      { x: 86, z: -121, shirt: 0x10b981, pants: 0x3f3f46 },
      { x: 83, z: -124, shirt: 0x38bdf8, pants: 0x18181b },
      { x: 87, z: -123, shirt: 0xe11d48, pants: 0x1e293b }
    ];

    dancerConfigs.forEach((cfg, idx) => {
      const npc = this.createPersonMesh(cfg.shirt, cfg.pants);
      npc.position.set(cfg.x, 0, cfg.z);
      this.group.add(npc);
      this.partyNPCs.push({
        mesh: npc,
        baseY: 0,
        phase: idx * 1.2
      });
    });
  }

  createPersonMesh(shirtHex, pantsHex, hasHeadphones = false) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 });
    const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.5 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.7 });

    // Legs
    [-0.15, 0.15].forEach(ox => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.85, 0.2), pantsMat);
      leg.position.set(ox, 0.425, 0);
      group.add(leg);
    });

    // Torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.65, 0.28), shirtMat);
    torso.position.set(0, 1.15, 0);
    group.add(torso);

    // Head
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
    head.position.set(0, 1.62, 0);
    group.add(head);

    if (hasHeadphones) {
      const hp = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.04, 8, 16), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      hp.position.set(0, 1.62, 0);
      group.add(hp);
    }

    return group;
  }

  isInsideClub(position) {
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

    // 1. Animate dance floor pulsing lights
    this.danceTiles.forEach(dt => {
      const pulse = 0.5 + 0.5 * Math.sin(this.time * 6.0 + dt.phase);
      dt.mesh.material.opacity = 0.4 + pulse * 0.55;
    });

    // 2. Animate disco spotlights
    if (this.spotLight1 && this.spotLight2) {
      this.spotLight1.target.position.x = this.centerX + Math.cos(this.time * 2.5) * 5.0;
      this.spotLight1.target.position.z = this.centerZ + Math.sin(this.time * 2.5) * 5.0;

      this.spotLight2.target.position.x = this.centerX - Math.cos(this.time * 2.0) * 5.0;
      this.spotLight2.target.position.z = this.centerZ - Math.sin(this.time * 2.0) * 5.0;
    }

    // 3. Animate dancing NPCs
    this.partyNPCs.forEach(p => {
      const bob = Math.sin(this.time * 7.0 + p.phase) * 0.08;
      p.mesh.position.y = p.baseY + Math.max(0, bob);
      p.mesh.rotation.y = Math.sin(this.time * 3.0 + p.phase) * 0.35;
    });

    // Animate DJ bobbing
    if (this.djNPC) {
      this.djNPC.rotation.y = Math.sin(this.time * 4.0) * 0.25;
    }

    // 4. Player Audio Zone Transition
    if (!player || !player.position) return;
    const inside = this.isInsideClub(player.position);

    if (inside && !this.isPlayerInside) {
      this.isPlayerInside = true;
      audioManager?.enterClubAudioZone?.('/audio/club.mp3');
      hud?.showNotification('🎵 WELCOME TO CLUB HODAL NIGHTS! VIP LOUNGE', 'info');
    } else if (!inside && this.isPlayerInside) {
      this.isPlayerInside = false;
      audioManager?.exitClubAudioZone?.();
    }

    // Dance floor interaction
    const distToDanceFloor = Math.hypot(player.position.x - this.centerX, player.position.z - this.centerZ);
    if (distToDanceFloor < 7.0 && inside) {
      hud?.setInteractionPrompt(true, 'DANCE AT THE CLUB (E / TAP)');
    }
  }

  getColliders() {
    return this.colliders;
  }
}
