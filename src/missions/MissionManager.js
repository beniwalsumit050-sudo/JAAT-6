import { BuffaloRescueMission } from './BuffaloRescueMission.js';
import { RickkyBossMission } from './RickkyBossMission.js';
import { RacingChampionshipMission } from './RacingChampionshipMission.js';
import { SchoolTakeoverMission } from './SchoolTakeoverMission.js';
import { BoatRaceMission } from './BoatRaceMission.js';
import { DefensiveMission } from './DefensiveMission.js';
import { CasinoMission } from './CasinoMission.js';

/**
 * MissionManager coordinates all open-world missions in JAAT-6:
 * - Mission discovery, activation, progress, completion and failure
 * - Persistent player wallet and completed mission records via localStorage
 * - Dynamic minimap markers and 3D world interaction hooks
 */
export class MissionManager {
  constructor(scene, world = null) {
    this.scene = scene;
    this.world = world;
    this.missions = new Map();
    this.activeMission = null;
    this.gpsManager = null;
    this.lastObjectiveId = null;

    // Player Persistent Wallet & Progression
    this.cash = 0;
    this.xp = 0;
    this.completedMissions = [];

    this.loadSaveData();

    // Event hooks for UI binding
    this.onMissionStarted = null;
    this.onObjectiveUpdated = null;
    this.onMissionCompleted = null;
    this.onMissionFailed = null;

    // Register starting missions
    this.registerMissions();
  }

  registerMissions() {
    const buffaloRescue = new BuffaloRescueMission(this.scene);
    this.missions.set(buffaloRescue.id, buffaloRescue);

    const rickkyBoss = new RickkyBossMission(this.scene);
    this.missions.set(rickkyBoss.id, rickkyBoss);

    if (this.world && this.world.getRacingDistrict) {
      const racingMission = new RacingChampionshipMission(this.scene, this.world.getRacingDistrict(), this.world);
      this.missions.set(racingMission.id, racingMission);
    }

    if (this.world && this.world.getSchoolDistrict) {
      const schoolMission = new SchoolTakeoverMission(this.scene, this.world.getSchoolDistrict(), this.world);
      this.missions.set(schoolMission.id, schoolMission);
    }

    const boatRace = new BoatRaceMission(this.scene, this.world);
    this.missions.set(boatRace.id, boatRace);

    const defensiveMission = new DefensiveMission(this.scene, this.world);
    this.missions.set(defensiveMission.id, defensiveMission);

    const casinoMission = new CasinoMission(this.scene, this.world?.getCasinoZone(), this.world);
    this.missions.set(casinoMission.id, casinoMission);
  }

  loadSaveData() {
    try {
      const saved = localStorage.getItem('jaat6_game_save');
      if (saved) {
        const data = JSON.parse(saved);
        if (data && typeof data === 'object') {
          this.cash = Number(data.cash) || 0;
          this.xp = Number(data.xp) || 0;
          this.completedMissions = Array.isArray(data.completedMissions) ? data.completedMissions : [];
        }
      }
    } catch (e) {
      console.warn('Could not load JAAT-6 save data:', e);
    }
  }

  saveGame() {
    try {
      const existingRaw = localStorage.getItem('jaat6_game_save');
      let existing = {};
      if (existingRaw) {
        try {
          const parsed = JSON.parse(existingRaw);
          if (parsed && typeof parsed === 'object') existing = parsed;
        } catch (_) {}
      }
      const data = {
        ...existing,
        cash: this.cash,
        xp: this.xp,
        completedMissions: this.completedMissions,
        timestamp: Date.now()
      };
      localStorage.setItem('jaat6_game_save', JSON.stringify(data));
    } catch (e) {
      console.warn('Could not save JAAT-6 save data:', e);
    }
  }

  getMission(id) {
    return this.missions.get(id);
  }

  /**
   * Grants cash/XP for optional side activities with duplicate-reward protection.
   */
  grantSideActivityReward(activityId, rewardCash = 0, rewardXp = 0, oncePerSession = false) {
    if (!activityId) return false;
    if (!this._rewardedActivities) this._rewardedActivities = new Set();
    if (oncePerSession && this._rewardedActivities.has(activityId)) return false;

    this.cash += Math.max(0, Number(rewardCash) || 0);
    this.xp += Math.max(0, Number(rewardXp) || 0);
    if (oncePerSession) this._rewardedActivities.add(activityId);
    this.saveGame();
    return true;
  }

  isMissionActive() {
    return this.activeMission !== null && this.activeMission.status === 'ACTIVE';
  }

  getActiveMission() {
    return this.activeMission;
  }

