import * as THREE from 'three';
import { Mission } from './Mission.js';

/**
 * CasinoMission: "THE CASINO MISSION" (CASA TOPKA)
 * ------------------------------------------------
 * High-stakes open-world casino gameplay:
 * - Introduced by Floor Manager Elena at CASA TOPKA (X: -145, Z: 142)
 * - Cinematic entrance arrival framing the glowing 3D marquee and fountain
 * - Free exploration of the luxurious casino interior
 * - Interactive gaming: Play Roulette, Blackjack, Poker, or Slots with in-game currency
 * - Score a winning payout and unlock the private VIP High-Roller Lounge
 * - ₹15,000 Cash + 500 XP reward upon completion
 * - 100% replayable anytime without locking any other mission
 */
export class CasinoMission extends Mission {
  constructor(scene, casinoZone, world = null) {
    super({
      id: 'the_casino_mission',
      title: 'THE CASINO MISSION',
      subtitle: 'HIGH STAKES AT CASA TOPKA',
      description: 'The elite and high-rollers of Haryana have gathered at the luxurious CASA TOPKA. Floor Manager Elena has invited you to test your fortune, place bets at the table games, score a major win, and claim your high-roller status in the private VIP lounge!',
      rewardCash: 15000,
      rewardXp: 500,
      objectives: [
        { id: 'reach_casino', text: 'Travel to CASA TOPKA Casino (South-West Hodal)', isCompleted: false },
        { id: 'meet_elena', text: 'Meet Floor Manager Elena at the Red Carpet Entrance', isCompleted: false },
        { id: 'play_games', text: 'Play 2 different casino games on the floor (0/2)', isCompleted: false },
        { id: 'score_win', text: 'Score a winning payout (at least ₹1,000)', isCompleted: false },
        { id: 'visit_vip_lounge', text: 'Visit Elena in the VIP Lounge to collect your VIP Reward', isCompleted: false }
      ]
    });

    this.scene = scene;
    this.casinoZone = casinoZone;
    this.world = world;

    // Start location: Elena at the Grand Red Carpet entrance
    this.startLocation = new THREE.Vector3(-145, 0.1, 142);
    this.startPos = this.startLocation;
    this.contactName = 'Elena (VIP Floor Manager)';
    this.locationName = 'CASA TOPKA Casino (South-West Hodal)';

    // VIP Lounge objective position
    this.vipLoungeLocation = new THREE.Vector3(-135, 0.1, 117);

    // Objective tracking
    this.playedGames = new Set();
    this.hasWonTarget = false;
    this.metElenaAtEntrance = false;

    // 3D start marker
    this.startMarkerGroup = new THREE.Group();
    this.initStartMarker();
  }

  initStartMarker() {
    // Golden beacon at casino entrance
    const ringGeo = new THREE.RingGeometry(2.2, 2.6, 24);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(this.startLocation.x, 0.08, this.startLocation.z);
    this.startMarkerGroup.add(ring);

    // Glowing mission cylinder beacon
    const cylGeo = new THREE.CylinderGeometry(2.4, 2.4, 4.0, 16, 1, true);
    const cylMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide
    });
    const cylinder = new THREE.Mesh(cylGeo, cylMat);
    cylinder.position.set(this.startLocation.x, 2.0, this.startLocation.z);
    this.startMarkerGroup.add(cylinder);

    // Floating gold spinning 'M' icon
    const iconGeo = new THREE.OctahedronGeometry(0.5);
    const iconMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xd97706, roughness: 0.2 });
    this.spinningIcon = new THREE.Mesh(iconGeo, iconMat);
    this.spinningIcon.position.set(this.startLocation.x, 3.2, this.startLocation.z);
    this.startMarkerGroup.add(this.spinningIcon);

    this.scene.add(this.startMarkerGroup);
  }

  canInteractStart(playerPos) {
    if (!playerPos) return false;
    return playerPos.distanceTo(this.startLocation) <= 4.5;
  }

  getStartMarker() {
    return {
      x: this.startLocation.x,
      z: this.startLocation.z,
      type: 'MISSION',
      label: 'CASA TOPKA: THE CASINO MISSION',
      sub: 'Contact: Elena • High Stakes Casino',
      color: '#facc15',
      missionId: this.id
    };
  }

  onStart() {
    this.playedGames.clear();
    this.hasWonTarget = false;
    this.metElenaAtEntrance = false;

    // Check if player is already at the casino entrance
    this.completeObjective(0); // reach_casino is completed on start if triggered at entrance
  }

  onReset() {
    this.playedGames.clear();
    this.hasWonTarget = false;
    this.metElenaAtEntrance = false;
  }

  recordGameActivity(gameType, payout = 0) {
    if (this.status !== 'ACTIVE') return;

    // Objective 3: Play 2 different games
    this.playedGames.add(gameType);
    if (this.playedGames.size >= 2 && !this.objectives[2].isCompleted) {
      this.completeObjective(2);
    } else if (this.objectives[2] && !this.objectives[2].isCompleted) {
      this.objectives[2].text = `Play 2 different casino games on the floor (${this.playedGames.size}/2)`;
    }

    // Objective 4: Score win of at least ₹1,000
    if (payout >= 1000 && !this.objectives[3].isCompleted) {
      this.hasWonTarget = true;
      this.completeObjective(3);
    }
  }

  onUpdate(delta, player, world, audioManager, inputManager) {
    if (this.spinningIcon) {
      this.spinningIcon.rotation.y += delta * 1.5;
      this.spinningIcon.position.y = 3.2 + Math.sin(Date.now() * 0.003) * 0.15;
    }

    if (this.status !== 'ACTIVE' || !player || !player.position) return;

    const pPos = player.position;

    // Objective 1: Reach Casino
    if (!this.objectives[0].isCompleted) {
      if (pPos.distanceTo(this.startLocation) <= 12.0) {
        this.completeObjective(0);
      }
    }

    // Objective 2: Meet Elena at entrance
    if (this.objectives[0].isCompleted && !this.objectives[1].isCompleted) {
      if (pPos.distanceTo(this.startLocation) <= 5.0) {
        this.metElenaAtEntrance = true;
        this.completeObjective(1);
        audioManager?.playConfirm();
      }
    }

    // Objective 5: Visit Elena in VIP Lounge to finish mission
    if (this.objectives[2].isCompleted && this.objectives[3].isCompleted && !this.objectives[4].isCompleted) {
      if (pPos.distanceTo(this.vipLoungeLocation) <= 4.5) {
        this.completeObjective(4);
        this.complete();
      }
    }
  }

  getMinimapMarkers() {
    if (this.status !== 'ACTIVE') {
      return [this.getStartMarker()];
    }

    const markers = [];
    const curr = this.getCurrentObjective();

    if (curr) {
      if (curr.id === 'reach_casino' || curr.id === 'meet_elena') {
        markers.push({
          x: this.startLocation.x,
          z: this.startLocation.z,
          type: 'OBJECTIVE',
          label: 'Elena (Casino Entrance)',
          color: '#facc15'
        });
      } else if (curr.id === 'play_games' || curr.id === 'score_win') {
        markers.push({
          x: -145,
          z: 125,
          type: 'OBJECTIVE',
          label: 'CASA TOPKA Gaming Floor',
          color: '#38bdf8'
        });
      } else if (curr.id === 'visit_vip_lounge') {
        markers.push({
          x: this.vipLoungeLocation.x,
          z: this.vipLoungeLocation.z,
          type: 'OBJECTIVE',
          label: 'Elena (VIP Lounge)',
          color: '#22c55e'
        });
      }
    }

    return markers;
  }
}
