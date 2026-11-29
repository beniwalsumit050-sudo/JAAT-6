import * as THREE from 'three';

/**
 * Procedural Fur Texture Generator for Rickky - The White Beast
 * Generates high-density organic fur fibers and muscle tone on canvas.
 */
function createWhiteBeastFurTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base off-white / creamy fur background
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle warm muscle shadow undertones
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, 'rgba(226, 232, 240, 0.35)');
  grad.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
  grad.addColorStop(1, 'rgba(203, 213, 225, 0.4)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Dense directional fur strand strokes
  ctx.strokeStyle = 'rgba(241, 245, 249, 0.85)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 6 + Math.random() * 10;
    const angle = 0.3 + (Math.random() - 0.5) * 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  // Soft darker bristle fibers for texture depth
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.18)';
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 1800; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const len = 4 + Math.random() * 8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (Math.random() - 0.5) * 3);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
}

/**
 * RICKKY – THE WHITE BEAST (BOSS ENTITY)
 * 
 * Legendary apex predator white dog featuring:
 * - Imposing scale (1.9x normal canine), thick muscular chest, arched spine, heavy haunches
 * - Expressive head with opening jaws, fangs, tongue, alert ears, and piercing eyes
 * - Spiked leather collar with broken iron chain link
 * - 4-legged articulated gallop, pounce, and charge animations
 * - Full 3-phase boss state machine with Charge, Leap, Bite, and Chase attacks
 * - Hit detection and damage pipeline connected to Pistol, Assault Rifle, and Sniper Rifle
 * - Dynamic health bar and visual rage transition below 40% HP
 */
export class RickkyBoss {
  constructor(scene, spawnPosition = new THREE.Vector3(45, 0.15, 125)) {
    this.scene = scene;
    this.spawnPosition = spawnPosition.clone();
    this.position = spawnPosition.clone();
    this.rotationY = 0;
    this.targetRotationY = 0;

    // Boss Attributes & Health
    this.name = 'RICKKY – THE WHITE BEAST';
    this.maxHealth = 1200;
    this.health = 1200;
    this.isDead = false;
    this.isDefeated = false;
    this.isStunned = false; // Compatibility with combat system
    this.phase = 1; // 1: >70%, 2: 40-70%, 3: <40% (Enraged)

    // Arena boundary confinement
    this.arenaCenter = spawnPosition.clone();
    this.arenaRadius = 26.0;

    // Movement & Kinematics
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.speed = 0;
    this.baseSpeed = 8.2;
    this.chargeSpeed = 16.5;
    this.leapVelocityY = 0;
    this.isAirborne = false;
    this.groundY = 0.15;

    // Boss State Machine: 'IDLE' | 'ALERT' | 'CHASE' | 'CHARGE' | 'LEAP' | 'BITE' | 'RECOVERY' | 'DEFEATED'
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.attackCooldown = 2.2;
    this.recoveryDuration = 1.1;
    this.lastAttackType = null;

    // Attack details & damage values
    this.attackDamage = {
      charge: 25,
      leap: 30,
      bite: 20
    };
    this.chargeDirection = new THREE.Vector3();
    this.chargeDistanceTraveled = 0;
    this.maxChargeDistance = 24.0;
    this.leapTarget = new THREE.Vector3();

    // Hit reactions & visual FX
    this.hitFlashTimer = 0;
    this.roarTimer = 0;
    this.animTime = 0;
    this.attackHitRegistered = false;

    // Callbacks
    this.onHealthChanged = null;
    this.onPhaseChanged = null;
    this.onDefeated = null;

    // Visual Objects
    this.mesh = new THREE.Group();
    this.initMaterials();
    this.initModel();
    this.initDustFX();

    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  initMaterials() {
    this.furTexture = createWhiteBeastFurTexture();

    // White fur PBR material with soft sheen
    this.furMat = new THREE.MeshStandardMaterial({
      map: this.furTexture,
      color: 0xf8fafc,
      roughness: 0.78,
      metalness: 0.04
    });

    // Darker muzzle, snout, and paw pads
    this.snoutMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.85
    });

