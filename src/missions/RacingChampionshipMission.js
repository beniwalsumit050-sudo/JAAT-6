import * as THREE from 'three';
import { Mission } from './Mission.js';
import { AIRacer } from '../entities/AIRacer.js';

/**
 * RacingChampionshipMission: "THE GRAND HODAL RACING CHAMPIONSHIP"
 * 
 * Major open-world motorsport & buffalo racing championship:
 * - Introduced by Himanshu at the Grand Hodal Speedway Entrance (-15, 0.1, -270)
 * - 3 Vehicle Categories: Royal Bullet 350, BMW M-Sport Sedan, Rescued Murrah Buffalo
 * - Real-time competitive AI with 7 opponents
 * - 3-Lap Championship with dynamic starting countdown, checkpoints, and live leaderboard
 * - ₹15,000 Cash + 750 XP reward for 1st place champion
 */
export class RacingChampionshipMission extends Mission {
  constructor(scene, racingDistrict, world) {
    super({
      id: 'racing_championship',
      title: 'THE GRAND HODAL RACING CHAMPIONSHIP',
      subtitle: 'OPEN-WORLD MULTI-VEHICLE GRAND PRIX',
      description: 'The finest riders and drivers from across Haryana have gathered at the Grand Hodal Speedway! Choose your machine—the agile Royal Bullet 350, the high-speed BMW M-Sport, or the legendary Haryana Murrah Buffalo. Race against 7 elite competitors across 3 intense laps to claim the championship!',
      rewardCash: 15000,
      rewardXp: 750,
      objectives: [
        { id: 'select_machine', text: 'Select vehicle category & line up at Starting Grid', isCompleted: false },
        { id: 'complete_circuit', text: 'Compete in 3-Lap Championship (Current Position: 1/8)', isCompleted: false }
      ]
    });

    this.scene = scene;
    this.racingDistrict = racingDistrict;
    this.world = world;

    // Start location: Himanshu near the Speedway Welcome Arch
    this.startLocation = new THREE.Vector3(-15, 0.1, -270);
    this.startPos = this.startLocation;
    this.contactName = 'Himanshu (Speedway Coordinator)';
    this.locationName = 'Grand Hodal Speedway (North District)';

    // Track waypoints and starting grid
    this.waypoints = this.racingDistrict.getWaypoints();
    this.gridSlots = this.racingDistrict.getStartingGridSlots();

    // Championship Competitor Roster (7 Unique Haryana Racers)
    this.competitorConfigs = [
      { name: 'Sukhbir "Rider"', number: 12, colorHex: '#dc2626', stripeColor: '#ffffff', skillOffset: 0.25 },
      { name: 'Virender "Speedy"', number: 7, colorHex: '#1d4ed8', stripeColor: '#facc15', skillOffset: 0.18 },
      { name: 'Joginder "Toofan"', number: 99, colorHex: '#eab308', stripeColor: '#18181b', skillOffset: 0.12 },
      { name: 'Balwan "Shera"', number: 44, colorHex: '#15803d', stripeColor: '#ffffff', skillOffset: 0.05 },
      { name: 'Jaideep "Bullet"', number: 21, colorHex: '#06b6d4', stripeColor: '#f43f5e', skillOffset: -0.05 },
      { name: 'Manjeet "Diler"', number: 88, colorHex: '#9333ea', stripeColor: '#ffffff', skillOffset: -0.10 },
      { name: 'Kuldeep "Ustaad"', number: 5, colorHex: '#e2e8f0', stripeColor: '#0f172a', skillOffset: -0.15 }
    ];

    this.aiRacers = [];
    this.selectedCategory = 'CAR'; // 'CAR' | 'MOTORCYCLE' | 'BUFFALO'
    this.raceState = 'IDLE'; // 'IDLE' | 'SELECTING' | 'COUNTDOWN' | 'RACING' | 'FINISHED'
    this.countdownTimer = 0;
    this.raceTimer = 0;
    this.totalLaps = 3;

    // Player race tracking
    this.playerWaypointIndex = 0;
    this.playerLap = 1;
    this.playerPosition = 1;
    this.playerBestLap = 999;
    this.currentLapTime = 0;
    this.playerFinished = false;
    this.playerFinishTime = 0;

    // Checkpoint radius
    this.checkpointRadius = 18.0;

    // Callbacks
    this.onRequestVehicleSelection = null;
    this.onCountdownTick = null;
    this.onRaceStarted = null;
    this.onRaceFinished = null;
    this.onLeaderboardUpdate = null;
  }

  canInteractStart(playerPos) {
    if (this.status !== 'IDLE') return false;
    const dist = Math.hypot(playerPos.x - this.startLocation.x, playerPos.z - this.startLocation.z);
    return dist <= 4.5;
  }

