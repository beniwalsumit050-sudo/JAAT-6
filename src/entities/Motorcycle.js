import * as THREE from 'three';
import { VehicleDamageFX } from './VehicleDamageFX.js';

/**
 * Motorcycle represents the fully playable Royal Bullet starter motorcycle.
 * Features realistic arcade vehicle physics:
 * - Throttle acceleration, progressive braking, and reverse
 * - Dynamic lean banking during cornering
 * - Front fork steering and wheel spin kinematics
 * - Retractable kickstand and seated player mounting anchor
 * - Building collision resolution and riverbank terrain tracking
 */
export class Motorcycle {
  constructor(scene, spawnPosition = new THREE.Vector3(5, 0.1, 8), spawnHeading = -Math.PI / 3) {
    this.scene = scene;
    this.position = spawnPosition.clone();
    this.heading = spawnHeading; // Yaw angle (radians)

    // Physics attributes
    this.speed = 0; // m/s
    this.maxForwardSpeed = 26.5; // ~95 km/h
    this.maxReverseSpeed = 6.0;  // ~21 km/h
    this.acceleration = 16.0;   // m/s^2
    this.brakeForce = 26.0;      // m/s^2
    this.handbrakeForce = 42.0;  // m/s^2
    this.naturalDrag = 0.985;
    this.turnRateMultiplier = 1.95;

    // Kinematic steering & banking
    this.steeringAngle = 0;
    this.maxSteeringAngle = 0.58; // ~33 degrees
    this.steeringSpeed = 6.5;
    this.leanAngle = 0;
    this.maxLeanAngle = 0.52; // ~30 degrees banking
    this.wheelRotation = 0;
    this.wheelRadius = 0.42;
    this.collisionRadius = 0.75;

    // Interaction states
    this.isMounted = false;
    this.mountedPlayer = null;
    this.interactionDistance = 2.8;

    // Vehicle Health & Damage Model
    this.health = 100;
    this.maxHealth = 100;
    this.damageState = 'PRISTINE'; // 'PRISTINE' | 'DAMAGED' | 'CRITICAL' | 'DISABLED'
    this.impactCooldown = 0;
    this.damageFX = new VehicleDamageFX(scene);
    this.wobbleTime = 0;
    this.wobbleIntensity = 0;
    this.fxTimer = 0;

    // 3D Model hierarchy
    this.mesh = new THREE.Group();
    this.bikeBody = new THREE.Group();
    this.mesh.add(this.bikeBody);

    // Engine bay fire glow
    this.fireLight = new THREE.PointLight(0xff4500, 0, 4);
    this.fireLight.position.set(0, 0.5, 0);
    this.bikeBody.add(this.fireLight);

    this.initBikeModel();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.updateParkedTilt();

    this.scene.add(this.mesh);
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
    } else {
      this.damageState = 'PRISTINE';
    }

