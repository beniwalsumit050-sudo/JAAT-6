import * as THREE from 'three';
import { PoliceOfficer } from './PoliceOfficer.js';
import { POLICE_CONFIG } from './PoliceConfig.js';

/**
 * PoliceManager coordinates Law Enforcement & Wanted Level system in JAAT-6:
 * - 0 to 5 Wanted Stars with dynamic HUD indicator.
 * - Realistic Haryana Police Officers (Constable, Senior Inspector, Traffic Police, Patrol Officer)
 *   stationed across Thana Hodal, Hodal Chowk, NH-19, and patrolling beats.
 * - Haryana Police PCR Patrol Vehicles (including a stationed PCR SUV outside Thana Hodal)
 *   compatible with the universal vehicle takeover system.
 * - Pursuit AI, Arrest / Busted mechanic, and Evasion cooldown.
 */
export class PoliceManager {
  constructor(scene) {
    this.scene = scene;
    this.wantedLevel = 0;
    this.evasionTimer = 0;
    this.bustedTimer = 0;
    this.backupCooldownTimer = 0;
    this.lastKnownPlayerPos = null;

    // Hodal Police Station (Thana) coordinates
    this.policeStationPos = new THREE.Vector3(-45, 0.2, -35);

    this.patrolCars = [];
    this.maxPatrolCars = 3; // 1 stationed outside Thana Hodal + up to 2 pursuit PCR units
    this.officers = [];
    this.time = 0;

    this.initPatrolCars();
    this.initPoliceOfficers();
  }

  initPatrolCars() {
    for (let i = 0; i < this.maxPatrolCars; i++) {
      const car = this.createHaryanaPoliceCar(i);
      if (i === 0) {
        // Parked Haryana Police PCR SUV outside Thana Hodal ready to inspect or commandeer
        car.isStationParked = true;
        car.isActive = false;
        car.mesh.visible = true;
        car.position.set(-39.5, 0.1, -28.0);
        car.heading = Math.PI * 0.5;
        car.mesh.position.copy(car.position);
        car.mesh.rotation.y = car.heading;
        car.hasNPCDriver = false;
      } else {
        car.isStationParked = false;
        car.mesh.visible = false;
        car.isActive = false;
        car.hasNPCDriver = true;
      }
      this.patrolCars.push(car);
      this.scene.add(car.mesh);
    }
  }

  initPoliceOfficers() {
    // 1. Senior Inspector & Constable talking outside Thana Hodal
    const senior = new PoliceOfficer(this.scene, {
      name: 'Inspector Ranbir Hooda',
      variant: 'POLICE_SENIOR',
      position: new THREE.Vector3(-43.0, 0.12, -31.5),
      heading: Math.PI * 0.4,
      nameplateText: 'INSP. HOODA'
    });
    const constablePartner = new PoliceOfficer(this.scene, {
      name: 'Constable Virender',
      variant: 'POLICE_CONSTABLE',
      position: new THREE.Vector3(-41.5, 0.12, -31.5),
      heading: -Math.PI * 0.5,
      nameplateText: 'CONST. VIRENDER'
    });
    senior.setPartner(constablePartner);
    constablePartner.setPartner(senior);
    this.officers.push(senior, constablePartner);

    // 2. Traffic Police Officer at Hodal Chowk Main Roundabout
    this.officers.push(new PoliceOfficer(this.scene, {
      name: 'Traffic ASI Kuldeep',
      variant: 'POLICE_TRAFFIC',
      position: new THREE.Vector3(-10.5, 0.12, -10.5),
      heading: Math.PI * 0.25,
      nameplateText: 'TRAFFIC ASI'
    }));

    // 3. Foot Patrol Officer walking Market / Chowk Beat
    this.officers.push(new PoliceOfficer(this.scene, {
      name: 'Patrol Officer Satpal',
      variant: 'POLICE_PATROL',
      position: new THREE.Vector3(24, 0.12, -20),
      waypoints: [
        { x: 24, z: -20 },
        { x: 24, z: 20 },
        { x: 38, z: 20 },
        { x: 38, z: -20 }
      ],
      nameplateText: 'PCR SATPAL'
    }));

    // 4. Highway NH-19 Constable inspecting near School / Mandir Road
    this.officers.push(new PoliceOfficer(this.scene, {
      name: 'Constable Rameshwar',
      variant: 'POLICE_CONSTABLE',
      position: new THREE.Vector3(16, 0.12, -62),
      waypoints: [
        { x: 16, z: -62 },
        { x: 16, z: -34 },
        { x: -16, z: -34 },
        { x: -16, z: -62 }
      ],
      nameplateText: 'CONST. RAMESH'
    }));
  }

