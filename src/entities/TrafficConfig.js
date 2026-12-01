/**
 * TrafficConfig.js
 * ----------------
 * Centralized vehicle handling profiles and traffic simulation parameters for JAAT-6.
 */

export const VEHICLE_PROFILES = {
  HATCHBACK: {
    maxSpeedKmh: 65,
    accel: 4.5,
    braking: 10.0,
    turnRate: 2.6,
    followingDist: 7.5,
    collisionRadius: 1.6
  },
  SEDAN: {
    maxSpeedKmh: 75,
    accel: 4.8,
    braking: 10.5,
    turnRate: 2.4,
    followingDist: 8.0,
    collisionRadius: 1.75
  },
  SUV: {
    maxSpeedKmh: 70,
    accel: 4.0,
    braking: 9.0,
    turnRate: 2.1,
    followingDist: 8.5,
    collisionRadius: 1.9
  },
  AUTO: {
    maxSpeedKmh: 45,
    accel: 3.6,
    braking: 8.5,
    turnRate: 3.1,
    followingDist: 6.0,
    collisionRadius: 1.35
  },
  PICKUP: {
    maxSpeedKmh: 60,
    accel: 3.4,
    braking: 8.0,
    turnRate: 1.9,
    followingDist: 9.0,
    collisionRadius: 1.95
  }
};

export const TRAFFIC_CONFIG = {
  maxVehiclesDesktop: 13,
  maxVehiclesMobile: 7,
  spawnInterval: 2.4,
  despawnRadiusDefault: 240,
  despawnRadiusCommandeered: 450,
  intersectionStopDist: 10.0,
  emergencyYieldDist: 22.0,
  overtakeCheckDist: 12.0,
  overtakeLateralOffset: 2.4
};
