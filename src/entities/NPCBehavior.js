import * as THREE from 'three';

/**
 * Procedural Turban / Safa Canvas Texture
 */
function createSafaTexture(baseColorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColorHex;
  ctx.fillRect(0, 0, 64, 64);

  // Woven cloth fold striations
  ctx.fillStyle = 'rgba(0, 0, 0, 0.12)';
  for (let y = 0; y < 64; y += 8) {
    ctx.fillRect(0, y, 64, 3);
  }

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

/**
 * NPCBehavior represents an ambient non-playable character in Hodal.
 * Features:
 * - 7 Authentic Indian/Haryanvi character archetypes.
 * - Reactive AI: IDLE, WANDER, LOOK_AT_PLAYER, FLEE_VEHICLE, COMBAT_PANIC.
 * - Procedural skeletal animations (idle sway, walk cycle, panic dash, hands up).
 * - Interactive dialogue and voice lines.
 */
export class NPCBehavior {
  constructor(scene, config) {
    this.scene = scene;
    this.name = config.name || 'Villager';
    this.category = config.category || 'VILLAGER'; // 'PEDESTRIAN' | 'VILLAGER' | 'SHOPKEEPER' | 'DHABA_CUSTOMER' | 'FARMER' | 'ROADSIDE_WORKER' | 'SECURITY_GUARD'
    this.position = config.position ? config.position.clone() : new THREE.Vector3();
    this.homePosition = this.position.clone();
    this.heading = config.heading || (Math.random() * Math.PI * 2);

    // AI States: 'IDLE' | 'WANDER' | 'TALKING' | 'FLEE_VEHICLE' | 'PANIC'
    this.state = config.initialState || 'IDLE';
    this.stateTimer = 0;
    this.wanderRadius = config.wanderRadius || 12.0;
    this.targetPos = this.position.clone();

    this.walkSpeed = 1.85;
    this.panicSpeed = 5.2;
    this.animTime = Math.random() * 20;

    // Dialogue quotes
    this.dialogue = config.dialogue || this.getDefaultDialogue();

    this.mesh = new THREE.Group();
    this.initModel();
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);

    this.isDead = false;
  }

  getDefaultDialogue() {
    switch (this.category) {
      case 'VILLAGER':
        return 'Ram Ram bhai! Hodal me aapka swagat hai!';
      case 'SHOPKEEPER':
        return 'Aao bhai ji! Hodal Misthan Bhandar ka tazza ghevar chakho!';
      case 'DHABA_CUSTOMER':
        return 'Bhai Jaat Dhaba ki kadak chai aur tandoori parantha lajawab hai!';
      case 'FARMER':
        return 'Kisan bhai ki jai! Sarson aur gehun ki fasal zabardast hui hai iss baar!';
      case 'ROADSIDE_WORKER':
        return 'Bhai sambhal ke chala gaadi, NH-19 pe traffic tez chalta hai!';
      case 'SECURITY_GUARD':
        return 'Jai Hind bhai! Yahan sab theek thaak hai, aap aage ja sakte ho.';
      case 'PEDESTRIAN':
      default:
        return 'Bhai aapki Royal Bullet ki aawaaz poore bazaar me goonjti hai!';
    }
  }

  initModel() {
    // Shared skin & hair
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xba7a3c, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });

    let topMat, bottomMat, accessoryMat;

    switch (this.category) {
      case 'VILLAGER':
        topMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }); // Crisp white kurta
        bottomMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.85 }); // Dhoti/pyjama
        accessoryMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 }); // Orange Haryanvi Pagri/Safa
        break;
      case 'SHOPKEEPER':
        topMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.65 }); // Sky blue shirt
        bottomMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }); // Dark trousers
        accessoryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.8 }); // Yellow merchant gamcha
        break;
      case 'DHABA_CUSTOMER':
        topMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.7 }); // Mustard Kurta
        bottomMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
        accessoryMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.75 }); // Red scarf
        break;
      case 'FARMER':
        topMat = new THREE.MeshStandardMaterial({ color: 0xe5e5e5, roughness: 0.9 }); // Simple white/beige banyan/kurta
        bottomMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 }); // Folded dhoti
        accessoryMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.75 }); // Green kisan safa
        break;
      case 'ROADSIDE_WORKER':
        topMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }); // High-vis neon orange safety vest
        bottomMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.8 }); // Sturdy denim pants
        accessoryMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }); // Yellow safety hardhat
        break;
      case 'SECURITY_GUARD':
        topMat = new THREE.MeshStandardMaterial({ color: 0x4d5f38, roughness: 0.7 }); // Khaki security uniform
        bottomMat = new THREE.MeshStandardMaterial({ color: 0x2e3b21, roughness: 0.8 });
        accessoryMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.6 }); // Brown beret
        break;
      case 'PEDESTRIAN':
      default:
        topMat = new THREE.MeshStandardMaterial({ color: 0x9333ea, roughness: 0.6 }); // Casual purple polo/shirt
        bottomMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.75 }); // Jeans
        accessoryMat = null;
        break;
    }

    // 1. Pelvis / Hip Root
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, 0.92, 0);
    this.mesh.add(this.pelvis);

    // 2. Torso
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.05, 0);
    this.pelvis.add(this.torso);

    const chestMesh = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.30), topMat);
    chestMesh.position.set(0, 0.31, 0);
    chestMesh.castShadow = true;
    this.torso.add(chestMesh);

    // 3. Head & Face
    this.head = new THREE.Group();
    this.head.position.set(0, 0.64, 0);
    this.torso.add(this.head);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.28), skinMat);
    headMesh.position.set(0, 0.15, 0);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Hair or Headwear (Safa / Hardhat / Beret / Gamcha)
    if (this.category === 'VILLAGER' || this.category === 'FARMER') {
      // Haryanvi Safa / Pagri (Turban)
      const turban = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.18, 14), accessoryMat);
      turban.position.set(0, 0.32, -0.02);
      this.head.add(turban);
    } else if (this.category === 'ROADSIDE_WORKER') {
      // Safety Hardhat
      const hardhat = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.12, 14), accessoryMat);
      hardhat.position.set(0, 0.31, 0);
      this.head.add(hardhat);
    } else if (this.category === 'SECURITY_GUARD') {
      // Beret
      const beret = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.08, 12), accessoryMat);
      beret.position.set(0.04, 0.31, 0);
      this.head.add(beret);
    } else {
      // Short hair
      const hair = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.10, 0.30), hairMat);
      hair.position.set(0, 0.31, 0);
      this.head.add(hair);
    }

    // 4. Arms
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.32, 0.52, 0);
    this.torso.add(this.leftArm);
    const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), topMat);
    leftArmMesh.position.set(0, -0.24, 0);
    this.leftArm.add(leftArmMesh);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.32, 0.52, 0);
    this.torso.add(this.rightArm);
    const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.14), topMat);
    rightArmMesh.position.set(0, -0.24, 0);
    this.rightArm.add(rightArmMesh);

    // 5. Legs
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.16, 0, 0);
    this.pelvis.add(this.leftLeg);
    const leftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.18), bottomMat);
    leftLegMesh.position.set(0, -0.44, 0);
    leftLegMesh.castShadow = true;
    this.leftLeg.add(leftLegMesh);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.16, 0, 0);
    this.pelvis.add(this.rightLeg);
    const rightLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.88, 0.18), bottomMat);
    rightLegMesh.position.set(0, -0.44, 0);
    rightLegMesh.castShadow = true;
    this.rightLeg.add(rightLegMesh);
  }

  update(delta, playerPos, activeVehicle, isGunfireNearby) {
    if (this.isDead) return;

    this.animTime += delta;
    this.stateTimer += delta;

    const distToPlayer = playerPos ? this.position.distanceTo(playerPos) : 999;

    // =============================================================
    // 1. REACTIVE STATE MACHINE
    // =============================================================
    // Priority A: Gunfire panic
    if (isGunfireNearby && distToPlayer < 45.0) {
      this.state = 'PANIC';
      this.stateTimer = 0;
    }

    // Priority B: Rapidly approaching vehicle warning
    if (activeVehicle && this.state !== 'PANIC') {
      const vDist = this.position.distanceTo(activeVehicle.position);
      if (vDist < 14.0 && (activeVehicle.speed || 0) > 3.0) {
        this.state = 'FLEE_VEHICLE';
        this.stateTimer = 0;
        // Direction away from vehicle
        const fleeX = this.position.x - activeVehicle.position.x;
        const fleeZ = this.position.z - activeVehicle.position.z;
        this.heading = Math.atan2(fleeX, fleeZ);
      }
    }

    // State Execution
    switch (this.state) {
      case 'PANIC':
        this.handlePanic(delta, playerPos);
        break;
      case 'FLEE_VEHICLE':
        this.handleVehicleFlee(delta);
        break;
      case 'TALKING':
        this.handleTalking(delta, playerPos);
        break;
      case 'WANDER':
        this.handleWander(delta, distToPlayer);
        break;
      case 'IDLE':
      default:
        this.handleIdle(delta, distToPlayer);
        break;
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
  }

  handleIdle(delta, distToPlayer) {
    // Gentle breathing and arm sway
    const breath = Math.sin(this.animTime * 2.5) * 0.04;
    this.torso.position.y = 0.05 + breath;
    this.leftArm.rotation.x = Math.sin(this.animTime * 1.5) * 0.08;
    this.rightArm.rotation.x = -Math.sin(this.animTime * 1.5) * 0.08;
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;

    // Switch to wander periodically if not a fixed shopkeeper
    if (this.category !== 'SHOPKEEPER' && this.stateTimer > 6.0 + Math.random() * 4.0) {
      this.state = 'WANDER';
      this.stateTimer = 0;
      // Pick random destination within wander radius of home position
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * this.wanderRadius;
      this.targetPos.set(
        this.homePosition.x + Math.cos(angle) * r,
        this.homePosition.y,
        this.homePosition.z + Math.sin(angle) * r
      );
    }
  }

  handleWander(delta, distToPlayer) {
    const dx = this.targetPos.x - this.position.x;
    const dz = this.targetPos.z - this.position.z;
    const distToTarget = Math.hypot(dx, dz);

    if (distToTarget < 1.0 || this.stateTimer > 8.0) {
      this.state = 'IDLE';
      this.stateTimer = 0;
      return;
    }

    // Steer towards target
    const targetHeading = Math.atan2(dx, dz);
    let diff = targetHeading - this.heading;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.heading += diff * Math.min(1.0, delta * 3.5);

    // Step forward
    this.position.x += Math.sin(this.heading) * this.walkSpeed * delta;
    this.position.z += Math.cos(this.heading) * this.walkSpeed * delta;

    // Walk animation
    const stride = Math.sin(this.animTime * 6.0);
    this.leftLeg.rotation.x = stride * 0.45;
    this.rightLeg.rotation.x = -stride * 0.45;
    this.leftArm.rotation.x = -stride * 0.35;
    this.rightArm.rotation.x = stride * 0.35;
  }

  handleVehicleFlee(delta) {
    if (this.stateTimer > 2.2) {
      this.state = 'IDLE';
      this.stateTimer = 0;
      return;
    }

    // Step quickly sideways/backwards
    this.position.x += Math.sin(this.heading) * this.walkSpeed * 2.2 * delta;
    this.position.z += Math.cos(this.heading) * this.walkSpeed * 2.2 * delta;

    // Agitated wave animation
    this.leftArm.rotation.x = -1.2 + Math.sin(this.animTime * 14.0) * 0.4;
    this.rightArm.rotation.x = -1.2 - Math.sin(this.animTime * 14.0) * 0.4;
  }

  handlePanic(delta, playerPos) {
    if (this.stateTimer > 7.0) {
      this.state = 'IDLE';
      this.stateTimer = 0;
      return;
    }

    // Sprint away from player/gunfire
    if (playerPos) {
      const awayX = this.position.x - playerPos.x;
      const awayZ = this.position.z - playerPos.z;
      this.heading = Math.atan2(awayX, awayZ);
    }

    this.position.x += Math.sin(this.heading) * this.panicSpeed * delta;
    this.position.z += Math.cos(this.heading) * this.panicSpeed * delta;

    // Panic animation: arms held over head
    this.leftArm.rotation.x = -2.4 + Math.sin(this.animTime * 16.0) * 0.2;
    this.rightArm.rotation.x = -2.4 - Math.sin(this.animTime * 16.0) * 0.2;

    const fastStride = Math.sin(this.animTime * 14.0);
    this.leftLeg.rotation.x = fastStride * 0.75;
    this.rightLeg.rotation.x = -fastStride * 0.75;
  }

  handleTalking(delta, playerPos) {
    // Face player
    if (playerPos) {
      const dx = playerPos.x - this.position.x;
      const dz = playerPos.z - this.position.z;
      this.heading = Math.atan2(dx, dz);
    }

    // Friendly greeting gesture
    this.rightArm.rotation.x = -1.1 + Math.sin(this.animTime * 3.0) * 0.2;
    this.leftArm.rotation.x = 0;
    this.leftLeg.rotation.x = 0;
    this.rightLeg.rotation.x = 0;

    if (this.stateTimer > 4.5) {
      this.state = 'IDLE';
      this.stateTimer = 0;
    }
  }

  startDialogue() {
    this.state = 'TALKING';
    this.stateTimer = 0;
    return this.dialogue;
  }

  dispose() {
    if (this.mesh && this.mesh.parent) {
      this.scene.remove(this.mesh);
    }
    this.isDead = true;
  }
}
