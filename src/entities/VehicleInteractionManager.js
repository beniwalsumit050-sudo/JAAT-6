import * as THREE from 'three';
import { buildWorldCharacterProfile } from './characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from './characters/WorldCharacterBuilder.js';
import { CharacterAnimationController } from './characters/CharacterAnimationController.js';

/**
 * VehicleInteractionManager
 * -------------------------
 * Centralized GTA-style vehicle discovery, animated driver-door takeover,
 * NPC driver ejection, universal vehicle control dispatch, and clean exit handler.
 *
 * Compatible with every vehicle in JAAT-6:
 *  - Royal Bullet 350 (Motorcycle)
 *  - BMW M-Sport Sedan
 *  - Lamborghini Aventador SV (OpenWorldVehicle SUPERCAR)
 *  - Moonlander 4x4 Overland (OpenWorldVehicle MOONLANDER)
 *  - Civilian Traffic Vehicles (Hatchback, Sedan, SUV, Auto-Rickshaw, Pickup)
 *  - Haryana Police PCR SUVs (parked & pursuit)
 *  - Offshore Racing Speedboat (Boat Race)
 *  - H-60 Military Helicopter (dedicated pilot-seat entry, F to exit)
 *  - Liberated Murrah Buffaloes
 *  - Any future registered vehicles implementing enter/exit/position/heading
 */
