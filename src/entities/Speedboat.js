import * as THREE from 'three';

/**
 * Speedboat represents the high-performance twin-propeller offshore racing boat
 * for the Hodal Ocean Grand Boat Race.
 * Features:
 * - Hydrodynamic V-hull with spray rails and aerodynamic deck
 * - Dual outboard racing motors with tilting steering and propeller spin
 * - Water drag, wave pitch/roll banking, and stern wake foam particle generation
 * - Works on desktop keyboard/mouse and mobile touch joysticks
 */
export class Speedboat {
  constructor(scene, spawnPos = new THREE.Vector3(200, -1.05, 40), spawnHeading = Math.PI / 4, colorHex = 0x2563eb, name = 'Speedboat') {
    this.scene = scene;
    this.position = spawnPos.clone();
    this.heading = spawnHeading;
    this.colorHex = colorHex;
    this.name = name;

    // Kinematics & Hydrodynamics
    this.speed = 0; // m/s
    this.cameraHeadingOffset = Math.PI; // Model faces +Z locally
    this.maxSpeed = 32.0; // ~115 km/h
    this.maxReverseSpeed = 6.0;
    this.acceleration = 18.0;
    this.waterDrag = 0.985;
    this.turnRate = 1.95;
    this.steeringAngle = 0;
    this.maxSteerAngle = 0.52; // ~30 deg
    this.bankAngle = 0;
    this.pitchAngle = 0;
    this.waterY = -1.1; // Ocean water elevation
    this.collisionRadius = 2.4;

    this.isMounted = false;
    this.mountedPlayer = null;
    this.health = 100;
    this.maxHealth = 100;
    this.damageState = 'PRISTINE';

    this.wakeParticles = [];
    this.wakeTimer = 0;

    this.mesh = new THREE.Group();
    this.hullGroup = new THREE.Group();
    this.mesh.add(this.hullGroup);

    this.initBoatModel();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);
  }

  initBoatModel() {
    const hullMat = new THREE.MeshStandardMaterial({ color: this.colorHex, metalness: 0.65, roughness: 0.25 });
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65, roughness: 0.1 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.92, roughness: 0.15 });

    // 1. Lower V-Hull (hydrodynamic bow taper)
    const hullGeo = new THREE.BoxGeometry(2.4, 1.1, 6.5);
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.set(0, 0.45, 0);
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.hullGroup.add(hull);

    // Pointed Bow Nose Wedge
    const bowGeo = new THREE.ConeGeometry(1.2, 2.2, 4);
    bowGeo.rotateX(Math.PI / 2);
    bowGeo.rotateY(Math.PI / 4);
    const bow = new THREE.Mesh(bowGeo, hullMat);
    bow.position.set(0, 0.45, 4.3);
    bow.castShadow = true;
    this.hullGroup.add(bow);

    // 2. White Top Deck
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.2, 5.8), deckMat);
    deck.position.set(0, 1.05, 0.2);
    this.hullGroup.add(deck);

    // 3. Cockpit Well & Sport Bucket Seats
    const cockpitWell = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 2.4), trimMat);
    cockpitWell.position.set(0, 0.9, -0.2);
    this.hullGroup.add(cockpitWell);

    // Driver & Passenger Sport Seats
    [-0.45, 0.45].forEach(sx => {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      seat.position.set(sx, 1.25, -0.4);
      seat.castShadow = true;
      this.hullGroup.add(seat);
    });

    // 4. Tinted Curved Windshield
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.55, 0.08), glassMat);
    windshield.position.set(0, 1.45, 0.9);
    windshield.rotation.x = -0.35;
    this.hullGroup.add(windshield);

    // 5. Steering Helm & Dashboard
    const helm = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.03, 8, 16), chromeMat);
    helm.position.set(-0.45, 1.35, 0.7);
    helm.rotation.x = 0.5;
    this.hullGroup.add(helm);

    // 6. Dual Outboard Motors on Stern Transom
    this.motorsGroup = new THREE.Group();
    [-0.6, 0.6].forEach(mx => {
      const motor = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.55), trimMat);
      motor.position.set(mx, 0.7, -3.4);
      motor.castShadow = true;
      this.motorsGroup.add(motor);

      // Propeller Hub
      const prop = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.15, 8), chromeMat);
      prop.rotation.x = Math.PI / 2;
      prop.position.set(mx, 0.35, -3.7);
      this.motorsGroup.add(prop);
    });
    this.hullGroup.add(this.motorsGroup);

    // Navigation Bow Lights (Red Port, Green Starboard)
    const portLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.15), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    portLight.position.set(-1.1, 1.15, 3.8);
    this.hullGroup.add(portLight);

    const stbdLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.15), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    stbdLight.position.set(1.1, 1.15, 3.8);
    this.hullGroup.add(stbdLight);
  }

  enter(player) {
    this.isMounted = true;
    this.mountedPlayer = player;
    player.mesh.visible = false;
  }

  exit(player, scene) {
    this.isMounted = false;
    this.mountedPlayer = null;
    this.speed = 0;

    const dockPos = new THREE.Vector3(this.position.x - 2.5, 0.2, this.position.z);
    player.position.copy(dockPos);
    player.mesh.position.copy(player.position);
    player.mesh.visible = true;
  }

  takeDamage(amount) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.damageState = 'DISABLED';
      this.speed = 0;
    } else if (this.health < 40) {
      this.damageState = 'CRITICAL';
    } else if (this.health < 75) {
      this.damageState = 'DAMAGED';
    }
  }

  update(delta, input = null, audioManager = null) {
    // 1. Controls
    if (this.isMounted && input) {
      const move = input.getMovement();
      const throttle = move.y;
      const steer = -move.x;

      if (throttle > 0.05) {
        this.speed = Math.min(this.maxSpeed, this.speed + this.acceleration * delta * throttle);
      } else if (throttle < -0.05) {
        if (this.speed > 0.5) {
          this.speed = Math.max(0, this.speed - this.acceleration * 1.5 * delta);
        } else {
          this.speed = Math.max(-this.maxReverseSpeed, this.speed - this.acceleration * 0.5 * delta);
        }
      } else {
        this.speed *= Math.pow(this.waterDrag, delta * 60);
        if (Math.abs(this.speed) < 0.1) this.speed = 0;
      }

      // Dynamic Steering
      const targetSteer = steer * this.maxSteerAngle;
      this.steeringAngle = THREE.MathUtils.lerp(this.steeringAngle, targetSteer, delta * 7.0);

      if (Math.abs(this.speed) > 0.2) {
        const turnDir = this.speed >= 0 ? 1 : -1;
        this.heading += this.steeringAngle * this.turnRate * turnDir * delta * Math.min(1.5, Math.abs(this.speed) / 10);
        this.mesh.rotation.y = this.heading;
      }

      // Swivel outboard engines with steering
      if (this.motorsGroup) {
        this.motorsGroup.rotation.y = -this.steeringAngle * 0.8;
      }
    } else {
      this.speed *= Math.pow(this.waterDrag, delta * 60);
      if (Math.abs(this.speed) < 0.05) this.speed = 0;
    }

    // 2. Dynamic Pitch (Bow rise on acceleration) & Roll Bank into turns
    const speedRatio = Math.min(1.0, Math.abs(this.speed) / this.maxSpeed);
    const targetPitch = this.speed > 1.0 ? (0.04 + speedRatio * 0.12) : 0;
    this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, targetPitch, delta * 6.0);
    this.hullGroup.rotation.x = this.pitchAngle;

    const targetBank = -this.steeringAngle * speedRatio * 0.45;
    this.bankAngle = THREE.MathUtils.lerp(this.bankAngle, targetBank, delta * 8.0);
    this.hullGroup.rotation.z = this.bankAngle;

    // 3. Water Displacement & Gentle Wave Bob
    const waveBob = Math.sin(Date.now() * 0.003 + this.position.x * 0.05) * 0.08;
    this.position.y = this.waterY + waveBob;

    // 4. Proposed Translation
    const forwardX = Math.sin(this.heading);
    const forwardZ = Math.cos(this.heading);
    this.position.x += forwardX * this.speed * delta;
    this.position.z += forwardZ * this.speed * delta;
    this.mesh.position.copy(this.position);

    // 5. Stern Wake Wave Foam Particles
    if (Math.abs(this.speed) > 2.5) {
      this.wakeTimer += delta;
      if (this.wakeTimer > 0.06) {
        this.wakeTimer = 0;
        this.spawnWakeParticle();
      }
    }

    this.updateWakeParticles(delta);
  }

  spawnWakeParticle() {
    const sternWorld = new THREE.Vector3(0, 0.1, -3.4).applyMatrix4(this.hullGroup.matrixWorld);
    const pGeo = new THREE.CircleGeometry(0.35 + Math.random() * 0.3, 6);
    pGeo.rotateX(-Math.PI / 2);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.65 });
    const mesh = new THREE.Mesh(pGeo, pMat);
    mesh.position.set(
      sternWorld.x + (Math.random() - 0.5) * 0.8,
      this.waterY + 0.04,
      sternWorld.z + (Math.random() - 0.5) * 0.8
    );
    this.scene.add(mesh);

    this.wakeParticles.push({
      mesh,
      life: 0.65,
      maxLife: 0.65,
      scaleSpeed: 2.2
    });
  }

  updateWakeParticles(delta) {
    for (let i = this.wakeParticles.length - 1; i >= 0; i--) {
      const p = this.wakeParticles[i];
      p.life -= delta;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.wakeParticles.splice(i, 1);
        continue;
      }
      const scale = 1.0 + (1.0 - p.life / p.maxLife) * p.scaleSpeed;
      p.mesh.scale.set(scale, scale, scale);
      p.mesh.material.opacity = (p.life / p.maxLife) * 0.6;
    }
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getGear() {
    if (!this.isMounted) return 'P';
    if (this.speed < -0.5) return 'R';
    if (Math.abs(this.speed) < 0.5) return 'N';
    return 'FWD';
  }

  getDriveStatus() {
    if (!this.isMounted) return 'DOCKED';
    if (this.speed > 0.5) return 'THROTTLE';
    if (this.speed < -0.5) return 'REVERSE';
    return 'IDLE';
  }

  canInteract(playerPos) {
    if (!playerPos) return false;
    return this.position.distanceTo(playerPos) < 4.5;
  }

  enter(player) {
    this.isMounted = true;
    this.mountedPlayer = player;
    if (player) {
      player.isRiding = true;
      if (player.mesh) player.mesh.visible = false;
    }
  }

  exit(player) {
    this.isMounted = false;
    this.mountedPlayer = null;
    this.speed = 0;
    if (player) {
      player.isRiding = false;
      if (player.mesh) player.mesh.visible = true;
      player.position.set(165, 0.2, 15);
      if (player.mesh) player.mesh.position.copy(player.position);
    }
  }

  getCockpitWorldPosition() {
    const eye = new THREE.Vector3(-0.45, 1.45, 0.4);
    eye.applyMatrix4(this.hullGroup.matrixWorld);
    return eye;
  }
}
