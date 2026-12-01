import * as THREE from 'three';

/**
 * InteriorManager
 * ---------------
 * Reusable interior/exterior transition coordinator for JAAT-6 businesses,
 * properties, and garages. Preserves exterior coordinates and prevents
 * conflicting transitions.
 */
export class InteriorManager {
  constructor(scene = null) {
    this.scene = scene;
    this.interiors = new Map();
    this.activeInteriorId = null;
    this.savedExteriorPos = null;
    this.isTransitioning = false;
  }

  registerInterior(config) {
    if (!config || !config.id) return null;
    const entry = {
      id: config.id,
      name: config.name || config.id,
      exteriorEntryPos: config.exteriorEntryPos ? config.exteriorEntryPos.clone() : new THREE.Vector3(),
      exteriorExitPos: config.exteriorExitPos
        ? config.exteriorExitPos.clone()
        : (config.exteriorEntryPos ? config.exteriorEntryPos.clone().add(new THREE.Vector3(0, 0, 2.5)) : new THREE.Vector3()),
      interiorSpawnPos: config.interiorSpawnPos ? config.interiorSpawnPos.clone() : new THREE.Vector3(0, 0.12, 0),
      interiorExitPos: config.interiorExitPos ? config.interiorExitPos.clone() : new THREE.Vector3(0, 0.12, 3),
      audioZone: config.audioZone || null,
      group: config.group || null
    };
    this.interiors.set(entry.id, entry);
    if (entry.group && this.scene) {
      entry.group.visible = false;
      this.scene.add(entry.group);
    }
    return entry;
  }

  isInsideInterior() {
    return this.activeInteriorId !== null;
  }

  getActiveInterior() {
    return this.activeInteriorId ? this.interiors.get(this.activeInteriorId) || null : null;
  }

  enterInterior(id, player, cameraController = null) {
    if (this.isTransitioning || this.activeInteriorId !== null) return false;
    const interior = this.interiors.get(id);
    if (!interior || !player || !player.position) return false;

    this.isTransitioning = true;
    this.savedExteriorPos = player.position.clone();
    this.activeInteriorId = id;

    if (interior.group) interior.group.visible = true;
    player.position.copy(interior.interiorSpawnPos);
    if (player.mesh) player.mesh.position.copy(player.position);
    cameraController?.setDrivingTarget?.(null);

    this.isTransitioning = false;
    return true;
  }

  exitInterior(player, cameraController = null) {
    if (this.isTransitioning || this.activeInteriorId === null) return false;
    const interior = this.interiors.get(this.activeInteriorId);
    if (!interior || !player || !player.position) return false;

    this.isTransitioning = true;
    if (interior.group) interior.group.visible = false;

    const returnPos = interior.exteriorExitPos || this.savedExteriorPos;
    if (returnPos) {
      player.position.copy(returnPos);
      if (player.mesh) player.mesh.position.copy(player.position);
    }
    cameraController?.setDrivingTarget?.(null);

    this.activeInteriorId = null;
    this.savedExteriorPos = null;
    this.isTransitioning = false;
    return true;
  }

  getNearbyTrigger(playerPos, range = 3.2) {
    if (!playerPos) return null;
    if (this.activeInteriorId !== null) {
      const active = this.interiors.get(this.activeInteriorId);
      if (active && playerPos.distanceTo(active.interiorExitPos) <= range) {
        return { type: 'EXIT', interiorId: active.id, label: `[ E ] EXIT ${active.name.toUpperCase()}` };
      }
      return null;
    }

    for (const interior of this.interiors.values()) {
      if (playerPos.distanceTo(interior.exteriorEntryPos) <= range) {
        return { type: 'ENTER', interiorId: interior.id, label: `[ E ] ENTER ${interior.name.toUpperCase()}` };
      }
    }
    return null;
  }

  dispose() {
    for (const interior of this.interiors.values()) {
      if (interior.group && interior.group.parent) {
        interior.group.parent.remove(interior.group);
      }
    }
    this.interiors.clear();
    this.activeInteriorId = null;
  }
}
