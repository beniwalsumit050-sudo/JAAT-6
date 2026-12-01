import * as THREE from 'three';
import { buildWorldCharacterProfile } from './characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from './characters/WorldCharacterBuilder.js';
import { CharacterAnimationController } from './characters/CharacterAnimationController.js';

/**
 * Guard represents a realistic security guard patrolling the farmlands or rooftop post.
 * Features tailored private security uniform variations, detailed face & footwear,
 * bamboo lathi, waypoint patrol navigation, vision-cone detection, dynamic alert states,
 * and smooth skeletal patrol/alert/chase animations.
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
    this.alertMeter = 0;
    this.patrolSpeed = 2.4;
    this.chaseSpeed = 6.2;
    this.visionRadius = 18.0;
    this.visionAngle = THREE.MathUtils.degToRad(100);
    this.hearingRadius = 6.0;
    this.vehicleNoiseRadius = 26.0;

    this.hasCaughtPlayer = false;
    this.catchDistance = 2.0;
    this.animTime = Math.random() * 10;
    this.alertTriggeredThisChase = false;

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
    const profile = buildWorldCharacterProfile('SECURITY_GUARD', this.name);
    this.rig = buildWorldCharacterRig(profile, {
      enableWeaponHolder: false,
      enableShadowBlob: true,
      uniquePrimaryMaterial: true
    });

    this.mesh.add(this.rig.mesh);
    this.torso = this.rig.torso;
    this.head = this.rig.head;
    this.leftArm = this.rig.leftUpperArm;
    this.rightArm = this.rig.rightUpperArm;
    this.leftLeg = this.rig.leftThigh;
    this.rightLeg = this.rig.rightThigh;
    this.khakiMat = this.rig.primaryMat;

    // Bamboo Lathi held naturally in right hand
    const lathiMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.58, metalness: 0.08 });
    this.lathi = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.42, 8), lathiMat);
    this.lathi.position.set(0.02, -0.26, 0.34);
    this.lathi.rotation.x = 1.05;
    this.lathi.castShadow = true;
    this.rig.rightForeArm.add(this.lathi);

    this.animController = new CharacterAnimationController(this.rig, { hasLathi: true });
  }

  initAlertIndicator() {
    this.alertGroup = new THREE.Group();
    this.alertGroup.position.set(0, 2.15, 0);

    const canvasQ = document.createElement('canvas');
    canvasQ.width = 64;
    canvasQ.height = 64;
    const ctxQ = canvasQ.getContext('2d');
    ctxQ.fillStyle = '#facc15';
    ctxQ.font = 'bold 52px sans-serif';
    ctxQ.textAlign = 'center';
    ctxQ.textBaseline = 'middle';
    ctxQ.fillText('?', 32, 32);

    const matQ = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvasQ), depthTest: false, transparent: true });
    this.spriteQuestion = new THREE.Sprite(matQ);
    this.spriteQuestion.scale.set(0.7, 0.7, 1);
    this.spriteQuestion.visible = false;
    this.alertGroup.add(this.spriteQuestion);

    const canvasEx = document.createElement('canvas');
    canvasEx.width = 64;
    canvasEx.height = 64;
    const ctxEx = canvasEx.getContext('2d');
    ctxEx.fillStyle = '#ef4444';
    ctxEx.font = 'bold 54px sans-serif';
    ctxEx.textAlign = 'center';
    ctxEx.textBaseline = 'middle';
    ctxEx.fillText('!', 32, 32);

    const matEx = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvasEx), depthTest: false, transparent: true });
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

    this.mesh.rotation.set(0, this.rotationY, 0);
    this.position.copy(this.initialPosition);
    this.mesh.position.copy(this.position);
    this.spriteQuestion.visible = false;
    this.spriteExclamation.visible = false;

    if (this.lathi) {
      this.lathi.position.set(0.02, -0.26, 0.34);
      this.lathi.rotation.set(1.05, 0, 0);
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
      this.khakiMat.emissive.setHex(0xfef08a);
      this.khakiMat.emissiveIntensity = 0.85;
    }

    if (this.torso) this.torso.rotation.x = -0.35;

    if (this.health <= 0) {
      this.incapacitate();
    } else {
      this.state = 'CHASE';
      this.alertMeter = 100;
    }
  }

  incapacitate() {
    this.isStunned = true;
    this.health = 0;
    this.state = 'DISABLED';
    this.hasCaughtPlayer = false;

    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = 0.22;

    if (this.lathi) {
      this.lathi.position.set(0.55, -0.35, 0.35);
      this.lathi.rotation.set(0, 0, Math.PI / 2);
    }

    if (this.spriteQuestion) this.spriteQuestion.visible = false;
    if (this.spriteExclamation) this.spriteExclamation.visible = false;
  }

  getAlertStatus() {
    if (this.isStunned) return 'DISABLED';
    if (this.state === 'CHASE') return 'CHASING';
    if (this.state === 'SUSPICIOUS') return 'SUSPICIOUS';
    return 'CALM';
  }

  update(delta, playerPos, isPlayerInVehicle = false, vehicleSpeed = 0, audioManager = null) {
    this.animTime += delta;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0 && this.khakiMat) {
        this.khakiMat.emissive.setHex(0x000000);
        this.khakiMat.emissiveIntensity = 0.0;
      }
    }

    if (this.isStunned) {
      return;
    }

    const toPlayerX = playerPos.x - this.position.x;
    const toPlayerZ = playerPos.z - this.position.z;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);

    let isDetected = false;
    const guardForwardX = Math.sin(this.rotationY);
    const guardForwardZ = Math.cos(this.rotationY);

    if (distToPlayer < this.visionRadius && distToPlayer > 0.001) {
      const dot = (toPlayerX * guardForwardX + toPlayerZ * guardForwardZ) / distToPlayer;
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (angle < this.visionAngle / 2) {
        isDetected = true;
      }
    }

    const currentNoiseRadius = isPlayerInVehicle
      ? (vehicleSpeed > 10 ? this.vehicleNoiseRadius : this.hearingRadius * 1.8)
      : this.hearingRadius;

    if (distToPlayer < currentNoiseRadius) {
      isDetected = true;
    }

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

    let targetX = this.position.x;
    let targetZ = this.position.z;
    let moveSpeed = this.patrolSpeed;

    if (this.state === 'CHASE') {
      targetX = playerPos.x;
      targetZ = playerPos.z;
      moveSpeed = this.chaseSpeed;
      if (!isPlayerInVehicle && distToPlayer <= this.catchDistance) {
        this.hasCaughtPlayer = true;
      }
    } else if (this.state === 'SUSPICIOUS') {
      targetX = playerPos.x;
      targetZ = playerPos.z;
      moveSpeed = this.patrolSpeed * 0.5;
    } else if (this.waypoints.length > 0) {
      const wp = this.waypoints[this.currentWaypointIndex];
      targetX = wp.x;
      targetZ = wp.z;
      if (Math.hypot(wp.x - this.position.x, wp.z - this.position.z) < 1.5) {
        this.currentWaypointIndex = (this.currentWaypointIndex + 1) % this.waypoints.length;
      }
    }

    const dx = targetX - this.position.x;
    const dz = targetZ - this.position.z;
    const dist = Math.hypot(dx, dz);

    let actualMoveSpeed = 0;
    if (dist > 0.3) {
      const targetRotation = Math.atan2(dx, dz);
      let diff = targetRotation - this.rotationY;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.rotationY += diff * Math.min(1.0, delta * 6.0);

      this.position.x += Math.sin(this.rotationY) * moveSpeed * delta;
      this.position.z += Math.cos(this.rotationY) * moveSpeed * delta;
      this.mesh.position.copy(this.position);
      this.mesh.rotation.y = this.rotationY;
      actualMoveSpeed = moveSpeed;
    }

    const animState = this.state === 'CHASE' ? 'CHASE' : (this.state === 'SUSPICIOUS' ? (actualMoveSpeed > 0.2 ? 'INVESTIGATING' : 'ALERT') : (actualMoveSpeed > 0.2 ? 'PATROL' : 'IDLE'));
    this.animController.update(delta, animState, actualMoveSpeed);
  }
}