  /**
   * Retrieve all guards from registered missions (active or ambient)
   */
  getAllGuards() {
    const guards = [];
    for (const mission of this.missions.values()) {
      if (Array.isArray(mission.guards)) {
        guards.push(...mission.guards);
      }
    }
    return guards;
  }

  /**
   * Retrieve all active combat targets in the open world (Guards and Rickky Boss)
   */
  getAllTargets() {
    const targets = [];
    for (const mission of this.missions.values()) {
      if (Array.isArray(mission.guards)) {
        targets.push(...mission.guards);
      }
      if (typeof mission.getAllTargets === 'function') {
        targets.push(...mission.getAllTargets());
      }
      if (mission.boss && !mission.boss.isDead && !mission.boss.isDefeated) {
        targets.push(mission.boss);
      }
    }
    return targets;
  }

  /**
   * Helper to unlock missions for testing/progression
   */
  unlockMission(id) {
    if (!this.completedMissions.includes(id)) {
      this.completedMissions.push(id);
      this.saveGame();
    }
  }

  setGPSManager(gps) {
    this.gpsManager = gps;
  }

  /**
   * Start a registered mission
   */
  startMission(id, audioManager = null) {
    const mission = this.missions.get(id);
    if (!mission) return false;

    if (this.activeMission && this.activeMission.status === 'ACTIVE') {
      this.activeMission.reset();
    }

    this.activeMission = mission;
    mission.start();
    audioManager?.playMissionStart();

    // Automatically set GPS destination to active mission
    this.lastObjectiveId = mission.getCurrentObjective ? mission.getCurrentObjective()?.id : null;
    this.gpsManager?.setMissionDestination(mission);

    if (this.onMissionStarted) {
      this.onMissionStarted(mission);
    }
    return true;
  }

  /**
   * Cancel or restart active mission
   */
  restartActiveMission(audioManager = null) {
    if (!this.activeMission) return;
    const missionId = this.activeMission.id;
    this.activeMission.reset();
    this.startMission(missionId, audioManager);
  }

  abandonActiveMission(audioManager = null) {
    if (!this.activeMission) return;
    this.activeMission.reset();
    this.activeMission = null;
    this.lastObjectiveId = null;
    this.gpsManager?.clearDestination();
    (audioManager || window.__JAAT6?.audioManager)?.clearMissionMusic?.();
  }

  /**
   * Check if player can start a mission at current position
   * Checks distinct NPC locations in the open world:
   * - Bhumik at corral (-95, 65): Mission 1 (The Great Escape)
   * - Krishn at orchard (45, 93): Mission 2 (Rickky – The White Beast)
   * - Himanshu at speedway entrance (-15, -270): Mission 3 (The Grand Hodal Racing Championship)
   * - Sagar at school gate (83, -112): Mission 4 (Operation School Takeover)
   */
  getAvailableMissionAt(playerPos) {
    // If player is currently right next to an active objective (e.g. unchaining a buffalo or opening safe),
    // give priority to that objective interaction
    if (this.isMissionActive() && this.getObjectiveInteraction(playerPos)) {
      return null;
    }

    // Check all mission contacts across the open world.
    // If a mission is already active, players can still approach other contacts to safely switch missions!
    for (const mission of this.missions.values()) {
      if (this.activeMission && this.activeMission.id === mission.id) {
        continue; // Already on this mission
      }
      if (mission && typeof mission.canInteractStart === 'function' && mission.canInteractStart(playerPos)) {
        return mission;
      }
    }

    return null;
  }

  isMissionUnlocked(id) {
    // JAAT-6 Free Mission Access: ALL missions are 100% unlocked and freely playable immediately in any order.
    return true;
  }

  /**
   * Return comprehensive list of all registered missions for the Free Mission Selection Menu
   */
  getAllMissionsList() {
    const list = [];
    for (const mission of this.missions.values()) {
      const isCompleted = this.completedMissions.includes(mission.id);
      const isActive = this.activeMission && this.activeMission.id === mission.id;
      list.push({
        id: mission.id,
        title: mission.title,
        subtitle: mission.subtitle || 'Open World Mission',
        description: mission.description || '',
        rewardCash: mission.rewardCash || 1000,
        rewardXp: mission.rewardXp || 100,
        isCompleted: isCompleted,
        isActive: isActive,
        status: isActive ? 'ACTIVE' : (isCompleted ? 'COMPLETED' : 'AVAILABLE'),
        contactName: mission.contactName || 'Mission Contact',
        locationName: mission.locationName || 'Hodal, Haryana',
        startPos: mission.startPos ? { x: mission.startPos.x, y: mission.startPos.y, z: mission.startPos.z } : null
      });
    }
    return list;
  }

