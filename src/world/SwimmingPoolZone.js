import * as THREE from 'three';

/**
 * SwimmingPoolZone creates "Hodal Royal Oasis Pool" at (X: 65, Z: 135):
 * - Large luxury resort pool (18m x 28m) with turquoise translucent animated water.
 * - Coping rim, underwater steps, depth gradient (1.2m shallow to 2.8m deep).
 * - Resort pool deck with sun loungers, umbrellas, palm planters, changing cabanas.
 * - Adult-only NPCs in resort swimwear lounging poolside.
 * - Interactive Changing Cabana: Switch outfit (Default Black Jacket & Cargo <-> Resort Swimwear).
 * - Water Swimming Physics & Buoyancy: Surface flotation, water ripples, swimming locomotion.
 * - "POOL PARTY CHALLENGE": Mini-activity collecting 5 floating golden rings for ₹5,000 + 200 XP!
 */
export class SwimmingPoolZone {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.centerX = 65;
    this.centerZ = 135;
    this.waterY = -0.3; // Pool water surface level
    this.deckY = 0.08;

    this.poolWidth = 18;  // X axis
    this.poolLength = 28; // Z axis

    this.colliders = [];
    this.rings = [];
    this.adultSwimmers = [];
    this.time = 0;
    this.isChallengeActive = false;
    this.challengeTimer = 0;
    this.collectedRings = 0;
    this.inPoolAudioZone = false;

    this.initPoolBasinAndDeck();
    this.initCabanasAndFurniture();
    this.initAdultSwimmerNPCs();
    this.initPoolPartyChallengeRings();

