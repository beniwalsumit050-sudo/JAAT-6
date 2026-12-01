/**
 * PoliceConfig.js
 * ---------------
 * Centralized configuration and state machine constants for JAAT-6 Police AI.
 */

export const POLICE_STATES = {
  PATROL: 'PATROL',
  IDLE: 'IDLE',
  INVESTIGATE: 'INVESTIGATE',
  ALERT: 'ALERT',
  PURSUE: 'PURSUE',
  INTERCEPT: 'INTERCEPT',
  SEARCH: 'SEARCH',
  COMBAT: 'COMBAT',
  ARREST: 'ARREST',
  RETURN_TO_PATROL: 'RETURN_TO_PATROL',
  DISABLED: 'DISABLED'
};

export const POLICE_CONFIG = {
  maxWantedStars: 6,
  detectionDistance: 42.0,
  detectionFovCos: Math.cos((Math.PI * 0.65) / 2), // ~117 deg FOV
  detectionInterval: 0.25,
  wantedDecayTime: 18.0,
  backupCooldown: 8.0,
  searchDuration: 14.0,
  searchRadius: 28.0,
  pursuitDistance: 95.0,
  arrestDistance: 2.6,
  maxOfficersDesktop: 8,
  maxOfficersMobile: 5,
  maxPatrolCarsDesktop: 3,
  maxPatrolCarsMobile: 2
};
