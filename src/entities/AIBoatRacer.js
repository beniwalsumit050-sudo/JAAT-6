import * as THREE from 'three';
import { Speedboat } from './Speedboat.js';

/**
 * AIBoatRacer controls an autonomous competitive AI speedboat
 * navigating through the Ocean Grand Boat Race circuit checkpoints.
 */
export class AIBoatRacer {
  constructor(scene, config) {
    this.scene = scene;
    this.name = config.name || 'AI Racer';
    this.number = config.number || 1;
    this.colorHex = config.colorHex || 0xef4444;
    this.skillOffset = config.skillOffset || 0; // Speed modifier (+- 10%)

    this.waypoints = config.waypoints || [];
    this.currentWaypointIndex = 0;
    this.currentLap = 1;
    this.isFinished = false;
    this.finishTime = 0;

    const spawnPos = config.spawnPos || new THREE.Vector3(205, -1.05, 45);
    const spawnHeading = config.spawnHeading || Math.PI / 4;

    this.boat = new Speedboat(scene, spawnPos, spawnHeading, this.colorHex, this.name);
    this.boat.maxSpeed = 29.0 + this.skillOffset * 4.0; // Competitive balanced speed
  }

  update(delta, raceActive = false) {
    if (!raceActive || this.isFinished) {
      this.boat.update(delta, null);
      return;
    }

    const currentWp = this.waypoints[this.currentWaypointIndex];
    if (!currentWp) return;

    // Kinematics towards current waypoint
    const dx = currentWp.x - this.boat.position.x;
    const dz = currentWp.z - this.boat.position.z;
    const dist = Math.hypot(dx, dz);

    const targetHeading = Math.atan2(dx, dz);
    let diff = targetHeading - this.boat.heading;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    // Steer towards target
    this.boat.heading += diff * Math.min(1.0, delta * 2.4);
    this.boat.mesh.rotation.y = this.boat.heading;

    // Accelerate
    const targetSpeed = this.boat.maxSpeed * (Math.abs(diff) > 0.6 ? 0.65 : 1.0);
    if (this.boat.speed < targetSpeed) {
      this.boat.speed = Math.min(targetSpeed, this.boat.speed + this.boat.acceleration * 0.8 * delta);
    } else {
      this.boat.speed = Math.max(targetSpeed, this.boat.speed - this.boat.acceleration * delta);
    }

    // Advance checkpoint
    if (dist < 32.0) {
      this.currentWaypointIndex++;
      if (this.currentWaypointIndex >= this.waypoints.length) {
        this.currentWaypointIndex = 0;
        this.currentLap++;
        if (this.currentLap > 3) {
          this.isFinished = true;
          this.boat.speed *= 0.5;
        }
      }
    }

    this.boat.update(delta, null);
  }

  reset(spawnPos, spawnHeading) {
    this.currentWaypointIndex = 0;
    this.currentLap = 1;
    this.isFinished = false;
    this.finishTime = 0;
    this.boat.position.copy(spawnPos);
    this.boat.heading = spawnHeading;
    this.boat.speed = 0;
    this.boat.mesh.position.copy(this.boat.position);
    this.boat.mesh.rotation.y = this.boat.heading;
  }
}
