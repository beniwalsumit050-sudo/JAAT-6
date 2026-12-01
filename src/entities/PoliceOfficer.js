import * as THREE from 'three';
import { buildWorldCharacterProfile } from './characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from './characters/WorldCharacterBuilder.js';
import { CharacterAnimationController } from './characters/CharacterAnimationController.js';
import { POLICE_STATES, POLICE_CONFIG } from './PoliceConfig.js';

/**
 * PoliceOfficer represents a Haryana Police officer in Hodal:
 * Variations:
 *  - 'POLICE_CONSTABLE' : Regular Haryana Police constable (khaki tunic + beret)
 *  - 'POLICE_SENIOR'    : Senior Inspector / Sub-Inspector (peaked cap, pips, Sam Browne belt)
 *  - 'POLICE_TRAFFIC'   : Traffic Police Officer (white shirt, high-vis reflective vest, white cap)
 *  - 'POLICE_PATROL'    : Patrol Officer (patrol cap, tactical belt)
 *
 * Supports authentic animations & states:
 *  - 'IDLE' (standing & observing)
 *  - 'PATROL' (walking beats)
 *  - 'TALKING' (conversing with another officer)
 *  - 'INVESTIGATING' (checking disturbances)
 *  - 'APPROACH_VEHICLE' (approaching player vehicle on traffic stop or alert)
 */
