import * as THREE from 'three';

/**
 * Guard represents a rural security guard patrolling the farmlands.
 * Features a khaki uniform, traditional bamboo lathi (staff),
 * waypoint patrol navigation, vision-cone detection, dynamic alert states
 * (PATROL -> SUSPICIOUS -> CHASE), and chase behaviour.
 */
export class Guard {
  constructor(scene, waypoints = [], name = 'Enclosure Guard') {
    this.scene = scene;
    this.name = name;
    this.waypoints = waypoints.map(w => new THREE.Vector3(w.x, 0.1, w.z));
    this.currentWaypointIndex = 0;

    const startPos = this.waypoints[0] || new THREE.Vector3(0, 0.1, 0);
    this.position = startPos.clone();
    this.initialPosition = startPos.clone();
    this.velocity = new THREE.Vector3();
    this.rotationY = 0;

    // AI States: 'PATROL' | 'SUSPICIOUS' | 'CHASE' | 'RETURN'
    this.state = 'PATROL';
    this.alertMeter = 0; // 0 to 100
    this.patrolSpeed = 2.4;
    this.chaseSpeed = 6.2;
    this.visionRadius = 18.0;
    this.visionAngle = THREE.MathUtils.degToRad(100); // 100 degree frontal vision
    this.hearingRadius = 6.0;
    this.vehicleNoiseRadius = 26.0;

    this.hasCaughtPlayer = false;
    this.catchDistance = 2.0;
    this.animTime = Math.random() * 10;
    this.alertTriggeredThisChase = false;

    // Combat & Health properties
    this.maxHealth = 100;
    this.health = 100;
    this.isStunned = false;
    this.hitFlashTimer = 0;

    this.mesh = new THREE.Group();
    this.initModel();
    this.initAlertIndicator();

    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  initModel() {
    // Materials
    const khakiMat = new THREE.MeshStandardMaterial({ color: 0x4d5f38, roughness: 0.75 }); // Olive-khaki uniform
    this.khakiMat = khakiMat;
    const trousersMat = new THREE.MeshStandardMaterial({ color: 0x2e3b21, roughness: 0.85 }); // Dark olive pants
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97a38, roughness: 0.65 });
    const bootsMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 });
    const beretMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.7 }); // Traditional guard beret
    const lathiMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6, metalness: 0.1 }); // Bamboo lathi

    // 1. Torso
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.95, 0);

    const chestGeo = new THREE.BoxGeometry(0.55, 0.60, 0.32);
    const chestMesh = new THREE.Mesh(chestGeo, khakiMat);
    chestMesh.castShadow = true;
    this.torso.add(chestMesh);

    // Uniform brass buttons
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
    [-0.12, 0.04, 0.20].forEach((by) => {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.02, 8), brassMat);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(0, by, 0.17);
      this.torso.add(btn);
    });

    // 2. Head & Beret
    this.head = new THREE.Group();
    this.head.position.set(0, 0.45, 0);

    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.30, 0.28), skinMat);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Moustache
    const stacheMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.06), new THREE.MeshBasicMaterial({ color: 0x111111 }));
    stacheMesh.position.set(0, -0.06, 0.15);
    this.head.add(stacheMesh);

    // Guard Beret
    const beretMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.18, 0.12, 10), beretMat);
    beretMesh.position.set(0, 0.18, 0);
    beretMesh.rotation.z = -0.12;
    this.head.add(beretMesh);

    this.torso.add(this.head);

    // 3. Arms & Lathi (Bamboo stick)
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.35, 0.20, 0);
    const leftArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.14), khakiMat);
    leftArmMesh.position.set(0, -0.22, 0);
    leftArmMesh.castShadow = true;
    this.leftArm.add(leftArmMesh);
    this.torso.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.35, 0.20, 0);
    const rightArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.14), khakiMat);
    rightArmMesh.position.set(0, -0.22, 0);
    rightArmMesh.castShadow = true;
    this.rightArm.add(rightArmMesh);

    // Bamboo Lathi held firmly in right hand
    this.lathi = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.45, 8), lathiMat);
    this.lathi.position.set(0.04, -0.32, 0.25);
    this.lathi.rotation.x = 0.55;
    this.lathi.castShadow = true;
    this.rightArm.add(this.lathi);

    this.torso.add(this.rightArm);
    this.mesh.add(this.torso);

    // 4. Legs
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.16, 0.65, 0);
    const leftLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.65, 0.20), trousersMat);
    leftLegMesh.position.set(0, -0.32, 0);
    leftLegMesh.castShadow = true;
    this.leftLeg.add(leftLegMesh);

    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.30), bootsMat);
    leftBoot.position.set(0, -0.60, 0.04);
    leftBoot.castShadow = true;
    this.leftLeg.add(leftBoot);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.16, 0.65, 0);
    const rightLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.65, 0.20), trousersMat);
    rightLegMesh.position.set(0, -0.32, 0);
    rightLegMesh.castShadow = true;
    this.rightLeg.add(rightLegMesh);

    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.30), bootsMat);
    rightBoot.position.set(0, -0.60, 0.04);
    rightBoot.castShadow = true;
    this.rightLeg.add(rightBoot);
    this.mesh.add(this.rightLeg);
  }

  initAlertIndicator() {
    this.alertGroup = new THREE.Group();
    this.alertGroup.position.set(0, 2.15, 0);

    // Question mark (?) for suspicious state
    const canvasQ = document.createElement('canvas');
    canvasQ.width = 64;
    canvasQ.height = 64;
    const ctxQ = canvasQ.getContext('2d');
    ctxQ.fillStyle = '#facc15';
    ctxQ.font = 'bold 52px sans-serif';
    ctxQ.textAlign = 'center';
    ctxQ.textBaseline = 'middle';
    ctxQ.fillText('?', 32, 32);

    const texQ = new THREE.CanvasTexture(canvasQ);
    const matQ = new THREE.SpriteMaterial({ map: texQ, depthTest: false, transparent: true });
    this.spriteQuestion = new THREE.Sprite(matQ);
    this.spriteQuestion.scale.set(0.7, 0.7, 1);
    this.spriteQuestion.visible = false;
    this.alertGroup.add(this.spriteQuestion);

    // Exclamation mark (!) for chase / alert state
    const canvasEx = document.createElement('canvas');
    canvasEx.width = 64;
    canvasEx.height = 64;
    const ctxEx = canvasEx.getContext('2d');
    ctxEx.fillStyle = '#ef4444';
    ctxEx.font = 'bold 54px sans-serif';
    ctxEx.textAlign = 'center';
    ctxEx.textBaseline = 'middle';
    ctxEx.fillText('!', 32, 32);

    const texEx = new THREE.CanvasTexture(canvasEx);
    const matEx = new THREE.SpriteMaterial({ map: texEx, depthTest: false, transparent: true });
    this.spriteExclamation = new THREE.Sprite(matEx);
    this.spriteExclamation.scale.set(0.8, 0.8, 1);
    this.spriteExclamation.visible = false;
    this.alertGroup.add(this.spriteExclamation);

    this.mesh.add(this.alertGroup);
  }

  reset() {
    this.state = 'PATROL';
    this.alertMeter = 0;
    this.hasCaughtPlayer = false;
    this.currentWaypointIndex = 0;
    this.alertTriggeredThisChase = false;
    this.isStunned = false;
    this.health = this.maxHealth;
    this.hitFlashTimer = 0;

    this.mesh.rotation.x = 0;
    this.position.copy(this.initialPosition);
    this.mesh.position.copy(this.position);
    this.spriteQuestion.visible = false;
    this.spriteExclamation.visible = false;

    if (this.lathi) {
      this.lathi.position.set(0.04, -0.32, 0.25);
      this.lathi.rotation.set(0.55, 0, 0);
    }
    if (this.khakiMat) {
      this.khakiMat.emissive.setHex(0x000000);
      this.khakiMat.emissiveIntensity = 0.0;
    }
  }

  takeDamage(damage, hitPoint = null) {
    if (this.isStunned) return;

    this.health -= damage;
    this.hitFlashTimer = 0.16;
    if (this.khakiMat) {
      this.khakiMat.emissive.setHex(0xfef08a); // Soft yellow hit feedback flash
      this.khakiMat.emissiveIntensity = 0.85;
    }

    // Stagger backward recoil
    this.torso.rotation.x = -0.38;

    if (this.health <= 0) {
      this.incapacitate();
    } else {
      // Immediate retaliation: alert guard and pursue shooter
      this.state = 'CHASE';
      this.alertMeter = 100;
    }
  }

  incapacitate() {
    this.isStunned = true;
    this.health = 0;
    this.state = 'DISABLED';
    this.hasCaughtPlayer = false;

    // Knockout animation: guard collapses backward onto ground
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0.22;

    // Drop bamboo lathi
    if (this.lathi) {
      this.lathi.position.set(0.55, -0.65, 0.35);
      this.lathi.rotation.set(0, 0, Math.PI / 2);
    }

    // Hide active alert sprites
    if (this.spriteQuestion) this.spriteQuestion.visible = false;
    if (this.spriteExclamation) this.spriteExclamation.visible = false;
  }

  getAlertStatus() {
    if (this.isStunned) return 'DISABLED';
    if (this.state === 'CHASE') return 'CHASING';
    if (this.state === 'SUSPICIOUS') return 'SUSPICIOUS';
    return 'CALM';
  }

  /**
   * Main guard AI update loop
   */
  update(delta, playerPos, isPlayerInVehicle = false, vehicleSpeed = 0, audioManager = null) {
    this.animTime += delta;

    // Update non-graphic hit feedback flash timer
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0 && this.khakiMat) {
        this.khakiMat.emissive.setHex(0x000000);
        this.khakiMat.emissiveIntensity = 0.0;
      }
    }

    // If disabled / knocked out, guard cannot act or chase
    if (this.isStunned) {
      return;
    }

    // Recover from stagger
    if (this.torso.rotation.x < 0) {
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0, delta * 8.0);
    }

    // Vector to player
    const toPlayerX = playerPos.x - this.position.x;
    const toPlayerZ = playerPos.z - this.position.z;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);

    // 1. Perception & Detection Logic
    let isDetected = false;

    // Frontal vision cone
    const guardForwardX = Math.sin(this.rotationY);
    const guardForwardZ = Math.cos(this.rotationY);

    if (distToPlayer < this.visionRadius) {
      const dot = (toPlayerX * guardForwardX + toPlayerZ * guardForwardZ) / distToPlayer;
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (angle < this.visionAngle / 2) {
        isDetected = true;
      }
    }

    // Sound / Proximity detection (hearing footfalls or roaring vehicle engine)
    const currentNoiseRadius = isPlayerInVehicle
      ? (vehicleSpeed > 10 ? this.vehicleNoiseRadius : this.hearingRadius * 1.8)
      : this.hearingRadius;

    if (distToPlayer < currentNoiseRadius) {
      isDetected = true;
    }

    // 2. Alert Meter & State Transition
    if (isDetected) {
      this.alertMeter = Math.min(100, this.alertMeter + delta * 90);
    } else {
      this.alertMeter = Math.max(0, this.alertMeter - delta * 25);
    }

    if (this.alertMeter >= 75) {
      if (this.state !== 'CHASE') {
        this.state = 'CHASE';
        if (!this.alertTriggeredThisChase) {
          audioManager?.playGuardAlert();
          this.alertTriggeredThisChase = true;
        }
      }
    } else if (this.alertMeter >= 25) {
      this.state = 'SUSPICIOUS';
    } else {
      if (this.state === 'CHASE' && distToPlayer > 38) {
        this.state = 'PATROL';
        this.alertTriggeredThisChase = false;
      } else if (this.state === 'SUSPICIOUS') {
        this.state = 'PATROL';
      }
    }

    // Update floating alert icons
    if (this.state === 'CHASE') {
      this.spriteExclamation.visible = true;
      this.spriteQuestion.visible = false;
      const pulse = 1 + Math.sin(this.animTime * 12) * 0.2;
      this.spriteExclamation.scale.set(0.8 * pulse, 0.8 * pulse, 1);
    } else if (this.state === 'SUSPICIOUS') {
      this.spriteQuestion.visible = true;
      this.spriteExclamation.visible = false;
    } else {
      this.spriteQuestion.visible = false;
      this.spriteExclamation.visible = false;
    }

    // 3. Navigation & Movement
    let targetX = 0;
    let targetZ = 0;
    let moveSpeed = this.patrolSpeed;

    if (this.state === 'CHASE') {
      // Run toward player
      targetX = playerPos.x;
      targetZ = playerPos.z;
      moveSpeed = this.chaseSpeed;

      // Check if caught the player on foot
      if (!isPlayerInVehicle && distToPlayer <= this.catchDistance) {
        this.hasCaughtPlayer = true;
      }
    } else if (this.state === 'SUSPICIOUS') {
      // Turn and investigate player's last direction slowly
      targetX = playerPos.x;
      targetZ = playerPos.z;
      moveSpeed = this.patrolSpeed * 0.5;
    } else {
      // Follow waypoint patrol route
      if (this.waypoints.length > 0) {
        const wp = this.waypoints[this.currentWaypointIndex];
        targetX = wp.x;
        targetZ = wp.z;

        const distToWp = Math.hypot(wp.x - this.position.x, wp.z - this.position.z);
        if (distToWp < 1.5) {
          this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.waypoints.length;
        }
      }
    }

    // Steer towards target
    const dx = targetX - this.position.x;
    const dz = targetZ - this.position.z;
    const dist = Math.hypot(dx, dz);

    if (dist > 0.3) {
      const targetRotation = Math.atan2(dx, dz);
      let diff = targetRotation - this.rotationY;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.rotationY += diff * delta * 6.0;

      this.position.x += Math.sin(this.rotationY) * moveSpeed * delta;
      this.position.z += Math.cos(this.rotationY) * moveSpeed * delta;
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = this.rotationY;

      // Walking/running limb animation
      const walkFrequency = moveSpeed * 2.8;
      const legSwing = Math.sin(this.animTime * walkFrequency) * 0.45;
      this.leftLeg.rotation.x = legSwing;
      this.rightLeg.rotation.x = -legSwing;

      // Arm swing with lathi thrusting
      this.leftArm.rotation.x = -legSwing * 0.8;
      this.rightArm.rotation.x = legSwing * 0.6;
      this.lathi.rotation.x = 0.55 + legSwing * 0.3;
    } else {
      // Idle pose
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
      this.leftArm.rotation.x = 0;
      this.rightArm.rotation.x = 0;
    }
  }
}
