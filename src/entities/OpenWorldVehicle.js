import * as THREE from 'three';
import { VehicleDamageFX } from './VehicleDamageFX.js';

/**
 * OpenWorldVehicle provides shared high-performance open-world vehicle physics,
 * collision damage, suspension pitch/roll, steering wheel rotation, cockpit camera anchor,
 * and door-entry metadata for additional playable vehicles:
 *  - 'SUPERCAR'   : Lamborghini Aventador SV-inspired exotic V12 wedge supercar
 *  - 'MOONLANDER' : Moonlander 4x4 Overland rugged all-terrain expedition truck/buggy
 *
 * Uses the exact same forward axis (-Z) and interaction methods (`enter`, `exit`,
 * `canInteract`, `getSpeedKmh`, `getGear`, `getDriveStatus`) as BMW.js so the camera,
 * HUD, audio, and universal GTA-style takeover system work identically.
 */
export class OpenWorldVehicle {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.variant = config.variant || 'SUPERCAR'; // 'SUPERCAR' | 'MOONLANDER'
    this.name = config.name || (this.variant === 'SUPERCAR' ? 'LAMBORGHINI AVENTADOR SV' : 'MOONLANDER 4X4 OVERLAND');
    this.vehicleCategory = this.variant === 'SUPERCAR' ? 'SUPERCAR' : 'CAR';

    this.position = (config.position || new THREE.Vector3(16, 0.1, 14)).clone();
    this.heading = config.heading ?? 0;

    // Kinematics tuning by vehicle variant
    if (this.variant === 'SUPERCAR') {
      this.maxForwardSpeed = 62.5; // ~225 km/h
      this.maxReverseSpeed = 12.0;
      this.acceleration = 24.5;
      this.brakeForce = 38.0;
      this.handbrakeForce = 56.0;
      this.turnRateMultiplier = 1.95;
      this.wheelRadius = 0.36;
      this.collisionRadius = 1.75;
    } else {
      // MOONLANDER 4x4
      this.maxForwardSpeed = 43.0; // ~155 km/h
      this.maxReverseSpeed = 11.0;
      this.acceleration = 16.5;
      this.brakeForce = 30.0;
      this.handbrakeForce = 48.0;
      this.turnRateMultiplier = 1.65;
      this.wheelRadius = 0.48;
      this.collisionRadius = 1.9;
    }

    this.speed = 0;
    this.naturalDrag = 0.99;
    this.steeringAngle = 0;
    this.maxSteeringAngle = 0.50;
    this.steeringSpeed = 6.2;
    this.wheelRotation = 0;
    this.pitchAngle = 0;
    this.rollAngle = 0;

    this.headlightsOn = true;
    this.isMounted = false;
    this.isPlayerDriven = false;
    this.mountedPlayer = null;
    this.hasNPCDriver = Boolean(config.hasNPCDriver);
    this.interactionDistance = 3.4;
    this.driverDoorOffset = new THREE.Vector3(-1.85, 0, 0.15);

    this.health = 100;
    this.maxHealth = 100;
    this.damageState = 'PRISTINE';
    this.impactCooldown = 0;
    this.damageFX = new VehicleDamageFX(scene);
    this.fxTimer = 0;
    this.hazardTimer = 0;
    this.hazardOn = false;

    this.mesh = new THREE.Group();
    this.carBody = new THREE.Group();
    this.mesh.add(this.carBody);

    this.driverSeatAnchor = new THREE.Group();
    this.fireLight = new THREE.PointLight(0xff4500, 0, 5);
    this.fireLight.position.set(0, 0.8, 1.0);
    this.carBody.add(this.fireLight);

