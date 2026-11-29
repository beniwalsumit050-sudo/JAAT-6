import * as THREE from 'three';

/**
 * Player represents the upgraded 3D third-person playable character.
 * Features heroic anatomical proportions, layered clothing (crimson jacket,
 * draped Haryanvi gamcha, aviator sunglasses, denim jeans, sneakers),
 * and fluid skeletal kinematics with knee/elbow flexion.
 * Supports mounting and riding vehicles with natural seated riding posture.
 */
export class Player {
  constructor(scene, spawnPosition = new THREE.Vector3(2, 0.2, 10)) {
    this.scene = scene;
    this.spawnPosition = spawnPosition.clone();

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

    this.mesh = new THREE.Group();
    this.initCharacterMesh();
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  initCharacterMesh() {
    // Upgraded PBR Materials
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.65 });
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52 }); // Crimson bomber jacket
    const shirtMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.75 }); // Dark inner tee
    const gamchaMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.82 }); // Yellow Haryanvi gamcha
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.7 });
    const buckleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.9, roughness: 0.2 });
    const jeansMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.78 }); // Rich denim
    const shoeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
    const shoeSoleMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const glassesMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.1, metalness: 0.9 });
    const swimShortsMat = new THREE.MeshStandardMaterial({ color: 0x06b6d4, roughness: 0.5 }); // Cyan resort swim trunks

    this.materials = {
      skinMat, hairMat, jacketMat, shirtMat, gamchaMat, beltMat, buckleMat, jeansMat, shoeMat, shoeSoleMat, glassesMat, swimShortsMat
    };

    // 1. Pelvis / Hip Root
    this.pelvis = new THREE.Group();
    this.pelvis.position.set(0, 0.98, 0);
    this.mesh.add(this.pelvis);

    // Belt & buckle
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.12, 0.38), beltMat);
    belt.position.set(0, 0, 0);
    belt.castShadow = true;
    this.pelvis.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.40), buckleMat);
    buckle.position.set(0, 0, 0);
    this.pelvis.add(buckle);

    // 2. Torso & Crimson Jacket
    this.torso = new THREE.Group();
    this.torso.position.set(0, 0.08, 0);
    this.pelvis.add(this.torso);

    // Main chest (athletic V-taper)
    const chestGeo = new THREE.BoxGeometry(0.72, 0.82, 0.44);
    const chest = new THREE.Mesh(chestGeo, jacketMat);
    chest.position.set(0, 0.41, 0);
    chest.castShadow = true;
    this.torso.add(chest);

    // Inner t-shirt reveal
    const innerTee = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.75, 0.45), shirtMat);
    innerTee.position.set(0, 0.41, 0.01);
    this.torso.add(innerTee);

    // Draped Haryanvi Gamcha / Scarf across right shoulder with hanging tails
    const gamchaStrap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.22, 0.48), gamchaMat);
    gamchaStrap.position.set(0, 0.65, 0);
    gamchaStrap.rotation.z = -0.15;
    this.torso.add(gamchaStrap);

    // Gamcha front hanging tail
    const gamchaFrontTail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.55, 0.08), gamchaMat);
    gamchaFrontTail.position.set(0.22, 0.35, 0.24);
    gamchaFrontTail.rotation.z = 0.08;
    this.torso.add(gamchaFrontTail);

    // 3. Head, Hair & Sunglasses
    this.head = new THREE.Group();
    this.head.position.set(0, 0.88, 0);
    this.torso.add(this.head);

    // Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 12), skinMat);
    neck.position.set(0, 0.08, 0);
    this.head.add(neck);

    // Face
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.46, 0.42), skinMat);
    face.position.set(0, 0.32, 0);
    face.castShadow = true;
    this.head.add(face);

    // Stylish haircut
    const hair = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.46), hairMat);
    hair.position.set(0, 0.52, -0.01);
    this.head.add(hair);

    // Aviator sunglasses
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.46), glassesMat);
    shades.position.set(0, 0.35, 0.02);
    this.head.add(shades);

    // 4. Arms with Elbow Bends (Left and Right)
    // Left Shoulder & Upper Arm
    this.leftUpperArm = new THREE.Group();
    this.leftUpperArm.position.set(-0.46, 0.72, 0);
    this.torso.add(this.leftUpperArm);

    const upperArmGeo = new THREE.BoxGeometry(0.22, 0.44, 0.22);
    upperArmGeo.translate(0, -0.22, 0);
    const leftUpperMesh = new THREE.Mesh(upperArmGeo, jacketMat);
    leftUpperMesh.castShadow = true;
    this.leftUpperArm.add(leftUpperMesh);

    // Left Forearm
    this.leftForeArm = new THREE.Group();
    this.leftForeArm.position.set(0, -0.42, 0);
    this.leftUpperArm.add(this.leftForeArm);

    const foreArmGeo = new THREE.BoxGeometry(0.19, 0.42, 0.19);
    foreArmGeo.translate(0, -0.21, 0);
    const leftForeMesh = new THREE.Mesh(foreArmGeo, skinMat);
    leftForeMesh.castShadow = true;
    this.leftForeArm.add(leftForeMesh);

    // Right Shoulder & Upper Arm
    this.rightUpperArm = new THREE.Group();
    this.rightUpperArm.position.set(0.46, 0.72, 0);
    this.torso.add(this.rightUpperArm);

    const rightUpperMesh = new THREE.Mesh(upperArmGeo, jacketMat);
    rightUpperMesh.castShadow = true;
    this.rightUpperArm.add(rightUpperMesh);

    // Right Forearm
    this.rightForeArm = new THREE.Group();
    this.rightForeArm.position.set(0, -0.42, 0);
    this.rightUpperArm.add(this.rightForeArm);

    const rightForeMesh = new THREE.Mesh(foreArmGeo, skinMat);
    rightForeMesh.castShadow = true;
    this.rightForeArm.add(rightForeMesh);

    // Weapon Holder mounted in right hand
    this.weaponHolder = new THREE.Group();
    this.weaponHolder.position.set(0, -0.42, 0.06);
    this.rightForeArm.add(this.weaponHolder);

    // Muzzle Flash 3D star mesh
    const flashGeo = new THREE.OctahedronGeometry(0.08, 0);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.9 });
    this.muzzleFlashMesh = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlashMesh.visible = false;
    this.weaponHolder.add(this.muzzleFlashMesh);

    // 5. Legs with Knee Joints (Left and Right)
    // Left Thigh
    this.leftThigh = new THREE.Group();
    this.leftThigh.position.set(-0.19, 0, 0);
    this.pelvis.add(this.leftThigh);

    const thighGeo = new THREE.BoxGeometry(0.26, 0.52, 0.28);
    thighGeo.translate(0, -0.26, 0);
    const leftThighMesh = new THREE.Mesh(thighGeo, jeansMat);
    leftThighMesh.castShadow = true;
    this.leftThigh.add(leftThighMesh);

    // Left Shin & Knee
    this.leftShin = new THREE.Group();
    this.leftShin.position.set(0, -0.50, 0);
    this.leftThigh.add(this.leftShin);

    const shinGeo = new THREE.BoxGeometry(0.24, 0.48, 0.26);
    shinGeo.translate(0, -0.24, 0);
    const leftShinMesh = new THREE.Mesh(shinGeo, jeansMat);
    leftShinMesh.castShadow = true;
    this.leftShin.add(leftShinMesh);

    // Left High-top Sneaker
    const shoeGeo = new THREE.BoxGeometry(0.26, 0.18, 0.44);
    shoeGeo.translate(0, -0.48, 0.08);
    const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
    leftShoe.castShadow = true;
    this.leftShin.add(leftShoe);

    const soleGeo = new THREE.BoxGeometry(0.27, 0.05, 0.46);
    soleGeo.translate(0, -0.56, 0.08);
    this.leftShin.add(new THREE.Mesh(soleGeo, shoeSoleMat));

    // Right Thigh
    this.rightThigh = new THREE.Group();
    this.rightThigh.position.set(0.19, 0, 0);
    this.pelvis.add(this.rightThigh);

    const rightThighMesh = new THREE.Mesh(thighGeo, jeansMat);
    rightThighMesh.castShadow = true;
    this.rightThigh.add(rightThighMesh);

    // Right Shin & Knee
    this.rightShin = new THREE.Group();
    this.rightShin.position.set(0, -0.50, 0);
    this.rightThigh.add(this.rightShin);

    const rightShinMesh = new THREE.Mesh(shinGeo, jeansMat);
    rightShinMesh.castShadow = true;
    this.rightShin.add(rightShinMesh);

    // Right High-top Sneaker
    const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
    rightShoe.castShadow = true;
    this.rightShin.add(rightShoe);
    this.rightShin.add(new THREE.Mesh(soleGeo, shoeSoleMat));

    // 6. Ground contact soft shadow blob
    const blobGeo = new THREE.CircleGeometry(0.65, 20);
    blobGeo.rotateX(-Math.PI / 2);
    const blobMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 });
    this.shadowBlob = new THREE.Mesh(blobGeo, blobMat);
    this.shadowBlob.position.set(0, 0.04, 0);
    this.mesh.add(this.shadowBlob);

    // Save mesh references for dynamic outfit swapping (Normal <-> Swimwear)
    this.chestMesh = chest;
    this.innerTee = innerTee;
    this.gamchaStrap = gamchaStrap;
    this.gamchaFrontTail = gamchaFrontTail;
    this.leftUpperMesh = leftUpperMesh;
    this.rightUpperMesh = rightUpperMesh;
    this.leftThighMesh = leftThighMesh;
    this.rightThighMesh = rightThighMesh;
    this.leftShinMesh = leftShinMesh;
    this.rightShinMesh = rightShinMesh;
    this.mesh.add(this.shadowBlob);
  }

  /**
   * Set seated riding pose on motorcycle
   */
  setRidingPose(isRiding) {
    this.isRiding = isRiding;
    this.setWeaponsVisible(!isRiding);

    if (isRiding) {
      // Hide ground contact shadow while on bike
      this.shadowBlob.visible = false;
      this.mesh.scale.set(1.0, 1.0, 1.0);

      // Seated rider posture: Torso leans forward towards handlebars
      this.pelvis.position.set(0, 0.42, 0);
      this.torso.rotation.set(0.28, 0, 0);

      // Arms reach forward to handlebars
      this.leftUpperArm.rotation.set(-0.72, 0, -0.12);
      this.leftForeArm.rotation.set(-0.48, 0, 0);
      this.rightUpperArm.rotation.set(-0.72, 0, 0.12);
      this.rightForeArm.rotation.set(-0.48, 0, 0);

      // Legs bent with feet on footpegs
      this.leftThigh.rotation.set(-0.78, 0, -0.25);
      this.leftShin.rotation.set(1.15, 0, 0);
      this.rightThigh.rotation.set(-0.78, 0, 0.25);
      this.rightShin.rotation.set(1.15, 0, 0);
    } else {
      // Reset to standing on-foot posture
      this.shadowBlob.visible = true;
      this.pelvis.position.set(0, 0.98, 0);
      this.torso.rotation.set(0, 0, 0);

      this.leftUpperArm.rotation.set(0, 0, 0);
      this.leftForeArm.rotation.set(0, 0, 0);
      this.rightUpperArm.rotation.set(0, 0, 0);
      this.rightForeArm.rotation.set(0, 0, 0);

      this.leftThigh.rotation.set(0, 0, 0);
      this.leftShin.rotation.set(0, 0, 0);
      this.rightThigh.rotation.set(0, 0, 0);
      this.rightShin.rotation.set(0, 0, 0);
      this.head.rotation.set(0, 0, 0);
      this.head.visible = true;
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
   * Seated driver posture inside BMW sports sedan
   */
  setDrivingCarPose(isDriving) {
    this.isRiding = isDriving;
    this.setWeaponsVisible(!isDriving);

    if (isDriving) {
      this.shadowBlob.visible = false;
      // Proportional scale to fit comfortably inside sports sedan cabin
      this.mesh.scale.set(0.80, 0.80, 0.80);

      // Pelvis grounded back into bucket seat
      this.pelvis.position.set(0, 0.05, 0);
      this.torso.rotation.set(0.16, 0, 0); // Reclined sport driving posture

      // Thighs raised horizontally forward toward pedal box
      this.leftThigh.rotation.set(-1.46, 0, 0.14);
      this.leftShin.rotation.set(1.50, 0, 0);
      this.rightThigh.rotation.set(-1.46, 0, -0.06);
      this.rightShin.rotation.set(1.50, 0, 0);

      // Arms raised forward gripping steering wheel at 9 and 3 o'clock
      this.leftUpperArm.rotation.set(-0.90, 0.22, -0.25);
      this.leftForeArm.rotation.set(-0.52, -0.20, 0);
      this.rightUpperArm.rotation.set(-0.90, -0.22, 0.25);
      this.rightForeArm.rotation.set(-0.52, 0.20, 0);

      this.head.rotation.set(-0.06, 0, 0); // Eye-level forward focus
      this.head.visible = true;
    } else {
      // Restore standing on-foot posture & scale
      this.shadowBlob.visible = true;
      this.mesh.scale.set(1.0, 1.0, 1.0);
      this.pelvis.position.set(0, 0.98, 0);
      this.torso.rotation.set(0, 0, 0);

      this.leftUpperArm.rotation.set(0, 0, 0);
      this.leftForeArm.rotation.set(0, 0, 0);
      this.rightUpperArm.rotation.set(0, 0, 0);
      this.rightForeArm.rotation.set(0, 0, 0);

      this.leftThigh.rotation.set(0, 0, 0);
      this.leftShin.rotation.set(0, 0, 0);
      this.rightThigh.rotation.set(0, 0, 0);
      this.rightShin.rotation.set(0, 0, 0);
      this.head.rotation.set(0, 0, 0);
      this.head.visible = true;
    }
  }

  /**
   * Authentic Haryana Murrah Buffalo riding posture astride the buffalo's back
   */
  setBuffaloRidingPose(isRiding) {
    this.isRiding = isRiding;
    this.setWeaponsVisible(!isRiding);

    if (isRiding) {
      this.shadowBlob.visible = false;
      this.mesh.scale.set(0.92, 0.92, 0.92);

      // Pelvis seated on buffalo back
      this.pelvis.position.set(0, 0.22, 0);
      this.torso.rotation.set(0.18, 0, 0); // Leaning forward into the ride

      // Wide spread legs gripping buffalo flank
      this.leftThigh.rotation.set(-0.72, 0.32, -0.42);
      this.leftShin.rotation.set(1.28, 0, 0);
      this.rightThigh.rotation.set(-0.72, -0.32, 0.42);
      this.rightShin.rotation.set(1.28, 0, 0);

      // Arms extending forward to grip reins / horns
      this.leftUpperArm.rotation.set(-0.75, 0.22, 0.12);
      this.leftForeArm.rotation.set(-0.48, 0, 0);
      this.rightUpperArm.rotation.set(-0.75, -0.22, -0.12);
      this.rightForeArm.rotation.set(-0.48, 0, 0);

      this.head.rotation.set(-0.08, 0, 0);
      this.head.visible = true;
    } else {
      // Restore standing on-foot posture & scale
      this.shadowBlob.visible = true;
      this.mesh.scale.set(1.0, 1.0, 1.0);
      this.pelvis.position.set(0, 0.98, 0);
      this.torso.rotation.set(0, 0, 0);

      this.leftUpperArm.rotation.set(0, 0, 0);
      this.leftForeArm.rotation.set(0, 0, 0);
      this.rightUpperArm.rotation.set(0, 0, 0);
      this.rightForeArm.rotation.set(0, 0, 0);

      this.leftThigh.rotation.set(0, 0, 0);
      this.leftShin.rotation.set(0, 0, 0);
      this.rightThigh.rotation.set(0, 0, 0);
      this.rightShin.rotation.set(0, 0, 0);
      this.head.rotation.set(0, 0, 0);
      this.head.visible = true;
    }
  }

  /**
   * Seated military pilot posture inside utility helicopter cockpit
   */
  setHelicopterPilotPose(isPiloting) {
    this.isRiding = isPiloting;
    this.setWeaponsVisible(!isPiloting);

    if (isPiloting) {
      this.shadowBlob.visible = false;
      // Proportional scale to fit cockpit bucket seat and align with cyclic & collective
      this.mesh.scale.set(0.78, 0.78, 0.78);

      // Pelvis seated on seat cushion
      this.pelvis.position.set(0, 0.08, 0);
      this.torso.rotation.set(0.06, 0, 0); // Upright tactical flight posture

      // Legs bent forward into footwell pedals
      this.leftThigh.rotation.set(-1.42, 0, 0.12);
      this.leftShin.rotation.set(1.48, 0, 0);
      this.rightThigh.rotation.set(-1.42, 0, -0.06);
      this.rightShin.rotation.set(1.48, 0, 0);

      // Left hand rests down-left on collective pitch lever
      this.leftUpperArm.rotation.set(-0.62, 0.26, -0.20);
      this.leftForeArm.rotation.set(-0.55, -0.16, 0);

      // Right hand extends forward to grip center cyclic control stick
      this.rightUpperArm.rotation.set(-0.76, -0.16, 0.14);
      this.rightForeArm.rotation.set(-0.62, 0.22, 0);

      this.head.rotation.set(-0.04, 0, 0);
      this.head.visible = true;
    } else {
      // Restore standing on-foot posture & scale
      this.shadowBlob.visible = true;
      this.mesh.scale.set(1.0, 1.0, 1.0);
      this.pelvis.position.set(0, 0.98, 0);
      this.torso.rotation.set(0, 0, 0);

      this.leftUpperArm.rotation.set(0, 0, 0);
      this.leftForeArm.rotation.set(0, 0, 0);
      this.rightUpperArm.rotation.set(0, 0, 0);
      this.rightForeArm.rotation.set(0, 0, 0);

      this.leftThigh.rotation.set(0, 0, 0);
      this.leftShin.rotation.set(0, 0, 0);
      this.rightThigh.rotation.set(0, 0, 0);
      this.rightShin.rotation.set(0, 0, 0);
      this.head.rotation.set(0, 0, 0);
      this.head.visible = true;
    }
  }

  /**
   * Authentic Haryana Murrah Buffalo riding posture astride the buffalo's back
   */
  setBuffaloRidingPose(isRiding) {
    this.isRiding = isRiding;
    this.setWeaponsVisible(!isRiding);

    if (isRiding) {
      this.shadowBlob.visible = false;
      this.mesh.scale.set(0.92, 0.92, 0.92);

      // Pelvis seated on buffalo back
      this.pelvis.position.set(0, 0.22, 0);
      this.torso.rotation.set(0.18, 0, 0); // Leaning forward into the ride

      // Wide spread legs gripping buffalo flank
      this.leftThigh.rotation.set(-0.72, 0.32, -0.42);
      this.leftShin.rotation.set(1.28, 0, 0);
      this.rightThigh.rotation.set(-0.72, -0.32, 0.42);
      this.rightShin.rotation.set(1.28, 0, 0);

      // Arms extending forward to grip reins / horns
      this.leftUpperArm.rotation.set(-0.75, 0.22, 0.12);
      this.leftForeArm.rotation.set(-0.48, 0, 0);
      this.rightUpperArm.rotation.set(-0.75, -0.22, -0.12);
      this.rightForeArm.rotation.set(-0.48, 0, 0);

      this.head.rotation.set(-0.08, 0, 0);
      this.head.visible = true;
    } else {
      // Restore standing on-foot posture & scale
      this.shadowBlob.visible = true;
      this.mesh.scale.set(1.0, 1.0, 1.0);
      this.pelvis.position.set(0, 0.98, 0);
      this.torso.rotation.set(0, 0, 0);

      this.leftUpperArm.rotation.set(0, 0, 0);
      this.leftForeArm.rotation.set(0, 0, 0);
      this.rightUpperArm.rotation.set(0, 0, 0);
      this.rightForeArm.rotation.set(0, 0, 0);

      this.leftThigh.rotation.set(0, 0, 0);
      this.leftShin.rotation.set(0, 0, 0);
      this.rightThigh.rotation.set(0, 0, 0);
      this.rightShin.rotation.set(0, 0, 0);
      this.head.rotation.set(0, 0, 0);
      this.head.visible = true;
    }
  }

  equipWeaponModel(model, weaponId) {
    this.activeWeaponId = weaponId;
    if (!this.weaponHolder) return;

    // Detach muzzle flash before removing old weapon model
    if (this.muzzleFlashMesh && this.muzzleFlashMesh.parent) {
      this.muzzleFlashMesh.parent.remove(this.muzzleFlashMesh);
    }

    // Remove old weapon models from weaponHolder
    while (this.weaponHolder.children.length > 0) {
      const child = this.weaponHolder.children[0];
      this.weaponHolder.remove(child);
    }

    if (model) {
      if (weaponId === 'pistol') {
        model.position.set(0, 0.02, 0.08);
        model.rotation.set(-Math.PI / 2, 0, 0);
      } else if (weaponId === 'assault_rifle') {
        model.position.set(0, 0.04, 0.16);
        model.rotation.set(-Math.PI / 2, 0, 0);
      } else if (weaponId === 'sniper_rifle') {
        model.position.set(0, 0.04, 0.22);
        model.rotation.set(-Math.PI / 2, 0, 0);
      }
      this.weaponHolder.add(model);
      this.activeWeaponModel = model;

      // Attach muzzle flash to designated muzzle anchor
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
   * Kinematic update with natural limb flexion, knee bending & weight shifts
   */
  update(delta, input, cameraAngle, buildingsManager) {
    // If riding, the motorcycle physics controls the player position
    if (this.isRiding) {
      return;
    }

    const moveInput = input.getMovement();

    // 1. Heading vector relative to camera
    const moveVector = new THREE.Vector3();

    if (this.isAiming) {
      // While aiming, lock character heading forward towards camera direction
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

    // Smooth heading rotation when not aiming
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
    let nextX = this.position.x + this.velocity.x * delta;
    let nextZ = this.position.z + this.velocity.z * delta;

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

    // Ground check (riverbank elevation slope, school multi-storey floors & staircases)
    let groundHeight = 0.0;
    if (this.position.x > 135) {
      const factor = Math.min(1.0, (this.position.x - 135) / 60);
      groundHeight = -factor * 3.8;
      if (Math.abs(this.position.z) < 3.2 && this.position.x >= 144 && this.position.x <= 178) {
        groundHeight = -0.95; // Dock height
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

    // 5. Procedural Anatomical Limb Animation
    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    this.moveSpeed = horizontalSpeed;

    if (this.isSwimming) {
      this.animTime += delta * 7.0;
      const stroke = Math.sin(this.animTime);
      this.leftUpperArm.rotation.set(-Math.PI / 2 + stroke * 0.7, 0.3, 0.2);
      this.rightUpperArm.rotation.set(-Math.PI / 2 - stroke * 0.7, -0.3, -0.2);
      this.leftForeArm.rotation.x = -0.4;
      this.rightForeArm.rotation.x = -0.4;
      this.leftThigh.rotation.x = Math.sin(this.animTime * 2.2) * 0.35;
      this.rightThigh.rotation.x = -Math.sin(this.animTime * 2.2) * 0.35;
      this.torso.rotation.x = 0.55;
      return;
    }

    if (this.isGrounded && horizontalSpeed > 0.2) {
      const isSprint = moveInput.sprint && horizontalSpeed > 7.0;
      const animFreq = isSprint ? 14.0 : 9.5;
      this.animTime += delta * animFreq;

      const legCycle = Math.sin(this.animTime);
      const armCycle = Math.cos(this.animTime);

      // Thigh & Shin kinematics (Knee bending)
      const thighSwing = legCycle * (isSprint ? 0.95 : 0.65);
      this.leftThigh.rotation.x = thighSwing;
      this.rightThigh.rotation.x = -thighSwing;

      // Natural knee flexion on backstroke
      this.leftShin.rotation.x = legCycle < 0 ? Math.abs(legCycle) * (isSprint ? 1.2 : 0.8) : 0;
      this.rightShin.rotation.x = legCycle > 0 ? Math.abs(legCycle) * (isSprint ? 1.2 : 0.8) : 0;

      // Arm swing with natural elbow flexion
      const armSwing = armCycle * (isSprint ? 0.85 : 0.55);
      this.leftUpperArm.rotation.x = -armSwing;
      this.rightUpperArm.rotation.x = armSwing;
      this.leftForeArm.rotation.x = -0.3 - Math.abs(armSwing) * 0.4;
      this.rightForeArm.rotation.x = -0.3 - Math.abs(armSwing) * 0.4;

      // Forward chest lean on sprint + hip bounce
      this.torso.rotation.x = isSprint ? 0.22 : 0.08;
      this.pelvis.position.y = 0.98 + Math.abs(Math.sin(this.animTime * 2)) * (isSprint ? 0.10 : 0.06);
    } else if (!this.isGrounded) {
      // Dynamic mid-air jump pose
      this.leftThigh.rotation.x = -0.65;
      this.leftShin.rotation.x = 0.95;
      this.rightThigh.rotation.x = 0.45;
      this.rightShin.rotation.x = 0.2;

      this.leftUpperArm.rotation.x = -1.1;
      this.leftForeArm.rotation.x = -0.6;
      this.rightUpperArm.rotation.x = -1.1;
      this.rightForeArm.rotation.x = -0.6;

      this.torso.rotation.x = -0.1;
      this.pelvis.position.y = 0.98;
    } else {
      // Idle state with natural breathing & relaxed posture
      this.animTime += delta * 2.2;

      this.leftThigh.rotation.x = THREE.MathUtils.lerp(this.leftThigh.rotation.x, 0, 0.18);
      this.rightThigh.rotation.x = THREE.MathUtils.lerp(this.rightThigh.rotation.x, 0, 0.18);
      this.leftShin.rotation.x = THREE.MathUtils.lerp(this.leftShin.rotation.x, 0, 0.18);
      this.rightShin.rotation.x = THREE.MathUtils.lerp(this.rightShin.rotation.x, 0, 0.18);

      this.leftUpperArm.rotation.x = THREE.MathUtils.lerp(this.leftUpperArm.rotation.x, 0.05, 0.18);
      this.rightUpperArm.rotation.x = THREE.MathUtils.lerp(this.rightUpperArm.rotation.x, 0.05, 0.18);
      this.leftForeArm.rotation.x = THREE.MathUtils.lerp(this.leftForeArm.rotation.x, -0.15, 0.18);
      this.rightForeArm.rotation.x = THREE.MathUtils.lerp(this.rightForeArm.rotation.x, -0.15, 0.18);

      this.torso.rotation.x = 0;
      this.pelvis.position.y = 0.98 + Math.sin(this.animTime) * 0.02;
    }

    // 6. Combat Aim Arm & Upper-Body Override
    if (this.isAiming) {
      const aimP = this.aimPitch;
      const recoil = this.recoilOffset;

      // Right arm raises forward and points weapon
      this.rightUpperArm.rotation.set(-Math.PI / 2 + aimP - recoil, 0, -0.14);
      this.rightForeArm.rotation.set(-0.12, 0, 0);

      if (this.activeWeaponId === 'assault_rifle' || this.activeWeaponId === 'sniper_rifle') {
        // Two-handed rifle support grip
        this.leftUpperArm.rotation.set(-Math.PI / 2.2 + aimP, 0.44, 0.35);
        this.leftForeArm.rotation.set(-0.52, -0.28, 0);
      } else {
        // Two-handed pistol support grip
        this.leftUpperArm.rotation.set(-Math.PI / 2.3 + aimP, 0.32, 0.22);
        this.leftForeArm.rotation.set(-0.35, -0.18, 0);
      }

      this.recoilOffset = THREE.MathUtils.lerp(this.recoilOffset, 0, delta * 14.0);
    }
  }

  takeDamage(amount) {
    if (this.isDead) return 0;

    this.health = Math.max(0, this.health - amount);
    this.onHealthChanged?.(this.health, this.maxHealth);
    this.onDamaged?.(amount);

    // Stagger / damage flinch
    if (this.torso) {
      this.torso.rotation.x = -0.28;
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
    this.mesh.rotation.x = -Math.PI / 2; // Collapse to ground
    this.onDied?.();
  }

  setOutfit(outfitName) {
    this.currentOutfit = outfitName;
    const isSwim = outfitName === 'SWIMWEAR';
    if (!this.materials) return;

    if (this.chestMesh) this.chestMesh.material = isSwim ? this.materials.skinMat : this.materials.jacketMat;
    if (this.innerTee) this.innerTee.visible = !isSwim;
    if (this.gamchaStrap) this.gamchaStrap.visible = !isSwim;
    if (this.gamchaFrontTail) this.gamchaFrontTail.visible = !isSwim;
    if (this.leftUpperMesh) this.leftUpperMesh.material = isSwim ? this.materials.skinMat : this.materials.jacketMat;
    if (this.rightUpperMesh) this.rightUpperMesh.material = isSwim ? this.materials.skinMat : this.materials.jacketMat;
    if (this.leftThighMesh) this.leftThighMesh.material = isSwim ? this.materials.swimShortsMat : this.materials.jeansMat;
    if (this.rightThighMesh) this.rightThighMesh.material = isSwim ? this.materials.swimShortsMat : this.materials.jeansMat;
    if (this.leftShinMesh) this.leftShinMesh.material = isSwim ? this.materials.skinMat : this.materials.jeansMat;
    if (this.rightShinMesh) this.rightShinMesh.material = isSwim ? this.materials.skinMat : this.materials.jeansMat;
  }

  holsterWeapons() {
    this.isAiming = false;
    this.activeWeaponId = null;
    if (this.weaponHolder) {
      this.weaponHolder.children.forEach(c => {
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
