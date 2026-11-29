import * as THREE from 'three';
import { NPCBehavior } from './NPCBehavior.js';

/**
 * NPCManager manages both fixed world-anchored NPCs and dynamic ambient pedestrians
 * throughout the open world of Hodal, Haryana.
 */
export class NPCManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = [];

    // Adaptive pool sizing
    const isMobile = typeof window !== 'undefined' && (
      /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
      (window.innerWidth <= 844 && window.innerHeight <= 420)
    );
    this.maxAmbientNPCs = isMobile ? 12 : 24;

    this.initWorldAnchoredNPCs();
  }

  /**
   * Populate authentic Hodal locations with logical resident NPCs
   */
  initWorldAnchoredNPCs() {
    const fixedSpawns = [
      // 1. Hodal Chowk & Roundabout Pedestrians
      { name: 'Baljit Singh', category: 'VILLAGER', pos: new THREE.Vector3(-14, 0.12, -18), wanderRadius: 10, dialogue: 'Ram Ram bhai! Hodal Chowk pe shaam ko bheed badh jaati hai.' },
      { name: 'Kishan Kumar', category: 'PEDESTRIAN', pos: new THREE.Vector3(16, 0.12, 18), wanderRadius: 8, dialogue: 'Bhai Bullet ki aawaaz mast hai! Ek chakkar chowk ka aur lagao.' },
      { name: 'Subhash Masterji', category: 'VILLAGER', pos: new THREE.Vector3(8, 0.12, -22), wanderRadius: 6, dialogue: 'Namaste beta! Padho-likho aur gaon ka naam roshan karo.' },

      // 2. Hodal Misthan Bhandar & Sweet Shop
      { name: 'Mukesh Halwai', category: 'SHOPKEEPER', pos: new THREE.Vector3(48, 0.12, -45), wanderRadius: 2, dialogue: 'Aao bhai ji! Hodal Misthan Bhandar ka tazza deshi ghee ka ghevar aur rabdi try karo!' },
      { name: 'Rajender Customer', category: 'PEDESTRIAN', pos: new THREE.Vector3(45, 0.12, -42), wanderRadius: 4, dialogue: 'Bhai yahan ke rasgulle aur samose poore Palwal zille me mashhoor hain.' },

      // 3. Jaat Dhaba & Highway Food Joint
      { name: 'Dhaba Kaka', category: 'SHOPKEEPER', pos: new THREE.Vector3(-48, 0.12, -55), wanderRadius: 3, dialogue: 'Garam garam tandoori roti aur safed makkhan tayyar hai bhai! Baitho aaram se.' },
      { name: 'Truck Driver Sukhi', category: 'DHABA_CUSTOMER', pos: new THREE.Vector3(-44, 0.12, -58), wanderRadius: 5, dialogue: 'Delhi se Agra ja raha tha bhai, bina Jaat Dhaba ki kadak chai piye aage nahi badhta!' },
      { name: 'Virender Fauji', category: 'DHABA_CUSTOMER', pos: new THREE.Vector3(-46, 0.12, -52), wanderRadius: 4, dialogue: 'Chhutti pe ghar aaya hoon bhai, apna Hodal to swarg jaisa lagta hai.' },

      // 4. Govt Senior Secondary School (Mission 4 District)
      { name: 'Ramphal Guard', category: 'SECURITY_GUARD', pos: new THREE.Vector3(82, 0.12, -114), wanderRadius: 4, dialogue: 'School gate pe shanti banaye rakhein bhai! Andar padhai chal rahi hai.' },
      { name: 'Amit Student', category: 'PEDESTRIAN', pos: new THREE.Vector3(75, 0.12, -112), wanderRadius: 7, dialogue: 'Bhaiya school ground me cricket match hai aaj shaam ko.' },

      // 5. Sarson & Gehun Farmlands (Agricultural Belt)
      { name: 'Chaudhary Dharamvir', category: 'FARMER', pos: new THREE.Vector3(-95, 0.12, 85), wanderRadius: 14, dialogue: 'Kisan bhai ki jai! Sarson ke peele phool dekh ke dil khush ho jaata hai.' },
      { name: 'Hoshiyar Singh', category: 'FARMER', pos: new THREE.Vector3(65, 0.12, 135), wanderRadius: 12, dialogue: 'Tubewell chalu kar diya hai bhai, gehun ko paani lag raha hai.' },
      { name: 'Pappu Kisan', category: 'FARMER', pos: new THREE.Vector3(-140, 0.12, -90), wanderRadius: 15, dialogue: 'Murrah bhains ka dudh peeyo bhai, taakat aayegi!' },

      // 6. NH-19 Highway Service Road
      { name: 'Manoj Mistri', category: 'ROADSIDE_WORKER', pos: new THREE.Vector3(-18.5, 0.12, 45), wanderRadius: 5, dialogue: 'Puncture lagwana ho ya hawa bharni ho to batao bhai, dukan khuli hai.' },
      { name: 'Highway Maintenance Om', category: 'ROADSIDE_WORKER', pos: new THREE.Vector3(18.5, 0.12, -85), wanderRadius: 6, dialogue: 'Highway speed pe nazar rakho bhai, road safety zaroori hai.' },

      // 7. Bakasua Patti & Ravia Patti Village Centers (MDR-131 Corridor)
      { name: 'Tau Daryao', category: 'VILLAGER', pos: new THREE.Vector3(-555, 0.12, 115), wanderRadius: 12, dialogue: 'Bakasua Patti me aapka swagat hai bhai! Hookah gur-gurao aur sukoon lo.' },
      { name: 'Dharampal Pradhan', category: 'VILLAGER', pos: new THREE.Vector3(-825, 0.12, 245), wanderRadius: 10, dialogue: 'Ravia Patti gaon me bhai-chara hi hamari sabse badi taakat hai.' },

      // 8. MDR-132 Sondhad Road Village Entrance
      { name: 'Sondhad Niwasi Satish', category: 'VILLAGER', pos: new THREE.Vector3(-485, 0.12, -485), wanderRadius: 10, dialogue: 'Sondhad road aage Nuh aur Rajasthan border tak jaati hai bhai.' }
    ];

    fixedSpawns.forEach((cfg) => {
      const npc = new NPCBehavior(this.scene, {
        name: cfg.name,
        category: cfg.category,
        position: cfg.pos,
        wanderRadius: cfg.wanderRadius,
        dialogue: cfg.dialogue
      });
      this.npcs.push(npc);
    });
  }

  update(delta, playerPos, activeVehicle = null, isGunfireNearby = false) {
    if (!playerPos) return;

    for (const npc of this.npcs) {
      const dist = npc.position.distanceTo(playerPos);

      // Distance-based LOD optimization:
      // Beyond 140m: skip updates completely to preserve CPU/GPU
      if (dist > 140.0) {
        if (npc.mesh.visible) npc.mesh.visible = false;
        continue;
      }

      if (!npc.mesh.visible) npc.mesh.visible = true;
      npc.update(delta, playerPos, activeVehicle, isGunfireNearby);
    }
  }

  /**
   * Find closest NPC within talking distance (default 3.5m)
   */
  getClosestInteractable(playerPos, maxDist = 3.5) {
    if (!playerPos) return null;

    let closest = null;
    let closestDist = maxDist;

    for (const npc of this.npcs) {
      if (npc.isDead || npc.state === 'PANIC' || npc.state === 'FLEE_VEHICLE') continue;
      const dist = npc.position.distanceTo(playerPos);
      if (dist < closestDist) {
        closestDist = dist;
        closest = npc;
      }
    }

    return closest;
  }

  getNPCs() {
    return this.npcs;
  }
}
