import * as THREE from 'three';

/**
 * VehicleTakeoverManager handles hijacking and commandeering civilian traffic in Hodal:
 * - Detects proximity to civilian traffic vehicles while on foot.
 * - Shows interaction prompt: "TAKE OVER VEHICLE (F / TAP)".
 * - On takeover:
 *   - Vehicle comes to immediate halt.
 *   - Civilian driver flees in panic with hands-up animation.
 *   - Player takes driver seat, activates full player driving physics.
 *   - Adds 1 Wanted Star (Grand Theft Auto) if police or witnesses nearby.
 *   - Allows player to exit anytime back to foot locomotion.
 */
export class VehicleTakeoverManager {
  constructor(scene, trafficManager, policeManager) {
    this.scene = scene;
    this.trafficManager = trafficManager;
    this.policeManager = policeManager;

    this.nearbyVehicle = null;
    this.interactionRange = 3.2;
    this.fleeingNPCs = [];
  }

  update(delta, player, activeVehicle = null, hud = null) {
    // 1. Update any fleeing NPCs
    for (let i = this.fleeingNPCs.length - 1; i >= 0; i--) {
      const npc = this.fleeingNPCs[i];
      npc.timer -= delta;
      npc.position.addScaledVector(npc.velocity, delta);
      npc.mesh.position.copy(npc.position);
      // Animate running wobble
      npc.mesh.rotation.y += Math.sin(npc.timer * 8.0) * 0.05;

      if (npc.timer <= 0) {
        if (npc.mesh.parent) npc.mesh.parent.remove(npc.mesh);
        this.fleeingNPCs.splice(i, 1);
      }
    }

    // 2. If already in a vehicle, no takeover prompt
    if (activeVehicle || !player || player.isRiding) {
      this.nearbyVehicle = null;
      return;
    }

    // 3. Proximity search among traffic vehicles
    const vehicles = this.trafficManager ? this.trafficManager.getVehicles() : [];
    let closest = null;
    let closestDist = this.interactionRange;

    for (const v of vehicles) {
      if (v.isDead || v.isPlayerDriven) continue;
      const d = player.position.distanceTo(v.position);
      if (d < closestDist) {
        closestDist = d;
        closest = v;
      }
    }

    this.nearbyVehicle = closest;
    if (this.nearbyVehicle) {
      const vName = this.nearbyVehicle.type || 'VEHICLE';
      hud?.setInteractionPrompt(true, `TAKE OVER ${vName} (F / TAP)`);
    }
  }

  takeoverNearbyVehicle(player, cameraController, hud, audioManager) {
    if (!this.nearbyVehicle || !player) return null;

    const vehicle = this.nearbyVehicle;
    this.nearbyVehicle = null;

    // 1. Spawn fleeing driver NPC
    this.spawnFleeingDriver(vehicle);

    // 2. Transfer player into vehicle
    vehicle.enter(player);
    audioManager?.startCarEngine?.();
    audioManager?.playConfirm?.();

    // 3. Camera switch
    cameraController?.setDrivingTarget(vehicle, 'CAR');
    hud?.setDrivingMode(true, `CIVILIAN ${vehicle.type}`, 130);
    hud?.showNotification(`🚗 COMMANDEERED ${vehicle.type}! (PRESS ENTER / F TO EXIT)`, 'info');

    // 4. Police Wanted Escalation
    if (this.policeManager) {
      this.policeManager.addWantedStar(1, 'VEHICLE THEFT / CARJACKING', hud, audioManager);
    }

    return vehicle;
  }

  spawnFleeingDriver(vehicle) {
    const group = new THREE.Group();
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.6 });
    const clothMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.7 });

    // Simple humanoid fleeing
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.25), clothMat);
    body.position.set(0, 0.9, 0);
    group.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), skinMat);
    head.position.set(0, 1.5, 0);
    group.add(head);

    // Panic hands up in air
    [-0.32, 0.32].forEach(ox => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), skinMat);
      arm.position.set(ox, 1.45, 0);
      group.add(arm);
    });

    // Spawn on driver side
    const spawnPos = vehicle.position.clone();
    spawnPos.x += Math.cos(vehicle.heading) * -2.2;
    spawnPos.z += Math.sin(vehicle.heading) * 2.2;
    spawnPos.y = 0.1;
    group.position.copy(spawnPos);

    this.scene.add(group);

    // Flee away from vehicle
    const fleeAngle = vehicle.heading + Math.PI / 2 + (Math.random() - 0.5) * 0.8;
    const fleeSpeed = 5.5;

    this.fleeingNPCs.push({
      mesh: group,
      position: spawnPos,
      velocity: new THREE.Vector3(Math.sin(fleeAngle) * fleeSpeed, 0, Math.cos(fleeAngle) * fleeSpeed),
      timer: 8.0 // Despawn after 8 seconds of running
    });
  }
}
