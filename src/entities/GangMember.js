import * as THREE from 'three';

/**
 * GangMember represents an armed hostile gang operative in the School Takeover mission.
 * Features:
 * - Urban syndicate streetwear (dark leather jackets, bandanas, cargo trousers, combat boots)
 * - Gang Leader Boss variant (Vikram "The Don") with tailored trench coat, gold chain, aviators, and 350 HP
 * - Elevation-aware combat AI (only attacks player on the same floor level)
 * - Ranged firearm combat with realistic muzzle flash, tracer projectiles, and player damage
 * - Full compatibility with CombatSystem raycasting, damage reception, and hitmarkers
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

    // Vitals
    this.maxHealth = this.isBoss ? 350 : (config.health || 80);
    this.health = this.maxHealth;
    this.isStunned = false;
    this.isDead = false;
    this.hitFlashTimer = 0;

    // AI States: 'PATROL' | 'SUSPICIOUS' | 'CHASE' | 'ATTACK' | 'DISABLED'
    this.state = 'PATROL';
    this.patrolCenter = this.position.clone();
    this.patrolRadius = config.patrolRadius || 4.5;
    this.patrolAngle = Math.random() * Math.PI * 2;

    this.visionRadius = this.isBoss ? 26.0 : 18.0;
    this.attackRange = this.isBoss ? 22.0 : 16.0;
    this.attackDamage = this.isBoss ? 16 : 9;
    this.attackCooldown = this.isBoss ? 1.3 : 2.0;
    this.attackTimer = Math.random() * 1.5;

    // Callbacks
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
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97a38, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.85 });
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4 });
    const cargoMat = new THREE.MeshStandardMaterial({
      color: this.isBoss ? 0x0f172a : (cfg.cargoColor || 0x27272a),
      roughness: 0.75
    });

    // Jacket Material
    this.jacketMat = new THREE.MeshStandardMaterial({
      color: this.isBoss ? 0x7f1d1d : (cfg.jacketColor || 0x18181b), // Boss wears crimson/black trenchcoat
      roughness: 0.55
    });

    // 1. Torso
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.95, 0);

    const chestWidth = this.isBoss ? 0.65 : 0.56;
    const chestHeight = this.isBoss ? 0.72 : 0.62;
    const chestGeo = new THREE.BoxGeometry(chestWidth, chestHeight, 0.36);
    this.chestMesh = new THREE.Mesh(chestGeo, this.jacketMat);
    this.chestMesh.castShadow = true;
    this.torso.add(this.chestMesh);

    // Gold Chain for Gang Leader Boss
    if (this.isBoss) {
      const chainGeo = new THREE.TorusGeometry(0.18, 0.025, 8, 16);
      const chainMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.9, roughness: 0.2 });
      const chain = new THREE.Mesh(chainGeo, chainMat);
      chain.position.set(0, 0.12, 0.19);
      chain.rotation.x = Math.PI / 4;
      this.torso.add(chain);
    }

    // 2. Head & Facial Features
    this.head = new THREE.Group();
    this.head.position.set(0, chestHeight / 2 + 0.18, 0);

    const headGeo = new THREE.BoxGeometry(0.28, 0.30, 0.28);
    const headMesh = new THREE.Mesh(headGeo, skinMat);
    headMesh.castShadow = true;
    this.head.add(headMesh);

    // Aviator sunglasses
    const shades = new THREE.Mesh(
      new THREE.BoxGeometry(0.30, 0.08, 0.08),
      new THREE.MeshBasicMaterial({ color: 0x000000 })
    );
    shades.position.set(0, 0.04, 0.15);
    this.head.add(shades);

    // Hair / Slicked pompadour
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.12, 0.30), hairMat);
    hair.position.set(0, 0.16, 0);
    this.head.add(hair);

    this.torso.add(this.head);

    // 3. Arms & Handgun / SMG
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-chestWidth / 2 - 0.08, 0.22, 0);
    const lArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.60, 0.18), this.jacketMat);
    lArmMesh.position.set(0, -0.25, 0);
    this.leftArm.add(lArmMesh);
    this.torso.add(this.leftArm);

    this.rightArm = new THREE.Group();
    this.rightArm.position.set(chestWidth / 2 + 0.08, 0.22, 0);
    const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.60, 0.18), this.jacketMat);
    rArmMesh.position.set(0, -0.25, 0);
    this.rightArm.add(rArmMesh);

    // Firearm in right hand
    this.gunGroup = new THREE.Group();
    this.gunGroup.position.set(0, -0.52, 0.16);

    const gunBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.14, 0.36),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.8, roughness: 0.3 })
    );
    this.gunGroup.add(gunBody);

    // Muzzle anchor & flash mesh
    this.muzzleAnchor = new THREE.Group();
    this.muzzleAnchor.position.set(0, 0.04, 0.22);
    this.gunGroup.add(this.muzzleAnchor);

    const flashGeo = new THREE.BufferGeometry();
    const flashMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffaa00, transparent: true, opacity: 0.9 })
    );
    flashMesh.visible = false;
    this.muzzleAnchor.add(flashMesh);
    this.muzzleFlashMesh = flashMesh;

    this.rightArm.add(this.gunGroup);
    this.torso.add(this.rightArm);

    this.mesh.add(this.torso);

    // 4. Legs
    this.leftLeg = new THREE.Group();
    this.leftLeg.position.set(-0.16, 0.95, 0);
    const lLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.75, 0.22), cargoMat);
    lLegMesh.position.set(0, -0.38, 0);
    lLegMesh.castShadow = true;
    this.leftLeg.add(lLegMesh);

    const lBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.30), bootMat);
    lBoot.position.set(0, -0.85, 0.04);
    lBoot.castShadow = true;
    this.leftLeg.add(lBoot);
    this.mesh.add(this.leftLeg);

    this.rightLeg = new THREE.Group();
    this.rightLeg.position.set(0.16, 0.95, 0);
    const rLegMesh = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.75, 0.22), cargoMat);
    rLegMesh.position.set(0, -0.38, 0);
    rLegMesh.castShadow = true;
    this.rightLeg.add(rLegMesh);

    const rBoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.20, 0.30), bootMat);
    rBoot.position.set(0, -0.85, 0.04);
    rBoot.castShadow = true;
    this.rightLeg.add(rBoot);
    this.mesh.add(this.rightLeg);
  }

  takeDamage(amount, hitPoint = null, weaponId = 'assault_rifle') {
    if (this.isDead || this.isStunned) return 0;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChanged?.(this.health, this.maxHealth);

    // Emissive damage hit flash
    this.hitFlashTimer = 0.16;
    if (this.jacketMat) {
      this.jacketMat.emissive.setHex(0xff0000);
      this.jacketMat.emissiveIntensity = 0.9;
    }

    // Stagger flinch
    this.torso.rotation.x = -0.35;

    // Retaliate: instantly target player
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

    // Knockdown collapse onto floor
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = this.floorY + 0.18;

    // Drop gun
    if (this.gunGroup) {
      this.gunGroup.position.set(0.3, -0.2, 0.4);
      this.gunGroup.rotation.set(0, 0, Math.PI / 2);
    }

    this.onDefeated?.(this);
  }

  update(delta, player, audioManager) {
    this.animTime += delta;

    // Damage flash decay
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer -= delta;
      if (this.hitFlashTimer <= 0 && this.jacketMat) {
        this.jacketMat.emissive.setHex(0x000000);
        this.jacketMat.emissiveIntensity = 0;
      }
    }

    if (this.isStunned || this.isDead || !player) return;

    // Recover torso stagger
    if (this.torso.rotation.x < 0) {
      this.torso.rotation.x = THREE.MathUtils.lerp(this.torso.rotation.x, 0, delta * 8.0);
    }

    const pPos = player.position;

    // Elevation Check: Gang member only engages if player is on the same floor level!
    const verticalDiff = Math.abs(pPos.y - this.position.y);
    const isOnSameFloor = verticalDiff < 2.4;

    const dx = pPos.x - this.position.x;
    const dz = pPos.z - this.position.z;
    const horizontalDist = Math.hypot(dx, dz);

    if (isOnSameFloor) {
      // Player detection
      if (horizontalDist < this.visionRadius || this.state === 'CHASE') {
        this.state = 'CHASE';
      }
    } else {
      // Player is on another floor: do not chase through solid concrete slabs
      if (this.state === 'CHASE' && verticalDiff > 3.0) {
        this.state = 'PATROL';
      }
    }

    // AI Execution
    if (this.state === 'CHASE' && isOnSameFloor) {
      // Face the player
      const targetRotation = Math.atan2(dx, dz);
      let rDiff = targetRotation - this.rotationY;
      while (rDiff < -Math.PI) rDiff += Math.PI * 2;
      while (rDiff > Math.PI) rDiff -= Math.PI * 2;
      this.rotationY += rDiff * Math.min(1.0, delta * 10.0);
      this.mesh.rotation.y = this.rotationY;

      // Raise right arm to aim gun forward
      this.rightArm.rotation.x = -Math.PI / 2 + 0.1;

      // Move into effective attack range (~4 to 8 meters)
      if (horizontalDist > 5.5) {
        const moveSpeed = this.isBoss ? 4.5 : 3.8;
        this.position.x += Math.sin(this.rotationY) * moveSpeed * delta;
        this.position.z += Math.cos(this.rotationY) * moveSpeed * delta;
        this.position.y = this.floorY;
        this.mesh.position.copy(this.position);

        // Walking leg swing
        const legSwing = Math.sin(this.animTime * 10) * 0.45;
        this.leftLeg.rotation.x = legSwing;
        this.rightLeg.rotation.x = -legSwing;
      } else {
        // In shooting range: idle or strafe
        this.leftLeg.rotation.x = 0;
        this.rightLeg.rotation.x = 0;
      }

      // Attack player with gunfire
      this.attackTimer -= delta;
      if (this.attackTimer <= 0 && horizontalDist <= this.attackRange && !player.isDead) {
        this.attackTimer = this.attackCooldown + (Math.random() - 0.5) * 0.4;
        this.fireGunAtPlayer(player, audioManager);
      }
    } else {
      // Idle / Patrol in small radius
      this.patrolAngle += delta * 0.8;
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, 0, delta * 4.0);
      this.leftLeg.rotation.x = 0;
      this.rightLeg.rotation.x = 0;
    }
  }

  fireGunAtPlayer(player, audioManager) {
    // Show muzzle flash
    if (this.muzzleFlashMesh) {
      this.muzzleFlashMesh.visible = true;
      setTimeout(() => {
        if (this.muzzleFlashMesh) this.muzzleFlashMesh.visible = false;
      }, 55);
    }

    // Play gunshot sound
    audioManager?.playGunshot?.();

    // Damage player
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
      this.gunGroup.position.set(0, -0.52, 0.16);
      this.gunGroup.rotation.set(0, 0, 0);
    }

    if (this.jacketMat) {
      this.jacketMat.emissive.setHex(0x000000);
      this.jacketMat.emissiveIntensity = 0;
    }
  }
}
