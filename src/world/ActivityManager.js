/**
 * ActivityManager manages recreational mini-activities across Hodal:
 * - Football / Soccer: kicking, goal detection, match score
 * - Cricket: pitch batting, timing, singles/fours/sixes
 * - Golf: green putting, strokes to pin
 * Allows entering, playing, and exiting anytime cleanly without breaking missions.
 */
export class ActivityManager {
  constructor(sportsComplex) {
    this.sportsComplex = sportsComplex;
    this.activeActivity = null; // null | 'FOOTBALL' | 'CRICKET' | 'GOLF'
  }

  update(delta, player, audioManager = null, hud = null) {
    if (this.sportsComplex) {
      this.sportsComplex.update(delta, player, audioManager, hud);
    }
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