  /**
   * Safely switch missions without leaving broken state or duplicate entities
   */
  switchMission(id, audioManager = null) {
    if (this.activeMission) {
      this.activeMission.reset();
      this.activeMission = null;
      (audioManager || window.__JAAT6?.audioManager)?.clearMissionMusic?.();
    }
    return this.startMission(id, audioManager);
  }

  /**
   * Check if player can interact with any active mission objective
   * (e.g. unchaining a buffalo or opening confidential safe)
   */
  getObjectiveInteraction(playerPos) {
    if (!this.isMissionActive()) return null;

    if (this.activeMission.id === 'buffalo_rescue') {
      const buffalo = this.activeMission.getNearbyBuffaloToRelease(playerPos);
      if (buffalo) {
        return {
          type: 'RELEASE_BUFFALO',
          label: 'RELEASE BUFFALO',
          target: buffalo
        };
      }
    } else if (this.activeMission.id === 'school_takeover') {
      if (this.activeMission.canInteractSafe && this.activeMission.canInteractSafe(playerPos)) {
        return {
          type: 'RECOVER_REGISTRY',
          label: 'RECOVER CONFIDENTIAL REGISTRY',
          target: this.activeMission
        };
      }
    }
    return null;
  }

  /**
   * Execute objective interaction (e.g. Press E to unchain or recover registry)
   */
  interactObjective(interaction, audioManager) {
    if (!this.isMissionActive() || !interaction) return false;

    if (interaction.type === 'RELEASE_BUFFALO') {
      const res = this.activeMission.releaseBuffalo(interaction.target, audioManager);
      if (res && this.onObjectiveUpdated) {
        this.onObjectiveUpdated(this.activeMission, this.activeMission.getCurrentObjective());
      }
      return res;
    } else if (interaction.type === 'RECOVER_REGISTRY') {
      const res = this.activeMission.interactSafe(audioManager);
      if (res && this.onObjectiveUpdated) {
        this.onObjectiveUpdated(this.activeMission, this.activeMission.getCurrentObjective());
      }
      return res;
    }
    return false;
  }

  /**
   * Master frame update
   */
  update(delta, player, world, audioManager, inputManager) {
    // Update all mission ambient markers
    for (const mission of this.missions.values()) {
      mission.onUpdate(delta, player, world, audioManager, inputManager);
    }

    if (this.activeMission) {
      if (this.activeMission.status === 'COMPLETED') {
        const rewardCash = this.activeMission.rewardCash;
        const rewardXp = this.activeMission.rewardXp;

        this.cash += rewardCash;
        this.xp += rewardXp;
        if (!this.completedMissions.includes(this.activeMission.id)) {
          this.completedMissions.push(this.activeMission.id);
        }
        this.saveGame();

        if (this.onMissionCompleted) {
          this.onMissionCompleted(this.activeMission, rewardCash, rewardXp);
        }
        audioManager?.clearMissionMusic?.();
        this.gpsManager?.clearDestination();
        this.activeMission = null;
      } else if (this.activeMission.status === 'FAILED') {
        const reason = this.activeMission.failReason;
        if (this.onMissionFailed) {
          this.onMissionFailed(this.activeMission, reason);
        }
        audioManager?.clearMissionMusic?.();
        this.gpsManager?.clearDestination();
        // Retain activeMission reference until player restarts or dismisses
      } else {
        // Active mission: track objective progression and dynamically update GPS waypoint
        const currentObj = this.activeMission.getCurrentObjective?.();
        if (currentObj && currentObj.id !== this.lastObjectiveId) {
          this.lastObjectiveId = currentObj.id;
          this.gpsManager?.setMissionDestination(this.activeMission);
        }
      }
    }
  }

  /**
   * Aggregate minimap radar blips
   * Always displays all available mission markers plus active mission objectives
   */
  getMinimapMarkers() {
    const markers = [];

    // 1. If a mission is active, add its active objective/target markers first
    if (this.activeMission && typeof this.activeMission.getMinimapMarkers === 'function') {
      markers.push(...this.activeMission.getMinimapMarkers());
    }

    // 2. Also include all open-world mission start markers so players can navigate or switch anytime
    for (const mission of this.missions.values()) {
      if (this.activeMission && this.activeMission.id === mission.id) continue;
      if (typeof mission.getStartMarker === 'function') {
        const sm = mission.getStartMarker();
        if (sm) markers.push(sm);
      } else if (mission.startPos) {
        markers.push({
          x: mission.startPos.x,
          z: mission.startPos.z,
          type: 'MISSION',
          label: mission.title,
          sub: mission.subtitle || 'Available Mission',
          color: '#facc15',
          missionId: mission.id
        });
      }
    }

    return markers;
  }
}