    this.noseMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.4
    });

    // Fangs & Teeth
    this.teethMat = new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      roughness: 0.3,
      metalness: 0.1
    });

    // Tongue & Inside Mouth
    this.tongueMat = new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      roughness: 0.6
    });

    // Normal piercing predatory eyes (amber-gold)
    this.eyeMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

    // Enraged fiery red eye glow
    this.enragedEyeMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });

    // Heavy leather studded boss collar
    this.collarMat = new THREE.MeshStandardMaterial({
      color: 0x1e1b4b,
      roughness: 0.5,
      metalness: 0.2
    });

    this.metalMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.25,
      metalness: 0.9
    });
  }

  initModel() {
    // Master dog body group (scaled 1.85x for massive beast proportions)
    this.bodyGroup = new THREE.Group();
    this.bodyGroup.scale.set(1.85, 1.85, 1.85);
    this.mesh.add(this.bodyGroup);

    // 1. Broad, Muscular Thorax / Deep Ribcage (Front Torso)
    const chestGeo = new THREE.BoxGeometry(0.72, 0.78, 1.05);
    this.chest = new THREE.Mesh(chestGeo, this.furMat);
    this.chest.position.set(0, 0.88, 0.25);
    this.chest.castShadow = true;
    this.chest.receiveShadow = true;
    this.bodyGroup.add(this.chest);

    // Muscular shoulder crest / withers
    const withersGeo = new THREE.BoxGeometry(0.68, 0.22, 0.55);
    const withers = new THREE.Mesh(withersGeo, this.furMat);
    withers.position.set(0, 0.46, 0.1);
    this.chest.add(withers);

    // 2. Tapered Abdomen & Powerful Rear Haunches (Back Torso)
    const bellyGeo = new THREE.BoxGeometry(0.60, 0.62, 0.85);
    this.belly = new THREE.Mesh(bellyGeo, this.furMat);
    this.belly.position.set(0, 0.02, -0.85);
    this.belly.castShadow = true;
    this.chest.add(this.belly);

    const pelvisGeo = new THREE.BoxGeometry(0.66, 0.68, 0.65);
    this.pelvis = new THREE.Mesh(pelvisGeo, this.furMat);
    this.pelvis.position.set(0, 0.04, -0.65);
    this.pelvis.castShadow = true;
    this.belly.add(this.pelvis);

    // 3. Thick Muscular Neck
    this.neck = new THREE.Group();
    this.neck.position.set(0, 0.28, 0.52);
    this.chest.add(this.neck);

    const neckGeo = new THREE.BoxGeometry(0.52, 0.54, 0.62);
    neckGeo.rotateX(0.42);
    const neckMesh = new THREE.Mesh(neckGeo, this.furMat);
    neckMesh.castShadow = true;
    this.neck.add(neckMesh);

    // Heavy leather collar with metal studs & broken chain link
    const collarGeo = new THREE.CylinderGeometry(0.32, 0.34, 0.16, 12);
    collarGeo.rotateX(Math.PI / 2 - 0.42);
    const collarMesh = new THREE.Mesh(collarGeo, this.collarMat);
    collarMesh.position.set(0, 0.12, 0.12);
    this.neck.add(collarMesh);

    // Spikes around collar
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI * 2) / 6;
      const spikeGeo = new THREE.ConeGeometry(0.04, 0.12, 6);
      spikeGeo.rotateX(Math.PI / 2);
      const spike = new THREE.Mesh(spikeGeo, this.metalMat);
      spike.position.set(Math.cos(angle) * 0.33, Math.sin(angle) * 0.33 + 0.12, 0.12);
      spike.rotation.z = angle;
      this.neck.add(spike);
    }

    // Broken hanging iron chain link on chest
    const chainLinkGeo = new THREE.TorusGeometry(0.065, 0.02, 6, 12);
    const chainLink = new THREE.Mesh(chainLinkGeo, this.metalMat);
    chainLink.position.set(0, -0.18, 0.28);
    chainLink.rotation.y = Math.PI / 4;
    this.neck.add(chainLink);

    // 4. Distinctive Head & Snout
    this.head = new THREE.Group();
    this.head.position.set(0, 0.34, 0.32);
    this.neck.add(this.head);

    // Cranium
    const headGeo = new THREE.BoxGeometry(0.48, 0.44, 0.48);
    const headMesh = new THREE.Mesh(headGeo, this.furMat);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Pronounced Brow Ridge
    const browGeo = new THREE.BoxGeometry(0.46, 0.14, 0.24);
    const brow = new THREE.Mesh(browGeo, this.furMat);
    brow.position.set(0, 0.18, 0.14);
    this.head.add(brow);

    // Upper Muzzle / Jaws
    const muzzleGeo = new THREE.BoxGeometry(0.34, 0.24, 0.52);
    const muzzle = new THREE.Mesh(muzzleGeo, this.snoutMat);
    muzzle.position.set(0, -0.04, 0.42);
    muzzle.castShadow = true;
    this.head.add(muzzle);

    // Black Nose Pad
    const noseGeo = new THREE.BoxGeometry(0.18, 0.12, 0.12);
    const nose = new THREE.Mesh(noseGeo, this.noseMat);
    nose.position.set(0, 0.06, 0.68);
    this.head.add(nose);

    // Articulated Lower Jaw (Opens on bark/bite)
    this.lowerJaw = new THREE.Group();
    this.lowerJaw.position.set(0, -0.16, 0.18);
    this.head.add(this.lowerJaw);

    const jawGeo = new THREE.BoxGeometry(0.30, 0.12, 0.48);
    const jawMesh = new THREE.Mesh(jawGeo, this.snoutMat);
    jawMesh.position.set(0, 0, 0.24);
    this.lowerJaw.add(jawMesh);

    // Sharp Canine Fangs
    [-0.10, 0.10].forEach((fx) => {
      // Upper fangs
      const fangUpper = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.11, 5), this.teethMat);
      fangUpper.rotation.x = Math.PI;
      fangUpper.position.set(fx, -0.15, 0.52);
      this.head.add(fangUpper);

      // Lower fangs
      const fangLower = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.10, 5), this.teethMat);
      fangLower.position.set(fx, 0.09, 0.44);
      this.lowerJaw.add(fangLower);
    });

    // Tongue
    const tongueGeo = new THREE.BoxGeometry(0.14, 0.04, 0.28);
    const tongue = new THREE.Mesh(tongueGeo, this.tongueMat);
    tongue.position.set(0, 0.05, 0.25);
    this.lowerJaw.add(tongue);

    // Expressive Piercing Eyes
    this.eyeMeshes = [];
    [-0.16, 0.16].forEach((ex) => {
      const eyeGeo = new THREE.SphereGeometry(0.052, 8, 8);
      const eye = new THREE.Mesh(eyeGeo, this.eyeMat);
      eye.position.set(ex, 0.12, 0.22);
      this.head.add(eye);
      this.eyeMeshes.push(eye);
    });

    // Eye glow light for Phase 3
    this.eyeLight = new THREE.PointLight(0xef4444, 0, 6);
    this.eyeLight.position.set(0, 0.12, 0.35);
    this.head.add(this.eyeLight);

    // Athletic Ears
    this.earLeft = this.createEar(-1);
    this.earLeft.position.set(-0.24, 0.22, -0.06);
    this.head.add(this.earLeft);

    this.earRight = this.createEar(1);
    this.earRight.position.set(0.24, 0.22, -0.06);
    this.head.add(this.earRight);

    // 5. Powerful Articulated Forelegs (Shoulder, Elbow, Wrist, Paw)
    this.frontLeftLeg = this.createFrontLeg(-0.36);
    this.frontRightLeg = this.createFrontLeg(0.36);
    this.chest.add(this.frontLeftLeg.root);
    this.chest.add(this.frontRightLeg.root);

    // 6. Powerful Articulated Hindlegs (Hip, Thigh, Hock, Paw)
    this.backLeftLeg = this.createBackLeg(-0.34);
    this.backRightLeg = this.createBackLeg(0.34);
    this.pelvis.add(this.backLeftLeg.root);
    this.pelvis.add(this.backRightLeg.root);

    // 7. Dynamic Tail
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.24, -0.32);
    this.pelvis.add(this.tail);

    const tailGeo = new THREE.CylinderGeometry(0.06, 0.09, 0.65, 8);
    tailGeo.rotateX(0.75);
    const tailMesh = new THREE.Mesh(tailGeo, this.furMat);
    tailMesh.position.set(0, 0.20, -0.25);
    this.tail.add(tailMesh);
  }

  createEar(side) {
    const earGroup = new THREE.Group();
    const earGeo = new THREE.ConeGeometry(0.12, 0.30, 4);
    earGeo.rotateZ(side * 0.45);
    earGeo.rotateX(-0.15);
    const earMesh = new THREE.Mesh(earGeo, this.furMat);
    earGroup.add(earMesh);
    return earGroup;
  }

  createFrontLeg(sideX) {
    const root = new THREE.Group();
    root.position.set(sideX, -0.25, 0.28);

    // Upper Shoulder / Bicep
    const upperGeo = new THREE.BoxGeometry(0.24, 0.48, 0.28);
    upperGeo.translate(0, -0.24, 0);
    const upper = new THREE.Mesh(upperGeo, this.furMat);
    upper.castShadow = true;
    root.add(upper);

    // Lower Foreleg / Shin
    const lowerGroup = new THREE.Group();
    lowerGroup.position.set(0, -0.44, 0);
    root.add(lowerGroup);

    const lowerGeo = new THREE.BoxGeometry(0.18, 0.46, 0.20);
    lowerGeo.translate(0, -0.23, 0);
    const lower = new THREE.Mesh(lowerGeo, this.furMat);
    lower.castShadow = true;
    lowerGroup.add(lower);

    // Big Paw with pads & claws
    const pawGeo = new THREE.BoxGeometry(0.24, 0.12, 0.32);
    const paw = new THREE.Mesh(pawGeo, this.snoutMat);
    paw.position.set(0, -0.48, 0.06);
    paw.castShadow = true;
    lowerGroup.add(paw);

    return { root, upper, lowerGroup, paw };
  }

  createBackLeg(sideX) {
    const root = new THREE.Group();
    root.position.set(sideX, -0.15, -0.15);

    // Muscular Rear Thigh
    const thighGeo = new THREE.BoxGeometry(0.28, 0.54, 0.36);
    thighGeo.translate(0, -0.27, 0);
    const thigh = new THREE.Mesh(thighGeo, this.furMat);
    thigh.castShadow = true;
    root.add(thigh);

    // Hock & Metatarsal
    const hockGroup = new THREE.Group();
    hockGroup.position.set(0, -0.50, 0);
    root.add(hockGroup);

    const hockGeo = new THREE.BoxGeometry(0.20, 0.48, 0.22);
    hockGeo.translate(0, -0.24, 0);
    const hock = new THREE.Mesh(hockGeo, this.furMat);
    hock.castShadow = true;
    hockGroup.add(hock);

    // Rear Paw
    const pawGeo = new THREE.BoxGeometry(0.24, 0.12, 0.30);
    const paw = new THREE.Mesh(pawGeo, this.snoutMat);
    paw.position.set(0, -0.50, 0.04);
    paw.castShadow = true;
    hockGroup.add(paw);

    return { root, thigh, hockGroup, paw };
  }

  initDustFX() {
    this.dustGroup = new THREE.Group();
    this.scene.add(this.dustGroup);
    this.activeDust = [];
  }

  spawnDustRing(centerPos, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = (i * Math.PI * 2) / count + (Math.random() - 0.5) * 0.3;
      const speed = 4.5 + Math.random() * 3.5;
      const dustGeo = new THREE.CircleGeometry(0.35 + Math.random() * 0.4, 6);
      dustGeo.rotateX(-Math.PI / 2);
      const dustMat = new THREE.MeshBasicMaterial({
        color: 0xd6c49e,
        transparent: true,
        opacity: 0.5
      });
      const dust = new THREE.Mesh(dustGeo, dustMat);
      dust.position.set(centerPos.x, this.groundY + 0.08, centerPos.z);
      this.dustGroup.add(dust);

      this.activeDust.push({
        mesh: dust,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 0.3, Math.sin(angle) * speed),
        life: 0.5,
        maxLife: 0.5
      });
    }
  }

  updateDust(delta) {
    for (let i = this.activeDust.length - 1; i >= 0; i--) {
      const d = this.activeDust[i];
      d.life -= delta;
      d.mesh.position.addScaledVector(d.vel, delta);
      d.mesh.scale.multiplyScalar(1.0 + delta * 2.2);
      d.mesh.material.opacity = (d.life / d.maxLife) * 0.5;

      if (d.life <= 0) {
        this.dustGroup.remove(d.mesh);
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
        this.activeDust.splice(i, 1);
      }
    }
  }

  /**
   * Primary Boss Damage Hook (Connected to weapons system)
   */
  takeDamage(damage, hitPoint = null, weaponId = 'assault_rifle') {
    if (this.isDead || this.isDefeated) return 0;

    // Apply damage
    this.health = Math.max(0, this.health - damage);

    // Hit flash reaction (soft red/gold glow)
    this.hitFlashTimer = 0.18;
    if (this.furMat) {
      this.furMat.emissive.setHex(0xef4444);
      this.furMat.emissiveIntensity = 0.85;
    }

    // Flinch recoil
    if (this.head) {
      this.head.rotation.x = -0.22;
      this.neck.rotation.x = -0.15;
    }

    // Check phase transition
    this.updatePhase();

    // Notify listeners
    this.onHealthChanged?.(this.health, this.maxHealth, this.phase);

    // Defeat check
    if (this.health <= 0) {
      this.incapacitate();
    } else if (this.state === 'IDLE') {
      // Immediate alert & aggro when attacked from afar
      this.state = 'ALERT';
      this.stateTimer = 0.6;
    }

    return damage;
  }

  updatePhase() {
    const healthPct = (this.health / this.maxHealth) * 100;
    const oldPhase = this.phase;

    if (healthPct <= 40) {
      this.phase = 3; // ENRAGED
    } else if (healthPct <= 70) {
      this.phase = 2; // AGGRESSIVE
    } else {
      this.phase = 1; // NORMAL
    }

    if (this.phase !== oldPhase) {
      this.onPhaseTransition(this.phase);
      this.onPhaseChanged?.(this.phase);
    }
  }

  onPhaseTransition(newPhase) {
    if (newPhase === 3) {
      // Transition to ENRAGED MODE: Eyes flare crimson red!
      this.eyeMeshes.forEach((eye) => (eye.material = this.enragedEyeMat));
      if (this.eyeLight) {
        this.eyeLight.intensity = 3.5;
      }
      this.attackCooldown = 1.1; // Fast attacks
      this.recoveryDuration = 0.45; // Minimal pause
      this.roar(1.2);
    } else if (newPhase === 2) {
      this.attackCooldown = 1.7;
      this.recoveryDuration = 0.85;
      this.roar(0.8);
    }
  }

  roar(duration = 1.0) {
    this.roarTimer = duration;
    if (this.lowerJaw) {
      this.lowerJaw.rotation.x = 0.55; // Wide open jaws
    }
    if (this.head) {
      this.head.rotation.x = 0.45; // Head raised high in mighty howl
    }
  }

  incapacitate() {
    this.isDead = true;
    this.isDefeated = true;
    this.isStunned = true;
    this.health = 0;
    this.state = 'DEFEATED';
    this.velocity.set(0, 0, 0);

    // Non-graphic defeat: collapses softly onto side, panting gently
    this.mesh.rotation.z = Math.PI / 2.3;
    this.mesh.position.y = this.groundY + 0.25;

    if (this.furMat) {
      this.furMat.emissive.setHex(0x000000);
      this.furMat.emissiveIntensity = 0;
    }
    if (this.eyeLight) {
      this.eyeLight.intensity = 0;
    }

    this.onDefeated?.();
  }

  reset() {
    this.health = this.maxHealth;
    this.isDead = false;
    this.isDefeated = false;
    this.isStunned = false;
    this.phase = 1;
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.velocity.set(0, 0, 0);

    this.position.copy(this.spawnPosition);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, 0, 0);

    this.eyeMeshes.forEach((eye) => (eye.material = this.eyeMat));
    if (this.eyeLight) this.eyeLight.intensity = 0;
    if (this.furMat) {
      this.furMat.emissive.setHex(0x000000);
      this.furMat.emissiveIntensity = 0;
    }

    this.attackCooldown = 2.2;
    this.recoveryDuration = 1.1;
  }

  /**
   * Main Boss AI & Behavior Update Loop
   */
  update(delta, player, audioManager = null) {
    this.updateDust(delta);

    // Hit flash fade
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0 && this.furMat) {
        this.furMat.emissive.setHex(0x000000);
        this.furMat.emissiveIntensity = 0;
      }
    }

    if (this.isDead || this.isDefeated) {
      return;
    }

    const playerPos = player.position;
    const distToPlayer = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);

    // Roar animation override
    if (this.roarTimer > 0) {
      this.roarTimer -= delta;
      if (this.roarTimer <= 0) {
        if (this.lowerJaw) this.lowerJaw.rotation.x = 0;
        if (this.head) this.head.rotation.x = 0;
      }
    }

    // State Machine Processing
    this.stateTimer += delta;

    switch (this.state) {
      case 'IDLE':
        this.updateIdleState(delta, distToPlayer);
        break;

      case 'ALERT':
        this.updateAlertState(delta, playerPos, distToPlayer);
        break;

      case 'CHASE':
        this.updateChaseState(delta, player, distToPlayer, audioManager);
        break;

      case 'CHARGE':
        this.updateChargeState(delta, player, audioManager);
        break;

      case 'LEAP':
        this.updateLeapState(delta, player, audioManager);
        break;

      case 'BITE':
        this.updateBiteState(delta, player, audioManager);
        break;

      case 'RECOVERY':
        this.updateRecoveryState(delta, distToPlayer);
        break;
    }

    // Confine to Arena boundaries
    this.enforceArenaBounds();

    // Sync 3D transforms
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotationY;

    // Limb procedural gait animation
    this.animateLimbs(delta);
  }

  updateIdleState(delta, distToPlayer) {
    this.speed = 0;
    // Gentle breathing
    this.chest.position.y = 0.88 + Math.sin(this.stateTimer * 2.5) * 0.03;
    this.tail.rotation.y = Math.sin(this.stateTimer * 2.0) * 0.25;

    // Detect player intrusion (< 30m)
    if (distToPlayer < 30.0) {
      this.state = 'ALERT';
      this.stateTimer = 0;
    }
  }

  updateAlertState(delta, playerPos, distToPlayer) {
    this.speed = 0;
    // Turn smoothly towards player
    const toPlayerAngle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
    this.smoothRotateTowards(toPlayerAngle, delta * 6.0);

    // Aggressive posture: head raised, ears forward, tail rigid
    if (this.head) this.head.rotation.x = 0.18;
    this.tail.rotation.x = 0.45;

    if (this.stateTimer >= 0.85) {
      this.roar(0.6);
      this.state = 'CHASE';
      this.stateTimer = 0;
    }
  }

  updateChaseState(delta, player, distToPlayer, audioManager) {
    const playerPos = player.position;
    const speedMultiplier = this.phase === 3 ? 1.35 : (this.phase === 2 ? 1.15 : 1.0);
    const chaseSpeed = this.baseSpeed * speedMultiplier;

    // Turn towards player
    const toPlayerAngle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
    this.smoothRotateTowards(toPlayerAngle, delta * 8.0);

    // Advance forward
    this.speed = chaseSpeed;
    this.position.x += Math.sin(this.rotationY) * this.speed * delta;
    this.position.z += Math.cos(this.rotationY) * this.speed * delta;

    // Attack Decision Logic
    if (this.stateTimer >= (this.phase === 3 ? 1.2 : 2.0)) {
      if (distToPlayer <= 4.2) {
        // Close range: execute savage Bite attack
        this.initiateBiteAttack();
      } else if (distToPlayer > 12.0 && distToPlayer < 24.0 && Math.random() < (this.phase === 3 ? 0.75 : 0.55)) {
        // Medium-far range: execute sudden Leap pounce
        this.initiateLeapAttack(playerPos);
      } else if (distToPlayer >= 8.0 && distToPlayer <= 26.0) {
        // Straight line sprint: execute Charge attack
        this.initiateChargeAttack(playerPos);
      }
    }
  }

  initiateChargeAttack(playerPos) {
    this.state = 'CHARGE';
    this.stateTimer = 0;
    this.attackHitRegistered = false;

    // Lock charge vector towards current player position
    this.chargeDirection.set(
      playerPos.x - this.position.x,
      0,
      playerPos.z - this.position.z
    ).normalize();

    this.chargeDistanceTraveled = 0;
    this.rotationY = Math.atan2(this.chargeDirection.x, this.chargeDirection.z);

    // Wind-up posture: lowered head, ears pinned back
    if (this.head) this.head.rotation.x = -0.25;
    if (this.earLeft) this.earLeft.rotation.x = -0.4;
    if (this.earRight) this.earRight.rotation.x = -0.4;
  }

  updateChargeState(delta, player, audioManager) {
    // 0.4s windup pawing ground
    if (this.stateTimer < 0.42) {
      this.speed = 0;
      this.spawnDustRing(this.position, 2);
      return;
    }

    // High-speed rush
    const chargeSpeed = (this.phase === 3 ? 19.5 : 16.5);
    this.speed = chargeSpeed;

    const stepDist = chargeSpeed * delta;
    this.position.x += this.chargeDirection.x * stepDist;
    this.position.z += this.chargeDirection.z * stepDist;
    this.chargeDistanceTraveled += stepDist;

    // Spawn dust motes behind paws
    if (Math.random() < 0.4) {
      this.spawnDustRing(this.position, 3);
    }

    // Hit test against player
    const distToPlayer = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
    if (!this.attackHitRegistered && distToPlayer <= 2.8) {
      this.attackHitRegistered = true;
      player.takeDamage?.(this.attackDamage.charge);
      audioManager?.playHitImpact();
    }

    // End charge upon reaching max distance or hitting boundary
    if (this.chargeDistanceTraveled >= this.maxChargeDistance || this.isNearArenaBorder()) {
      this.state = 'RECOVERY';
      this.stateTimer = 0;
      this.lastAttackType = 'CHARGE';
    }
  }

  initiateLeapAttack(playerPos) {
    this.state = 'LEAP';
    this.stateTimer = 0;
    this.attackHitRegistered = false;
    this.leapTarget.copy(playerPos);

    // Look at leap target
    this.rotationY = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
    this.leapVelocityY = 9.5;
    this.isAirborne = true;
  }

  updateLeapState(delta, player, audioManager) {
    // 0.35s crouch windup
    if (this.stateTimer < 0.35) {
      this.speed = 0;
      this.position.y = this.groundY - 0.08;
      return;
    }

    // Airborne trajectory
    this.position.y += this.leapVelocityY * delta;
    this.leapVelocityY -= 22.0 * delta; // Gravity

    // Advance horizontally toward leap target
    const toTarget = new THREE.Vector3().subVectors(this.leapTarget, this.position);
    toTarget.y = 0;
    const horizDist = toTarget.length();

    if (horizDist > 0.5) {
      toTarget.normalize();
      const step = Math.min(horizDist, 14.0 * delta);
      this.position.x += toTarget.x * step;
      this.position.z += toTarget.z * step;
    }

    // Landing touchdown
    if (this.position.y <= this.groundY) {
      this.position.y = this.groundY;
      this.isAirborne = false;
      this.spawnDustRing(this.position, 16);

      // Area of effect damage on landing
      const distToPlayer = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
      if (!this.attackHitRegistered && distToPlayer <= 3.8) {
        this.attackHitRegistered = true;
        const dmg = distToPlayer <= 2.2 ? this.attackDamage.leap : Math.round(this.attackDamage.leap * 0.6);
        player.takeDamage?.(dmg);
        audioManager?.playHitImpact();
      }

      this.state = 'RECOVERY';
      this.stateTimer = 0;
      this.lastAttackType = 'LEAP';
    }
  }

  initiateBiteAttack() {
    this.state = 'BITE';
    this.stateTimer = 0;
    this.attackHitRegistered = false;
  }

  updateBiteState(delta, player, audioManager) {
    this.speed = 0;

    // Turn toward player
    const toPlayerAngle = Math.atan2(player.position.x - this.position.x, player.position.z - this.position.z);
    this.smoothRotateTowards(toPlayerAngle, delta * 12.0);

    // Savage snapping animation
    const biteCycle = Math.sin(this.stateTimer * 16.0);
    if (this.lowerJaw) {
      this.lowerJaw.rotation.x = Math.max(0, biteCycle * 0.45);
    }
    if (this.head) {
      this.head.position.z = 0.32 + Math.max(0, biteCycle * 0.22);
    }

    // Apply bite damage halfway through animation
    const distToPlayer = Math.hypot(player.position.x - this.position.x, player.position.z - this.position.z);
    if (!this.attackHitRegistered && this.stateTimer >= 0.22 && distToPlayer <= 3.5) {
      this.attackHitRegistered = true;
      player.takeDamage?.(this.attackDamage.bite);
      audioManager?.playHitImpact();
    }

    if (this.stateTimer >= 0.75) {
      if (this.lowerJaw) this.lowerJaw.rotation.x = 0;
      if (this.head) this.head.position.z = 0.32;
      this.state = 'RECOVERY';
      this.stateTimer = 0;
      this.lastAttackType = 'BITE';
    }
  }

  updateRecoveryState(delta, distToPlayer) {
    this.speed = 0;
    // Heavy panting posture (allows player counter-attack window)
    const pantCycle = Math.sin(this.stateTimer * 8.0);
    this.chest.position.y = 0.88 + pantCycle * 0.05;
    if (this.lowerJaw) this.lowerJaw.rotation.x = 0.20 + pantCycle * 0.08;

    if (this.stateTimer >= this.recoveryDuration) {
      if (this.lowerJaw) this.lowerJaw.rotation.x = 0;
      this.state = distToPlayer < 35.0 ? 'CHASE' : 'IDLE';
      this.stateTimer = 0;
    }
  }

  animateLimbs(delta) {
    if (this.isDead || this.isDefeated) return;

    if (this.speed > 0.5) {
      // Four-legged dynamic galloping gait
      const runFreq = this.speed > 12.0 ? 16.0 : 11.5;
      this.animTime += delta * runFreq;

      const legCycle = Math.sin(this.animTime);
      const legCycleOffset = Math.sin(this.animTime + Math.PI / 2);

      // Front legs
      this.frontLeftLeg.root.rotation.x = legCycle * 0.65;
      this.frontLeftLeg.lowerGroup.rotation.x = Math.max(0, -legCycle * 0.7);

      this.frontRightLeg.root.rotation.x = -legCycle * 0.65;
      this.frontRightLeg.lowerGroup.rotation.x = Math.max(0, legCycle * 0.7);

      // Rear legs (opposite phase galloping propulsion)
      this.backLeftLeg.root.rotation.x = -legCycleOffset * 0.75;
      this.backLeftLeg.hockGroup.rotation.x = Math.max(0, legCycleOffset * 0.85);

      this.backRightLeg.root.rotation.x = legCycleOffset * 0.75;
      this.backRightLeg.hockGroup.rotation.x = Math.max(0, -legCycleOffset * 0.85);

      // Spine & tail flex
      this.pelvis.position.y = 0.04 + Math.abs(Math.sin(this.animTime)) * 0.06;
      this.tail.rotation.y = Math.sin(this.animTime * 1.5) * 0.35;
    } else {
      // Return to resting neutral standing stance
      this.frontLeftLeg.root.rotation.x = THREE.MathUtils.lerp(this.frontLeftLeg.root.rotation.x, 0, delta * 8.0);
      this.frontRightLeg.root.rotation.x = THREE.MathUtils.lerp(this.frontRightLeg.root.rotation.x, 0, delta * 8.0);
      this.frontLeftLeg.lowerGroup.rotation.x = THREE.MathUtils.lerp(this.frontLeftLeg.lowerGroup.rotation.x, 0, delta * 8.0);
      this.frontRightLeg.lowerGroup.rotation.x = THREE.MathUtils.lerp(this.frontRightLeg.lowerGroup.rotation.x, 0, delta * 8.0);

      this.backLeftLeg.root.rotation.x = THREE.MathUtils.lerp(this.backLeftLeg.root.rotation.x, 0, delta * 8.0);
      this.backRightLeg.root.rotation.x = THREE.MathUtils.lerp(this.backRightLeg.root.rotation.x, 0, delta * 8.0);
      this.backLeftLeg.hockGroup.rotation.x = THREE.MathUtils.lerp(this.backLeftLeg.hockGroup.rotation.x, 0, delta * 8.0);
      this.backRightLeg.hockGroup.rotation.x = THREE.MathUtils.lerp(this.backRightLeg.hockGroup.rotation.x, 0, delta * 8.0);
    }
  }

  smoothRotateTowards(targetAngle, turnRate) {
    let diff = targetAngle - this.rotationY;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.rotationY += diff * Math.min(1.0, turnRate);
  }

  enforceArenaBounds() {
    const distFromCenter = Math.hypot(
      this.position.x - this.arenaCenter.x,
      this.position.z - this.arenaCenter.z
    );

    if (distFromCenter > this.arenaRadius) {
      const angle = Math.atan2(
        this.position.x - this.arenaCenter.x,
        this.position.z - this.arenaCenter.z
      );
      this.position.x = this.arenaCenter.x + Math.sin(angle) * this.arenaRadius;
      this.position.z = this.arenaCenter.z + Math.cos(angle) * this.arenaRadius;
    }
  }

  isNearArenaBorder() {
    const dist = Math.hypot(this.position.x - this.arenaCenter.x, this.position.z - this.arenaCenter.z);
    return dist >= this.arenaRadius - 2.5;
  }
}
