import * as THREE from 'three';

/**
 * Buffalo represents a procedural 3D Haryana Murrah Buffalo.
 * Features an authentic robust jet-black body, sweeping curved horns,
 * articulated walking legs, swishing tail, and autonomous grazing/wandering AI.
 * Supports chaining to a wooden stake and interactive liberation.
 */
export class Buffalo {
  constructor(scene, position, rotationY = 0, name = 'Murrah Buffalo') {
    this.scene = scene;
    this.name = name;
    this.initialPosition = position.clone();
    this.position = position.clone();
    this.rotationY = rotationY;

    this.isChained = true;
    this.wanderTimer = 0;
    this.wanderSpeed = 1.4;
    this.wanderAngle = rotationY;
    this.targetAngle = rotationY;
    this.animTime = Math.random() * 10;

    // Playable Buffalo Riding Kinematics
    this.heading = rotationY;
    this.speed = 0;
    this.maxWalkSpeed = 4.2;
    this.maxTrotSpeed = 8.5;
    this.maxGallopSpeed = 12.8;
    this.reverseSpeed = 2.8;
    this.turnSpeed = 2.0;
    this.acceleration = 3.4;
    this.braking = 5.2;
    this.velocity = new THREE.Vector3();
    this.isMounted = false;
    this.mountedPlayer = null;
    this.groundY = position.y;
    this.isRideable = true;
    this.stamina = 100;
    this.lastHoofStepTime = 0;

    // Movement bounds within field (stay within wheat parcel around x: -120, z: 65)
    this.bounds = {
      minX: -150, maxX: -85,
      minZ: 30, maxZ: 100
    };

    this.mesh = new THREE.Group();
    this.riderAnchor = new THREE.Group();
    this.initModel();
    this.initChainsAndStake();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotationY;
    this.scene.add(this.mesh);
  }

