/**
 * ActivityManager manages recreational mini-activities across Hodal:
 * - Football / Soccer: kicking, goal detection, match score
 * - Cricket: pitch batting, timing, singles/fours/sixes
 * - Golf: green putting, strokes to pin
 * Allows entering, playing, and exiting anytime cleanly without breaking missions.
 */
import { ENTERTAINMENT_CONFIG, isPositionInOcean } from './EntertainmentConfig.js';

export class ActivityManager {
  constructor(sportsComplex, beachZone = null) {
    this.sportsComplex = sportsComplex;
    this.beachZone = beachZone;
    this.activeActivity = null; // null | 'FOOTBALL' | 'CRICKET' | 'GOLF' | 'VOLLEYBALL' | 'SWIMMING'
  }

  setBeachZone(beachZone) {
    this.beachZone = beachZone;
  }

  updateOceanSwimming(player) {
    if (!player || !player.position) return false;
    const inOcean = isPositionInOcean(player.position, ENTERTAINMENT_CONFIG.worldBounds);
    if (inOcean && !player.isSwimming) {
      player.isSwimming = true;
      this.activeActivity = 'SWIMMING';
      return true;
    }
    if (!inOcean && player.isSwimming && this.activeActivity === 'SWIMMING') {
      player.isSwimming = false;
      this.activeActivity = null;
      return false;
    }
    return player.isSwimming;
  }

  update(delta, player, audioManager = null, hud = null) {
    if (this.sportsComplex) {
      this.sportsComplex.update(delta, player, audioManager, hud);
    }
    if (this.beachZone) {
      this.beachZone.update(delta);
    }
    this.updateOceanSwimming(player);
  }

  handleInteraction(player, audioManager = null, hud = null) {
    if (!this.sportsComplex || !player || !player.position) return false;

    // 1. Cricket Batting Check
    const distToCricket = player.position.distanceTo(this.sportsComplex.batsmanSpot);
    if (distToCricket < 3.2) {
      this.sportsComplex.playCricketShot(audioManager, hud);
      return true;
    }

    // 2. Golf Putting Check
    const distToGolf = player.position.distanceTo(this.sportsComplex.golfBall.position);
    if (distToGolf < 2.8) {
      this.sportsComplex.puttGolfBall(audioManager, hud);
      return true;
    }

    return false;
  }

  getCricketScore() {
    return this.sportsComplex?.cricketScore || { runs: 0, sixes: 0, fours: 0, balls: 0 };
  }

  getFootballScore() {
    return this.sportsComplex?.footballScore || { home: 0, away: 0 };
  }
}