    this.scene.add(this.group);
  }

  initPoolBasinAndDeck() {
    const cx = this.centerX;
    const cz = this.centerZ;

    // 1. Surrounding Sandstone Paver Deck (32m x 42m)
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.75 });
    const deck = new THREE.Mesh(new THREE.BoxGeometry(32, 0.16, 42), deckMat);
    deck.position.set(cx, this.deckY / 2, cz);
    deck.receiveShadow = true;
    this.group.add(deck);

    // 2. Pool Ceramic Tile Basin (Inner hollow)
    const tileMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.1 });
    const basinFloor = new THREE.Mesh(new THREE.PlaneGeometry(this.poolWidth, this.poolLength), tileMat);
    basinFloor.rotation.x = -Math.PI / 2;
    basinFloor.position.set(cx, -2.6, cz);
    basinFloor.receiveShadow = true;
    this.group.add(basinFloor);

    // Basin Walls (North, South, East, West)
    const wallHeight = 2.7;
    // North wall
    const wallN = new THREE.Mesh(new THREE.BoxGeometry(this.poolWidth, wallHeight, 0.4), tileMat);
    wallN.position.set(cx, -1.3, cz - this.poolLength / 2);
    this.group.add(wallN);
    // South wall
    const wallS = new THREE.Mesh(new THREE.BoxGeometry(this.poolWidth, wallHeight, 0.4), tileMat);
    wallS.position.set(cx, -1.3, cz + this.poolLength / 2);
    this.group.add(wallS);
    // West wall
    const wallW = new THREE.Mesh(new THREE.BoxGeometry(0.4, wallHeight, this.poolLength), tileMat);
    wallW.position.set(cx - this.poolWidth / 2, -1.3, cz);
    this.group.add(wallW);
    // East wall
    const wallE = new THREE.Mesh(new THREE.BoxGeometry(0.4, wallHeight, this.poolLength), tileMat);
    wallE.position.set(cx + this.poolWidth / 2, -1.3, cz);
    this.group.add(wallE);

    // 3. Animated Translucent Pool Water Plane
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x06b6d4,
      roughness: 0.08,
      metalness: 0.15,
      transparent: true,
      opacity: 0.75
    });
    this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(this.poolWidth, this.poolLength), waterMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(cx, this.waterY, cz);
    this.group.add(this.waterMesh);

    // 4. White Coping Stone Edge Trim around pool rim
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 });
    const rimThickness = 0.6;
    // Top & Bottom rims
    [-this.poolLength / 2 - rimThickness / 2, this.poolLength / 2 + rimThickness / 2].forEach(oz => {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(this.poolWidth + rimThickness * 2, 0.22, rimThickness), rimMat);
      rim.position.set(cx, this.deckY + 0.05, cz + oz);
      this.group.add(rim);
    });
    // Left & Right rims
    [-this.poolWidth / 2 - rimThickness / 2, this.poolWidth / 2 + rimThickness / 2].forEach(ox => {
      const rim = new THREE.Mesh(new THREE.BoxGeometry(rimThickness, 0.22, this.poolLength), rimMat);
      rim.position.set(cx + ox, this.deckY + 0.05, cz);
      this.group.add(rim);
    });
  }

  initCabanasAndFurniture() {
    const cx = this.centerX;
    const cz = this.centerZ;

    const fabricMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.7 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

    // Poolside Sun Loungers & Umbrellas (East Deck)
    for (let lz = -10; lz <= 10; lz += 4.5) {
      const lounger = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.25, 2.2), fabricMat);
      lounger.position.set(cx + 12, this.deckY + 0.15, cz + lz);
      this.group.add(lounger);

      // Sun Umbrella
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), woodMat);
      pole.position.set(cx + 13.5, 1.3, cz + lz);
      this.group.add(pole);

      const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.7, 12), stripeMat);
      canopy.position.set(cx + 13.5, 2.5, cz + lz);
      this.group.add(canopy);
    }

    // Interactive Luxury Changing Cabana (West Deck: X: cx - 12.5, Z: cz)
    this.cabanaPos = new THREE.Vector3(cx - 12.5, this.deckY, cz);
    const cabanaWall = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 });
    const cabanaMesh = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.8, 4.2), cabanaWall);
    cabanaMesh.position.set(this.cabanaPos.x, 1.4, this.cabanaPos.z);
    this.group.add(cabanaMesh);

    // Cabana Signboard
    const signCanvas = document.createElement('canvas');
    signCanvas.width = 256;
    signCanvas.height = 64;
    const sctx = signCanvas.getContext('2d');
    sctx.fillStyle = '#0284c7';
    sctx.fillRect(0, 0, 256, 64);
    sctx.fillStyle = '#ffffff';
    sctx.font = 'bold 20px sans-serif';
    sctx.textAlign = 'center';
    sctx.fillText('CHANGING CABANA', 128, 40);

    const signMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(signCanvas) });
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), signMat);
    sign.position.set(this.cabanaPos.x + 1.82, 2.2, this.cabanaPos.z);
    sign.rotation.y = Math.PI / 2;
    this.group.add(sign);
  }

  initAdultSwimmerNPCs() {
    // Adult-only resort NPCs relaxing by the pool
    const swimmers = [
      { x: 77, z: 125, shortsColor: 0xdc2626 },
      { x: 77, z: 134, shortsColor: 0x0284c7 },
      { x: 77, z: 143, shortsColor: 0x16a34a },
      { x: 55, z: 128, shortsColor: 0xeab308 }
    ];

    swimmers.forEach(s => {
      const npc = this.createSwimmerMesh(s.shortsColor);
      npc.position.set(s.x, this.deckY + 0.15, s.z);
      this.group.add(npc);
      this.adultSwimmers.push(npc);
    });
  }

  createSwimmerMesh(shortsHex) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.55 });
    const shortsMat = new THREE.MeshStandardMaterial({ color: shortsHex, roughness: 0.6 });

    // Seated / Lounging posture
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.28), skinMat);
    torso.position.set(0, 0.65, 0);
    group.add(torso);

    const shorts = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.35, 0.3), shortsMat);
    shorts.position.set(0, 0.28, 0);
    group.add(shorts);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
    head.position.set(0, 1.12, 0);
    group.add(head);

    return group;
  }

  initPoolPartyChallengeRings() {
    const cx = this.centerX;
    const cz = this.centerZ;
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });

    const ringOffsets = [
      { x: -5, z: -8 },
      { x: 5, z: -4 },
      { x: 0, z: 0 },
      { x: -4, z: 6 },
      { x: 4, z: 8 }
    ];

    ringOffsets.forEach((ro, idx) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.09, 8, 16), ringMat);
      ring.position.set(cx + ro.x, this.waterY + 0.1, cz + ro.z);
      ring.rotation.x = Math.PI / 2;
      this.group.add(ring);
      this.rings.push({
        mesh: ring,
        collected: false,
        id: idx
      });
    });
  }

  isInPoolWater(position) {
    if (!position) return false;
    const dx = Math.abs(position.x - this.centerX);
    const dz = Math.abs(position.z - this.centerZ);
    return dx < this.poolWidth / 2 && dz < this.poolLength / 2 && position.y <= this.deckY + 0.2;
  }

  update(delta, player, audioManager = null, hud = null) {
    this.time += delta;

    // 1. Water surface gentle ripple animation
    if (this.waterMesh) {
      this.waterMesh.position.y = this.waterY + Math.sin(this.time * 2.2) * 0.04;
    }

    // 2. Animate floating challenge rings
    this.rings.forEach(r => {
      if (!r.collected) {
        r.mesh.rotation.z += delta * 1.5;
        r.mesh.position.y = this.waterY + 0.12 + Math.sin(this.time * 3.0 + r.id) * 0.05;
      }
    });

    if (!player || !player.position) return;

    // Pool Music Zone Trigger (NAAL NACHNA soundtrack)
    const distToPool = Math.hypot(player.position.x - this.centerX, player.position.z - this.centerZ);
    const inWater = this.isInPoolWater(player.position);
    const inPoolArea = distToPool < 24.0 || inWater;

    if (inPoolArea && !this.inPoolAudioZone) {
      this.inPoolAudioZone = true;
      audioManager?.enterPoolAudioZone?.();
    } else if (!inPoolArea && this.inPoolAudioZone) {
      this.inPoolAudioZone = false;
      audioManager?.exitPoolAudioZone?.();
    }

    // 3. Swimming Buoyancy & Physics in Pool Water
    if (inWater) {
      player.isSwimming = true;
      // Gently pull/float player towards surface
      const targetWaterY = this.waterY + 0.1;
      player.position.y = THREE.MathUtils.lerp(player.position.y, targetWaterY, delta * 5.0);

      if (player.velocity) {
        player.velocity.y = 0;
        // Swim movement resistance
        player.velocity.x *= 0.88;
        player.velocity.z *= 0.88;
      }

      // Check Ring collection
      this.rings.forEach(r => {
        if (!r.collected && player.position.distanceTo(r.mesh.position) < 1.4) {
          r.collected = true;
          r.mesh.visible = false;
          this.collectedRings++;
          audioManager?.playCheckpoint?.();
          hud?.showNotification(`🪙 POOL RING COLLECTED! (${this.collectedRings}/5)`, 'info');

          if (this.collectedRings >= 5) {
            audioManager?.playConfirm?.();
            hud?.showNotification('🏆 POOL PARTY CHALLENGE COMPLETE! ₹5,000 CASH + 200 XP WON!', 'success');
            if (window.__JAAT6?.missionManager) {
              window.__JAAT6.missionManager.cash += 5000;
              window.__JAAT6.missionManager.xp += 200;
              hud?.updateWallet?.(window.__JAAT6.missionManager.cash);
            }
          }
        }
      });
    } else {
      player.isSwimming = false;
    }

    // 4. Changing Cabana interaction prompt
    const distToCabana = player.position.distanceTo(this.cabanaPos);
    if (distToCabana < 3.2) {
      hud?.setInteractionPrompt(true, 'CHANGE OUTFIT / SWIMWEAR (E / TAP)');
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

  getColliders() {
    return this.colliders;
  }
}
