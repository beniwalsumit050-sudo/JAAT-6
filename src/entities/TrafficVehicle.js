import * as THREE from 'three';
import { VehicleDamageFX } from './VehicleDamageFX.js';
import { VEHICLE_PROFILES, TRAFFIC_CONFIG } from './TrafficConfig.js';

/**
 * Procedural License Plate Texture Helper
 * Haryana District Code HR 30 = Palwal / Hodal district
 */
function createNumberPlateTexture(plateNumber) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f8fafc'; // White private vehicle plate (or yellow for commercial)
  ctx.fillRect(0, 0, 128, 32);

  // Blue IND strip on left
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 14, 32);

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 126, 30);

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(plateNumber, 70, 17);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

/**
 * TrafficVehicle represents an autonomous simulated civilian car or auto-rickshaw
 * driving along the Hodal road network following Indian road rules.
 */
export class TrafficVehicle {
  constructor(scene, config) {
    this.scene = scene;
    this.type = config.type || 'HATCHBACK'; // 'HATCHBACK' | 'SEDAN' | 'SUV' | 'AUTO' | 'PICKUP'
    this.colorHex = config.colorHex || 0xffffff;
    this.route = config.route;
    this.currentWaypointIndex = config.waypointIndex || 0;

    this.position = config.position ? config.position.clone() : new THREE.Vector3();
    this.heading = config.heading || 0;
    this.cameraHeadingOffset = Math.PI; // Civilian traffic meshes face +Z locally
    this.hasNPCDriver = true;
    this.hasBeenCommandeered = false;
    const profile = VEHICLE_PROFILES[this.type] || VEHICLE_PROFILES.HATCHBACK;
    this.collisionRadius = profile.collisionRadius;
    this.driverDoorOffset = new THREE.Vector3(-1.65, 0, 0.1);
    this.speed = (config.initialSpeedKmh || 35) / 3.6; // in m/s
    const routeLimitKmh = config.speedLimit || profile.maxSpeedKmh;
    this.targetSpeed = Math.min(routeLimitKmh, profile.maxSpeedKmh) / 3.6;
    this.maxSpeed = this.targetSpeed;

    this.accel = profile.accel;
    this.braking = profile.braking;
    this.turnRate = profile.turnRate;
    this.followingDist = profile.followingDist;
    this.isBraking = false;
    this.isStopped = false;
    this.overtakeState = 'NONE'; // 'NONE' | 'OVERTAKING' | 'RETURNING'
    this.overtakeTimer = 0;
    this.laneOffset = 0;

    this.wheelMeshes = [];
    this.headlightMats = [];
    this.taillightMats = [];

    // Damage and Health Model
    this.health = 100;
    this.maxHealth = 100;
    this.damageState = 'PRISTINE'; // 'PRISTINE' | 'DAMAGED' | 'CRITICAL' | 'DISABLED'
    this.impactCooldown = 0;
    this.damageFX = new VehicleDamageFX(scene);
    this.fxTimer = 0;
    this.hazardTimer = 0;
    this.hazardOn = false;

    this.mesh = new THREE.Group();

    // Engine bay fire glow
    this.fireLight = new THREE.PointLight(0xff4500, 0, 4);
    this.fireLight.position.set(0, 0.7, 1.2);
    this.mesh.add(this.fireLight);

    this.initVehicleModel();
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);

