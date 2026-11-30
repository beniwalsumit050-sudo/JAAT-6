import * as THREE from 'three';
import { Mission } from './Mission.js';
import { Speedboat } from '../entities/Speedboat.js';
import { AIBoatRacer } from '../entities/AIBoatRacer.js';

/**
 * BoatRaceMission: "HODAL OCEAN GRAND BOAT RACE"
 * 
 * 5-Boat Offshore Championship across the vast surrounding ocean:
 * - 3 Laps around a 10-checkpoint ocean buoy circuit
 * - 4 Competitive AI racers with unique boat liveries & skills
 * - Dynamic race countdown, live position ranking (1st - 5th), lap tracking
 * - ₹18,000 Cash + 800 XP championship prize
 */
export class BoatRaceMission extends Mission {
  constructor(scene, world = null) {
    super({
      id: 'boat_race',
      title: 'HODAL OCEAN GRAND BOAT RACE',
      subtitle: 'SURROUNDING OCEAN OFFSHORE CHAMPIONSHIP',
      description: 'Take command of the twin-propeller offshore Speedboat at the Yamuna Ocean Dock! Compete against 4 elite marine racers across 3 high-speed laps through the open ocean waters surrounding Hodal.',
      rewardCash: 18000,
      rewardXp: 800,
      objectives: [
        { id: 'board_boat', text: 'Board the offshore racing speedboat at the dock', isCompleted: false },
        { id: 'complete_ocean_race', text: 'Win the 3-Lap Ocean Grand Boat Race (Position: 1/5)', isCompleted: false }
      ]
    });

    this.scene = scene;
    this.world = world;

    // Start Location: Captain Virender at the Boat Dock
    this.startLocation = new THREE.Vector3(165, 0.1, 15);
    this.startPos = this.startLocation;
    this.contactName = 'Captain Virender (Marine Dock Master)';
    this.locationName = 'Yamuna Ocean Boat Dock';

    // Ocean Race Circuit Checkpoints (10 Buoys around Eastern/Southern Ocean)
    this.circuitWaypoints = [
      new THREE.Vector3(200, -1.1, 60),    // 0: Start / Finish Gate
      new THREE.Vector3(450, -1.1, 320),   // 1: East Estuary Turn
      new THREE.Vector3(820, -1.1, 640),   // 2: Southeast Deep Waters
      new THREE.Vector3(1120, -1.1, 880),  // 3: Southern Cape Corner
      new THREE.Vector3(1190, -1.1, 420),  // 4: Open Ocean Straight
      new THREE.Vector3(1195, -1.1, -180), // 5: Deep Blue Turn
      new THREE.Vector3(980, -1.1, -680),  // 6: Northeast Outer Marker
      new THREE.Vector3(620, -1.1, -920),  // 7: Northern Offshore Buoy
      new THREE.Vector3(320, -1.1, -580),  // 8: Channel Approach
      new THREE.Vector3(210, -1.1, -180)   // 9: Final Turn into Finish
    ];

    this.totalLaps = 3;
    this.raceState = 'IDLE'; // 'IDLE' | 'COUNTDOWN' | 'RACING' | 'FINISHED'
    this.countdownTimer = 0;
    this.raceTimer = 0;

    // Player race status
    this.playerLap = 1;
    this.playerWpIndex = 0;
    this.playerPosition = 1;
    this.playerFinished = false;

    this.initBuoyVisuals();
    this.initBoats();
  }