export class VehicleInteractionManager {
  constructor(scene, deps = {}) {
    this.scene = scene;
    this.world = deps.world || null;
    this.trafficManager = deps.trafficManager || null;
    this.policeManager = deps.policeManager || null;
    this.missionManager = deps.missionManager || null;

    this.extraVehicles = [];
    this.nearbyCandidate = null;
    this.interactionRange = 3.8;
    this.fleeingNPCs = [];

    // Smooth GTA-style transition state
    this.transition = null; // { vehicle, meta, elapsed, duration, startPos, targetPos, onComplete }

    // Subtle ground highlight ring at target vehicle's driver-side entry point
    const ringGeo = new THREE.RingGeometry(0.42, 0.62, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide
    });
    this.entryHighlightRing = new THREE.Mesh(ringGeo, ringMat);
    this.entryHighlightRing.visible = false;
    this.scene.add(this.entryHighlightRing);
  }

  setDependencies(deps = {}) {
    if (deps.world) this.world = deps.world;
    if (deps.trafficManager) this.trafficManager = deps.trafficManager;
    if (deps.policeManager) this.policeManager = deps.policeManager;
    if (deps.missionManager) this.missionManager = deps.missionManager;
  }

  registerVehicle(vehicle) {
    if (vehicle && !this.extraVehicles.includes(vehicle)) {
      this.extraVehicles.push(vehicle);
    }
  }

  /**
   * Normalizes any JAAT-6 vehicle/mount into a standard interaction descriptor.
   */
  describeVehicle(vehicle) {
    if (!vehicle || vehicle.isDead || vehicle.damageState === 'DISABLED' || vehicle.isMissionReserved || vehicle.missionReserved) return null;

    // 1. Helicopter (dedicated pilot-seat interaction, never active mid-air)
    if (vehicle === this.world?.getHelicopter()) {
      if ((vehicle.altitude || 0) > 1.8 || vehicle.isMounted) return null;
      return {
        vehicle,
        kind: 'HELI',
        cameraType: 'HELI',
        displayName: 'H-60 HELICOPTER',
        maxDisplaySpeed: 175,
        isOccupied: false,
        promptText: '[ E ] PILOT H-60 HELICOPTER',
        mobileLabel: 'PILOT',
        entryOffset: new THREE.Vector3(-2.1, 0, 0.4),
        range: 4.0
      };
    }

    // 2. Royal Bullet 350 Motorcycle
    if (vehicle === this.world?.getMotorcycle()) {
      if (vehicle.isMounted) return null;
      return {
        vehicle,
        kind: 'BIKE',
        cameraType: 'BIKE',
        displayName: 'ROYAL BULLET 350',
        maxDisplaySpeed: 95,
        isOccupied: false,
        promptText: '[ E ] ENTER ROYAL BULLET 350',
        mobileLabel: 'RIDE',
        entryOffset: new THREE.Vector3(-1.25, 0, 0),
        range: 3.2
      };
    }

    // 3. BMW M-Sport Sedan
    if (vehicle === this.world?.getBMW()) {
      if (vehicle.isMounted) return null;
      return {
        vehicle,
        kind: 'BMW',
        cameraType: 'CAR',
        displayName: 'BMW M-SPORT SEDAN',
        maxDisplaySpeed: 180,
        isOccupied: false,
        promptText: '[ E ] ENTER BMW M-SPORT SEDAN',
        mobileLabel: 'ENTER',
        entryOffset: new THREE.Vector3(-1.75, 0, 0.1),
        range: 3.5
      };
    }

    // 4. OpenWorldVehicle (Lamborghini Supercar & Moonlander 4x4)
    if (vehicle.variant === 'SUPERCAR' || vehicle.variant === 'MOONLANDER') {
      if (vehicle.isMounted) return null;
      return {
        vehicle,
        kind: vehicle.variant,
        cameraType: vehicle.vehicleCategory || 'CAR',
        displayName: vehicle.name || vehicle.variant,
        maxDisplaySpeed: Math.round((vehicle.maxForwardSpeed || 50) * 3.6),
        isOccupied: Boolean(vehicle.hasNPCDriver),
        promptText: vehicle.hasNPCDriver ? `[ E ] STEAL ${vehicle.name}` : `[ E ] ENTER ${vehicle.name}`,
        mobileLabel: vehicle.hasNPCDriver ? 'STEAL' : 'ENTER',
        entryOffset: vehicle.driverDoorOffset || new THREE.Vector3(-1.85, 0, 0.1),
        range: 3.6
      };
    }

    // 5. Rescued / Liberated Buffaloes (do not hijack chained mission buffaloes)
    if (typeof vehicle.release === 'function' && typeof vehicle.mount === 'function') {
      if (vehicle.isChained || vehicle.isMounted) return null;
      return {
        vehicle,
        kind: 'BUFFALO',
        cameraType: 'BUFFALO',
        displayName: (vehicle.name || 'MURRAH BUFFALO').toUpperCase(),
        maxDisplaySpeed: 48,
        isOccupied: false,
        promptText: `[ E ] RIDE ${(vehicle.name || 'MURRAH BUFFALO').toUpperCase()}`,
        mobileLabel: 'RIDE',
        entryOffset: new THREE.Vector3(-1.45, 0, 0),
        range: 3.2
      };
    }

    // 6. Offshore Speedboat
    if (vehicle.name === 'Speedboat' || vehicle.name === 'JAAT-6 Offshore Speedboat') {
      if (vehicle.isMounted) return null;
      return {
        vehicle,
        kind: 'BOAT',
        cameraType: 'CAR',
        displayName: 'OFFSHORE SPEEDBOAT',
        maxDisplaySpeed: 115,
        isOccupied: false,
        promptText: '[ E ] BOARD OFFSHORE SPEEDBOAT',
        mobileLabel: 'BOARD',
        entryOffset: new THREE.Vector3(-1.9, 0, 0),
        range: 4.5
      };
    }

    // 7. Haryana Police PCR SUV (parked or active pursuit)
    if (vehicle.type === 'POLICE SUV') {
      if (!vehicle.mesh?.visible || vehicle.isPlayerDriven || vehicle.isMounted) return null;
      const isOccupied = Boolean(vehicle.hasNPCDriver);
      return {
        vehicle,
        kind: 'POLICE',
        cameraType: 'CAR',
        displayName: 'HARYANA POLICE PCR',
        maxDisplaySpeed: 136,
        isOccupied,
        promptText: isOccupied ? '[ E ] STEAL HARYANA POLICE PCR' : '[ E ] ENTER HARYANA POLICE PCR',
        mobileLabel: isOccupied ? 'STEAL' : 'ENTER',
        entryOffset: vehicle.driverDoorOffset || new THREE.Vector3(-1.75, 0, 0.2),
        range: 3.6
      };
    }

    // 8. Civilian Traffic Vehicles (or any future generic compatible vehicle)
    if (vehicle.position && (typeof vehicle.enter === 'function' || typeof vehicle.mount === 'function')) {
      if (vehicle.isPlayerDriven || vehicle.isMounted) return null;
      const vName = (vehicle.name || `CIVILIAN ${vehicle.type || 'VEHICLE'}`).toUpperCase();
      const isOccupied = Boolean(vehicle.hasNPCDriver);
      return {
        vehicle,
        kind: 'TRAFFIC',
        cameraType: vehicle.vehicleCategory || 'CAR',
        displayName: vName,
        maxDisplaySpeed: vehicle.type === 'AUTO' ? 65 : 130,
        isOccupied,
        promptText: isOccupied ? `[ E ] STEAL ${vName}` : `[ E ] ENTER ${vName}`,
        mobileLabel: isOccupied ? 'STEAL' : 'ENTER',
        entryOffset: vehicle.driverDoorOffset || new THREE.Vector3(-1.65, 0, 0.1),
        range: 3.6
      };
    }

    return null;
  }

  getAllCompatibleVehicles() {
    const list = [];
    if (this.world) {
      if (this.world.getBMW?.()) list.push(this.world.getBMW());
      if (this.world.getLamborghini?.()) list.push(this.world.getLamborghini());
      if (this.world.getMoonlander?.()) list.push(this.world.getMoonlander());
      if (this.world.getMotorcycle?.()) list.push(this.world.getMotorcycle());
      if (this.world.getHelicopter?.()) list.push(this.world.getHelicopter());
      if (this.world.getBuffalo?.()) list.push(this.world.getBuffalo());
    }
    if (this.missionManager) {
      const buffaloMission = this.missionManager.getMission?.('buffalo_rescue');
      if (buffaloMission?.buffaloes) {
        buffaloMission.buffaloes.forEach(b => list.push(b));
      }
      const boatMission = this.missionManager.getMission?.('boat_race');
      const playerBoat = boatMission?.getPlayerBoat?.();
      if (playerBoat) list.push(playerBoat);
    }
    if (this.policeManager?.getPoliceCars) {
      this.policeManager.getPoliceCars().forEach(p => list.push(p));
    }
    if (this.trafficManager?.getVehicles) {
      this.trafficManager.getVehicles().forEach(t => list.push(t));
    }
    this.extraVehicles.forEach(v => list.push(v));
    return list;
  }

  getDriverDoorWorldPos(vehicle, entryOffset) {
    const heading = vehicle.heading || 0;
    const off = entryOffset.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), heading);
    return vehicle.position.clone().add(off);
  }

  isTransitioning() {
    return Boolean(this.transition);
  }

  update(delta, player, activeVehicle = null, hud = null) {
    // 1. Update animated fleeing former drivers
    for (let i = this.fleeingNPCs.length - 1; i >= 0; i--) {
      const npc = this.fleeingNPCs[i];
      npc.timer -= delta;
      const moveSpeed = npc.velocity.length();
      npc.position.addScaledVector(npc.velocity, delta);
      npc.mesh.position.copy(npc.position);
      npc.anim.update(delta, 'FLEE_VEHICLE', moveSpeed);

      if (npc.timer <= 0) {
        if (npc.mesh.parent) npc.mesh.parent.remove(npc.mesh);
        this.fleeingNPCs.splice(i, 1);
      }
    }

    // 2. Advance ongoing GTA-style driver-door entry transition
    if (this.transition) {
      this.updateTransition(delta, player);
      this.entryHighlightRing.visible = false;
      this.nearbyCandidate = null;
      return;
    }

    // 3. Vehicle discovery only when on foot
    if (activeVehicle || !player || player.isRiding) {
      this.nearbyCandidate = null;
      this.entryHighlightRing.visible = false;
      return;
    }

    const candidates = this.getAllCompatibleVehicles();
    let best = null;
    let bestScore = Infinity;

    for (const v of candidates) {
      const meta = this.describeVehicle(v);
      if (!meta) continue;

      const doorPos = this.getDriverDoorWorldPos(v, meta.entryOffset);
      const distCenter = Math.hypot(player.position.x - v.position.x, player.position.z - v.position.z);
      const distDoor = Math.hypot(player.position.x - doorPos.x, player.position.z - doorPos.z);
      const effectiveDist = Math.min(distCenter, distDoor);

      if (effectiveDist <= meta.range && effectiveDist < bestScore) {
        bestScore = effectiveDist;
        best = { vehicle: v, meta, doorPos, dist: effectiveDist };
      }
    }

    this.nearbyCandidate = best;

    // Update subtle driver-door highlight reticle
    if (best && best.doorPos) {
      this.entryHighlightRing.visible = true;
      this.entryHighlightRing.position.set(best.doorPos.x, Math.max(0.08, best.vehicle.position.y + 0.04), best.doorPos.z);
      const pulse = 1.0 + Math.sin(performance.now() * 0.006) * 0.1;
      this.entryHighlightRing.scale.set(pulse, pulse, 1);
      this.entryHighlightRing.material.color.setHex(best.meta.isOccupied ? 0xf97316 : 0xfacc15);
    } else {
      this.entryHighlightRing.visible = false;
    }
  }

  /**
   * Begins animated GTA-style takeover or entry into the target vehicle.
   */
  beginTakeover(candidate, player, cameraController, hud, audioManager, mobileControls, onComplete) {
    if (!candidate || !player || this.transition) return false;

    const { vehicle, meta, doorPos } = candidate;

    // Safely slow down any moving vehicle immediately upon grabbing the door
    if (typeof vehicle.speed === 'number' && Math.abs(vehicle.speed) > 0.2) {
      vehicle.speed = Math.sign(vehicle.speed) * Math.min(Math.abs(vehicle.speed), 2.5);
      vehicle.isBraking = true;
    }

    // Eject NPC driver smoothly from the driver side before Sumit enters
    if (meta.isOccupied) {
      this.ejectNPCDriver(vehicle, doorPos, meta.kind === 'POLICE');
      vehicle.hasNPCDriver = false;
      vehicle.hasBeenCommandeered = true;
      if (this.policeManager) {
        const reason = meta.kind === 'POLICE' ? 'GRAND THEFT POLICE VEHICLE' : 'VEHICLE THEFT / CARJACKING';
        this.policeManager.addWantedStar(1, reason, hud, audioManager);
      }
    }

    this.nearbyCandidate = null;
    this.entryHighlightRing.visible = false;
    player.holsterWeapons?.();

    this.transition = {
      vehicle,
      meta,
      elapsed: 0,
      duration: 0.36,
      startPos: player.position.clone(),
      doorPos: doorPos.clone(),
      onComplete: () => {
        this.completeEnter(vehicle, meta, player, cameraController, hud, audioManager, mobileControls, onComplete);
      }
    };

    hud?.setInteractionPrompt(true, `${meta.isOccupied ? 'TAKING OVER' : 'ENTERING'} ${meta.displayName}...`);
    return true;
  }

  updateTransition(delta, player) {
    const tr = this.transition;
    if (!tr) return;

    // Keep target car safely slowed while opening door
    if (typeof tr.vehicle.speed === 'number') {
      tr.vehicle.speed *= Math.max(0, 1 - delta * 9.0);
      if (Math.abs(tr.vehicle.speed) < 0.2) tr.vehicle.speed = 0;
    }

    tr.elapsed += delta;
    const t = Math.min(1.0, tr.elapsed / tr.duration);
    const smoothT = t * t * (3 - 2 * t);

    // Move Sumit cleanly to driver-side door -> step into cabin
    const targetPoint = t < 0.65
      ? tr.doorPos
      : new THREE.Vector3().lerpVectors(tr.doorPos, tr.vehicle.position, (t - 0.65) / 0.35);

    player.position.lerpVectors(tr.startPos, targetPoint, smoothT);
    if (player.mesh) {
      player.mesh.position.copy(player.position);
      const faceVehicleAngle = Math.atan2(tr.vehicle.position.x - player.position.x, tr.vehicle.position.z - player.position.z);
      player.mesh.rotation.y = faceVehicleAngle;
    }

    // Play articulated step/climb-in limb pose on Sumit
    if (player.pelvis && player.leftThigh && player.rightThigh && player.rightUpperArm) {
      player.pelvis.position.y = (player.standingPelvisY || 0.94) - Math.sin(t * Math.PI) * 0.18;
      player.torso.rotation.x = Math.sin(t * Math.PI) * 0.22;
      player.leftThigh.rotation.x = -0.65 * Math.sin(t * Math.PI);
      player.rightThigh.rotation.x = 0.25 * Math.sin(t * Math.PI);
      player.rightUpperArm.rotation.x = -0.85 * Math.sin(t * Math.PI);
      player.leftUpperArm.rotation.x = -0.45 * Math.sin(t * Math.PI);
    }

    if (t >= 1.0) {
      const doneCb = tr.onComplete;
      this.transition = null;
      player.resetToStandingPose?.();
      doneCb?.();
    }
  }

  completeEnter(vehicle, meta, player, cameraController, hud, audioManager, mobileControls, onComplete) {
    audioManager?.playConfirm?.();

    // Stop conflicting vehicle music tracks before starting target-specific audio
    if (meta.kind !== 'BIKE') audioManager?.stopBulletMusic?.();
    if (meta.kind !== 'HELI') audioManager?.stopHelicopterMusic?.();

    if (typeof vehicle.enter === 'function') {
      vehicle.enter(player);
    } else if (typeof vehicle.mount === 'function') {
      vehicle.mount(player);
    }

    // Align rider mesh forward direction with vehicle's actual forward axis
    // Note: Player.js faces +Z locally, whereas Motorcycle faces -Z locally
    if (player?.mesh) {
      const isBike = vehicle === this.world?.getMotorcycle();
      const offset = isBike ? Math.PI : (vehicle.cameraHeadingOffset || 0);
      if (player.mesh.parent && player.mesh.parent !== this.scene) {
        // Attached to a vehicle or seat/rider anchor: use local offset only
        player.mesh.rotation.y = offset;
      } else {
        // World-space unparented rider: use vehicle world heading + offset
        player.mesh.rotation.y = (vehicle.heading || 0) + offset;
      }
    }

    if (meta.kind === 'HELI') {
      audioManager?.startHelicopterEngine?.();
      audioManager?.startHelicopterMusic?.();
      cameraController?.setDrivingTarget(vehicle, 'HELI');
      hud?.setHelicopterMode?.(true);
      hud?.setInteractionPrompt?.(false);
      mobileControls?.setHelicopterFlightMode?.(true);
    } else if (meta.kind === 'BIKE') {
      audioManager?.startMotorcycleEngine?.();
      audioManager?.startBulletMusic?.();
      cameraController?.setDrivingTarget(vehicle, 'BIKE');
      hud?.setDrivingMode?.(true, meta.displayName, meta.maxDisplaySpeed);
      hud?.setInteractionPrompt?.(true, `[ E ] EXIT ${meta.displayName}`);
      mobileControls?.setDrivingMode?.(true, meta.displayName);
      mobileControls?.setInteractButton?.(true, 'EXIT');
    } else if (meta.kind === 'BUFFALO') {
      cameraController?.setDrivingTarget(vehicle, 'BUFFALO');
      hud?.setDrivingMode?.(true, meta.displayName, meta.maxDisplaySpeed);
      hud?.setInteractionPrompt?.(true, `[ E ] DISMOUNT ${meta.displayName}`);
      mobileControls?.setDrivingMode?.(true, meta.displayName);
      mobileControls?.setInteractButton?.(true, 'EXIT');
    } else {
      audioManager?.startCarEngine?.();
      cameraController?.setDrivingTarget(vehicle, meta.cameraType || 'CAR');
      hud?.setDrivingMode?.(true, meta.displayName, meta.maxDisplaySpeed);
      hud?.setInteractionPrompt?.(true, `[ E ] EXIT ${meta.displayName}`);
      mobileControls?.setDrivingMode?.(true, meta.displayName);
      mobileControls?.setInteractButton?.(true, 'EXIT');
    }

    onComplete?.(vehicle, meta);
  }

  /**
   * Safely stops and exits the active vehicle, returning player control & camera.
   */
  exitVehicle(activeVehicle, player, cameraController, hud, audioManager, mobileControls) {
    if (!activeVehicle || !player) return false;

    // Helicopter requires landed state before dismounting
    if (activeVehicle === this.world?.getHelicopter()) {
      if (!activeVehicle.canExit?.()) {
        hud?.setInteractionPrompt(true, `⚠️ LAND BEFORE EXITING (ALT: ${(activeVehicle.altitude || 0).toFixed(1)}M)`);
        return false;
      }
      audioManager?.playConfirm?.();
      audioManager?.stopHelicopterEngine?.();
      audioManager?.stopHelicopterMusic?.();
      activeVehicle.exit(player, this.scene);
      player.resetToStandingPose?.();
      player.setWeaponsVisible?.(true);
      cameraController?.setDrivingTarget(null);
      hud?.setHelicopterMode?.(false);
      hud?.setInteractionPrompt?.(false);
      mobileControls?.setHelicopterFlightMode?.(false);
      return true;
    }

    audioManager?.playConfirm?.();

    if (activeVehicle === this.world?.getMotorcycle()) {
      audioManager?.stopMotorcycleEngine?.();
      audioManager?.stopBulletMusic?.();
      activeVehicle.dismount(player, this.scene);
    } else if (typeof activeVehicle.dismount === 'function' && activeVehicle.isRideable) {
      activeVehicle.dismount(player, this.scene);
    } else if (typeof activeVehicle.exit === 'function') {
      audioManager?.stopCarEngine?.();
      activeVehicle.exit(player, this.scene);
    }

    player.setCockpitMode?.(false);
    player.resetToStandingPose?.();
    player.setWeaponsVisible?.(true);
    cameraController?.setDrivingTarget(null);
    hud?.setDrivingMode?.(false);
    hud?.setInteractionPrompt?.(false);
    mobileControls?.setDrivingMode?.(false);
    mobileControls?.setInteractButton?.(false);
    return true;
  }

  /**
   * Spawns a realistic articulated World Character NPC exiting the driver's door and fleeing safely.
   */
  ejectNPCDriver(vehicle, doorPos, isPoliceDriver = false) {
    const category = isPoliceDriver ? 'POLICE_PATROL' : 'CIVILIAN_MALE';
    const profile = buildWorldCharacterProfile(category, `driver_${Math.floor(Math.random() * 1000)}`);
    const rig = buildWorldCharacterRig(profile, { enableShadowBlob: true });
    const anim = new CharacterAnimationController(rig);

    const spawnPos = doorPos ? doorPos.clone() : vehicle.position.clone().add(new THREE.Vector3(-1.85, 0, 0));
    spawnPos.y = Math.max(0.1, vehicle.position.y);
    rig.mesh.position.copy(spawnPos);
    this.scene.add(rig.mesh);

    // Move outward perpendicular from the driver door so the NPC never clips through the car body
    const outX = spawnPos.x - vehicle.position.x;
    const outZ = spawnPos.z - vehicle.position.z;
    const baseOutAngle = Math.atan2(outX, outZ);
    const fleeAngle = baseOutAngle + (Math.random() - 0.5) * 0.65;
    rig.mesh.rotation.y = fleeAngle;

    const fleeSpeed = 4.6;
    this.fleeingNPCs.push({
      mesh: rig.mesh,
      anim,
      position: spawnPos,
      velocity: new THREE.Vector3(Math.sin(fleeAngle) * fleeSpeed, 0, Math.cos(fleeAngle) * fleeSpeed),
      timer: 7.5
    });
  }
}