    this.stuckTimer = 0;
    this.isDead = false;
  }

  /**
   * Yield to an approaching active emergency/police vehicle by slowing down.
   */
  yieldToEmergency(emergencyPos) {
    if (this.isPlayerDriven || !this.hasNPCDriver || !emergencyPos) return false;
    const dist = this.position.distanceTo(emergencyPos);
    if (dist < TRAFFIC_CONFIG.emergencyYieldDist) {
      this.speed = Math.max(0, this.speed * 0.85);
      this.isBraking = true;
      return true;
    }
    return false;
  }

  /**
   * Evaluates safe overtaking when blocked by a slower vehicle ahead.
   */
  tryStartOvertake(aheadVehicle, allVehicles) {
    if (this.isPlayerDriven || !this.hasNPCDriver || this.overtakeState !== 'NONE') return false;
    if (!aheadVehicle || aheadVehicle.speed >= this.targetSpeed * 0.7) return false;
    const hasOncoming = allVehicles.some(v =>
      v !== this &&
      v !== aheadVehicle &&
      v.position.distanceTo(this.position) < TRAFFIC_CONFIG.overtakeCheckDist
    );
    if (hasOncoming) return false;
    this.overtakeState = 'OVERTAKING';
    this.overtakeTimer = 3.2;
    this.laneOffset = TRAFFIC_CONFIG.overtakeLateralOffset;
    return true;
  }

  takeDamage(amount, source = 'collision', hitPoint = null) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.health = 0;
      this.damageState = 'DISABLED';
      this.speed = 0;
      this.isStopped = true;
    } else if (this.health < 25) {
      this.damageState = 'CRITICAL';
    } else if (this.health < 50) {
      this.damageState = 'DAMAGED';
    } else {
      this.damageState = 'PRISTINE';
    }

    if (hitPoint) {
      this.damageFX.spawnSparks(hitPoint, source === 'gunfire' ? 7 : 4);
    }
  }

  applyImpact(impactVelocity, pushDirection = null, audioManager = null) {
    if (this.impactCooldown > 0) return;
    this.impactCooldown = 0.32;

    const speedKmh = Math.abs(impactVelocity) * 3.6;
    let severity = 'light';
    let damage = 4;

    if (speedKmh > 38) {
      severity = 'strong';
      damage = Math.min(48, Math.round(20 + (speedKmh - 38) * 0.45));
      this.speed *= 0.2;
      this.damageFX.spawnSparks(this.position, 12);
    } else if (speedKmh > 14) {
      severity = 'medium';
      damage = Math.min(22, Math.round(8 + (speedKmh - 14) * 0.35));
      this.speed *= 0.5;
      this.damageFX.spawnSparks(this.position, 6);
    } else {
      severity = 'light';
      damage = 4;
      this.speed *= 0.8;
    }

    if (pushDirection) {
      this.position.addScaledVector(pushDirection, 0.35);
      this.mesh.position.copy(this.position);
    }

    this.takeDamage(damage, 'collision');
    audioManager?.playVehicleCollision(severity);
  }

  initVehicleModel() {
    switch (this.type) {
      case 'SEDAN':
        this.buildSedan();
        break;
      case 'SUV':
        this.buildSUV();
        break;
      case 'AUTO':
        this.buildAutoRickshaw();
        break;
      case 'PICKUP':
        this.buildPickup();
        break;
      case 'HATCHBACK':
      default:
        this.buildHatchback();
        break;
    }

    // Add Haryana License Plate (HR 30 series)
    const plateNum = `HR 30 ${String.fromCharCode(65 + Math.floor(Math.random() * 26))} ${1000 + Math.floor(Math.random() * 9000)}`;
    const plateTex = createNumberPlateTexture(plateNum);
    const plateMat = new THREE.MeshBasicMaterial({ map: plateTex });

    // Front plate
    const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.2), plateMat);
    fPlate.position.set(0, 0.38, (this.bodyLength || 4.0) / 2 + 0.02);
    this.mesh.add(fPlate);

    // Rear plate
    const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.2), plateMat);
    rPlate.position.set(0, 0.46, -(this.bodyLength || 4.0) / 2 - 0.02);
    rPlate.rotation.y = Math.PI;
    this.mesh.add(rPlate);
  }

  // -------------------------------------------------------------
  // 1. POPULAR INDIAN HATCHBACK (Swift / WagonR / Alto)
  // -------------------------------------------------------------
  buildHatchback() {
    this.bodyLength = 3.8;
    this.bodyWidth = 1.68;
    this.bodyHeight = 1.45;

    const paintMat = new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.38, metalness: 0.25 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.1, metalness: 0.85 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.9, roughness: 0.2 });

    // Lower Chassis
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.58, 3.8), paintMat);
    lowerBody.position.set(0, 0.48, 0);
    lowerBody.castShadow = true;
    lowerBody.receiveShadow = true;
    this.mesh.add(lowerBody);

    // Cabin / Roof
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.65, 2.1), glassMat);
    cabin.position.set(0, 1.05, -0.22);
    cabin.castShadow = true;
    this.mesh.add(cabin);

    // Roof Panel
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.95), paintMat);
    roof.position.set(0, 1.4, -0.22);
    this.mesh.add(roof);

    // Front Grille & Chrome Badge
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.22, 0.06), trimMat);
    grille.position.set(0, 0.48, 1.91);
    this.mesh.add(grille);

    const logo = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.02, 12), chromeMat);
    logo.rotation.x = Math.PI / 2;
    logo.position.set(0, 0.48, 1.94);
    this.mesh.add(logo);

    this.addLights(1.68, 3.8);
    this.addWheels(1.68, 2.4, 0.32);
  }

  // -------------------------------------------------------------
  // 2. INDIAN COMPACT SEDAN (Dzire / Honda City)
  // -------------------------------------------------------------
  buildSedan() {
    this.bodyLength = 4.4;
    this.bodyWidth = 1.72;
    this.bodyHeight = 1.42;

    const paintMat = new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.32, metalness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.9 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.92, roughness: 0.15 });

    // Lower Body
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.55, 4.4), paintMat);
    lowerBody.position.set(0, 0.46, 0);
    lowerBody.castShadow = true;
    this.mesh.add(lowerBody);

    // Sleek Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.62, 2.3), glassMat);
    cabin.position.set(0, 1.0, -0.1);
    this.mesh.add(cabin);

    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.06, 2.1), paintMat);
    roof.position.set(0, 1.34, -0.1);
    this.mesh.add(roof);

    // Chrome Window Surrounds & Front Grille
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.24, 0.06), chromeMat);
    grille.position.set(0, 0.46, 2.21);
    this.mesh.add(grille);

    this.addLights(1.72, 4.4);
    this.addWheels(1.72, 2.65, 0.33);
  }

  // -------------------------------------------------------------
  // 3. RUGGED HARYANA SUV (Scorpio / Bolero / Thar style)
  // -------------------------------------------------------------
  buildSUV() {
    this.bodyLength = 4.2;
    this.bodyWidth = 1.82;
    this.bodyHeight = 1.75;

    const paintMat = new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.5, metalness: 0.2 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.1, metalness: 0.8 });
    const bumperMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8 }); // Black rugged cladding
    const roofRailMat = new THREE.MeshStandardMaterial({ color: 0x71717a, metalness: 0.7, roughness: 0.3 });

    // Raised Chassis & Cladding
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.72, 4.2), paintMat);
    lowerBody.position.set(0, 0.62, 0);
    lowerBody.castShadow = true;
    this.mesh.add(lowerBody);

    // Black Bumper Guards
    const frontGuard = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.32, 0.18), bumperMat);
    frontGuard.position.set(0, 0.45, 2.12);
    this.mesh.add(frontGuard);

    // Tall Upright Cabin
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.75, 2.7), glassMat);
    cabin.position.set(0, 1.32, -0.28);
    this.mesh.add(cabin);

    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.08, 2.6), paintMat);
    roof.position.set(0, 1.72, -0.28);
    this.mesh.add(roof);

    // Roof Rails
    [-0.72, 0.72].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 8), roofRailMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rx, 1.80, -0.28);
      this.mesh.add(rail);
    });

    // Rear Mounted Spare Wheel
    const spareTireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 16), spareTireMat);
    spareTire.rotation.x = Math.PI / 2;
    spareTire.position.set(0, 0.82, -2.18);
    spareTire.castShadow = true;
    this.mesh.add(spareTire);

    this.addLights(1.82, 4.2);
    this.addWheels(1.82, 2.7, 0.38); // Larger SUV tires
  }

  // -------------------------------------------------------------
  // 4. ICONIC INDIAN AUTO-RICKSHAW (3-Wheeler)
  // -------------------------------------------------------------
  buildAutoRickshaw() {
    this.bodyLength = 2.8;
    this.bodyWidth = 1.35;
    this.bodyHeight = 1.65;

    const yellowRoofMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.65 }); // Yellow canvas
    const greenBodyMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 }); // Green CNG body
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.7 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.85, roughness: 0.2 });

    // Lower Green Body
    const lower = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 2.6), greenBodyMat);
    lower.position.set(0, 0.48, -0.1);
    lower.castShadow = true;
    this.mesh.add(lower);

    // Front Tapered Nose
    const nose = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.6), greenBodyMat);
    nose.position.set(0, 0.50, 1.25);
    this.mesh.add(nose);

    // Yellow Canvas Canopy / Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.45, 2.2), yellowRoofMat);
    roof.position.set(0, 1.38, -0.15);
    roof.castShadow = true;
    this.mesh.add(roof);

    // Thin Black Canopy Support Pillars
    const pillarMat = blackMat;
    [-0.62, 0.62].forEach((px) => {
      [-1.15, 0.75].forEach((pz) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.65, 8), pillarMat);
        p.position.set(px, 1.05, pz);
        this.mesh.add(p);
      });
    });

    // Single Center Headlight
    const hMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.05, 12), hMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.58, 1.56);
    this.mesh.add(headlight);
    this.headlightMats.push(hMat);

    // Rear Taillights
    [-0.52, 0.52].forEach((tx) => {
      const tMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.04), tMat);
      tl.position.set(tx, 0.52, -1.41);
      this.mesh.add(tl);
      this.taillightMats.push(tMat);
    });

    // 3 Wheels: 1 front center, 2 rear
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    // Front wheel
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16), tireMat);
    fw.rotation.z = Math.PI / 2;
    fw.position.set(0, 0.24, 1.25);
    this.mesh.add(fw);
    this.wheelMeshes.push(fw);

    // Rear wheels
    [-0.68, 0.68].forEach((rx) => {
      const rw = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.14, 16), tireMat);
      rw.rotation.z = Math.PI / 2;
      rw.position.set(rx, 0.24, -0.65);
      this.mesh.add(rw);
      this.wheelMeshes.push(rw);
    });
  }

  // -------------------------------------------------------------
  // 5. SMALL COMMERCIAL PICKUP (Tata Ace / Chota Hathi)
  // -------------------------------------------------------------
  buildPickup() {
    this.bodyLength = 4.0;
    this.bodyWidth = 1.62;
    this.bodyHeight = 1.68;

    const cabPaintMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }); // White utility cab
    const bedMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.65 }); // Blue steel cargo body
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.8 });

    // Forward Cab
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.62, 1.15, 1.35), cabPaintMat);
    cab.position.set(0, 0.82, 1.15);
    cab.castShadow = true;
    this.mesh.add(cab);

    // Windshield
    const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.65), glassMat);
    windshield.position.set(0, 1.05, 1.83);
    this.mesh.add(windshield);

    // Rear Open Cargo Bed
    const bed = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.62, 2.35), bedMat);
    bed.position.set(0, 0.58, -0.7);
    bed.castShadow = true;
    this.mesh.add(bed);

    this.addLights(1.62, 4.0);
    this.addWheels(1.62, 2.5, 0.32);
  }

  addLights(width, length) {
    const halfW = width / 2 - 0.22;
    const halfL = length / 2 + 0.02;

    // Twin Front Headlights (Warm Yellow/White)
    [-halfW, halfW].forEach((lx) => {
      const hMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.04), hMat);
      hl.position.set(lx, 0.52, halfL);
      this.mesh.add(hl);
      this.headlightMats.push(hMat);
    });

    // Twin Rear Taillights (Red)
    [-halfW, halfW].forEach((lx) => {
      const tMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.04), tMat);
      tl.position.set(lx, 0.52, -halfL);
      this.mesh.add(tl);
      this.taillightMats.push(tMat);
    });
  }

  addWheels(trackWidth, wheelbase, radius = 0.32) {
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.85 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });

    const halfTrack = trackWidth / 2;
    const halfBase = wheelbase / 2;

    [
      { x: -halfTrack, z: halfBase },
      { x: halfTrack, z: halfBase },
      { x: -halfTrack, z: -halfBase },
      { x: halfTrack, z: -halfBase },
    ].forEach((pos) => {
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(pos.x, radius, pos.z);

      const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, 0.22, 16), tireMat);
      tire.rotation.z = Math.PI / 2;
      tire.castShadow = true;
      wheelGroup.add(tire);

      const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, 0.23, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      wheelGroup.add(rim);

      this.mesh.add(wheelGroup);
      this.wheelMeshes.push(wheelGroup);
    });
  }

  /**
   * Update kinematics, waypoint tracking, and collision avoidance
   */
  update(delta, playerPos, playerVehicle, otherTraffic) {
    if (this.isDead) return;

    // Update damage effects & cooldown
    this.impactCooldown = Math.max(0, this.impactCooldown - delta);
    this.damageFX.update(delta);

    // Engine smoke & fire emission
    if (this.damageState !== 'PRISTINE') {
      this.fxTimer += delta;
      const emitInterval = (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') ? 0.08 : 0.2;
      if (this.fxTimer >= emitInterval) {
        this.fxTimer = 0;
        const hoodPos = new THREE.Vector3(0, 0.7, 1.2).applyMatrix4(this.mesh.matrixWorld);
        this.damageFX.emitDamagePuff(hoodPos, this.damageState);
      }
    }

    // Engine fire glow
    if (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') {
      this.fireLight.intensity = Math.random() * 2.5 + 1.0;
    } else {
      this.fireLight.intensity = 0;
    }

    if (this.isPlayerDriven) {
      this.updateDriven(delta, window.__JAAT6?.inputManager || null, window.__JAAT6?.audioManager || null, window.__JAAT6?.world?.getBuildings?.() || null);
      return;
    }

    // Commandeered & parked by player: stay put instead of resuming NPC traffic driving
    if (this.hasBeenCommandeered && !this.hasNPCDriver) {
      this.speed = 0;
      return;
    }

    // Disabled vehicle stops and blinks hazard lights
    if (this.damageState === 'DISABLED') {
      this.speed = 0;
      this.hazardTimer += delta;
      if (this.hazardTimer >= 0.45) {
        this.hazardOn = !this.hazardOn;
        this.hazardTimer = 0;
      }
      for (const tm of this.taillightMats) {
        tm.emissiveIntensity = this.hazardOn ? 2.5 : 0.1;
        tm.color.setHex(this.hazardOn ? 0xf59e0b : 0x7f1d1d);
      }
      return;
    }

    const pts = this.route.points;
    if (!pts || pts.length === 0) return;

    const currentWp = pts[this.currentWaypointIndex];
    if (!currentWp) {
      this.isDead = true;
      return;
    }

    // Distance to current waypoint
    const dx = currentWp.x - this.position.x;
    const dz = currentWp.z - this.position.z;
    const distToWp = Math.hypot(dx, dz);

    // Target heading towards current waypoint
    const targetHeading = Math.atan2(dx, dz);

    // Advance to next waypoint when close
    if (distToWp < 9.0) {
      this.currentWaypointIndex++;
      if (this.currentWaypointIndex >= pts.length) {
        if (this.route.isLoop) {
          this.currentWaypointIndex = 0;
        } else {
          // Reached route terminus, mark for recycling
          this.isDead = true;
          return;
        }
      }
    }

    // Smooth steering towards target heading
    let diff = targetHeading - this.heading;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.heading += diff * Math.min(1.0, delta * this.turnRate);
    this.mesh.rotation.y = this.heading;

    // -------------------------------------------------------------
    // FORWARD SENSOR & OBSTACLE AVOIDANCE
    // -------------------------------------------------------------
    let targetSpeed = this.maxSpeed;
    this.isBraking = false;

    // Forward direction vector
    const forwardX = Math.sin(this.heading);
    const forwardZ = Math.cos(this.heading);

    // 1. Check distance to Player on foot or in vehicle
    const activePlayerPos = playerVehicle ? playerVehicle.position : playerPos;
    if (activePlayerPos) {
      const pDx = activePlayerPos.x - this.position.x;
      const pDz = activePlayerPos.z - this.position.z;
      const pDist = Math.hypot(pDx, pDz);

      if (pDist < 26.0) {
        // Check if player is in front of the vehicle
        const dot = (pDx * forwardX + pDz * forwardZ) / pDist;
        if (dot > 0.45) { // In forward cone
          if (pDist < 9.0) {
            targetSpeed = 0; // Emergency stop
            this.isBraking = true;
          } else if (pDist < 18.0) {
            targetSpeed = Math.min(targetSpeed, 3.5); // Slow crawl
            this.isBraking = true;
          }
        }
      }
    }

    // 2. Check distance to other traffic vehicles ahead
    if (otherTraffic && otherTraffic.length > 0) {
      for (const other of otherTraffic) {
        if (other === this || other.isDead) continue;
        const oDx = other.position.x - this.position.x;
        const oDz = other.position.z - this.position.z;
        const oDist = Math.hypot(oDx, oDz);

        if (oDist < 20.0) {
          const dot = (oDx * forwardX + oDz * forwardZ) / oDist;
          if (dot > 0.65) {
            if (oDist < 7.5) {
              targetSpeed = Math.min(targetSpeed, 0);
              this.isBraking = true;
            } else if (oDist < 14.0) {
              targetSpeed = Math.min(targetSpeed, other.speed * 0.85);
              this.isBraking = true;
            }
          }
        }
      }
    }

    // Accelerate or decelerate towards targetSpeed
    if (this.speed < targetSpeed) {
      this.speed = Math.min(targetSpeed, this.speed + this.accel * delta);
    } else if (this.speed > targetSpeed) {
      this.speed = Math.max(targetSpeed, this.speed - this.braking * delta);
    }

    // Move forward
    this.position.x += forwardX * this.speed * delta;
    this.position.z += forwardZ * this.speed * delta;
    this.mesh.position.copy(this.position);

    // Rotate wheels
    const wheelRot = (this.speed * delta) / 0.32;
    for (const w of this.wheelMeshes) {
      w.rotation.x += wheelRot;
    }

    // Update taillight brightness when braking
    const tailColor = this.isBraking ? 0xff0000 : 0x7f1d1d;
    for (const tm of this.taillightMats) {
      tm.color.setHex(tailColor);
    }

    // Stuck recovery check: if stalled for > 4.5 seconds without player blocking, nudge forward
    if (this.speed < 0.2 && targetSpeed > 1.0) {
      this.stuckTimer += delta;
      if (this.stuckTimer > 4.5) {
        this.currentWaypointIndex++;
        this.stuckTimer = 0;
      }
    } else {
      this.stuckTimer = 0;
    }
  }

  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  getGear() {
    if (!this.isPlayerDriven) return 'D';
    if (this.speed < -0.5) return 'R';
    if (Math.abs(this.speed) < 0.5) return 'N';
    const kmh = this.getSpeedKmh();
    if (kmh < 30) return 'D1';
    if (kmh < 60) return 'D2';
    if (kmh < 90) return 'D3';
    return 'D4';
  }

  getDriveStatus() {
    if (!this.isPlayerDriven) return 'CRUISE';
    if (this.speed > 0.5) return 'DRIVE';
    if (this.speed < -0.5) return 'REVERSE';
    return 'IDLE';
  }

  enter(player) {
    this.isPlayerDriven = true;
    this.isMounted = true;
    this.hasNPCDriver = false;
    this.hasBeenCommandeered = true;
    this.mountedPlayer = player;
    this.isStopped = false;
    if (player) {
      player.isRiding = true;
      player.setWeaponsVisible?.(false);
      if (player.mesh) player.mesh.visible = false;
    }
  }

  exit(player, scene = null) {
    this.isPlayerDriven = false;
    this.isMounted = false;
    this.mountedPlayer = null;
    this.speed = 0;
    if (player) {
      player.isRiding = false;
      player.setWeaponsVisible?.(true);
      if (player.mesh) {
        if (scene && player.mesh.parent !== scene) scene.add(player.mesh);
        player.mesh.visible = true;
      }
      const sideOffset = new THREE.Vector3(-Math.cos(this.heading) * 1.85, 0, Math.sin(this.heading) * 1.85);
      player.position.copy(this.position).add(sideOffset);
      if (player.mesh) {
        player.mesh.position.copy(player.position);
        player.mesh.rotation.set(0, this.heading, 0);
      }
    }
  }

  updateDriven(delta, inputManager, audioManager = null, buildingsManager = null) {
    const moveInput = inputManager ? (inputManager.getMovement ? inputManager.getMovement() : inputManager.getMovementInput?.()) : { x: 0, y: 0, sprint: false };
    const isAccelerating = moveInput.y > 0.1;
    const isReversing = moveInput.y < -0.1;
    const isBraking = Boolean(inputManager?.keys?.jump || inputManager?.touchJump || moveInput.sprint);

    const maxForward = this.type === 'AUTO' ? 18.0 : 36.0; // 65 km/h for auto, 130 km/h for cars
    const maxReverse = 8.0;

    if (isAccelerating) {
      this.speed = Math.min(maxForward, this.speed + 14.0 * delta);
    } else if (isReversing) {
      this.speed = Math.max(-maxReverse, this.speed - 10.0 * delta);
    } else {
      this.speed *= Math.max(0, 1 - delta * 1.8);
      if (Math.abs(this.speed) < 0.1) this.speed = 0;
    }

    if (isBraking) {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 8.0);
    }

    // Steering
    if (Math.abs(this.speed) > 0.2) {
      const steerDir = this.speed >= 0 ? 1 : -1;
      this.heading += -moveInput.x * 2.2 * steerDir * delta;
      this.mesh.rotation.y = this.heading;
    }

    // Forward translation with building collision
    const forwardX = Math.sin(this.heading);
    const forwardZ = Math.cos(this.heading);
    const nextX = this.position.x + forwardX * this.speed * delta;
    const nextZ = this.position.z + forwardZ * this.speed * delta;

    if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, this.collisionRadius)) {
      this.applyImpact(this.speed, null, audioManager);
      this.speed = -this.speed * 0.35;
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }
    this.mesh.position.copy(this.position);

    // Rotate wheels
    const wheelRot = (this.speed * delta) / 0.32;
    for (const w of this.wheelMeshes) {
      w.rotation.x += wheelRot;
    }

    // Taillights
    const tailColor = isBraking || isReversing ? 0xff0000 : 0x7f1d1d;
    for (const tm of this.taillightMats) {
      tm.color.setHex(tailColor);
    }

    if (this.mountedPlayer) {
      this.mountedPlayer.position.copy(this.position);
    }
  }

  dispose() {
    if (this.mesh && this.mesh.parent) {
      this.scene.remove(this.mesh);
    }
    this.isDead = true;
  }
}
