import * as THREE from 'three';

/**
 * PoliceManager coordinates the dynamic Law Enforcement & Wanted Level system in JAAT-6:
 * - 0 to 5 Wanted Stars with dynamic HUD indicator.
 * - Haryana Police PCR Patrol Vehicles with authentic blue/red livery and flashing lightbar.
 * - Pursuit AI: intercepting, chasing, and cornering the player.
 * - Arrest & Busted mechanic: Fines player and respawns them at Hodal Police Station (X: -45, Z: -35).
 * - Evasion cooldown: Stars flash and decay when player breaks line of sight and escapes search radius.
 * - Strict entity pool limit (max 2 active PCR vehicles) for silky 60 FPS performance.
 */
export class PoliceManager {
  constructor(scene) {
    this.scene = scene;
    this.wantedLevel = 0; // 0 to 5
    this.evasionTimer = 0;
    this.bustedTimer = 0;

    // Hodal Police Station (Thana) coordinates
    this.policeStationPos = new THREE.Vector3(-45, 0.2, -35);

    this.patrolCars = [];
    this.maxPatrolCars = 2; // Performance capped pool
    this.time = 0;

    this.initPatrolCars();
  }

  initPatrolCars() {
    for (let i = 0; i < this.maxPatrolCars; i++) {
      const car = this.createHaryanaPoliceCar();
      car.visible = false;
      car.isActive = false;
      this.patrolCars.push(car);
      this.scene.add(car.mesh);
    }
  }

