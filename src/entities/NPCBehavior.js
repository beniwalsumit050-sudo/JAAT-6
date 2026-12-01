import * as THREE from 'three';
import { buildWorldCharacterProfile } from './characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from './characters/WorldCharacterBuilder.js';
import { CharacterAnimationController } from './characters/CharacterAnimationController.js';
import { NPCSocialProfile } from './characters/NPCSocialSystem.js';

/**
 * NPCBehavior represents a realistic animated open-world resident of Hodal, Haryana.
 * Uses the centralized WorldCharacterBuilder & CharacterAnimationController for:
 *  - Varied male/female rural villagers, elders, farmers, mechanics, shopkeepers, dhaba workers & civilians
 *  - Reactive AI: IDLE, WANDER, TALKING, SITTING, FLEE_VEHICLE, PANIC
 *  - Building collision avoidance, NPC separation, smooth turning & terrain height alignment
 */
export class NPCBehavior {
  constructor(scene, config) {
    this.scene = scene;
    this.name = config.name || 'Villager';
    this.category = config.category || 'VILLAGER';
    this.position = config.position ? config.position.clone() : new THREE.Vector3();
    this.homePosition = this.position.clone();
    this.heading = config.heading ?? (Math.random() * Math.PI * 2);

    // AI States: 'IDLE' | 'WANDER' | 'TALKING' | 'SITTING' | 'FLEE_VEHICLE' | 'PANIC'
    this.isSeated = Boolean(config.isSeated || config.initialState === 'SITTING');
    this.state = config.initialState || (this.isSeated ? 'SITTING' : 'IDLE');
    this.stateTimer = Math.random() * 3.0;
    this.wanderRadius = config.wanderRadius ?? 10.0;
    this.targetPos = this.position.clone();
    this.partnerNPC = null;

    this.walkSpeed = 1.65 + (Math.random() * 0.35);
    this.panicSpeed = 5.0;
    this.animTime = Math.random() * 20;
    this.frameCounter = Math.floor(Math.random() * 4);

    this.dialogue = config.dialogue || this.getDefaultDialogue();
    this.social = new NPCSocialProfile(`${this.name}_${config.seed ?? ''}`, this.category, true);
    this.socialAnimOverride = null;
    this.socialAnimTimer = 0;

    this.mesh = new THREE.Group();
    this.initModel(config);
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);

