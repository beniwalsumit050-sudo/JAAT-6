import * as THREE from 'three';
import { SUMIT_PROFILE } from './characters/CharacterProfiles.js';
import { buildArticulatedCharacterRig } from './characters/CharacterRigBuilder.js';

/**
 * Player represents Sumit — the modern Indian protagonist of JAAT-6: Hodal Open World.
 * Uses the reusable CharacterRigBuilder + SUMIT_PROFILE asset definition featuring:
 * - Sculpted athletic proportions, styled thick messy black hair, groomed short beard, black sunglasses
 * - Black sporty zip-up jacket with white stripes & chest 'H' emblem, white inner tee, silver chain, wristwatch
 * - Black cargo pants & white-and-black sneakers
 * - Full locomotion, combat (aiming, shooting, reloading), swimming, and seated vehicle animations
 */
export class Player {
  constructor(scene, spawnPosition = new THREE.Vector3(2, 0.2, 10)) {
    this.scene = scene;
    this.spawnPosition = spawnPosition.clone();
    this.characterProfile = SUMIT_PROFILE;

    // Kinematics
    this.position = spawnPosition.clone();
    this.velocity = new THREE.Vector3();
    this.direction = new THREE.Vector3(0, 0, 1);
    this.targetRotation = 0;
    this.currentRotation = 0;

    // Movement attributes
    this.walkSpeed = 6.5;
    this.sprintSpeed = 12.0;
    this.acceleration = 45.0;
    this.friction = 12.0;
    this.gravity = 28.0;
    this.jumpForce = 9.5;
    this.isGrounded = true;
    this.radius = 0.55;
    this.standingPelvisY = 0.94;

    // Vehicle Riding state
    this.isRiding = false;

    // Player Health & Combat Vitals
    this.maxHealth = 100;
    this.health = 100;
    this.isDead = false;
    this.onHealthChanged = null;
    this.onDamaged = null;
    this.onDied = null;

    // Combat & Weapon states
    this.isAiming = false;
    this.aimPitch = 0;
    this.aimYaw = 0;
    this.activeWeaponId = null;
    this.recoilOffset = 0;
    this.reloadAnimTimer = 0;

    // Swimming and Outfit states
    this.isSwimming = false;
    this.currentOutfit = 'DEFAULT'; // 'DEFAULT' | 'SWIMWEAR'

    // Animation variables
    this.animTime = 0;
    this.moveSpeed = 0;

    this.initCharacterMesh();
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  initCharacterMesh() {
    const rig = buildArticulatedCharacterRig(this.characterProfile, {
      enableWeaponHolder: true,
      enableShadowBlob: true
    });

    this.rig = rig;
    this.mesh = rig.mesh;
    this.pelvis = rig.pelvis;
    this.torso = rig.torso;
    this.head = rig.head;
    this.leftUpperArm = rig.leftUpperArm;
    this.leftForeArm = rig.leftForeArm;
    this.rightUpperArm = rig.rightUpperArm;
    this.rightForeArm = rig.rightForeArm;
    this.leftThigh = rig.leftThigh;
    this.leftShin = rig.leftShin;
    this.rightThigh = rig.rightThigh;
    this.rightShin = rig.rightShin;
    this.weaponHolder = rig.weaponHolder;
    this.muzzleFlashMesh = rig.muzzleFlashMesh;
    this.shadowBlob = rig.shadowBlob;
    this.materials = rig.materials;
  }

  /**
   * Shared standing posture reset when exiting any vehicle or mount
   */
  resetToStandingPose() {
    if (this.shadowBlob) this.shadowBlob.visible = true;
    this.mesh.scale.set(1.0, 1.0, 1.0);
    this.pelvis.position.set(0, this.standingPelvisY, 0);
    this.torso.rotation.set(0, 0, 0);

    this.leftUpperArm.rotation.set(0, 0, 0);
    this.leftForeArm.rotation.set(0, 0, 0);
    this.rightUpperArm.rotation.set(0, 0, 0);
    this.rightForeArm.rotation.set(0, 0, 0);

    this.leftThigh.rotation.set(0, 0, 0);
    this.leftShin.rotation.set(0, 0, 0);
    this.rightThigh.rotation.set(0, 0, 0);
    this.rightShin.rotation.set(0, 0, 0);

    if (this.head) {
      this.head.rotation.set(0, 0, 0);
      this.head.visible = true;
    }
  }

  /**
   * Set seated riding pose on Royal Bullet 350 motorcycle
   */
  setRidingPose(isRiding) {
    this.isRiding = isRiding;
    this.setWeaponsVisible(!isRiding);

    if (isRiding) {
      if (this.shadowBlob) this.shadowBlob.visible = false;
      this.mesh.scale.set(1.0, 1.0, 1.0);

      // Seated rider posture leaning cleanly toward handlebars
      this.pelvis.position.set(0, 0.38, 0);
      this.torso.rotation.set(0.28, 0, 0);

      this.leftUpperArm.rotation.set(-0.78, 0.14, -0.10);
      this.leftForeArm.rotation.set(-0.52, 0, 0);
      this.rightUpperArm.rotation.set(-0.78, -0.14, 0.10);
      this.rightForeArm.rotation.set(-0.52, 0, 0);

      // Legs bent cleanly over tank onto footpegs
      this.leftThigh.rotation.set(-0.76, 0, -0.26);
      this.leftShin.rotation.set(1.16, 0, 0);
      this.rightThigh.rotation.set(-0.76, 0, 0.26);
      this.rightShin.rotation.set(1.16, 0, 0);
    } else {
      this.resetToStandingPose();
    }
  }

  /**
   * Hide head in first-person cockpit camera to prevent camera clipping
   */
  setCockpitMode(isCockpit) {
    if (this.head) {
      this.head.visible = !isCockpit;
    }
  }

  /**
   * Seated driver posture inside BMW M-Sport / civilian cars
   */
  setDrivingCarPose(isDriving) {
    this.isRiding = isDriving;
    this.setWeaponsVisible(!isDriving);

    if (isDriving) {
      if (this.shadowBlob) this.shadowBlob.visible = false;
      this.mesh.scale.set(0.82, 0.82, 0.82);

      // Pelvis grounded in sport bucket seat
      this.pelvis.position.set(0, 0.06, 0);
      this.torso.rotation.set(0.16, 0, 0);

      // Thighs forward toward pedal box
      this.leftThigh.rotation.set(-1.45, 0, 0.10);
      this.leftShin.rotation.set(1.48, 0, 0);
      this.rightThigh.rotation.set(-1.45, 0, -0.06);
      this.rightShin.rotation.set(1.48, 0, 0);

      // Arms raised forward gripping steering wheel at 9 and 3 o'clock
      this.leftUpperArm.rotation.set(-0.92, 0.18, -0.18);
      this.leftForeArm.rotation.set(-0.54, -0.18, 0);
      this.rightUpperArm.rotation.set(-0.92, -0.18, 0.18);
      this.rightForeArm.rotation.set(-0.54, 0.18, 0);

      if (this.head) {
        this.head.rotation.set(-0.06, 0, 0);
        this.head.visible = true;
      }
    } else {
      this.resetToStandingPose();
    }
  }

  /**
   * Seated military pilot posture inside H-60 utility helicopter cockpit
   */
  setHelicopterPilotPose(isPiloting) {
    this.isRiding = isPiloting;
    this.setWeaponsVisible(!isPiloting);

    if (isPiloting) {
      if (this.shadowBlob) this.shadowBlob.visible = false;
      this.mesh.scale.set(0.80, 0.80, 0.80);

      this.pelvis.position.set(0, 0.08, 0);
      this.torso.rotation.set(0.06, 0, 0);

      this.leftThigh.rotation.set(-1.42, 0, 0.10);
      this.leftShin.rotation.set(1.48, 0, 0);
      this.rightThigh.rotation.set(-1.42, 0, -0.06);
      this.rightShin.rotation.set(1.48, 0, 0);

      // Left hand on collective, right hand on cyclic stick
      this.leftUpperArm.rotation.set(-0.62, 0.22, -0.16);
      this.leftForeArm.rotation.set(-0.55, -0.14, 0);
      this.rightUpperArm.rotation.set(-0.76, -0.14, 0.12);
      this.rightForeArm.rotation.set(-0.62, 0.20, 0);

      if (this.head) {
        this.head.rotation.set(-0.04, 0, 0);
        this.head.visible = true;
      }
    } else {
      this.resetToStandingPose();
    }
  }

  /**
   * Authentic Haryana Murrah Buffalo riding posture astride the buffalo's back
   */
  setBuffaloRidingPose(isRiding) {
    this.isRiding = isRiding;
    this.setWeaponsVisible(!isRiding);

    if (isRiding) {
      if (this.shadowBlob) this.shadowBlob.visible = false;
      this.mesh.scale.set(0.92, 0.92, 0.92);

      this.pelvis.position.set(0, 0.22, 0);
      this.torso.rotation.set(0.18, 0, 0);

      this.leftThigh.rotation.set(-0.72, 0.30, -0.40);
      this.leftShin.rotation.set(1.28, 0, 0);
      this.rightThigh.rotation.set(-0.72, -0.30, 0.40);
      this.rightShin.rotation.set(1.28, 0, 0);

      this.leftUpperArm.rotation.set(-0.75, 0.18, 0.10);
      this.leftForeArm.rotation.set(-0.48, 0, 0);
      this.rightUpperArm.rotation.set(-0.75, -0.18, -0.10);
      this.rightForeArm.rotation.set(-0.48, 0, 0);

      if (this.head) {
        this.head.rotation.set(-0.08, 0, 0);
        this.head.visible = true;
      }
    } else {
      this.resetToStandingPose();
    }
  }

  equipWeaponModel(model, weaponId) {
    this.activeWeaponId = weaponId;
    if (!this.weaponHolder) return;

    if (this.muzzleFlashMesh && this.muzzleFlashMesh.parent) {
      this.muzzleFlashMesh.parent.remove(this.muzzleFlashMesh);
    }

    while (this.weaponHolder.children.length > 0) {
      const child = this.weaponHolder.children[0];
      this.weaponHolder.remove(child);
    }

    if (model) {
      if (weaponId === 'pistol') {
        model.position.set(0, 0.02, 0.07);
        model.rotation.set(-Math.PI / 2, 0, 0);
      } else if (weaponId === 'assault_rifle') {
        model.position.set(0, 0.03, 0.15);
        model.rotation.set(-Math.PI / 2, 0, 0);
      } else if (weaponId === 'sniper_rifle') {
        model.position.set(0, 0.03, 0.21);
        model.rotation.set(-Math.PI / 2, 0, 0);
      }
      this.weaponHolder.add(model);
      this.activeWeaponModel = model;

      this.activeMuzzleAnchor = model.userData?.muzzleAnchor || null;
      if (this.activeMuzzleAnchor && this.muzzleFlashMesh) {
        this.activeMuzzleAnchor.add(this.muzzleFlashMesh);
        this.muzzleFlashMesh.position.set(0, 0, 0);
      }
    }
  }

  setWeaponsVisible(visible) {
    if (this.weaponHolder) {
      this.weaponHolder.visible = visible;
    }
  }

  showMuzzleFlash(visible) {
    if (this.muzzleFlashMesh) {
      this.muzzleFlashMesh.visible = visible;
      if (visible) {
        this.muzzleFlashMesh.rotation.z = Math.random() * Math.PI;
      }
    }
  }

  triggerRecoil(kick = 0.08) {
    this.recoilOffset = kick;
  }

  triggerReload() {
    this.reloadAnimTimer = 1.2;
  }

  setCombatAim(isAiming, pitch, yaw, weaponId) {
    this.isAiming = isAiming;
    this.aimPitch = pitch;
    this.aimYaw = yaw;
    this.activeWeaponId = weaponId;
  }

  getMuzzleWorldPosition() {
    const worldPos = new THREE.Vector3();
    if (this.activeMuzzleAnchor) {
      this.activeMuzzleAnchor.getWorldPosition(worldPos);
      return worldPos;
    }
    if (this.muzzleFlashMesh) {
      this.muzzleFlashMesh.getWorldPosition(worldPos);
      return worldPos;
    }
    this.mesh.getWorldPosition(worldPos);
    worldPos.y += 1.4;
    return worldPos;
  }

  /**
   * Kinematic update with natural limb flexion, knee bending, combat aim & reload animation
   */
  update(delta, input, cameraAngle, buildingsManager) {
    if (this.isRiding) {
      return;
    }

    const moveInput = input.getMovement();

    // 1. Heading vector relative to camera
    const moveVector = new THREE.Vector3();

    if (this.isAiming) {
      this.targetRotation = cameraAngle;
      let diff = this.targetRotation - this.currentRotation;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.currentRotation += diff * Math.min(1.0, delta * 20.0);
      this.mesh.rotation.y = this.currentRotation;
    }

    if (Math.hypot(moveInput.x, moveInput.y) > 0.05) {
      const forward = new THREE.Vector3(0, 0, -1).applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraAngle);
      const right = new THREE.Vector3(1, 0, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraAngle);

      moveVector.addScaledVector(forward, moveInput.y);
      moveVector.addScaledVector(right, moveInput.x);
      moveVector.normalize();

      if (!this.isAiming) {
        this.targetRotation = Math.atan2(moveVector.x, moveVector.z);
      }
    }

    if (!this.isAiming && moveVector.lengthSq() > 0.01) {
      let diff = this.targetRotation - this.currentRotation;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.currentRotation += diff * Math.min(1.0, delta * 14.0);
      this.mesh.rotation.y = this.currentRotation;
    }

    // 2. Velocity calculation
    const maxSpeed = moveInput.sprint ? this.sprintSpeed : this.walkSpeed;
    const targetVelX = moveVector.x * maxSpeed;
    const targetVelZ = moveVector.z * maxSpeed;

    this.velocity.x += (targetVelX - this.velocity.x) * Math.min(1.0, this.acceleration * delta);
    this.velocity.z += (targetVelZ - this.velocity.z) * Math.min(1.0, this.acceleration * delta);

    // 3. Gravity and Jumping
    if (this.isGrounded) {
      this.velocity.y = 0;
      if (moveInput.jump) {
        this.velocity.y = this.jumpForce;
        this.isGrounded = false;
      }
    } else {
      this.velocity.y -= this.gravity * delta;
    }

    // 4. Collision resolution with world buildings
    const nextX = this.position.x + this.velocity.x * delta;
    const nextZ = this.position.z + this.velocity.z * delta;

    if (buildingsManager) {
      if (!buildingsManager.checkCollision(nextX, this.position.y, this.position.z, this.radius, 1.8)) {
        this.position.x = nextX;
      } else {
        this.velocity.x = 0;
      }

      if (!buildingsManager.checkCollision(this.position.x, this.position.y, nextZ, this.radius, 1.8)) {
        this.position.z = nextZ;
      } else {
        this.velocity.z = 0;
      }
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }

    this.position.y += this.velocity.y * delta;

    // Ground check (riverbank slope, boat dock, school multi-storey floors)
    let groundHeight = 0.0;
    if (this.position.x > 135) {
      const factor = Math.min(1.0, (this.position.x - 135) / 60);
      groundHeight = -factor * 3.8;
      if (Math.abs(this.position.z) < 3.2 && this.position.x >= 144 && this.position.x <= 178) {
        groundHeight = -0.95;
      }
    }

    if (buildingsManager && typeof buildingsManager.getGroundHeight === 'function') {
      const bHeight = buildingsManager.getGroundHeight(this.position.x, this.position.y, this.position.z);
      if (bHeight !== null && (bHeight > groundHeight || (this.position.y >= bHeight - 0.25 && bHeight > groundHeight))) {
        groundHeight = bHeight;
      }
    }

    if (this.position.y <= groundHeight) {
      this.position.y = groundHeight;
      this.isGrounded = true;
      this.velocity.y = 0;
    }

    this.mesh.position.copy(this.position);

    // 5. Procedural Skeletal Limb Animation
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.moveSpeed = horizontalSpeed;

    if (this.reloadAnimTimer > 0) {
      this.reloadAnimTimer = Math.max(0, this.reloadAnimTimer - delta);
    }

    if (this.isSwimming) {
      this.animTime += delta * 7.0;
      const stroke = Math.sin(this.animTime);
      this.leftUpperArm.rotation.set(-Math.PI / 2 + stroke * 0.7, 0.3, 0.2);
      this.rightUpperArm.rotation.set(-Math.PI / 2 - stroke * 0.7, -0.3, -0.2);
      this.leftForeArm.rotation.set(-0.4, 0, 0);
      this.rightForeArm.rotation.set(-0.4, 0, 0);
      this.leftThigh.rotation.set(Math.sin(this.animTime * 2.2) * 0.35, 0, 0);
      this.rightThigh.rotation.set(-Math.sin(this.animTime * 2.2) * 0.35, 0, 0);
      this.leftShin.rotation.set(0.25, 0, 0);
      this.rightShin.rotation.set(0.25, 0, 0);
      this.torso.rotation.set(0.55, 0, 0);
      return;
    }

    if (this.isGrounded && horizontalSpeed > 0.2) {
      const isSprint = moveInput.sprint && horizontalSpeed > 7.0;
      const animFreq = isSprint ? 14.0 : 9.5;
      this.animTime += delta * animFreq;

      const legCycle = Math.sin(this.animTime);
      const armCycle = Math.cos(this.animTime);

      const thighSwing = legCycle * (isSprint ? 0.92 : 0.62);
      this.leftThigh.rotation.set(thighSwing, 0, 0);
      this.rightThigh.rotation.set(-thighSwing, 0, 0);

      this.leftShin.rotation.set(legCycle < 0 ? Math.abs(legCycle) * (isSprint ? 1.15 : 0.78) : 0.06, 0, 0);
      this.rightShin.rotation.set(legCycle > 0 ? Math.abs(legCycle) * (isSprint ? 1.15 : 0.78) : 0.06, 0, 0);

      const armSwing = armCycle * (isSprint ? 0.82 : 0.52);
      this.leftUpperArm.rotation.set(-armSwing, 0, -0.06);
      this.rightUpperArm.rotation.set(armSwing, 0, 0.06);
      this.leftForeArm.rotation.set(-0.28 - Math.abs(armSwing) * 0.38, 0, 0);
      this.rightForeArm.rotation.set(-0.28 - Math.abs(armSwing) * 0.38, 0, 0);

      // Natural shoulder twist + forward athletic lean + stride vertical bounce
      this.torso.rotation.set(
        isSprint ? 0.20 : 0.07,
        Math.cos(this.animTime) * (isSprint ? 0.07 : 0.04),
        0
      );
      this.pelvis.position.y = this.standingPelvisY + Math.abs(Math.sin(this.animTime * 2)) * (isSprint ? 0.08 : 0.045);
    } else if (!this.isGrounded) {
      // Dynamic mid-air jump pose
      this.leftThigh.rotation.set(-0.62, 0, 0);
      this.leftShin.rotation.set(0.92, 0, 0);
      this.rightThigh.rotation.set(0.42, 0, 0);
      this.rightShin.rotation.set(0.22, 0, 0);

      this.leftUpperArm.rotation.set(-0.95, 0, -0.14);
      this.leftForeArm.rotation.set(-0.55, 0, 0);
      this.rightUpperArm.rotation.set(-0.95, 0, 0.14);
      this.rightForeArm.rotation.set(-0.55, 0, 0);

      this.torso.rotation.set(-0.08, 0, 0);
      this.pelvis.position.y = this.standingPelvisY;
    } else {
      // Confident relaxed street idle with subtle breathing
      this.animTime += delta * 2.1;
      const lerpFactor = Math.min(1, delta * 10);

      this.leftThigh.rotation.x = THREE.MathUtils.lerp(this.leftThigh.rotation.x, 0, lerpFactor);
      this.rightThigh.rotation.x = THREE.MathUtils.lerp(this.rightThigh.rotation.x, 0, lerpFactor);
      this.leftShin.rotation.x = THREE.MathUtils.lerp(this.leftShin.rotation.x, 0, lerpFactor);
      this.rightShin.rotation.x = THREE.MathUtils.lerp(this.rightShin.rotation.x, 0, lerpFactor);

      this.leftUpperArm.rotation.set(
        THREE.MathUtils.lerp(this.leftUpperArm.rotation.x, 0.04, lerpFactor),
        THREE.MathUtils.lerp(this.leftUpperArm.rotation.y, 0, lerpFactor),
        THREE.MathUtils.lerp(this.leftUpperArm.rotation.z, -0.07, lerpFactor)
      );
      this.rightUpperArm.rotation.set(
        THREE.MathUtils.lerp(this.rightUpperArm.rotation.x, 0.04, lerpFactor),
        THREE.MathUtils.lerp(this.rightUpperArm.rotation.y, 0, lerpFactor),
        THREE.MathUtils.lerp(this.rightUpperArm.rotation.z, 0.07, lerpFactor)
      );
      this.leftForeArm.rotation.set(
        THREE.MathUtils.lerp(this.leftForeArm.rotation.x, -0.16, lerpFactor),
        0, 0
      );
      this.rightForeArm.rotation.set(
        THREE.MathUtils.lerp(this.rightForeArm.rotation.x, -0.16, lerpFactor),
        0, 0
      );

      this.torso.rotation.set(
        THREE.MathUtils.lerp(this.torso.rotation.x, 0, lerpFactor),
        THREE.MathUtils.lerp(this.torso.rotation.y, 0, lerpFactor),
        0
      );
      this.pelvis.position.y = this.standingPelvisY + Math.sin(this.animTime) * 0.015;
    }

    // 6. Combat Aim & Reload Arm / Upper-Body Override
    if (this.reloadAnimTimer > 0) {
      const reloadPhase = Math.sin((this.reloadAnimTimer / 1.2) * Math.PI);
      this.rightUpperArm.rotation.set(-0.85 + reloadPhase * 0.25, -0.18, 0.12);
      this.rightForeArm.rotation.set(-0.95 - reloadPhase * 0.35, 0.28, 0);
      this.leftUpperArm.rotation.set(-0.92, 0.42, 0.32);
      this.leftForeArm.rotation.set(-0.85 - reloadPhase * 0.28, -0.35, 0);
    } else if (this.isAiming) {
      const aimP = this.aimPitch;
      const recoil = this.recoilOffset;

      // Keep torso steady while aiming
      this.torso.rotation.y = 0;

      // Right arm aims forward along weapon sightline
      this.rightUpperArm.rotation.set(-Math.PI / 2 + aimP - recoil, 0, -0.10);
      this.rightForeArm.rotation.set(-0.12, 0, 0);

      if (this.activeWeaponId === 'assault_rifle' || this.activeWeaponId === 'sniper_rifle') {
        this.leftUpperArm.rotation.set(-Math.PI / 2.2 + aimP, 0.42, 0.32);
        this.leftForeArm.rotation.set(-0.52, -0.26, 0);
      } else {
        this.leftUpperArm.rotation.set(-Math.PI / 2.3 + aimP, 0.30, 0.20);
        this.leftForeArm.rotation.set(-0.35, -0.16, 0);
      }

      this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, delta * 14.0);
    }
  }

  takeDamage(amount) {
    if (this.isDead) return 0;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChanged?.(this.health, this.maxHealth);
    this.onDamaged?.(amount);

    if (this.torso) {
      this.torso.rotation.x = -0.25;
    }

    if (this.health <= 0) {
      this.die();
    }
    return amount;
  }

  heal(amount) {
    if (this.isDead) return;
    this.health = Math.min(this.maxHealth, this.health + amount);
    this.onHealthChanged?.(this.health, this.maxHealth);
  }

  resetHealth() {
    this.health = this.maxHealth;
    this.isDead = false;
    this.mesh.rotation.x = 0;
    if (this.torso) this.torso.rotation.x = 0;
    this.onHealthChanged?.(this.health, this.maxHealth);
  }

  die() {
    this.isDead = true;
    this.health = 0;
    this.mesh.rotation.x = -Math.PI / 2;
    this.onDied?.();
  }

  setOutfit(outfitName) {
    this.currentOutfit = outfitName;
    if (this.rig && typeof this.rig.toggleOutfit === 'function') {
      this.rig.toggleOutfit(outfitName);
    }
  }

  holsterWeapons() {
    this.isAiming = false;
    this.activeWeaponId = null;
    if (this.weaponHolder) {
      this.weaponHolder.children.forEach((c) => {
        if (c !== this.muzzleFlashMesh) c.visible = false;
      });
    }
  }

  respawn() {
    this.position.copy(this.spawnPosition);
    this.velocity.set(0, 0, 0);
    this.mesh.position.copy(this.position);
    this.resetHealth();
  }
}