  createHaryanaPoliceCar() {
    const group = new THREE.Group();

    // Body materials
    const whitePaint = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 });
    const blueStripe = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4 });
    const redStripe = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    // 1. Main SUV/Sedan Chassis
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.9, 4.6), whitePaint);
    chassis.position.set(0, 0.65, 0);
    chassis.castShadow = true;
    group.add(chassis);

    // Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.75, 2.4), glassMat);
    cabin.position.set(0, 1.45, -0.2);
    cabin.castShadow = true;
    group.add(cabin);

    // 2. Haryana Police Livery: Blue & Red side stripes
    [-1.06, 1.06].forEach(ox => {
      const blueBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 4.4), blueStripe);
      blueBar.position.set(ox, 0.65, 0);
      group.add(blueBar);

      const redBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 4.4), redStripe);
      redBar.position.set(ox, 0.52, 0);
      group.add(redBar);
    });

    // 3. Flashing Police Rooftop LED Lightbar
    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.35), new THREE.MeshStandardMaterial({ color: 0x27272a }));
    barBase.position.set(0, 1.88, -0.2);
    group.add(barBase);

    // Red beacon (Left) & Blue beacon (Right)
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    redLight.position.set(-0.32, 1.96, -0.2);
    group.add(redLight);

    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.3), new THREE.MeshBasicMaterial({ color: 0x3b82f6 }));
    blueLight.position.set(0.32, 1.96, -0.2);
    group.add(blueLight);

    // 4. Wheels
    const wheels = [];
    const wheelPositions = [
      { x: -1.02, z: 1.45 },
      { x: 1.02, z: 1.45 },
      { x: -1.02, z: -1.45 },
      { x: 1.02, z: -1.45 }
    ];

    wheelPositions.forEach(wp => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wp.x, 0.38, wp.z);
      group.add(w);
      wheels.push(w);
    });

    return {
      mesh: group,
      position: group.position,
      velocity: new THREE.Vector3(),
      heading: 0,
      speed: 0,
      maxSpeed: 24.0, // ~86 km/h pursuit speed
      wheels,
      redLight,
      blueLight,
      isActive: false
    };
  }

  addWantedStar(stars = 1, reason = '', hud = null, audioManager = null) {
    const oldLevel = this.wantedLevel;
    this.wantedLevel = Math.min(5, this.wantedLevel + stars);
    this.evasionTimer = 0; // Reset evasion decay

    if (this.wantedLevel > oldLevel) {
      audioManager?.playSiren?.();
      const reasons = reason ? ` (${reason})` : '';
      hud?.showNotification(`⭐ WANTED LEVEL ESCALATED TO ${this.wantedLevel} STARS!${reasons}`, 'warning');
      hud?.updateWantedStars?.(this.wantedLevel);
      this.deployPoliceUnits();
    }
  }

  clearWantedLevel(hud = null) {
    this.wantedLevel = 0;
    this.evasionTimer = 0;
    this.bustedTimer = 0;
    this.dismissPoliceUnits();
    hud?.updateWantedStars?.(0);
    hud?.showNotification('✅ POLICE SEARCH CALLED OFF. WANTED LEVEL CLEARED.', 'info');
  }

  deployPoliceUnits() {
    const unitsNeeded = Math.min(this.wantedLevel >= 3 ? 2 : 1, this.maxPatrolCars);

    for (let i = 0; i < unitsNeeded; i++) {
      const car = this.patrolCars[i];
      if (!car.isActive) {
        car.isActive = true;
        car.mesh.visible = true;

        // Spawn on nearby road corridor 45m behind or ahead of player
        const pPos = window.__JAAT6?.player?.position || new THREE.Vector3();
        const angle = Math.random() * Math.PI * 2;
        car.position.set(
          pPos.x + Math.cos(angle) * 45.0,
          0.1,
          pPos.z + Math.sin(angle) * 45.0
        );
        car.speed = 10.0;
      }
    }
  }

  dismissPoliceUnits() {
    this.patrolCars.forEach(car => {
      car.isActive = false;
      car.mesh.visible = false;
      car.velocity.set(0, 0, 0);
    });
  }

  update(delta, player, activeVehicle = null, audioManager = null, hud = null) {
    this.time += delta;
    if (this.wantedLevel <= 0) {
      if (this.patrolCars.some(c => c.isActive)) this.dismissPoliceUnits();
      return;
    }

    const targetPos = (activeVehicle && activeVehicle.position) ? activeVehicle.position : (player ? player.position : null);
    if (!targetPos) return;

    // 1. Animate Flashing Lightbars on Active Police Cars
    const flashTick = Math.floor(this.time * 8.0) % 2;
    this.patrolCars.forEach(car => {
      if (car.isActive) {
        car.redLight.material.color.setHex(flashTick === 0 ? 0xef4444 : 0x450a0a);
        car.blueLight.material.color.setHex(flashTick === 1 ? 0x3b82f6 : 0x172554);
      }
    });

    // 2. Pursuit Navigation & Vehicle Steering AI
    let closestDist = 9999;
    this.patrolCars.forEach(car => {
      if (!car.isActive) return;

      const dist = car.position.distanceTo(targetPos);
      if (dist < closestDist) closestDist = dist;

      // Direction vector towards target
      const dir = new THREE.Vector3().subVectors(targetPos, car.position);
      dir.y = 0;
      const targetAngle = Math.atan2(dir.x, dir.z);

      // Smooth steering rotation towards target
      let angleDiff = targetAngle - car.heading;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

      car.heading += angleDiff * Math.min(1.0, delta * 3.5);
      car.mesh.rotation.y = car.heading;

      // Accelerate towards target
      car.speed = Math.min(car.maxSpeed, car.speed + delta * 12.0);
      car.velocity.set(
        Math.sin(car.heading) * car.speed,
        0,
        Math.cos(car.heading) * car.speed
      );

      car.position.addScaledVector(car.velocity, delta);

      // Spin wheels
      car.wheels.forEach(w => {
        w.rotation.x += car.speed * delta * 2.5;
      });

      // Ramming impact with player vehicle or player
      if (dist < 3.2) {
        if (activeVehicle && typeof activeVehicle.applyImpactDamage === 'function') {
          activeVehicle.applyImpactDamage(car.speed * 0.8, dir.negate(), 'POLICE RAM');
          audioManager?.playMetalCollision?.(0.8);
        } else if (player && !activeVehicle) {
          player.takeDamage(15);
        }
      }
    });

    // 3. Busted / Arrest Check
    // If player is cornered/stopped near police for > 3.5 seconds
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

    // 4. Evasion Cooldown
    // If player stays beyond 85m from all police units for 12 seconds, lose wanted stars!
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

    // Deduct fine from wallet
    if (window.__JAAT6?.missionManager) {
      window.__JAAT6.missionManager.cash = Math.max(0, window.__JAAT6.missionManager.cash - fineAmount);
      hud?.updateWallet?.(window.__JAAT6.missionManager.cash);
    }

    this.clearWantedLevel(hud);
    audioManager?.playSiren?.();
    hud?.showDefeatNotification('BUSTED', `ARRESTED BY HARYANA POLICE. ₹${fineAmount} FINE LEVIED.`);

    // Respawn at Hodal Police Station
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