  onStart() {
    this.raceState = 'SELECTING';
    this.onRequestVehicleSelection?.((chosenCategory) => {
      this.beginRacePreparation(chosenCategory);
    });
  }

  beginRacePreparation(category = 'CAR') {
    this.selectedCategory = category;
    this.completeObjective(0);

    // Initialize 7 AI Competitors in matching vehicle category
    this.cleanupAIRacers();

    for (let i = 0; i < 7; i++) {
      const cfg = {
        ...this.competitorConfigs[i],
        category: this.selectedCategory,
        startPos: this.gridSlots[i].pos.clone(),
        heading: this.gridSlots[i].heading,
        laneOffset: (i % 2 === 0 ? 1.8 : -1.8)
      };

      const ai = new AIRacer(this.scene, cfg, this.waypoints);
      this.aiRacers.push(ai);
    }

    // Reset Player race tracking
    this.playerWaypointIndex = 0;
    this.playerLap = 1;
    this.playerPosition = 8;
    this.playerFinished = false;
    this.playerFinishTime = 0;
    this.currentLapTime = 0;
    this.raceTimer = 0;

    // Position player vehicle at Grid Slot 8 (Last row)
    const playerSlot = this.gridSlots[7];
    this.setupPlayerVehicle(playerSlot);

    // Start 3-2-1-GO! countdown
    this.raceState = 'COUNTDOWN';
    this.countdownTimer = 3.8;
    this.racingDistrict.setStartLights(1);
    this.onCountdownTick?.('3');
  }

  setupPlayerVehicle(gridSlot) {
    const player = this.activePlayer;
    if (!player) return;

    if (this.selectedCategory === 'CAR') {
      const bmw = this.world.getBMW();
      bmw.position.copy(gridSlot.pos);
      bmw.heading = gridSlot.heading;
      bmw.speed = 0;
      bmw.mesh.position.copy(bmw.position);
      bmw.mesh.rotation.set(0, bmw.heading, 0);

      this.activeVehicle = bmw;
    } else if (this.selectedCategory === 'MOTORCYCLE') {
      const bike = this.world.getMotorcycle();
      bike.position.copy(gridSlot.pos);
      bike.heading = gridSlot.heading;
      bike.speed = 0;
      bike.mesh.position.copy(bike.position);
      bike.mesh.rotation.set(0, bike.heading, 0);

      this.activeVehicle = bike;
    } else {
      // Rescued Murrah Buffalo
      const buffalo = this.world.getRescuedBuffalo ? this.world.getRescuedBuffalo() : null;
      if (buffalo) {
        buffalo.position.copy(gridSlot.pos);
        buffalo.heading = gridSlot.heading;
        buffalo.speed = 0;
        buffalo.mesh.position.copy(buffalo.position);
        buffalo.mesh.rotation.set(0, buffalo.heading, 0);

        this.activeVehicle = buffalo;
      }
    }
  }

  cleanupAIRacers() {
    this.aiRacers.forEach((ai) => {
      if (ai.mesh && ai.mesh.parent) {
        ai.mesh.parent.remove(ai.mesh);
      }
    });
    this.aiRacers = [];
  }

  onReset() {
    this.raceState = 'IDLE';
    this.cleanupAIRacers();
    this.racingDistrict.setStartLights(0);
  }

  onUpdate(delta, player, world, audioManager, inputManager) {
    this.activePlayer = player;

    // Update Himanshu beacon & crest
    this.racingDistrict.update(delta);

    if (this.status !== 'ACTIVE') return;

    // 1. Race Countdown Sequence (3... 2... 1... GO!)
    if (this.raceState === 'COUNTDOWN') {
      this.countdownTimer -= delta;

      if (this.countdownTimer > 2.6) {
        this.racingDistrict.setStartLights(1);
        this.onCountdownTick?.('3');
      } else if (this.countdownTimer > 1.4) {
        this.racingDistrict.setStartLights(2);
        this.onCountdownTick?.('2');
      } else if (this.countdownTimer > 0.2) {
        this.racingDistrict.setStartLights(3);
        this.onCountdownTick?.('1');
      } else {
        // GO!
        this.racingDistrict.setStartLights(4);
        this.onCountdownTick?.('GO!');
        audioManager?.playConfirm();
        this.raceState = 'RACING';
        this.onRaceStarted?.();

        setTimeout(() => {
          this.racingDistrict.setStartLights(5);
        }, 3000);
      }
      return;
    }

    // 2. Live Championship Racing Loop
    if (this.raceState === 'RACING') {
      this.raceTimer += delta;
      this.currentLapTime += delta;

      // Update AI competitors
      const allRacers = [...this.aiRacers];
      if (this.activeVehicle) {
        allRacers.push(this.activeVehicle);
      }

      this.aiRacers.forEach((ai) => {
        ai.update(delta, allRacers);
      });

      // Update Player Checkpoint & Lap progression
      if (this.activeVehicle) {
        const pPos = this.activeVehicle.position;
        const targetWP = this.waypoints[this.playerWaypointIndex];
        const dist = Math.hypot(pPos.x - targetWP.x, pPos.z - targetWP.z);

        if (dist <= this.checkpointRadius) {
          this.playerWaypointIndex++;
          if (this.playerWaypointIndex >= this.waypoints.length) {
            this.playerWaypointIndex = 0;
            if (this.currentLapTime < this.playerBestLap) {
              this.playerBestLap = this.currentLapTime;
            }
            this.currentLapTime = 0;
            this.playerLap++;

            // Completed 3 laps -> finish race!
            if (this.playerLap > this.totalLaps) {
              this.handlePlayerFinish(audioManager);
            }
          }
        }
      }

      // Compute Real-time Leaderboard Positions (Sort 1st to 8th)
      this.updateLeaderboard();
    }
  }