  createHaryanaPoliceCar(index = 0) {
    const group = new THREE.Group();

    const whitePaint = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 });
    const blueStripe = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 });
    const redStripe = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.85, transparent: true, opacity: 0.65 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 4.6), whitePaint);
    chassis.position.set(0, 0.65, 0);
    chassis.castShadow = true;
    group.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.75, 2.4), glassMat);
    cabin.position.set(0, 1.45, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.08, 2.3), whitePaint);
    roof.position.set(0, 1.84, -0.2);
    group.add(roof);

    // Bullbar front push guard
    const bullbar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.42, 0.18), new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.5 }));
    bullbar.position.set(0, 0.58, 2.38);
    group.add(bullbar);

    [-1.06, 1.06].forEach(ox => {
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 4.4), blueStripe);
      blueBar.position.set(ox, 0.65, 0);
      group.add(blueBar);

      const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 4.4), redStripe);
      redBar.position.set(ox, 0.52, 0);
      group.add(redBar);
    });

    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.35), new THREE.MeshStandardMaterial({ color: 0x27272a }));
    barBase.position.set(0, 1.92, -0.2);
    group.add(barBase);

    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0x450a0a }));
    redLight.position.set(-0.32, 2.00, -0.2);
    group.add(redLight);

    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0x172554 }));
    blueLight.position.set(0.32, 2.00, -0.2);
    group.add(blueLight);

    const wheels = [];
    const wheelPositions = [
      { x: -1.02, z: 1.45 },
      { x: 1.02, z: 1.45 },
      { x: -1.02, z: -1.45 },
      { x: 1.02, z: -1.45 }
    ];

    wheelPositions.forEach(wp => {
      const wGroup = new THREE.Group();
      wGroup.position.set(wp.x, 0.38, wp.z);
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), wheelMat);
      w.rotation.z = Math.PI / 2;
      wGroup.add(w);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.29, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      wGroup.add(rim);
      group.add(wGroup);
      wheels.push(wGroup);
    });

    const car = {
      id: `police_pcr_${index}`,
      name: 'HARYANA POLICE PCR SUV',
      type: 'POLICE SUV',
      vehicleCategory: 'CAR',
      mesh: group,
      position: group.position,
      velocity: new THREE.Vector3(),
      heading: 0,
      cameraHeadingOffset: Math.PI, // Model faces +Z locally
      speed: 0,
      maxSpeed: 28.0,
      maxForwardSpeed: 38.0,
      wheels,
      redLight,
      blueLight,
      isActive: false,
      isStationParked: false,
      isPlayerDriven: false,
      isMounted: false,
      mountedPlayer: null,
      hasNPCDriver: true,
      health: 100,
      maxHealth: 100,
      collisionRadius: 1.8,
      driverDoorOffset: new THREE.Vector3(-1.75, 0, 0.2),

      getSpeedKmh() {
        return Math.round(Math.abs(this.speed) * 3.6);
      },
      getGear() {
        if (!this.isPlayerDriven) return 'D';
        if (this.speed < -0.5) return 'R';
        if (Math.abs(this.speed) < 0.5) return 'N';
        const kmh = this.getSpeedKmh();
        if (kmh < 30) return 'D1';
        if (kmh < 60) return 'D2';
        if (kmh < 95) return 'D3';
        return 'D4';
      },
      getDriveStatus() {
        if (!this.isPlayerDriven) return this.isActive ? 'PATROL' : 'PARKED';
        if (this.speed > 0.5) return 'DRIVE';
        if (this.speed < -0.5) return 'REVERSE';
        return 'IDLE';
      },
      enter(player) {
        this.isPlayerDriven = true;
        this.isMounted = true;
        this.hasNPCDriver = false;
        this.mountedPlayer = player;
        if (player) {
          player.isRiding = true;
          if (player.mesh) player.mesh.visible = false;
        }
      },
      exit(player, scene) {
        this.isPlayerDriven = false;
        this.isMounted = false;
        this.mountedPlayer = null;
        this.speed = 0;
        if (player) {
          player.isRiding = false;
          if (player.mesh) player.mesh.visible = true;
          const sideX = -Math.cos(this.heading) * 1.85;
          const sideZ = Math.sin(this.heading) * 1.85;
          player.position.set(this.position.x + sideX, 0.15, this.position.z + sideZ);
          if (player.mesh) {
            if (scene && player.mesh.parent !== scene) scene.add(player.mesh);
            player.mesh.position.copy(player.position);
            player.mesh.rotation.set(0, this.heading, 0);
          }
        }
      },
      updateDriven(delta, inputManager, buildingsManager = null) {
        const moveInput = inputManager ? inputManager.getMovement() : { x: 0, y: 0 };
        const isHandbrake = Boolean(inputManager?.keys?.jump || inputManager?.touchJump);
        const isAccelerating = moveInput.y > 0.05;
        const isReversing = moveInput.y < -0.05;

        if (isAccelerating) {
          this.speed = Math.min(this.maxForwardSpeed, this.speed + 16.0 * delta);
        } else if (isReversing) {
          this.speed = Math.max(-9.0, this.speed - 12.0 * delta);
        } else {
          this.speed *= Math.max(0, 1 - delta * 1.8);
          if (Math.abs(this.speed) < 0.1) this.speed = 0;
        }
        if (isHandbrake) {
          this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 8.0);
        }

        if (Math.abs(this.speed) > 0.2) {
          const steerDir = this.speed >= 0 ? 1 : -1;
          this.heading += -moveInput.x * 2.2 * steerDir * delta;
          this.mesh.rotation.y = this.heading;
        }

        const nextX = this.position.x + Math.sin(this.heading) * this.speed * delta;
        const nextZ = this.position.z + Math.cos(this.heading) * this.speed * delta;
        if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, this.collisionRadius)) {
          this.speed = -this.speed * 0.3;
        } else {
          this.position.x = nextX;
          this.position.z = nextZ;
        }
        this.mesh.position.copy(this.position);

        const wRot = (this.speed * delta) / 0.38;
        this.wheels.forEach(w => { w.rotation.x += wRot; });

        if (this.mountedPlayer) {
          this.mountedPlayer.position.copy(this.position);
        }
      }
    };

    return car;
  }

  getPoliceCars() {
    return this.patrolCars;
  }

  getOfficers() {
    return this.officers;
  }

  addWantedStar(stars = 1, reason = '', hud = null, audioManager = null) {
    const oldLevel = this.wantedLevel;
    this.wantedLevel = Math.min(POLICE_CONFIG.maxWantedStars, this.wantedLevel + stars);
    this.evasionTimer = 0;

    if (this.wantedLevel > oldLevel) {
      audioManager?.playSiren?.();
      const reasons = reason ? ` (${reason})` : '';
      hud?.showNotification(`⭐ WANTED LEVEL ESCALATED TO ${this.wantedLevel} STARS!${reasons}`, 'warning');
      hud?.updateWantedStars?.(this.wantedLevel);
      if (this.backupCooldownTimer <= 0) {
        this.deployPoliceUnits();
        this.backupCooldownTimer = POLICE_CONFIG.backupCooldown;
      }
    }
  }

  clearWantedLevel(hud = null) {
    this.wantedLevel = 0;
    this.evasionTimer = 0;
    this.bustedTimer = 0;
    this.backupCooldownTimer = 0;
    this.lastKnownPlayerPos = null;
    this.dismissPoliceUnits();
    hud?.updateWantedStars?.(0);
    hud?.showNotification('✅ POLICE SEARCH CALLED OFF. WANTED LEVEL CLEARED.', 'info');
  }

  deployPoliceUnits() {
    let deployed = 0;
    const needed = this.wantedLevel >= 3 ? 2 : 1;

    for (const car of this.patrolCars) {
      if (car.isStationParked || car.isPlayerDriven) continue;
      if (!car.isActive) {
        car.isActive = true;
        car.hasNPCDriver = true;
        car.mesh.visible = true;
        const pPos = window.__JAAT6?.player?.position || new THREE.Vector3();
        const angle = Math.random() * Math.PI * 2;
        car.position.set(pPos.x + Math.cos(angle) * 45.0, 0.1, pPos.z + Math.sin(angle) * 45.0);
        car.speed = 10.0;
      }
      deployed++;
      if (deployed >= needed) break;
    }
  }

  dismissPoliceUnits() {
    this.patrolCars.forEach(car => {
      if (car.isStationParked || car.isPlayerDriven) return;
      car.isActive = false;
      car.mesh.visible = false;
      car.velocity.set(0, 0, 0);
    });
  }

  update(delta, player, activeVehicle = null, audioManager = null, hud = null, isGunfireNearby = false, buildingsManager = null) {
    this.time += delta;

    // Update foot police officers in the open world regardless of wanted level
    const playerPos = activeVehicle?.position || player?.position || null;
    for (const officer of this.officers) {
      officer.update(delta, playerPos, activeVehicle, this.wantedLevel, isGunfireNearby, buildingsManager);
    }

    // Flashing beacons on active PCRs OR when player drives a hijacked Police SUV
    const flashTick = Math.floor(this.time * 8.0) % 2;
    this.patrolCars.forEach(car => {
      if (car.isActive || car.isPlayerDriven) {
        car.redLight.material.color.setHex(flashTick === 0 ? 0xef4444 : 0x450a0a);
        car.blueLight.material.color.setHex(flashTick === 1 ? 0x3b82f6 : 0x172554);
      } else {
        car.redLight.material.color.setHex(0x450a0a);
        car.blueLight.material.color.setHex(0x172554);
      }
    });

    if (this.wantedLevel <= 0) {
      if (this.patrolCars.some(c => c.isActive && !c.isPlayerDriven)) this.dismissPoliceUnits();
      return;
    }

    const targetPos = (activeVehicle && activeVehicle.position) ? activeVehicle.position : (player ? player.position : null);
    if (!targetPos) return;

    let closestDist = 9999;
    this.patrolCars.forEach(car => {
      if (!car.isActive || car.isPlayerDriven || !car.hasNPCDriver) return;

      const dist = car.position.distanceTo(targetPos);
      if (dist < closestDist) closestDist = dist;

      const dir = new THREE.Vector3().subVectors(targetPos, car.position);
      dir.y = 0;
      const targetAngle = Math.atan2(dir.x, dir.z);

      let angleDiff = targetAngle - car.heading;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      car.heading += angleDiff * Math.min(1.0, delta * 3.5);
      car.mesh.rotation.y = car.heading;

      car.speed = Math.min(car.maxSpeed, car.speed + delta * 12.0);
      car.velocity.set(
        Math.sin(car.heading) * car.speed,
        0,
        Math.cos(car.heading) * car.speed
      );

      car.position.addScaledVector(car.velocity, delta);
      car.wheels.forEach(w => { w.rotation.x += car.speed * delta * 2.5; });

      if (dist < 3.2) {
        if (activeVehicle && typeof activeVehicle.applyImpactDamage === 'function') {
          activeVehicle.applyImpactDamage(car.speed * 0.8, dir.negate(), 'POLICE RAM');
          audioManager?.playMetalCollision?.(0.8);
        } else if (player && !activeVehicle) {
          player.takeDamage(15);
        }
      }
    });

    const playerSpeed = (activeVehicle && activeVehicle.getSpeedKmh)
      ? activeVehicle.getSpeedKmh()
      : (player.velocity ? player.velocity.length() : 0);

    if (closestDist < 6.5 && playerSpeed < 3.0) {
      this.bustedTimer += delta;
      if (this.bustedTimer >= 3.5) {
        this.triggerBusted(player, hud, audioManager);
      }
    } else {
      this.bustedTimer = Math.max(0, this.bustedTimer - delta * 1.5);
    }

    if (closestDist > 85.0) {
      this.evasionTimer += delta;
      if (this.evasionTimer > 12.0) {
        this.wantedLevel--;
        this.evasionTimer = 0;
        hud?.updateWantedStars?.(this.wantedLevel);
        if (this.wantedLevel <= 0) {
          this.clearWantedLevel(hud);
        } else {
          hud?.showNotification(`📉 POLICE LOSING SIGHT: WANTED REDUCED TO ${this.wantedLevel} STARS`, 'info');
        }
      }
    } else {
      this.evasionTimer = Math.max(0, this.evasionTimer - delta);
    }
  }

  triggerBusted(player, hud, audioManager) {
    this.bustedTimer = 0;
    const fineAmount = Math.min(2500, this.wantedLevel * 500);

    if (window.__JAAT6?.missionManager) {
      window.__JAAT6.missionManager.cash = Math.max(0, window.__JAAT6.missionManager.cash - fineAmount);
      hud?.updateWallet?.(window.__JAAT6.missionManager.cash);
    }

    this.clearWantedLevel(hud);
    audioManager?.playSiren?.();
    hud?.showDefeatNotification('BUSTED', `ARRESTED BY HARYANA POLICE. ₹${fineAmount} FINE LEVIED.`);

    setTimeout(() => {
      if (player) {
        player.position.copy(this.policeStationPos);
        if (player.mesh) player.mesh.position.copy(this.policeStationPos);
        player.resetHealth();
      }
      if (window.__JAAT6?.setActiveVehicle) {
        window.__JAAT6.setActiveVehicle(null);
      }
      hud?.showNotification('📍 RESPAWNED AT HODAL POLICE STATION', 'info');
    }, 2500);
  }
}