  /**
   * Floating nautical buoys with flashing beacons along the ocean circuit
   */
  initBuoyVisuals() {
    this.buoyGroup = new THREE.Group();
    const buoyMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3 });
    const beaconMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });

    this.circuitWaypoints.forEach((wp, idx) => {
      const group = new THREE.Group();

      // Conical buoyant marker body
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.6, 3.2, 12), idx % 2 === 0 ? buoyMat : stripeMat);
      cone.position.set(0, 0.6, 0);
      group.add(cone);

      // Flashing top beacon lantern
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 8), beaconMat);
      lantern.position.set(0, 2.4, 0);
      group.add(lantern);

      const light = new THREE.PointLight(0xfacc15, 1.5, 18);
      light.position.set(0, 2.5, 0);
      group.add(light);

      group.position.copy(wp);
      this.buoyGroup.add(group);
    });

    this.scene.add(this.buoyGroup);
  }

  /**
   * Initialize Player Speedboat + 4 AI Competitor Boats
   */
  initBoats() {
    // 1. Player Boat
    this.playerBoat = new Speedboat(
      this.scene,
      new THREE.Vector3(195, -1.05, 35),
      Math.PI / 4,
      0x2563eb,
      'JAAT-6 Offshore Speedboat'
    );

    // 2. 4 AI Competitors
    const aiConfigs = [
      { name: 'Vikram "Sea Hawk"', number: 12, colorHex: 0xdc2626, skillOffset: 0.15, spawn: new THREE.Vector3(205, -1.05, 30) },
      { name: 'Arjun "Blue Wave"', number: 7, colorHex: 0x06b6d4, skillOffset: 0.08, spawn: new THREE.Vector3(190, -1.05, 25) },
      { name: 'Rohit "Cyclone"', number: 44, colorHex: 0xeab308, skillOffset: -0.05, spawn: new THREE.Vector3(210, -1.05, 20) },
      { name: 'Karan "Storm"', number: 99, colorHex: 0x16a34a, skillOffset: -0.12, spawn: new THREE.Vector3(185, -1.05, 15) }
    ];

    this.aiRacers = aiConfigs.map(cfg => new AIBoatRacer(this.scene, {
      ...cfg,
      waypoints: this.circuitWaypoints,
      spawnPos: cfg.spawn,
      spawnHeading: Math.PI / 4
    }));
  }

  canInteractStart(playerPos) {
    if (this.status !== 'IDLE') return false;
    return playerPos.distanceTo(this.startLocation) < 4.0;
  }

  onStart() {
    this.raceState = 'COUNTDOWN';
    this.countdownTimer = 3.99;
    this.raceTimer = 0;
    this.playerLap = 1;
    this.playerWpIndex = 0;
    this.playerPosition = 1;
    this.playerFinished = false;

    // Reset AI racers
    this.aiRacers.forEach(ai => ai.reset(ai.boat.position, Math.PI / 4));
  }

  onReset() {
    this.raceState = 'COUNTDOWN';
    this.countdownTimer = 3.99;
    this.raceTimer = 0;
    this.playerLap = 1;
    this.playerWpIndex = 0;
    this.playerPosition = 1;
    this.playerFinished = false;
    window.__JAAT6?.audioManager?.stopBoatRaceMusic?.();
  }

  update(delta, input, audioManager = null, hud = null) {
    // Update buoys gentle bobbing
    if (this.buoyGroup) {
      const bob = Math.sin(Date.now() * 0.003) * 0.06;
      this.buoyGroup.position.y = bob;
    }

    if (this.status !== 'ACTIVE') return;

    // 1. Starting Countdown State
    if (this.raceState === 'COUNTDOWN') {
      this.countdownTimer -= delta;
      const countInt = Math.ceil(this.countdownTimer);

      if (countInt > 0) {
        hud?.showNotification(`🏁 RACE STARTING IN: ${countInt}...`, 'warning');
      } else {
        this.raceState = 'RACING';
        hud?.showNotification('🟢 GO! GO! GO! FULL THROTTLE!', 'success');
        audioManager?.playConfirm();
        audioManager?.startBoatRaceMusic?.();
      }
      return;
    }

    // 2. Racing State
    if (this.raceState === 'RACING') {
      this.raceTimer += delta;

      // Update Player Speedboat
      this.playerBoat.update(delta, input, audioManager);

      // Update AI Boats
      this.aiRacers.forEach(ai => ai.update(delta, true));

      // Check Player Waypoint Proximity
      const targetWp = this.circuitWaypoints[this.playerWpIndex];
      if (targetWp) {
        const distToWp = this.playerBoat.position.distanceTo(targetWp);
        if (distToWp < 36.0) {
          this.playerWpIndex++;
          audioManager?.playCheckpoint();

          if (this.playerWpIndex >= this.circuitWaypoints.length) {
            this.playerWpIndex = 0;
            this.playerLap++;

            if (this.playerLap > this.totalLaps) {
              this.finishRace(hud, audioManager);
              return;
            } else {
              hud?.showNotification(`🏁 LAP ${this.playerLap} / ${this.totalLaps}`, 'info');
            }
          }
        }
      }

      // Calculate Player Position Ranking among 5 boats
      let aheadCount = 0;
      this.aiRacers.forEach(ai => {
        const aiScore = ai.currentLap * 1000 + ai.currentWaypointIndex * 100;
        const playerScore = this.playerLap * 1000 + this.playerWpIndex * 100;
        if (aiScore > playerScore) aheadCount++;
      });
      this.playerPosition = aheadCount + 1;

      // Update Mission Objective HUD
      const mins = Math.floor(this.raceTimer / 60);
      const secs = Math.floor(this.raceTimer % 60);
      const timeStr = `${mins}:${secs < 10 ? '0' : ''}${secs}`;
      const obj = this.getCurrentObjective();
      if (obj) {
        obj.text = `Lap ${Math.min(3, this.playerLap)}/3 | Pos: ${this.playerPosition}/5 | Time: ${timeStr} | Speed: ${this.playerBoat.getSpeedKmh()} km/h`;
      }
    }
  }

  finishRace(hud = null, audioManager = null) {
    this.raceState = 'FINISHED';
    this.playerFinished = true;
    audioManager?.stopBoatRaceMusic?.();
    const isWinner = this.playerPosition === 1;

    if (isWinner) {
      hud?.showNotification(`🏆 1ST PLACE CHAMPION! ₹${this.rewardCash} CASH + ${this.rewardXp} XP WON!`, 'success');
      this.complete();
    } else {
      hud?.showNotification(`🏁 RACE FINISHED: ${this.playerPosition}TH PLACE!`, 'info');
      this.complete();
    }
    audioManager?.playMissionSuccess();
  }

  onUpdate(delta, player, world, audioManager, inputManager) {
    const hud = window.gameHUD || window.__JAAT6?.hud || null;
    this.update(delta, inputManager, audioManager, hud);
  }

  getMinimapMarkers() {
    const markers = [];
    if (this.status === 'IDLE') {
      markers.push({
        x: this.startLocation.x,
        z: this.startLocation.z,
        type: 'MISSION_START',
        color: '#0284c7' // Blue ocean race marker
      });
    } else if (this.status === 'ACTIVE') {
      const targetWp = this.circuitWaypoints[this.playerWpIndex];
      if (targetWp) {
        markers.push({
          x: targetWp.x,
          z: targetWp.z,
          type: 'CHECKPOINT',
          color: '#facc15'
        });
      }
      this.aiRacers.forEach(ai => {
        markers.push({
          x: ai.boat.position.x,
          z: ai.boat.position.z,
          type: 'RACER',
          color: '#f97316'
        });
      });
    }
    return markers;
  }

  getPlayerBoat() {
    return this.playerBoat;
  }
}