  updateLeaderboard() {
    const scores = [];

    // Player score
    if (this.activeVehicle) {
      const pWP = this.waypoints[this.playerWaypointIndex];
      const pDist = Math.hypot(this.activeVehicle.position.x - pWP.x, this.activeVehicle.position.z - pWP.z);
      const pScore = this.playerLap * 100000 + this.playerWaypointIndex * 1000 + Math.max(0, 1000 - pDist);

      scores.push({
        isPlayer: true,
        name: 'PLAYER (YOU)',
        lap: Math.min(this.totalLaps, this.playerLap),
        score: pScore,
        speed: this.activeVehicle.getSpeedKmh ? this.activeVehicle.getSpeedKmh() : 0
      });
    }

    // AI Racers scores
    this.aiRacers.forEach((ai) => {
      scores.push({
        isPlayer: false,
        name: ai.name,
        lap: Math.min(this.totalLaps, ai.currentLap),
        score: ai.getLeaderboardScore(),
        speed: Math.round(ai.speed * 3.6)
      });
    });

    // Sort descending by progress score
    scores.sort((a, b) => b.score - a.score);

    const playerRank = scores.findIndex((s) => s.isPlayer) + 1;
    this.playerPosition = Math.max(1, playerRank);

    // Update objective text
    if (this.objectives[1]) {
      this.objectives[1].text = `Compete in 3-Lap Championship (Current Position: ${this.playerPosition}/8 • LAP ${Math.min(this.totalLaps, this.playerLap)}/${this.totalLaps})`;
    }

    this.onLeaderboardUpdate?.({
      playerPosition: this.playerPosition,
      totalRacers: scores.length,
      currentLap: Math.min(this.totalLaps, this.playerLap),
      totalLaps: this.totalLaps,
      raceTimer: this.raceTimer,
      bestLap: this.playerBestLap,
      leaderboard: scores
    });
  }

  handlePlayerFinish(audioManager) {
    if (this.playerFinished) return;

    this.playerFinished = true;
    this.playerFinishTime = this.raceTimer;
    this.raceState = 'FINISHED';

    this.completeObjective(1);

    // Calculate podium rewards based on finishing position
    let earnedCash = 1000;
    let earnedXp = 100;

    if (this.playerPosition === 1) {
      earnedCash = 15000;
      earnedXp = 750;
    } else if (this.playerPosition === 2) {
      earnedCash = 8000;
      earnedXp = 400;
    } else if (this.playerPosition === 3) {
      earnedCash = 4000;
      earnedXp = 200;
    }

    this.rewardCash = earnedCash;
    this.rewardXp = earnedXp;

    this.onRaceFinished?.({
      position: this.playerPosition,
      totalTime: this.playerFinishTime,
      bestLap: this.playerBestLap,
      rewardCash: earnedCash,
      rewardXp: earnedXp
    });

    audioManager?.playConfirm();
    this.complete();
  }

  getMinimapMarkers() {
    const markers = [];

    if (this.status === 'IDLE') {
      markers.push({
        x: this.startLocation.x,
        z: this.startLocation.z,
        type: 'MISSION_START',
        color: '#06b6d4' // Cyan mission marker for racing championship
      });
    } else if (this.status === 'ACTIVE') {
      // Live racer blips around the speedway
      this.aiRacers.forEach((ai) => {
        markers.push({
          x: ai.position.x,
          z: ai.position.z,
          type: 'RACER',
          color: '#f97316' // Orange blip for AI opponents
        });
      });
    }

    return markers;
  }
}
