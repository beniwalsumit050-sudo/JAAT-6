import * as THREE from 'three';
import { buildWorldCharacterProfile } from './characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from './characters/WorldCharacterBuilder.js';
import { CharacterAnimationController } from './characters/CharacterAnimationController.js';

/**
 * GangMember represents an armed hostile gang operative in the School Takeover mission.
 * Preserves Vikram "The Don" (350 HP boss), distinct syndicate street factions,
 * elevation-aware combat AI, firearm combat, muzzle flashes, and hitmarker integration
 * while upgrading every model to sculpted articulated rigs.
 */
export class GangMember {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.name = config.name || 'Gang Thug';
    this.floorIndex = config.floorIndex || 0;
    this.floorY = config.floorY !== undefined ? config.floorY : this.floorIndex * 3.6;
    this.isBoss = Boolean(config.isBoss);

    this.position = (config.pos || new THREE.Vector3(85, this.floorY, -140)).clone();
    this.initialPosition = this.position.clone();
    this.rotationY = config.rotationY || 0;
    this.velocity = new THREE.Vector3();

    this.maxHealth = this.isBoss ? 350 : (config.health || 80);
    this.health = this.maxHealth;
    this.isStunned = false;
    this.isDead = false;
    this.hitFlashTimer = 0;

    this.state = 'PATROL';
    this.patrolCenter = this.position.clone();
    this.patrolRadius = config.patrolRadius || 4.5;
    this.patrolAngle = Math.random() * Math.PI * 2;

    this.visionRadius = this.isBoss ? 26.0 : 18.0;
    this.attackRange = this.isBoss ? 22.0 : 16.0;
    this.attackDamage = this.isBoss ? 16 : 9;
    this.attackCooldown = this.isBoss ? 1.3 : 2.0;
    this.attackTimer = Math.random() * 1.5;

    this.onHealthChanged = null;
    this.onDefeated = null;

    this.animTime = Math.random() * 10;
    this.mesh = new THREE.Group();
    this.initModel(config);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotationY;
    this.scene.add(this.mesh);
  }

  initModel(cfg) {
    const profile = buildWorldCharacterProfile(
      this.isBoss ? 'GANG_BOSS_VIKRAM' : 'GANG_MEMBER',
      `${this.name}_${this.floorIndex}`,
      {
        jacketColor: this.isBoss ? 0x7f1d1d : cfg.jacketColor,
        cargoColor: cfg.cargoColor
      }
    );

    this.rig = buildWorldCharacterRig(profile, {
      enableWeaponHolder: true,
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
    this.jacketMat = this.rig.primaryMat;

    // Weapon group attached cleanly to right-hand holder
    this.gunGroup = new THREE.Group();
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 });
    const barrelMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.34), gunMat);
    barrelMesh.position.set(0, 0.02, 0.14);
    this.gunGroup.add(barrelMesh);

    const gripMesh = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.07), gunMat);
    gripMesh.position.set(0, -0.05, 0.02);
    gripMesh.rotation.x = 0.25;
    this.gunGroup.add(gripMesh);

    this.muzzleAnchor = new THREE.Group();
    this.muzzleAnchor.position.set(0, 0.03, 0.33);
    this.gunGroup.add(this.muzzleAnchor);

    const flashMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.9 })
    );
    flashMesh.visible = false;
    this.muzzleAnchor.add(flashMesh);
    this.muzzleFlashMesh = flashMesh;

    if (this.rig.weaponHolder) {
      this.rig.weaponHolder.add(this.gunGroup);
    }

    this.animController = new CharacterAnimationController(this.rig, { hasWeapon: true });
  }

  takeDamage(amount, hitPoint = null, weaponId = 'assault_rifle') {
    if (this.isDead || this.isStunned) return 0;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChanged?.(this.health, this.maxHealth);

    this.hitFlashTimer = 0.16;
    if (this.jacketMat) {
      this.jacketMat.emissive.setHex(0xff0000);
      this.jacketMat.emissiveIntensity = 0.9;
    }

    if (this.torso) this.torso.rotation.x = -0.35;
    this.state = 'CHASE';

    if (this.health <= 0) {
      this.incapacitate();
    }

    return amount;
  }

  incapacitate() {
    this.isStunned = true;
    this.isDead = true;
    this.health = 0;
    this.state = 'DISABLED';

    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = this.floorY + 0.18;

    if (this.gunGroup) {
      this.gunGroup.position.set(0.3, -0.1, 0.3);
      this.gunGroup.rotation.set(0, 0, Math.PI / 2);
    }

    this.onDefeated?.(this);
  }

  update(delta, player, audioManager) {
    this.animTime += delta;

    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0 && this.jacketMat) {
        this.jacketMat.emissive.setHex(0x000000);
        this.jacketMat.emissiveIntensity = 0;
      }
    }

    if (this.isStunned || this.isDead || !player) return;

    const pPos = player.position;
    const verticalDiff = Math.abs(pPos.y - this.position.y);
    const isOnSameFloor = verticalDiff < 2.4;

    const dx = pPos.x - this.position.x;
    const dz = pPos.z - this.position.z;
    const horizontalDist = Math.hypot(dx, dz);

    if (isOnSameFloor) {
      if (horizontalDist < this.visionRadius || this.state === 'CHASE') {
        this.state = 'CHASE';
      }
    } else if (this.state === 'CHASE' && verticalDiff > 3.0) {
      this.state = 'PATROL';
    }

    let actualMoveSpeed = 0;
    let animState = 'IDLE';

    if (this.state === 'CHASE' && isOnSameFloor) {
      const targetRotation = Math.atan2(dx, dz);
      let rDiff = targetRotation - this.rotationY;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      this.rotationY += rDiff * Math.min(1.0, delta * 10.0);
      this.mesh.rotation.y = this.rotationY;

      if (horizontalDist > 5.5) {
        const moveSpeed = this.isBoss ? 4.5 : 3.8;
        this.position.x += Math.sin(this.rotationY) * moveSpeed * delta;
        this.position.z += Math.cos(this.rotationY) * moveSpeed * delta;
        this.position.y = this.floorY;
        this.mesh.position.copy(this.position);
        actualMoveSpeed = moveSpeed;
        animState = 'CHASE';
      } else {
        animState = 'ATTACK';
      }

      this.attackTimer -= delta;
      if (this.attackTimer <= 0 && horizontalDist <= this.attackRange && !player.isDead) {
        this.attackTimer = this.attackCooldown + (Math.random() - 0.5) * 0.4;
        this.fireGunAtPlayer(player, audioManager);
      }
    } else {
      this.patrolAngle += delta * 0.8;
      animState = 'IDLE';
    }

    this.animController.update(delta, animState, actualMoveSpeed);
  }

  fireGunAtPlayer(player, audioManager) {
    if (this.muzzleFlashMesh) {
      this.muzzleFlashMesh.visible = true;
      setTimeout(() => {
        if (this.muzzleFlashMesh) this.muzzleFlashMesh.visible = false;
      }, 55);
    }

    audioManager?.playGunshot?.();
    player.takeDamage(this.attackDamage);
  }

  reset() {
    this.health = this.maxHealth;
    this.isStunned = false;
    this.isDead = false;
    this.state = 'PATROL';
    this.position.copy(this.initialPosition);
    this.position.y = this.floorY;
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, this.rotationY, 0);

    if (this.gunGroup) {
      this.gunGroup.position.set(0, 0, 0);
      this.gunGroup.rotation.set(0, 0, 0);
    }

    if (this.jacketMat) {
      this.jacketMat.emissive.setHex(0x000000);
      this.jacketMat.emissiveIntensity = 0;
    }
  }
}
