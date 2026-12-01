/**
 * EntertainmentConfig.js
 * ----------------------
 * Centralized configuration for JAAT-6 beach, swimming, entertainment zones, and mobile scaling.
 */

export const ENTERTAINMENT_CONFIG = {
  waterLevel: -1.2,
  worldBounds: 1200,
  swimmingSpeed: 3.4,
  breathMaxSeconds: 20.0,
  maxBeachNPCsDesktop: 12,
  maxBeachNPCsMobile: 6,
  activityActivationDist: 4.5,
  musicZoneRadius: 75.0,
  activityCooldown: 1.5,
  beachCenter: { x: 0, z: 1185 }
};

/**
 * Pure helper to determine if a world position is in ocean water beyond coastal bounds.
 */
export function isPositionInOcean(pos, worldBounds = ENTERTAINMENT_CONFIG.worldBounds) {
  if (!pos) return false;
  return Math.abs(pos.x) > worldBounds + 4 || Math.abs(pos.z) > worldBounds + 4;
}