export class PoliceOfficer {
  constructor(scene, config = {}) {
    this.scene = scene;
    this.name = config.name || 'Haryana Police Officer';
    this.variant = config.variant || 'POLICE_CONSTABLE';
    this.position = (config.position || new THREE.Vector3(-42, 0.12, -32)).clone();
    this.homePosition = this.position.clone();
    this.heading = config.heading ?? 0;

    this.waypoints = (config.waypoints || []).map(w => new THREE.Vector3(w.x, this.position.y, w.z));
    this.currentWp = 0;

    this.state = config.initialState || (this.waypoints.length > 0 ? POLICE_STATES.PATROL : POLICE_STATES.IDLE);
    this.stateTimer = Math.random() * 4;
    this.patrolSpeed = 1.75;
    this.partnerOfficer = null;
    this.lastKnownPlayerPos = null;
    this.detectionTimer = 0;
    this.searchTimer = 0;
    this.isDead = false;

    this.dialogue = config.dialogue || this.getDefaultDialogue();

    const profile = buildWorldCharacterProfile(this.variant, this.name + (config.seed || ''), {
      nameplateText: config.nameplateText
    });
    this.rig = buildWorldCharacterRig(profile, { enableShadowBlob: true });
    this.mesh = this.rig.mesh;

    // Optional handheld radio / lathi prop on belt
    if (this.variant === 'POLICE_CONSTABLE' || this.variant === 'POLICE_PATROL') {
      const lathi = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.022, 0.85, 6),
        new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.7 })
      );
      lathi.position.set(0.19, -0.18, 0.02);
      lathi.rotation.x = 0.2;
      this.rig.pelvis.add(lathi);
    }

    this.animController = new CharacterAnimationController(this.rig);

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);
  }

  getDefaultDialogue() {
    switch (this.variant) {
      case 'POLICE_SENIOR':
        return 'Jai Hind! Main Thana Hodal ka Inspector hoon. Shehar me kanoon-vyavastha banaye rakhein.';
      case 'POLICE_TRAFFIC':
        return 'Helmet aur seat-belt zaroor pehnein! NH-19 Chowk par traffic rules follow karein.';
      case 'POLICE_PATROL':
        return 'PCR Dial-112 gashat par hai bhai. Kisi bhi samasya ke liye thane par report karein.';
      case 'POLICE_CONSTABLE':
      default:
        return 'Ram Ram bhai! Police station aur market area me nigrani chal rahi hai.';
    }
  }

  setPartner(officer) {
    this.partnerOfficer = officer;
  }

  /**
   * Throttled FOV + distance detection check.
   */
  canDetectPlayer(playerPos) {
    if (this.isDead || this.state === POLICE_STATES.DISABLED || !playerPos) return false;
    const dx = playerPos.x - this.position.x;
    const dz = playerPos.z - this.position.z;
    const distSq = dx * dx + dz * dz;
    if (distSq > POLICE_CONFIG.detectionDistance * POLICE_CONFIG.detectionDistance) return false;
    const dist = Math.sqrt(distSq);
    if (dist < 4.0) return true; // Close-range awareness
    const fwdX = Math.sin(this.heading);
    const fwdZ = Math.cos(this.heading);
    const dot = (dx / dist) * fwdX + (dz / dist) * fwdZ;
    return dot >= POLICE_CONFIG.detectionFovCos;
  }

  update(delta, playerPos, activeVehicle = null, wantedLevel = 0, isGunfireNearby = false, buildingsManager = null) {
    this.stateTimer += delta;
    const distToPlayer = playerPos ? this.position.distanceTo(playerPos) : 999;

    // LOD Cull distant officers
    if (distToPlayer > 145.0) {
      if (this.mesh.visible) this.mesh.visible = false;
      return;
    }
    if (!this.mesh.visible) this.mesh.visible = true;

    let moveSpeed = 0;

    // React to gunfire or active wanted level near officer
    if (isGunfireNearby && distToPlayer < 40) {
      this.state = 'INVESTIGATING';
      const toPlayerAngle = Math.atan2(playerPos.x - this.position.x, playerPos.z - this.position.z);
      this.turnToward(toPlayerAngle, delta, 5.0);
    } else if (wantedLevel > 0 && activeVehicle && distToPlayer < 26) {
      this.state = 'APPROACH_VEHICLE';
      const targetPos = activeVehicle.position;
      const dx = targetPos.x - this.position.x;
      const dz = targetPos.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      this.turnToward(Math.atan2(dx, dz), delta, 5.5);

      if (dist > 3.6) {
        moveSpeed = 2.6;
        this.stepWithAvoidance(delta, moveSpeed, buildingsManager);
      }
    } else if (this.waypoints.length > 0) {
      this.state = 'PATROL';
      const wp = this.waypoints[this.currentWp];
      const dx = wp.x - this.position.x;
      const dz = wp.z - this.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 1.2) {
        this.currentWp = (this.currentWp + 1) % this.waypoints.length;
      } else {
        this.turnToward(Math.atan2(dx, dz), delta, 4.0);
        moveSpeed = this.patrolSpeed;
        this.stepWithAvoidance(delta, moveSpeed, buildingsManager);
      }
    } else if (this.partnerOfficer) {
      this.state = 'TALKING';
      const dx = this.partnerOfficer.position.x - this.position.x;
      const dz = this.partnerOfficer.position.z - this.position.z;
      this.turnToward(Math.atan2(dx, dz), delta, 3.0);
    } else if (this.variant === 'POLICE_TRAFFIC' && activeVehicle && distToPlayer < 16 && (activeVehicle.speed || 0) < 2.5) {
      // Traffic officer observes / gestures toward nearby slow vehicle
      this.state = 'INVESTIGATING';
      const dx = activeVehicle.position.x - this.position.x;
      const dz = activeVehicle.position.z - this.position.z;
      this.turnToward(Math.atan2(dx, dz), delta, 3.5);
    } else {
      this.state = 'IDLE';
      if (this.stateTimer > 5.0) {
        this.heading += Math.sin(this.stateTimer * 0.4) * delta * 0.18;
      }
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    const animState = moveSpeed > 0.2
      ? (this.state === 'APPROACH_VEHICLE' ? 'APPROACH_VEHICLE' : 'PATROL')
      : this.state;

    // Distant animation throttling
    if (distToPlayer < 65 || Math.floor(this.stateTimer * 20) % 2 === 0) {
      this.animController.update(delta, animState, moveSpeed);
    }
  }

  turnToward(targetAngle, delta, rate = 4.5) {
    let diff = targetAngle - this.heading;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.heading += diff * Math.min(1.0, delta * rate);
  }

  stepWithAvoidance(delta, speed, buildingsManager) {
    const nextX = this.position.x + Math.sin(this.heading) * speed * delta;
    const nextZ = this.position.z + Math.cos(this.heading) * speed * delta;

    if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, 0.55)) {
      this.heading += Math.PI * 0.45;
      return;
    }
    this.position.x = nextX;
    this.position.z = nextZ;
  }
}