  initModel() {
    // Murrah Buffalo Hide Materials
    const hideMat = new THREE.MeshStandardMaterial({
      color: 0x18191c,
      roughness: 0.82,
      metalness: 0.08
    });

    const underbellyMat = new THREE.MeshStandardMaterial({
      color: 0x222428,
      roughness: 0.88
    });

    const hornMat = new THREE.MeshStandardMaterial({
      color: 0x27272a,
      roughness: 0.45,
      metalness: 0.2
    });

    const hoofMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.55
    });

    const snoutMat = new THREE.MeshStandardMaterial({
      color: 0x2d3139,
      roughness: 0.75
    });

    const eyeMat = new THREE.MeshStandardMaterial({
      color: 0x09090b,
      roughness: 0.1,
      metalness: 0.9
    });

    // 1. Torso / Barrel Chest
    this.torso = new THREE.Group();
    this.torso.position.set(0, 1.05, 0);

    const bodyGeo = new THREE.BoxGeometry(0.95, 0.90, 1.85);
    const bodyMesh = new THREE.Mesh(bodyGeo, hideMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    this.torso.add(bodyMesh);

    // Rounded shoulders / hump
    const humpGeo = new THREE.BoxGeometry(0.85, 0.40, 0.75);
    const humpMesh = new THREE.Mesh(humpGeo, hideMat);
    humpMesh.position.set(0, 0.45, 0.35);
    humpMesh.castShadow = true;
    this.torso.add(humpMesh);

    // Underbelly contour
    const bellyGeo = new THREE.BoxGeometry(0.88, 0.35, 1.45);
    const bellyMesh = new THREE.Mesh(bellyGeo, underbellyMat);
    bellyMesh.position.set(0, -0.32, -0.05);
    this.torso.add(bellyMesh);

    // Rider Mount Anchor (Positions seated rider on back hump)
    this.riderAnchor.position.set(0, 0.45, -0.15);
    this.torso.add(this.riderAnchor);

    this.mesh.add(this.torso);

    // 2. Neck and Head Assembly
    this.neckGroup = new THREE.Group();
    this.neckGroup.position.set(0, 0.28, 0.85);
    this.neckGroup.rotation.x = -0.25; // Slightly lowered when chained

    const neckGeo = new THREE.BoxGeometry(0.65, 0.65, 0.60);
    const neckMesh = new THREE.Mesh(neckGeo, hideMat);
    neckMesh.position.set(0, 0.12, 0.2);
    neckMesh.castShadow = true;
    this.neckGroup.add(neckMesh);

    // Head
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.22, 0.50);

    const headGeo = new THREE.BoxGeometry(0.52, 0.50, 0.65);
    const headMesh = new THREE.Mesh(headGeo, hideMat);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Broad Snout & Nostrils
    const snoutGeo = new THREE.BoxGeometry(0.44, 0.32, 0.36);
    const snoutMesh = new THREE.Mesh(snoutGeo, snoutMat);
    snoutMesh.position.set(0, -0.12, 0.42);
    snoutMesh.castShadow = true;
    this.headGroup.add(snoutMesh);

    // Nostril recesses
    [-0.10, 0.10].forEach((nx) => {
      const nostril = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.05), eyeMat);
      nostril.position.set(nx, -0.10, 0.60);
      this.headGroup.add(nostril);
    });

    // Eyes
    [-0.27, 0.27].forEach((ex) => {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), eyeMat);
      eye.position.set(ex, 0.10, 0.12);
      this.headGroup.add(eye);
    });

    // Ears (Drooping sideways)
    [-0.35, 0.35].forEach((earX) => {
      const earGeo = new THREE.BoxGeometry(0.24, 0.08, 0.10);
      const earMesh = new THREE.Mesh(earGeo, hideMat);
      earMesh.position.set(earX, 0.15, -0.05);
      earMesh.rotation.z = (earX > 0 ? -1 : 1) * 0.35;
      earMesh.rotation.y = (earX > 0 ? -1 : 1) * 0.2;
      this.headGroup.add(earMesh);
    });

    // Iconic Murrah Buffalo Curved Horns (Curling back, outward and upward)
    [-1, 1].forEach((side) => {
      const hornGroup = new THREE.Group();
      hornGroup.position.set(side * 0.22, 0.28, -0.05);

      // Segment 1: Base extending outward & backward
      const baseGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.32, 8);
      baseGeo.rotateZ(side * 0.9);
      baseGeo.rotateX(-0.5);
      const baseMesh = new THREE.Mesh(baseGeo, hornMat);
      baseMesh.castShadow = true;
      hornGroup.add(baseMesh);

      // Segment 2: Hook curving inward & upward
      const tipGeo = new THREE.CylinderGeometry(0.02, 0.08, 0.28, 8);
      tipGeo.rotateZ(side * -0.4);
      tipGeo.rotateX(0.7);
      const tipMesh = new THREE.Mesh(tipGeo, hornMat);
      tipMesh.position.set(side * 0.24, 0.16, -0.15);
      tipMesh.castShadow = true;
      hornGroup.add(tipMesh);

      this.headGroup.add(hornGroup);
    });

    this.neckGroup.add(this.headGroup);
    this.torso.add(this.neckGroup);

    // 3. Four Articulated Legs
    this.legs = {};
    const legConfigs = [
      { id: 'FL', x: -0.34, z: 0.55 },
      { id: 'FR', x: 0.34, z: 0.55 },
      { id: 'RL', x: -0.34, z: -0.65 },
      { id: 'RR', x: 0.34, z: -0.65 },
    ];

    legConfigs.forEach((cfg) => {
      const legRoot = new THREE.Group();
      legRoot.position.set(cfg.x, 0.65, cfg.z);

      // Upper thigh
      const thighGeo = new THREE.BoxGeometry(0.24, 0.42, 0.26);
      const thighMesh = new THREE.Mesh(thighGeo, hideMat);
      thighMesh.position.set(0, -0.12, 0);
      thighMesh.castShadow = true;
      legRoot.add(thighMesh);

      // Lower shin
      const shinGeo = new THREE.BoxGeometry(0.18, 0.40, 0.20);
      const shinMesh = new THREE.Mesh(shinGeo, hideMat);
      shinMesh.position.set(0, -0.42, 0);
      shinMesh.castShadow = true;
      legRoot.add(shinMesh);

      // Dark solid hoof
      const hoofGeo = new THREE.BoxGeometry(0.20, 0.12, 0.24);
      const hoofMesh = new THREE.Mesh(hoofGeo, hoofMat);
      hoofMesh.position.set(0, -0.62, 0.02);
      hoofMesh.castShadow = true;
      legRoot.add(hoofMesh);

      this.mesh.add(legRoot);
      this.legs[cfg.id] = legRoot;
    });

    // 4. Swishing Tail
    this.tailGroup = new THREE.Group();
    this.tailGroup.position.set(0, 0.30, -0.92);

    const tailGeo = new THREE.CylinderGeometry(0.035, 0.045, 0.65, 6);
    tailGeo.rotateX(0.25);
    const tailMesh = new THREE.Mesh(tailGeo, hideMat);
    tailMesh.position.set(0, -0.30, -0.08);
    this.tailGroup.add(tailMesh);

    // Bushy tuft at end
    const tuftGeo = new THREE.ConeGeometry(0.09, 0.24, 6);
    tuftGeo.rotateX(Math.PI);
    const tuftMesh = new THREE.Mesh(tuftGeo, hoofMat);
    tuftMesh.position.set(0, -0.62, -0.16);
    this.tailGroup.add(tuftMesh);

    this.torso.add(this.tailGroup);
  }

  initChainsAndStake() {
    this.chainGroup = new THREE.Group();

    // Wooden Tether Stake driven into ground
    const stakeMat = new THREE.MeshStandardMaterial({ color: 0x4a3319, roughness: 0.9 });
    const stakeGeo = new THREE.CylinderGeometry(0.09, 0.11, 1.15, 8);
    const stakeMesh = new THREE.Mesh(stakeGeo, stakeMat);
    stakeMesh.position.set(0, 0.55, 1.45);
    stakeMesh.castShadow = true;
    this.chainGroup.add(stakeMesh);

    // Iron ring around stake
    const ironMat = new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.85, roughness: 0.3 });
    const ringGeo = new THREE.TorusGeometry(0.12, 0.03, 8, 16);
    ringGeo.rotateX(Math.PI / 2);
    const ringMesh = new THREE.Mesh(ringGeo, ironMat);
    ringMesh.position.set(0, 0.65, 1.45);
    this.chainGroup.add(ringMesh);

    // Visible chain links from buffalo halter (headGroup) to stake
    this.chainLinks = [];
    const linkCount = 7;
    for (let i = 0; i < linkCount; i++) {
      const linkGeo = new THREE.TorusGeometry(0.065, 0.02, 6, 12);
      if (i % 2 === 1) linkGeo.rotateY(Math.PI / 2);
      const linkMesh = new THREE.Mesh(linkGeo, ironMat);
      const t = i / (linkCount - 1);
      // Spline from neck to stake
      const lx = 0;
      const ly = THREE.MathUtils.lerp(1.2, 0.65, t) - Math.sin(t * Math.PI) * 0.25;
      const lz = THREE.MathUtils.lerp(0.85, 1.45, t);
      linkMesh.position.set(lx, ly, lz);
      this.chainGroup.add(linkMesh);
      this.chainLinks.push(linkMesh);
    }

    // Halter rope around snout
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.95 });
    const halterMesh = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.40), ropeMat);
    halterMesh.position.set(0, 0.32, 0.35);
    this.chainGroup.add(halterMesh);

    this.mesh.add(this.chainGroup);
  }

  release() {
    if (!this.isChained) return false;

    this.isChained = false;

    // Drop and hide chain links
    if (this.chainGroup) {
      this.scene.remove(this.chainGroup);
      this.mesh.remove(this.chainGroup);
    }

    // Lift head up happily
    if (this.neckGroup) {
      this.neckGroup.rotation.x = 0.08;
    }

    // Set initial wander heading
    this.wanderAngle = this.rotationY + (Math.random() - 0.5) * 1.5;
    this.targetAngle = this.wanderAngle;
    this.wanderTimer = 3.0;

    return true;
  }

  canInteract(playerPos, radius = 2.8) {
    if (!this.isChained) return false;
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    return Math.hypot(dx, dz) <= radius;
  }

  canMount(playerPos, radius = 3.2) {
    if (this.isChained || this.isMounted) return false;
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    return Math.hypot(dx, dz) <= radius;
  }

  canExit() {
    return true;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getDriveStatus() {
    if (!this.isMounted) return 'IDLE';
    const s = Math.abs(this.speed);
    if (s > 9.5) return 'GALLOP';
    if (s > 4.5) return 'TROT';
    if (s > 0.3) return 'WALK';
    if (this.speed < -0.2) return 'REVERSE';
    return 'STAND';
  }

  mount(player) {
    this.isMounted = true;
    this.mountedPlayer = player;
    this.speed = 0;
    this.velocity.set(0, 0, 0);

    // Detach player from current parent and attach to buffalo rider anchor
    if (player.mesh.parent) {
      player.mesh.parent.remove(player.mesh);
    }
    player.mesh.position.set(0, 0, 0);
    player.mesh.rotation.set(0, 0, 0);
    this.riderAnchor.add(player.mesh);

    player.setBuffaloRidingPose(true);
    player.mesh.visible = true;
  }

  dismount(player, scene) {
    this.isMounted = false;
    this.mountedPlayer = null;
    this.speed = 0;
    this.velocity.set(0, 0, 0);

    // Detach player from rider anchor and re-add to scene
    this.riderAnchor.remove(player.mesh);
    scene.add(player.mesh);

    // Safe side dismount offset
    const dismountOffset = new THREE.Vector3(-1.8, 0, 0);
    dismountOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.heading);

    player.position.set(this.position.x + dismountOffset.x, this.groundY, this.position.z + dismountOffset.z);
    player.mesh.position.copy(player.position);
    player.mesh.rotation.set(0, this.heading, 0);
    player.velocity.set(0, 0, 0);

    player.setBuffaloRidingPose(false);
    player.mesh.visible = true;

    // Reset wander timer
    this.wanderTimer = 2.0;
  }

  reset() {
    this.isChained = true;
    this.isMounted = false;
    this.speed = 0;
    this.velocity.set(0, 0, 0);
    this.position.copy(this.initialPosition);
    this.mesh.position.copy(this.position);
    this.heading = this.rotationY;
    this.mesh.rotation.y = this.rotationY;
    this.wanderAngle = this.rotationY;
    this.targetAngle = this.rotationY;

    if (this.chainGroup && !this.mesh.children.includes(this.chainGroup)) {
      this.mesh.add(this.chainGroup);
    }
    if (this.neckGroup) {
      this.neckGroup.rotation.x = -0.25;
    }
  }

  takeDamage(amount, hitPoint = null) {
    this.speed *= 0.3;
  }

  applyImpact(impactVelocity, pushDirection = null, audioManager = null) {
    this.speed *= 0.2;
    audioManager?.playGuardGroan();
    if (pushDirection) {
      this.position.addScaledVector(pushDirection, 0.4);
      this.mesh.position.copy(this.position);
    }
  }

  update(delta, inputManager = null, buildingsManager = null, audioManager = null) {
    this.animTime += delta;

    // 1. Chained state: gentle breathing & idle shifts
    if (this.isChained) {
      const breath = Math.sin(this.animTime * 2.2) * 0.02;
      this.torso.scale.set(1 + breath, 1 + breath, 1);
      this.neckGroup.rotation.y = Math.sin(this.animTime * 0.8) * 0.08;
      this.tailGroup.rotation.z = Math.sin(this.animTime * 3.5) * 0.22;
      return;
    }

    // 2. Player-Mounted Active Riding State
    if (this.isMounted && inputManager) {
      const move = inputManager.getMovement();
      const steer = move.x;
      const throttle = move.y;
      const isSprint = Boolean(inputManager.keys?.sprint || inputManager.keys?.jump || inputManager.touchBoost);

      // Steering
      if (Math.abs(steer) > 0.05) {
        const steerDir = this.speed >= -0.1 ? 1 : -1;
        this.heading -= steer * this.turnSpeed * delta * steerDir;
        this.mesh.rotation.y = this.heading;
      }

      // Acceleration and Braking
      if (throttle > 0.05) {
        const targetSpeed = isSprint ? this.maxGallopSpeed : (throttle > 0.6 ? this.maxTrotSpeed : this.maxWalkSpeed);
        this.speed = THREE.MathUtils.lerp(this.speed, targetSpeed, delta * this.acceleration);
      } else if (throttle < -0.05) {
        this.speed = THREE.MathUtils.lerp(this.speed, -this.reverseSpeed, delta * this.braking);
      } else {
        this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 3.2);
      }

      // Forward step displacement
      const stepX = Math.sin(this.heading) * this.speed * delta;
      const stepZ = Math.cos(this.heading) * this.speed * delta;

      // Building Collision Resolution
      let nextX = this.position.x + stepX;
      let nextZ = this.position.z + stepZ;

      if (buildingsManager) {
        if (!buildingsManager.checkCollision(nextX, this.position.z, 0.9)) {
          this.position.x = nextX;
        } else {
          this.speed *= 0.4;
        }
        if (!buildingsManager.checkCollision(this.position.x, nextZ, 0.9)) {
          this.position.z = nextZ;
        } else {
          this.speed *= 0.4;
        }
      } else {
        this.position.x = nextX;
        this.position.z = nextZ;
      }

      this.velocity.set(stepX / (delta || 0.016), 0, stepZ / (delta || 0.016));
      this.mesh.position.copy(this.position);

      // Dynamic Animated Gait
      const absSpeed = Math.abs(this.speed);
      if (absSpeed > 0.2) {
        const gaitFreq = isSprint ? 13.5 : (absSpeed > 5.0 ? 9.2 : 5.8);
        const legCycle = Math.sin(this.animTime * gaitFreq);
        const legSwing = legCycle * (isSprint ? 0.72 : (absSpeed > 5.0 ? 0.52 : 0.35));

        // Diagonal trot / gallop pairs
        if (this.legs.FL) this.legs.FL.rotation.x = legSwing;
        if (this.legs.RR) this.legs.RR.rotation.x = legSwing;
        if (this.legs.FR) this.legs.FR.rotation.x = -legSwing;
        if (this.legs.RL) this.legs.RL.rotation.x = -legSwing;

        // Torso bouncing & galloping pitch
        const bounceAmount = isSprint ? 0.12 : (absSpeed > 5.0 ? 0.07 : 0.035);
        this.torso.position.y = 1.05 + Math.abs(Math.sin(this.animTime * gaitFreq * 2)) * bounceAmount;
        this.torso.rotation.x = isSprint ? 0.12 : 0.04;

        // Head thrust forward on stride
        if (this.neckGroup) {
          this.neckGroup.rotation.x = 0.08 + Math.sin(this.animTime * gaitFreq) * (isSprint ? 0.14 : 0.06);
        }

        // Tail energetic swish
        this.tailGroup.rotation.z = Math.sin(this.animTime * (gaitFreq * 1.5)) * 0.55;
      } else {
        // Idle mounted posture
        if (this.legs.FL) this.legs.FL.rotation.x = 0;
        if (this.legs.RR) this.legs.RR.rotation.x = 0;
        if (this.legs.FR) this.legs.FR.rotation.x = 0;
        if (this.legs.RL) this.legs.RL.rotation.x = 0;
        this.torso.position.y = 1.05 + Math.sin(this.animTime * 2.0) * 0.02;
        this.torso.rotation.x = 0;
        if (this.neckGroup) this.neckGroup.rotation.x = 0.08;
      }
      return;
    }

    // 3. Autonomous wandering / grazing AI when liberated & unmounted
    this.wanderTimer -= delta;
    if (this.wanderTimer <= 0) {
      this.wanderTimer = 3.5 + Math.random() * 4.0;
      this.targetAngle += (Math.random() - 0.5) * 1.8;
      this.wanderSpeed = 1.0 + Math.random() * 0.8;
    }

    let diff = this.targetAngle - this.wanderAngle;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.wanderAngle += diff * delta * 2.0;
    this.mesh.rotation.y = this.wanderAngle;
    this.heading = this.wanderAngle;

    const forwardX = Math.sin(this.wanderAngle) * this.wanderSpeed * delta;
    const forwardZ = Math.cos(this.wanderAngle) * this.wanderSpeed * delta;

    const nextX = this.position.x + forwardX;
    const nextZ = this.position.z + forwardZ;

    if (nextX < this.bounds.minX || nextX > this.bounds.maxX ||
        nextZ < this.bounds.minZ || nextZ > this.bounds.maxZ) {
      this.targetAngle += Math.PI * 0.75;
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
      this.mesh.position.copy(this.position);
    }

    // Walking animation
    const gaitSpeed = 5.2;
    const legSwing = Math.sin(this.animTime * gaitSpeed) * 0.35;
    if (this.legs.FL) this.legs.FL.rotation.x = legSwing;
    if (this.legs.RR) this.legs.RR.rotation.x = legSwing;
    if (this.legs.FR) this.legs.FR.rotation.x = -legSwing;
    if (this.legs.RL) this.legs.RL.rotation.x = -legSwing;

    this.torso.position.y = 1.05 + Math.abs(Math.sin(this.animTime * gaitSpeed * 2)) * 0.04;
    this.tailGroup.rotation.z = Math.sin(this.animTime * 4.0) * 0.45;
  }
}