    if (hitPoint) {
      this.damageFX.spawnSparks(hitPoint, source === 'gunfire' ? 8 : 5);
    }
  }

  applyCollisionImpact(impactVelocity, normal = null, audioManager = null, onFallOff = null) {
    if (this.impactCooldown > 0) return;
    this.impactCooldown = 0.32;

    const speedKmh = Math.abs(impactVelocity) * 3.6;
    let severity = 'light';
    let damage = 4;

    if (speedKmh > 36) {
      severity = 'strong';
      damage = Math.min(50, Math.round(24 + (speedKmh - 36) * 0.5));
      this.speed = 0;
      this.wobbleTime = 1.0;
      this.wobbleIntensity = 0.65;
      this.damageFX.spawnSparks(this.position, 12);

      // Severe crash knocks rider off the motorcycle
      if (this.isMounted && onFallOff) {
        onFallOff();
      }
    } else if (speedKmh > 14) {
      severity = 'medium';
      damage = Math.min(22, Math.round(8 + (speedKmh - 14) * 0.4));
      this.speed = -this.speed * 0.25;
      this.wobbleTime = 0.55;
      this.wobbleIntensity = 0.3;
      this.damageFX.spawnSparks(this.position, 6);
    } else {
      severity = 'light';
      damage = 3;
      this.speed = -this.speed * 0.15;
    }

    this.takeDamage(damage, 'collision');
    audioManager?.playVehicleCollision(severity);
  }

  repair() {
    this.health = 100;
    this.damageState = 'PRISTINE';
    this.fireLight.intensity = 0;
  }

  initBikeModel() {
    // Materials
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.92 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.88, roughness: 0.18 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.96, roughness: 0.08 });
    const tankMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, metalness: 0.65, roughness: 0.22 }); // Royal Bullet maroon
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.85 });
    const engineMat = new THREE.MeshStandardMaterial({ color: 0x3f3f46, metalness: 0.75, roughness: 0.28 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.35 });
    const lightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Wheel Generator (facing Z forward: spin axis is X)
    const createWheel = () => {
      const group = new THREE.Group();

      // Rubber Tire
      const tireGeo = new THREE.TorusGeometry(this.wheelRadius, 0.07, 12, 24);
      tireGeo.rotateY(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      group.add(tire);

      // Silver Rim Hub
      const rimGeo = new THREE.CylinderGeometry(0.12, 0.12, 0.14, 16);
      rimGeo.rotateZ(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, rimMat);
      group.add(rim);

      // Spokes cross
      for (let s = 0; s < 4; s++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, this.wheelRadius * 1.8, 0.02), rimMat);
        spoke.rotation.x = (s * Math.PI) / 4;
        group.add(spoke);
      }

      return group;
    };

    // 1. Rear Wheel (Fixed to body at z = 0.9)
    this.rearWheel = createWheel();
    this.rearWheel.position.set(0, this.wheelRadius, 0.9);
    this.bikeBody.add(this.rearWheel);

    // 2. Tubular Frame Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 1.45), frameMat);
    chassis.position.set(0, 0.46, 0.05);
    chassis.castShadow = true;
    this.bikeBody.add(chassis);

    // 3. Engine Block with cooling fins
    const engine = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.44, 0.58), engineMat);
    engine.position.set(0, 0.46, 0.02);
    engine.castShadow = true;
    this.bikeBody.add(engine);

    // Chrome Exhaust Silencer Pipe running along the right side
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.065, 1.45), chromeMat);
    exhaust.rotation.x = Math.PI / 2 - 0.05;
    exhaust.position.set(0.24, 0.28, 0.25);
    exhaust.castShadow = true;
    this.bikeBody.add(exhaust);

    // 4. Teardrop Fuel Tank
    const tankGeo = new THREE.CylinderGeometry(0.19, 0.23, 0.68, 16);
    tankGeo.rotateX(Math.PI / 2);
    const tank = new THREE.Mesh(tankGeo, tankMat);
    tank.position.set(0, 0.88, -0.28);
    tank.castShadow = true;
    this.bikeBody.add(tank);

    // 5. Classic Leather Seat
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.72), seatMat);
    seat.position.set(0, 0.82, 0.28);
    seat.castShadow = true;
    this.bikeBody.add(seat);

    // Footpegs (Left and Right for rider feet)
    [-0.32, 0.32].forEach((px) => {
      const peg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22), frameMat);
      peg.rotation.z = Math.PI / 2;
      peg.position.set(px, 0.34, 0.08);
      this.bikeBody.add(peg);
    });

    // 6. Front Fork Assembly (Rotates with steering input around Y axis at z = -0.72)
    this.forkGroup = new THREE.Group();
    this.forkGroup.position.set(0, 0, -0.72);
    this.bikeBody.add(this.forkGroup);

    // Front Wheel inside fork
    this.frontWheel = createWheel();
    this.frontWheel.position.set(0, this.wheelRadius, -0.18);
    this.forkGroup.add(this.frontWheel);

    // Twin chrome suspension fork tubes
    [-0.14, 0.14].forEach((fx) => {
      const forkTube = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.98), chromeMat);
      forkTube.position.set(fx, 0.76, -0.06);
      forkTube.rotation.x = 0.32; // Rake angle
      forkTube.castShadow = true;
      this.forkGroup.add(forkTube);
    });

    // Handlebars
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.82), chromeMat);
    handleBar.rotation.z = Math.PI / 2;
    handleBar.position.set(0, 1.14, 0.08);
    this.forkGroup.add(handleBar);

    // Handlebar Grips
    [-0.38, 0.38].forEach((gx) => {
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.14), seatMat);
      grip.rotation.z = Math.PI / 2;
      grip.position.set(gx, 1.14, 0.08);
      this.forkGroup.add(grip);
    });

    // Circular Headlight
    const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 16), chromeMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 1.0, -0.15);
    this.forkGroup.add(headlight);

    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), lightMat);
    lens.position.set(0, 1.0, -0.23);
    this.forkGroup.add(lens);

    // Classic Bullet 350 Twin Rear-View Mirrors & Front Amber Indicators
    const mirrorMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.6 });
    const indicatorMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.25, roughness: 0.3 });
    [-0.32, 0.32].forEach(sideX => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 6), mirrorMat);
      stalk.position.set(sideX, 1.24, -0.05);
      stalk.rotation.z = sideX > 0 ? -0.35 : 0.35;
      this.forkGroup.add(stalk);

      const mirrorHead = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), mirrorMat);
      mirrorHead.rotation.x = Math.PI / 2;
      mirrorHead.position.set(sideX * 1.15, 1.31, -0.04);
      this.forkGroup.add(mirrorHead);

      const ind = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), indicatorMat);
      ind.position.set(sideX * 0.55, 0.96, -0.14);
      this.forkGroup.add(ind);
    });

    // 7. Retractable Kickstand (pivots at x = -0.22, y = 0.3, z = 0.2)
    this.kickstandPivot = new THREE.Group();
    this.kickstandPivot.position.set(-0.2, 0.28, 0.2);
    this.bikeBody.add(this.kickstandPivot);

    const kickstandLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.42), frameMat);
    kickstandLeg.position.set(0, -0.18, 0);
    this.kickstandPivot.add(kickstandLeg);

    // 8. Player Rider Mount Anchor (centered on stepped Bullet 350 seat, facing -Z)
    this.riderAnchor = new THREE.Group();
    this.riderAnchor.position.set(0, 0.68, 0.20);
    this.riderAnchor.rotation.set(0, 0, 0);
    this.bikeBody.add(this.riderAnchor);
  }

  updateParkedTilt() {
    if (!this.isMounted) {
      // Resting on kickstand with slight leftward lean
      this.bikeBody.rotation.z = 0.12;
      this.kickstandPivot.rotation.z = 0.55;
    } else {
      // Kickstand retracted
      this.kickstandPivot.rotation.z = 0;
    }
  }

  /**
   * Check if player is close enough to mount
   */
  canInteract(playerPos) {
    if (!playerPos) return false;
    const dist = Math.hypot(this.position.x - playerPos.x, this.position.z - playerPos.z);
    return dist < this.interactionDistance;
  }

  /**
   * Mount player onto motorcycle
   */
  mount(player) {
    this.isMounted = true;
    this.mountedPlayer = player;
    this.updateParkedTilt();

    // Attach player to motorcycle seat (Player faces +Z locally, Motorcycle faces -Z -> rotate Math.PI)
    player.mesh.position.set(0, 0, 0);
    player.mesh.rotation.set(0, Math.PI, 0);
    this.riderAnchor.add(player.mesh);

    // Set seated riding pose
    player.setRidingPose(true);
  }

  /**
   * Dismount player safely beside the motorcycle
   */
  dismount(player, scene) {
    this.isMounted = false;
    this.speed = 0;
    this.updateParkedTilt();

    // Detach player and place beside the bike
    this.riderAnchor.remove(player.mesh);
    scene.add(player.mesh);

    // Position player 1.4m to the left of the bike
    const sideX = -Math.cos(this.heading) * 1.35;
    const sideZ = Math.sin(this.heading) * 1.35;

    player.position.set(
      this.position.x + sideX,
      this.position.y,
      this.position.z + sideZ
    );
    player.mesh.position.copy(player.position);
    player.mesh.rotation.set(0, this.heading, 0);
    player.velocity.set(0, 0, 0);

    player.setRidingPose(false);
    this.mountedPlayer = null;
  }

  /**
   * Primary vehicle kinematics & physics update
   */
  update(delta, input, buildingsManager, audioManager = null, onFallOff = null) {
    // 0. Update damage FX and cooldowns
    this.impactCooldown = Math.max(0, this.impactCooldown - delta);
    this.damageFX.update(delta);

    // Engine smoke & fire emission
    if (this.damageState !== 'PRISTINE') {
      this.fxTimer += delta;
      const emitInterval = (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') ? 0.08 : 0.2;
      if (this.fxTimer >= emitInterval) {
        this.fxTimer = 0;
        const enginePos = new THREE.Vector3(0, 0.45, 0).applyMatrix4(this.bikeBody.matrixWorld);
        this.damageFX.emitDamagePuff(enginePos, this.damageState);
      }
    }

    // Engine fire glow
    if (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') {
      this.fireLight.intensity = Math.random() * 2.5 + 1.0;
    } else {
      this.fireLight.intensity = 0;
    }

    if (!this.isMounted) {
      // Parked state: keep upright tilt
      this.updateParkedTilt();
      return;
    }

    // Disabled vehicle cannot drive
    if (this.damageState === 'DISABLED') {
      this.speed = 0;
      return;
    }

    const moveInput = input.getMovement();
    const isAccelerating = moveInput.y > 0.05;
    const isBraking = moveInput.y < -0.05;
    const isHandbrake = input.keys.jump || input.touchJump;

    // Performance degradation below 30% health
    const isDegraded = this.health < 30;
    const currentAccel = isDegraded ? (this.acceleration * 0.5) : this.acceleration;
    const currentMaxSpeed = isDegraded ? (this.maxForwardSpeed * 0.55) : this.maxForwardSpeed;

    // 1. Acceleration / Throttle
    if (isAccelerating) {
      if (this.speed < 0) {
        // Accelerating while rolling backward -> progressive braking
        this.speed += this.brakeForce * delta;
      } else {
        this.speed += currentAccel * delta * moveInput.y;
        if (this.speed > currentMaxSpeed) {
          this.speed = currentMaxSpeed;
        }
      }
    } else if (isBraking) {
      if (this.speed > 0.6) {
        // Moving forward -> apply brakes
        this.speed -= this.brakeForce * delta * Math.abs(moveInput.y);
      } else {
        // Stopped -> Reverse
        this.speed -= currentAccel * 0.55 * delta * Math.abs(moveInput.y);
        if (this.speed < -this.maxReverseSpeed) {
          this.speed = -this.maxReverseSpeed;
        }
      }
    } else {
      // Natural rolling friction & aerodynamic drag
      this.speed *= Math.pow(this.naturalDrag, delta * 60);
      if (Math.abs(this.speed) < 0.05) this.speed = 0;
    }

    // Emergency handbrake
    if (isHandbrake) {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, Math.min(1.0, this.handbrakeForce * delta * 0.2));
    }

    // 2. Steering Kinematics
    const steerInput = -moveInput.x; // Invert so Left is positive yaw
    const targetSteering = steerInput * this.maxSteeringAngle;
    this.steeringAngle = THREE.MathUtils.lerp(
      this.steeringAngle,
      targetSteering,
      Math.min(1.0, this.steeringSpeed * delta)
    );
    this.forkGroup.rotation.y = this.steeringAngle;

    // 3. Heading & Turning Update
    if (Math.abs(this.speed) > 0.1) {
      // High-speed stability: turn sensitivity drops slightly as speed increases
      const speedRatio = Math.min(1.0, Math.abs(this.speed) / this.maxForwardSpeed);
      const dynamicTurnRate = this.steeringAngle * this.turnRateMultiplier * (1.1 - speedRatio * 0.35);

      const turnDirection = this.speed >= 0 ? 1 : -1;
      this.heading += dynamicTurnRate * turnDirection * delta * (Math.abs(this.speed) / 4.0);
      this.mesh.rotation.y = this.heading;
    }

    // 4. Dynamic Bank Leaning & Crash Wobble
    // Cornering roll proportional to speed and steering
    const speedRatio = Math.min(1.0, Math.abs(this.speed) / (this.maxForwardSpeed * 0.7));
    const targetLean = this.steeringAngle * speedRatio * this.maxLeanAngle;
    this.leanAngle = THREE.MathUtils.lerp(this.leanAngle, targetLean, Math.min(1.0, delta * 8.5));

    let wobbleRoll = 0;
    if (this.wobbleTime > 0) {
      this.wobbleTime = Math.max(0, this.wobbleTime - delta);
      wobbleRoll = Math.sin(this.wobbleTime * 24) * this.wobbleIntensity * (this.wobbleTime / 0.6);
    }

    this.bikeBody.rotation.z = this.leanAngle + wobbleRoll;

    // 5. Wheel Rotation
    const wheelCircumference = Math.PI * 2 * this.wheelRadius;
    const wheelRotDelta = (this.speed * delta) / this.wheelRadius;
    this.wheelRotation += wheelRotDelta;
    this.rearWheel.rotation.x = this.wheelRotation;
    this.frontWheel.rotation.x = this.wheelRotation;

    // 6. Proposed Translation & Building Collision
    // Forward direction vector in world space: (-sin(heading), 0, -cos(heading))
    const forwardX = -Math.sin(this.heading);
    const forwardZ = -Math.cos(this.heading);

    const nextX = this.position.x + forwardX * this.speed * delta;
    const nextZ = this.position.z + forwardZ * this.speed * delta;

    if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, this.collisionRadius)) {
      // Collision impact reaction, speed reduction & crash wobble
      this.applyCollisionImpact(this.speed, null, audioManager, onFallOff);
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }

    // 7. Ground elevation tracking (riverbank slope on eastern boundary)
    let groundHeight = 0.0;
    if (this.position.x > 135) {
      const factor = Math.min(1.0, (this.position.x - 135) / 60);
      groundHeight = -factor * 3.8;
      // Dock walkway height
      if (Math.abs(this.position.z) < 3.2 && this.position.x >= 144 && this.position.x <= 178) {
        groundHeight = -0.95;
      }
    }

    this.position.y = groundHeight + 0.1;
    this.mesh.position.copy(this.position);
  }

  /**
   * Current speed formatted in KM/H (for speedometer HUD)
   */
  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  /**
   * Driving status (DRIVE, REVERSE, NEUTRAL, BRAKE)
   */
  getDriveStatus() {
    if (!this.isMounted) return 'PARKED';
    if (this.speed > 0.5) return 'DRIVE';
    if (this.speed < -0.5) return 'REVERSE';
    return 'NEUTRAL';
  }
}

// Export alias for backward compatibility with existing imports
export const BikePlaceholder = Motorcycle;