    this.wheels = {};
    this.buildModel();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);
  }

  buildModel() {
    if (this.variant === 'SUPERCAR') {
      this.buildLamborghiniModel();
    } else {
      this.buildMoonlanderModel();
    }
  }

  buildLamborghiniModel() {
    // Verde Mantis / Giallo Orion vibrant Lamborghini gloss paint
    const paintMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.72, roughness: 0.18 });
    const carbonMat = new THREE.MeshStandardMaterial({ color: 0x111318, metalness: 0.4, roughness: 0.45 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xcbe2fa, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.30 });
    const alloyMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.9, roughness: 0.2 });
    const caliperMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.3 });

    this.headlightHaloMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x93c5fd, emissiveIntensity: 2.6 });
    this.brakeLightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.8 });
    this.reverseLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 });

    // Low wedge aerodynamic chassis (Front faces -Z)
    const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.42, 4.65), paintMat);
    lowerHull.position.set(0, 0.42, 0);
    lowerHull.castShadow = true;
    lowerHull.receiveShadow = true;
    this.carBody.add(lowerHull);

    // Sloped front nose wedge
    const nose = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.28, 1.45), paintMat);
    nose.position.set(0, 0.46, -1.65);
    nose.rotation.x = 0.18;
    nose.castShadow = true;
    this.carBody.add(nose);

    // Carbon front aero splitter & side blades
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.07, 0.55), carbonMat);
    splitter.position.set(0, 0.21, -2.18);
    this.carBody.add(splitter);

    [-1.02, 1.02].forEach(sx => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.12, 2.8), carbonMat);
      skirt.position.set(sx, 0.24, 0);
      this.carBody.add(skirt);

      // Iconic side air intake vents
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.32, 0.85), carbonMat);
      intake.position.set(sx * 0.96, 0.58, 0.65);
      this.carBody.add(intake);
    });

    // Sleek low-slung fighter canopy cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.46, 2.05), glassMat);
    cabin.position.set(0, 0.80, -0.15);
    cabin.castShadow = true;
    this.carBody.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.25), carbonMat);
    roof.position.set(0, 1.04, 0.12);
    this.carBody.add(roof);

    // Engine Louvered Rear Deck (mid-engine V12 bay)
    const engDeck = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.14, 1.35), carbonMat);
    engDeck.position.set(0, 0.72, 1.42);
    this.carBody.add(engDeck);

    // Active GT Carbon Rear Spoiler Wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.06, 0.34), carbonMat);
    wing.position.set(0, 1.08, 2.08);
    wing.rotation.x = 0.12;
    wing.castShadow = true;
    this.carBody.add(wing);

    [-0.55, 0.55].forEach(wx => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.22), carbonMat);
      pylon.position.set(wx, 0.84, 2.02);
      this.carBody.add(pylon);
    });

    // Quad Center Exhaust & Rear Diffuser
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.24, 0.28), carbonMat);
    diffuser.position.set(0, 0.30, 2.26);
    this.carBody.add(diffuser);

    // Y-shaped LED Headlights & Tailbars
    [-0.74, 0.74].forEach(hx => {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.12), this.headlightHaloMat);
      hl.position.set(hx, 0.46, -2.30);
      this.carBody.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.10, 0.08), this.brakeLightMat);
      tl.position.set(hx, 0.58, 2.32);
      this.carBody.add(tl);
    });

    // Interior Cockpit (Seats + Dashboard + Rotating Steering Wheel)
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.22, 0.42), carbonMat);
    dash.position.set(0, 0.66, -0.78);
    this.carBody.add(dash);

    this.steeringWheelGroup = new THREE.Group();
    this.steeringWheelGroup.position.set(-0.38, 0.72, -0.52);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.02, 8, 16), carbonMat);
    this.steeringWheelGroup.add(wheelRim);
    this.carBody.add(this.steeringWheelGroup);

    // Driver Seat Anchor (matching BMW -Z forward cockpit coords)
    this.driverSeatAnchor.position.set(-0.38, 0.40, -0.14);
    this.carBody.add(this.driverSeatAnchor);

    this.addWheels(0.36, 0.94, 1.48, alloyMat, caliperMat);
  }

  buildMoonlanderModel() {
    // Rugged Burnt-Orange & Matte Slate 4x4 Overland Rig
    const paintMat = new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.35, roughness: 0.48 });
    const armorMat = new THREE.MeshStandardMaterial({ color: 0x181b22, roughness: 0.75, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0xcbe2fa, metalness: 0.85, roughness: 0.08, transparent: true, opacity: 0.32 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.3 });
    const amberMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xf59e0b, emissiveIntensity: 2.0 });

    this.headlightHaloMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 2.5 });
    this.brakeLightMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xef4444, emissiveIntensity: 0.8 });
    this.reverseLightMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0 });

    // Lifted heavy off-road frame & tub
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.78, 4.75), paintMat);
    chassis.position.set(0, 0.92, 0);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    this.carBody.add(chassis);

    // Rugged black skid plates, rock sliders & flared fenders
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.32, 0.38), armorMat);
    frontBumper.position.set(0, 0.68, -2.42);
    this.carBody.add(frontBumper);

    const bullBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.45, 0.14), armorMat);
    bullBar.position.set(0, 1.02, -2.52);
    this.carBody.add(bullBar);

    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.30, 0.34), armorMat);
    rearBumper.position.set(0, 0.68, 2.40);
    this.carBody.add(rearBumper);

    // Upright off-road cabin greenhouse
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 2.45), glassMat);
    cabin.position.set(0, 1.62, -0.05);
    cabin.castShadow = true;
    this.carBody.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.10, 2.48), paintMat);
    roof.position.set(0, 2.02, -0.05);
    this.carBody.add(roof);

    // Expedition Roof Rack & Overhead Amber Off-Road LED Light Bar
    const rack = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.10, 2.10), armorMat);
    rack.position.set(0, 2.12, -0.05);
    this.carBody.add(rack);

    const ledBar = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.10, 0.14), amberMat);
    ledBar.position.set(0, 2.14, -1.16);
    this.carBody.add(ledBar);

    // Rear Spare Full-Size Offroad Tire
    const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.32, 16), new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.9 }));
    spareTire.rotation.x = Math.PI / 2;
    spareTire.position.set(0, 1.15, 2.52);
    spareTire.castShadow = true;
    this.carBody.add(spareTire);

    // Twin Headlights & Taillights
    [-0.78, 0.78].forEach(lx => {
      const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), this.headlightHaloMat);
      hl.rotation.x = Math.PI / 2;
      hl.position.set(lx, 1.04, -2.38);
      this.carBody.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.32, 0.08), this.brakeLightMat);
      tl.position.set(lx, 1.04, 2.38);
      this.carBody.add(tl);
    });

    // Cockpit Steering & Seat
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.28, 0.45), armorMat);
    dash.position.set(0, 1.28, -0.92);
    this.carBody.add(dash);

    this.steeringWheelGroup = new THREE.Group();
    this.steeringWheelGroup.position.set(-0.42, 1.38, -0.62);
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), armorMat);
    this.steeringWheelGroup.add(wheelRim);
    this.carBody.add(this.steeringWheelGroup);

    this.driverSeatAnchor.position.set(-0.42, 0.96, -0.18);
    this.carBody.add(this.driverSeatAnchor);

    this.addWheels(0.48, 1.04, 1.56, wheelMat, paintMat);
  }

  addWheels(radius, trackHalfW, wheelbaseHalf, rimMat, accentMat) {
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x111317, roughness: 0.88 });
    const positions = [
      { key: 'fl', x: -trackHalfW, z: -wheelbaseHalf, front: true },
      { key: 'fr', x: trackHalfW, z: -wheelbaseHalf, front: true },
      { key: 'rl', x: -trackHalfW, z: wheelbaseHalf, front: false },
      { key: 'rr', x: trackHalfW, z: wheelbaseHalf, front: false }
    ];

    positions.forEach(p => {
      const knuckle = new THREE.Group();
      knuckle.position.set(p.x, radius, p.z);
      const wheelGroup = new THREE.Group();

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.28, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.64, radius * 0.64, 0.30, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelGroup.add(rim);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, 0.32, 8), accentMat);
      cap.rotation.z = Math.PI / 2;
      wheelGroup.add(cap);

      knuckle.add(wheelGroup);
      this.carBody.add(knuckle);
      this.wheels[p.key] = { knuckle, wheelGroup };
    });
  }

  canInteract(playerPos) {
    if (!playerPos) return false;
    return Math.hypot(this.position.x - playerPos.x, this.position.z - playerPos.z) < this.interactionDistance;
  }

  enter(player) {
    this.isMounted = true;
    this.isPlayerDriven = true;
    this.mountedPlayer = player;
    if (player) {
      player.mesh.position.set(0, 0, 0);
      player.mesh.rotation.set(0, 0, 0);
      this.driverSeatAnchor.add(player.mesh);
      player.setDrivingCarPose(true);
    }
  }

  exit(player, scene) {
    this.isMounted = false;
    this.isPlayerDriven = false;
    this.speed = 0;
    this.pitchAngle = 0;
    this.rollAngle = 0;
    this.carBody.rotation.set(0, 0, 0);

    if (player) {
      this.driverSeatAnchor.remove(player.mesh);
      scene.add(player.mesh);

      const sideX = -Math.cos(this.heading) * 1.95;
      const sideZ = Math.sin(this.heading) * 1.95;
      player.position.set(this.position.x + sideX, this.position.y, this.position.z + sideZ);
      player.mesh.position.copy(player.position);
      player.mesh.rotation.set(0, this.heading, 0);
      player.velocity.set(0, 0, 0);

      player.setDrivingCarPose(false);
      player.setCockpitMode(false);
    }
    this.mountedPlayer = null;
  }

  takeDamage(amount, source = 'collision', hitPoint = null) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.health = 0;
      this.damageState = 'DISABLED';
      this.speed = 0;
    } else if (this.health < 25) {
      this.damageState = 'CRITICAL';
    } else if (this.health < 50) {
      this.damageState = 'DAMAGED';
    }
    if (hitPoint) {
      this.damageFX.spawnSparks(hitPoint, source === 'gunfire' ? 8 : 5);
    }
  }

  applyCollisionImpact(impactVelocity, normal = null, audioManager = null) {
    if (this.impactCooldown > 0) return;
    this.impactCooldown = 0.32;
    const speedKmh = Math.abs(impactVelocity) * 3.6;
    let severity = 'light';
    let damage = 3;
    if (speedKmh > 42) {
      severity = 'strong';
      damage = Math.min(48, Math.round(20 + (speedKmh - 42) * 0.45));
      this.speed = -this.speed * 0.45;
      this.damageFX.spawnSparks(this.position, 14);
    } else if (speedKmh > 16) {
      severity = 'medium';
      damage = Math.min(22, Math.round(7 + (speedKmh - 16) * 0.35));
      this.speed = -this.speed * 0.28;
      this.damageFX.spawnSparks(this.position, 7);
    } else {
      this.speed = -this.speed * 0.15;
    }
    this.takeDamage(damage, 'collision');
    audioManager?.playVehicleCollision?.(severity);
  }

  update(delta, input, buildingsManager, audioManager = null) {
    this.impactCooldown = Math.max(0, this.impactCooldown - delta);
    this.damageFX.update(delta);

    if (this.damageState !== 'PRISTINE') {
      this.fxTimer += delta;
      if (this.fxTimer >= (this.damageState === 'CRITICAL' ? 0.09 : 0.2)) {
        this.fxTimer = 0;
        const fxOrigin = new THREE.Vector3(0, 0.8, -1.2).applyMatrix4(this.carBody.matrixWorld);
        this.damageFX.emitDamagePuff(fxOrigin, this.damageState);
      }
    }
    this.fireLight.intensity = (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') ? (Math.random() * 2.5 + 1.0) : 0;

    if (!this.isMounted) {
      this.carBody.rotation.set(0, 0, 0);
      return;
    }
    if (this.damageState === 'DISABLED') {
      this.speed = 0;
      return;
    }

    const moveInput = input.getMovement();
    const isAccelerating = moveInput.y > 0.05;
    const isBraking = moveInput.y < -0.05;
    const isHandbrake = Boolean(input.keys?.jump || input.touchJump);

    const currentAccel = this.health < 30 ? this.acceleration * 0.5 : this.acceleration;
    const currentMaxSpeed = this.health < 30 ? this.maxForwardSpeed * 0.55 : this.maxForwardSpeed;

    if (isAccelerating) {
      if (this.speed < 0) this.speed += this.brakeForce * delta;
      else this.speed = Math.min(currentMaxSpeed, this.speed + currentAccel * delta * moveInput.y);
    } else if (isBraking) {
      if (this.speed > 0.8) this.speed -= this.brakeForce * delta * Math.abs(moveInput.y);
      else this.speed = Math.max(-this.maxReverseSpeed, this.speed - currentAccel * 0.55 * delta * Math.abs(moveInput.y));
    } else {
      this.speed *= Math.pow(this.naturalDrag, delta * 60);
      if (Math.abs(this.speed) < 0.05) this.speed = 0;
    }

    if (isHandbrake) {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, Math.min(1.0, this.handbrakeForce * delta * 0.15));
    }

    const speedRatio = Math.min(1.0, this.getSpeedKmh() / 200.0);
    const dynamicMaxSteer = this.maxSteeringAngle * (1.0 - speedRatio * 0.62);
    this.steeringAngle = THREE.MathUtils.lerp(this.steeringAngle, -moveInput.x * dynamicMaxSteer, Math.min(1.0, this.steeringSpeed * delta));

    this.wheels.fl.knuckle.rotation.y = this.steeringAngle;
    this.wheels.fr.knuckle.rotation.y = this.steeringAngle;
    if (this.steeringWheelGroup) {
      this.steeringWheelGroup.rotation.z = -this.steeringAngle * 3.0;
    }

    if (Math.abs(this.speed) > 0.1) {
      const turnDir = this.speed >= 0 ? 1 : -1;
      this.heading += this.steeringAngle * this.turnRateMultiplier * turnDir * delta * Math.min(1.8, Math.abs(this.speed) / 6.0);
      this.mesh.rotation.y = this.heading;
    }

    const targetPitch = (isAccelerating && this.speed >= 0) ? -0.032 : ((isBraking && this.speed > 2.0) ? 0.052 : 0);
    this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, targetPitch, delta * 8.0);
    this.carBody.rotation.x = this.pitchAngle;

    this.rollAngle = THREE.MathUtils.lerp(this.rollAngle, -this.steeringAngle * speedRatio * 0.13, delta * 9.0);
    this.carBody.rotation.z = this.rollAngle;

    const wheelRotDelta = (this.speed * delta) / this.wheelRadius;
    this.wheelRotation += wheelRotDelta;
    this.wheels.fl.wheelGroup.rotation.x = this.wheelRotation;
    this.wheels.fr.wheelGroup.rotation.x = this.wheelRotation;
    this.wheels.rl.wheelGroup.rotation.x = this.wheelRotation;
    this.wheels.rr.wheelGroup.rotation.x = this.wheelRotation;

    this.brakeLightMat.emissiveIntensity = (isBraking && (this.speed > 0.6 || isHandbrake)) ? 2.8 : 0.7;

    const forwardX = -Math.sin(this.heading);
    const forwardZ = -Math.cos(this.heading);
    const nextX = this.position.x + forwardX * this.speed * delta;
    const nextZ = this.position.z + forwardZ * this.speed * delta;

    if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, this.collisionRadius)) {
      this.applyCollisionImpact(this.speed, null, audioManager);
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }

    let groundHeight = 0.0;
    if (this.position.x > 135) {
      const factor = Math.min(1.0, (this.position.x - 135) / 60);
      groundHeight = -factor * 3.8;
    }
    this.position.y = groundHeight + 0.1;
    this.mesh.position.copy(this.position);
  }

  getCockpitWorldPosition() {
    const eyeLocal = new THREE.Vector3(-0.38, this.variant === 'SUPERCAR' ? 0.92 : 1.54, this.variant === 'SUPERCAR' ? -0.14 : -0.18);
    eyeLocal.applyMatrix4(this.carBody.matrixWorld);
    return eyeLocal;
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getGear() {
    if (!this.isMounted) return 'P';
    if (this.speed < -0.5) return 'R';
    if (Math.abs(this.speed) < 0.5) return 'N';
    const kmh = this.getSpeedKmh();
    if (kmh < 40) return 'D1';
    if (kmh < 80) return 'D2';
    if (kmh < 120) return 'D3';
    if (kmh < 165) return 'D4';
    if (kmh < 200) return 'D5';
    return 'D6';
  }

  getDriveStatus() {
    if (!this.isMounted) return 'PARKED';
    if (this.speed > 0.5) return 'DRIVE';
    if (this.speed < -0.5) return 'REVERSE';
    return 'IDLE';
  }
}