    this.isDead = false;
  }

  getDefaultDialogue() {
    switch (this.category) {
      case 'VILLAGER':
      case 'VILLAGER_MALE':
      case 'VILLAGER_ELDER':
        return 'Ram Ram bhai! Hodal me aapka swagat hai!';
      case 'VILLAGER_FEMALE':
      case 'WORKING_WOMAN':
        return 'Namaste bhaiya! Bazaar aur mandir ki taraf sab kushal mangal hai.';
      case 'SHOPKEEPER':
        return 'Aao bhai ji! Hodal Misthan Bhandar ka tazza ghevar chakho!';
      case 'DHABA_CUSTOMER':
      case 'DHABA_WORKER':
        return 'Bhai Jaat Dhaba ki kadak chai aur tandoori parantha lajawab hai!';
      case 'FARMER':
        return 'Kisan bhai ki jai! Sarson aur gehun ki fasal zabardast hui hai iss baar!';
      case 'MECHANIC':
      case 'ROADSIDE_WORKER':
        return 'Bhai sambhal ke chala gaadi, NH-19 pe traffic tez chalta hai!';
      case 'SECURITY_GUARD':
        return 'Jai Hind bhai! Yahan sab theek thaak hai, aap aage ja sakte ho.';
      case 'PEDESTRIAN':
      case 'PEDESTRIAN_FEMALE':
      case 'CIVILIAN_MALE':
      default:
        return 'Bhai aapki Royal Bullet ki aawaaz poore bazaar me goonjti hai!';
    }
  }

  initModel(config) {
    const profile = buildWorldCharacterProfile(this.category, `${this.name}_${config.seed ?? ''}`, config.appearanceOverrides || {});
    this.rig = buildWorldCharacterRig(profile, { enableShadowBlob: true });
    this.mesh.add(this.rig.mesh);

    this.pelvis = this.rig.pelvis;
    this.torso = this.rig.torso;
    this.head = this.rig.head;
    this.leftArm = this.rig.leftUpperArm;
    this.rightArm = this.rig.rightUpperArm;
    this.leftLeg = this.rig.leftThigh;
    this.rightLeg = this.rig.rightThigh;

    this.animController = new CharacterAnimationController(this.rig);
  }

  setPartner(npc) {
    this.partnerNPC = npc;
    this.state = 'TALKING';
  }

  interactWithPlayer(action = 'GREET') {
    if (this.isDead || this.state === 'PANIC' || this.state === 'FLEE_VEHICLE') {
      return { accepted: false, animState: this.state, response: '...' };
    }
    const result = this.social.evaluatePlayerInteraction(action);
    this.socialAnimOverride = result.animState;
    this.socialAnimTimer = 3.2;
    this.dialogue = result.response;
    return {
      ...result,
      relationshipStage: this.social.relationshipStage,
      personality: this.social.personality
    };
  }

  update(delta, playerPos, activeVehicle, isGunfireNearby, buildingsManager = null, nearbyNPCs = null) {
    if (this.isDead) return;

    this.animTime += delta;
    this.stateTimer += delta;
    this.frameCounter++;

    const distToPlayer = playerPos ? this.position.distanceTo(playerPos) : 999;

    // 1. Reactive AI Priorities
    if (isGunfireNearby && distToPlayer < 45.0) {
      this.isSeated = false;
      this.state = 'PANIC';
      this.stateTimer = 0;
    }

    if (!this.isSeated && activeVehicle && this.state !== 'PANIC') {
      const vDist = this.position.distanceTo(activeVehicle.position);
      const vSpeed = Math.abs(activeVehicle.speed || 0);
      if (vDist < 12.5 && vSpeed > 2.5) {
        this.state = 'FLEE_VEHICLE';
        this.stateTimer = 0;
        const fleeX = this.position.x - activeVehicle.position.x;
        const fleeZ = this.position.z - activeVehicle.position.z;
        this.heading = Math.atan2(fleeX, fleeZ);
      }
    }

    let moveSpeed = 0;

    switch (this.state) {
      case 'PANIC':
        moveSpeed = this.handlePanic(delta, playerPos, buildingsManager);
        break;
      case 'FLEE_VEHICLE':
        moveSpeed = this.handleVehicleFlee(delta, buildingsManager);
        break;
      case 'SITTING':
        if (this.stateTimer > 12.0 && distToPlayer < 16) {
          this.heading += Math.sin(this.animTime * 0.4) * delta * 0.05;
        }
        break;
      case 'TALKING':
        this.handleTalking(delta, playerPos);
        break;
      case 'WANDER':
        moveSpeed = this.handleWander(delta, buildingsManager, nearbyNPCs);
        break;
      case 'IDLE':
      default:
        this.handleIdle(delta);
        break;
    }

    // Smooth ground terrain alignment
    if (buildingsManager && typeof buildingsManager.getGroundHeight === 'function') {
      const groundH = buildingsManager.getGroundHeight(this.position.x, this.position.y, this.position.z);
      if (groundH !== null && groundH !== undefined) {
        this.position.y = groundH;
      }
    }

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;

    const animState = moveSpeed > 0.2
      ? (this.state === 'PANIC' ? 'PANIC' : (this.state === 'FLEE_VEHICLE' ? 'FLEE_VEHICLE' : 'WALK'))
      : this.state;

    // Performance LOD: full 60Hz animation near camera, half-rate beyond 55m
    if (distToPlayer < 55 || (this.frameCounter % 2 === 0)) {
      this.animController.update(distToPlayer < 55 ? delta : delta * 2, animState, moveSpeed);
    }
  }

  handleIdle(delta) {
    if (this.wanderRadius > 0.5 && this.category !== 'SHOPKEEPER' && this.stateTimer > 5.0 + Math.random() * 4.5) {
      this.state = 'WANDER';
      this.stateTimer = 0;
      const angle = Math.random() * Math.PI * 2;
      const r = 2.0 + Math.random() * this.wanderRadius;
      this.targetPos.set(
        this.homePosition.x + Math.cos(angle) * r,
        this.homePosition.y,
        this.homePosition.z + Math.sin(angle) * r
      );
    }
  }

  stepSafely(delta, speed, buildingsManager, nearbyNPCs = null) {
    let moveX = Math.sin(this.heading) * speed * delta;
    let moveZ = Math.cos(this.heading) * speed * delta;

    // Soft separation from nearby NPCs to prevent clumping / overlapping
    if (nearbyNPCs && nearbyNPCs.length > 0) {
      for (const other of nearbyNPCs) {
        if (other === this || other.isDead || !other.mesh.visible) continue;
        const ox = this.position.x - other.position.x;
        const oz = this.position.z - other.position.z;
        const distSq = ox * ox + oz * oz;
        if (distSq > 0.001 && distSq < 1.35) {
          const dist = Math.sqrt(distSq);
          const push = (1.16 - dist) * 1.4 * delta;
          moveX += (ox / dist) * push;
          moveZ += (oz / dist) * push;
        }
      }
    }

    const nextX = this.position.x + moveX;
    const nextZ = this.position.z + moveZ;

    if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, 0.55)) {
      // Try sliding along one axis or turning cleanly
      if (!buildingsManager.checkCollision(nextX, this.position.z, 0.55)) {
        this.position.x = nextX;
      } else if (!buildingsManager.checkCollision(this.position.x, nextZ, 0.55)) {
        this.position.z = nextZ;
      } else {
        this.heading += Math.PI * 0.6;
        this.targetPos.set(
          this.position.x + Math.sin(this.heading) * 3.0,
          this.position.y,
          this.position.z + Math.cos(this.heading) * 3.0
        );
        return 0;
      }
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }

    return speed;
  }

  handleWander(delta, buildingsManager, nearbyNPCs) {
    const dx = this.targetPos.x - this.position.x;
    const dz = this.targetPos.z - this.position.z;
    const distToTarget = Math.hypot(dx, dz);

    if (distToTarget < 1.0 || this.stateTimer > 8.5) {
      if (this.partnerNPC) {
        this.state = 'TALKING';
      } else {
        this.state = 'IDLE';
      }
      this.stateTimer = 0;
      return 0;
    }

    const targetHeading = Math.atan2(dx, dz);
    let diff = targetHeading - this.heading;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;
    this.heading += diff * Math.min(1.0, delta * 3.5);

    return this.stepSafely(delta, this.walkSpeed, buildingsManager, nearbyNPCs);
  }

  handleVehicleFlee(delta, buildingsManager) {
    if (this.stateTimer > 2.2) {
      this.state = 'IDLE';
      this.stateTimer = 0;
      return 0;
    }
    return this.stepSafely(delta, this.walkSpeed * 2.2, buildingsManager);
  }

  handlePanic(delta, playerPos, buildingsManager) {
    if (this.stateTimer > 7.0) {
      this.state = 'IDLE';
      this.stateTimer = 0;
      return 0;
    }

    if (playerPos) {
      const awayX = this.position.x - playerPos.x;
      const awayZ = this.position.z - playerPos.z;
      this.heading = Math.atan2(awayX, awayZ);
    }

    return this.stepSafely(delta, this.panicSpeed, buildingsManager);
  }

  handleTalking(delta, playerPos) {
    const faceTarget = this.partnerNPC ? this.partnerNPC.position : playerPos;
    if (faceTarget) {
      const dx = faceTarget.x - this.position.x;
      const dz = faceTarget.z - this.position.z;
      const targetHeading = Math.atan2(dx, dz);
      let diff = targetHeading - this.heading;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.heading += diff * Math.min(1.0, delta * 4.5);
    }

    if (!this.partnerNPC && this.stateTimer > 4.5) {
      this.state = 'IDLE';
      this.stateTimer = 0;
    }
  }

  startDialogue() {
    this.state = 'TALKING';
    this.stateTimer = 0;
    return this.dialogue;
  }

  dispose() {
    if (this.mesh && this.mesh.parent) {
      this.scene.remove(this.mesh);
    }
    this.isDead = true;
  }
}
