import * as THREE from 'three';
import { TrafficVehicle } from './TrafficVehicle.js';
import { RoadWaypointSystem } from '../world/RoadWaypointSystem.js';
import { TRAFFIC_CONFIG } from './TrafficConfig.js';

/**
 * TrafficManager orchestrates simulated civilian vehicle traffic throughout Hodal.
 * Features:
 * - Dynamic spawning and recycling pool around player location (50m - 200m).
 * - Indian left-lane driving system across highways, state roads, and town bazaar.
 * - Varied authentic Indian vehicle models (Hatchbacks, Sedans, SUVs, Auto-Rickshaws, Pickups).
 * - Forward obstacle avoidance, distance keeping, and player collision response.
 * - Mobile performance scaling (adaptive vehicle count).
 */
export class TrafficManager {
  constructor(scene, waypointSystem = null) {
    this.scene = scene;
    this.waypointSystem = waypointSystem || new RoadWaypointSystem();
    this.vehicles = [];

    // Adaptive capacity: detects mobile or desktop
    const isMobile = typeof window !== 'undefined' && (
      /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
      (window.innerWidth <= 844 && window.innerHeight <= 420)
    );
    this.maxActiveVehicles = isMobile ? TRAFFIC_CONFIG.maxVehiclesMobile : TRAFFIC_CONFIG.maxVehiclesDesktop;
    this.spawnInterval = TRAFFIC_CONFIG.spawnInterval;
    this.spawnTimer = 0;
    this.signalTimer = 0;
    this.signalState = 'GREEN'; // 'GREEN' | 'YELLOW' | 'RED'

    // Authentic Indian car colors
    this.colors = [
      0xf8fafc, // Pearl White (most popular in India)
      0xf1f5f9, // Silver Metallic
      0xdc2626, // Crimson Red (Swift)
      0x1e3a8a, // Navy Blue (Ciaz / City)
      0x27272a, // Obsidian Black (Scorpio / Bolero)
      0xd97706, // Amber / Sunset Orange
      0x4d7c0f, // Forest Olive Green (Thar)
      0x71717a  // Steel Grey
    ];

    this.vehicleTypes = [
      { type: 'HATCHBACK', weight: 35 },
      { type: 'SEDAN', weight: 25 },
      { type: 'SUV', weight: 20 },
      { type: 'AUTO', weight: 15 },
      { type: 'PICKUP', weight: 5 }
    ];

    // Seed initial batch of vehicles across the map
    this.seedInitialTraffic();
  }

  seedInitialTraffic() {
    // Spawn initial vehicles distributed within 180m of town center corridors
    const center = new THREE.Vector3(0, 0.12, 0);
    const validSpawns = [];

    for (const route of this.waypointSystem.getRoutes()) {
      if (!route.points || route.points.length < 2) continue;
      for (let i = 0; i < route.points.length - 1; i++) {
        const pt = route.points[i];
        if (pt.distanceTo(center) <= 180) {
          const nextPt = route.points[i + 1];
          const heading = Math.atan2(nextPt.x - pt.x, nextPt.z - pt.z);
          validSpawns.push({
            route,
            waypointIndex: i,
            position: pt.clone(),
            heading,
            speedLimit: route.speedLimit
          });
        }
      }
    }

    validSpawns.sort(() => Math.random() - 0.5);
    const countToSpawn = Math.min(validSpawns.length, 7);
    for (let i = 0; i < countToSpawn; i++) {
      const spawnData = validSpawns[i];
      const tooClose = this.vehicles.some(v => v.position.distanceTo(spawnData.position) < 16.0);
      if (!tooClose) {
        this.spawnVehicleAt(spawnData);
      }
    }
  }

  getIntersectionSignal(delta = 0) {
    this.signalTimer = (this.signalTimer + delta) % 27.0;
    if (this.signalTimer < 12.0) {
      this.signalState = 'GREEN';
    } else if (this.signalTimer < 15.0) {
      this.signalState = 'YELLOW';
    } else {
      this.signalState = 'RED';
    }
    return this.signalState;
  }

  getRandomVehicleType() {
    const totalWeight = this.vehicleTypes.reduce((sum, item) => sum + item.weight, 0);
    let rand = Math.random() * totalWeight;
    for (const item of this.vehicleTypes) {
      if (rand < item.weight) return item.type;
      rand -= item.weight;
    }
    return 'HATCHBACK';
  }

  spawnVehicleAt(spawnData) {
    if (!spawnData) return null;

    const vType = this.getRandomVehicleType();
    const color = (vType === 'AUTO') ? 0x15803d : this.colors[Math.floor(Math.random() * this.colors.length)];

    const vehicle = new TrafficVehicle(this.scene, {
      type: vType,
      colorHex: color,
      route: spawnData.route,
      waypointIndex: spawnData.waypointIndex,
      position: spawnData.position,
      heading: spawnData.heading,
      speedLimit: spawnData.speedLimit,
      initialSpeedKmh: spawnData.speedLimit * 0.75
    });

    this.vehicles.push(vehicle);
    return vehicle;
  }

  update(delta, playerPos, playerVehicle = null) {
    if (!playerPos) return;

    // 1. Update all active civilian vehicles
    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      v.update(delta, playerPos, playerVehicle, this.vehicles);

      // Despawn checks:
      // Never despawn while player is driving; keep commandeered cars nearby so re-entry works reliably
      const distToPlayer = v.position.distanceTo(playerPos);
      const despawnRadius = v.hasBeenCommandeered ? 450 : 240;
      if (!v.isPlayerDriven && (v.isDead || distToPlayer > despawnRadius)) {
        v.dispose();
        this.vehicles.splice(i, 1);
      }
    }

    // 2. Periodic spawn checks to replenish traffic fleet around the player
    this.spawnTimer += delta;
    if (this.spawnTimer >= this.spawnInterval) {
      this.spawnTimer = 0;

      if (this.vehicles.length < this.maxActiveVehicles) {
        // Find valid spawn point 55m - 170m away along road
        const spawnData = this.waypointSystem.findRoadSpawn(playerPos, 55, 170);
        if (spawnData) {
          // Verify no other vehicle is already at that exact spot
          const tooClose = this.vehicles.some(v => v.position.distanceTo(spawnData.position) < 18.0);
          if (!tooClose) {
            this.spawnVehicleAt(spawnData);
          }
        }
      }
    }
  }

  /**
   * Check collision between player and civilian vehicles
   * Returns colliding vehicle if any within combined collision radius
   */
  checkCollision(entityPos, radius = 1.2) {
    for (const v of this.vehicles) {
      if (v.isDead) continue;
      const dist = v.position.distanceTo(entityPos);
      const vehicleRadius = (v.bodyLength || 4.0) * 0.45;
      if (dist < radius + vehicleRadius) {
        return v;
      }
    }
    return null;
  }

  getVehicles() {
    return this.vehicles;
  }
}
