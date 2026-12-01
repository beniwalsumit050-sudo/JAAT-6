import * as THREE from 'three';
import { NPCBehavior } from './NPCBehavior.js';

/**
 * NPCManager manages varied, authentic open-world residents of Hodal, Haryana:
 * - Rural male & female villagers, elders, farmers, mechanics, shopkeepers, dhaba staff,
 *   working women, civilian pedestrians, and paired talking / seated groups.
 * - Distributed across Hodal Chowk, Market, Roads, Residential & Village areas, Dhaba,
 *   School, and Casino surroundings (excluding the Luxury Pool Resort & Casino interior).
 * - Uses 145m distance culling & building obstacle avoidance for 60 FPS laptop efficiency.
 */
export class NPCManager {
  constructor(scene) {
    this.scene = scene;
    this.npcs = [];

    const isMobile = typeof window !== 'undefined' && (
      /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
      (window.innerWidth <= 844 && window.innerHeight <= 420)
    );
    this.isMobile = isMobile;
    this.maxAmbientNPCs = isMobile ? 16 : 34;

    this.initWorldAnchoredNPCs();
  }

  initWorldAnchoredNPCs() {
    const fixedSpawns = [
      // 1. Hodal Chowk & Roundabout Pedestrians (Male & Female + Paired Talking)
      { name: 'Baljit Singh', category: 'VILLAGER_MALE', pos: new THREE.Vector3(-14, 0.12, -18), wanderRadius: 9, dialogue: 'Ram Ram bhai! Hodal Chowk pe shaam ko bheed badh jaati hai.' },
      { name: 'Kishan Kumar', category: 'CIVILIAN_MALE', pos: new THREE.Vector3(16, 0.12, 18), wanderRadius: 8, dialogue: 'Bhai Bullet ki aawaaz mast hai! Ek chakkar chowk ka aur lagao.' },
      { name: 'Priya Sharma', category: 'PEDESTRIAN_FEMALE', pos: new THREE.Vector3(-10, 0.12, 18), wanderRadius: 8, dialogue: 'Market se ghar ja rahi hoon, aaj chowk pe kaafi chahal-pahal hai!' },
      { name: 'Subhash Masterji', category: 'VILLAGER_ELDER', pos: new THREE.Vector3(8, 0.12, -22), wanderRadius: 5, dialogue: 'Namaste beta! Padho-likho aur gaon ka naam roshan karo.' },
      { name: 'Kamla Devi', category: 'VILLAGER_FEMALE', pos: new THREE.Vector3(11.5, 0.12, -22), wanderRadius: 0, dialogue: 'Subhash ji kehte hain shehar ki sadkein ab pehle se behtar ho gayi hain.', pairWithPrev: true },

      // 2. Market & Hodal Misthan Bhandar Shops
      { name: 'Mukesh Halwai', category: 'SHOPKEEPER', pos: new THREE.Vector3(48, 0.12, -45), wanderRadius: 1.5, dialogue: 'Aao bhai ji! Hodal Misthan Bhandar ka tazza deshi ghee ka ghevar aur rabdi try karo!' },
      { name: 'Meenakshi Kirana', category: 'SHOPKEEPER', seed: 'female_shop', appearanceOverrides: {}, pos: new THREE.Vector3(42, 0.12, -32), wanderRadius: 2.0, dialogue: 'Namaste ji! Sabzi aur kirana ka saara saman taaza milega.', forcedCategory: 'VILLAGER_FEMALE' },
      { name: 'Rajender Customer', category: 'CIVILIAN_MALE', pos: new THREE.Vector3(45, 0.12, -42), wanderRadius: 5, dialogue: 'Bhai yahan ke rasgulle aur samose poore Palwal zille me mashhoor hain.' },
      { name: 'Kavita Verma', category: 'WORKING_WOMAN', pos: new THREE.Vector3(41, 0.12, -39), wanderRadius: 6, dialogue: 'Office se nikal kar bazaar se mithai lene aayi thi!' },

      // 3. Jaat Dhaba & Highway Food Joint (with Seated & Working Characters)
      { name: 'Dhaba Kaka', category: 'DHABA_WORKER', pos: new THREE.Vector3(-48, 0.12, -55), wanderRadius: 3, dialogue: 'Garam garam tandoori roti aur safed makkhan tayyar hai bhai! Baitho aaram se.' },
      { name: 'Truck Driver Sukhi', category: 'DHABA_CUSTOMER', pos: new THREE.Vector3(-44, 0.12, -58), wanderRadius: 0, initialState: 'SITTING', isSeated: true, heading: Math.PI, dialogue: 'Delhi se Agra ja raha tha bhai, bina Jaat Dhaba ki kadak chai piye aage nahi badhta!' },
      { name: 'Virender Fauji', category: 'DHABA_CUSTOMER', pos: new THREE.Vector3(-46, 0.12, -52), wanderRadius: 4, dialogue: 'Chhutti pe ghar aaya hoon bhai, apna Hodal to swarg jaisa lagta hai.' },

      // 4. Govt Senior Secondary School Surroundings (Mission 4 District)
      { name: 'Ramphal Guard', category: 'SECURITY_GUARD', pos: new THREE.Vector3(79, 0.12, -116), wanderRadius: 4, dialogue: 'School gate pe shanti banaye rakhein bhai! Andar khatarnaak gunde ghoom rahe hain.' },
      { name: 'Amit Student', category: 'CIVILIAN_MALE', pos: new THREE.Vector3(74, 0.12, -110), wanderRadius: 6, dialogue: 'Bhaiya school ke andar gang ne kabza kar liya hai, Sagar bhaiya help maang rahe hain.' },
      { name: 'Sunita Madam', category: 'WORKING_WOMAN', pos: new THREE.Vector3(72, 0.12, -104), wanderRadius: 5, dialogue: 'Sabhi bacche surakshit bahar hain, police aur aapka intezaar ho raha hai.' },

      // 5. Residential Blocks & Roads
      { name: 'Rohit Resident', category: 'CIVILIAN_MALE', pos: new THREE.Vector3(-34, 0.12, 28), wanderRadius: 8, dialogue: 'Subah-shaam log yahan tahalne nikalte hain bhai.' },
      { name: 'Suman Chaudhary', category: 'VILLAGER_FEMALE', pos: new THREE.Vector3(-30, 0.12, 32), wanderRadius: 7, dialogue: 'Ram Ram beta, apna khyal rakhna!' },
      { name: 'Harish Pedestrian', category: 'PEDESTRIAN', pos: new THREE.Vector3(28, 0.12, 34), wanderRadius: 10, dialogue: 'NH-19 par nayi cars dekh kar maza aa jaata hai!' },

      // 6. Sarson & Gehun Farmlands (Agricultural Belt)
      { name: 'Chaudhary Dharamvir', category: 'FARMER', pos: new THREE.Vector3(-95, 0.12, 85), wanderRadius: 12, dialogue: 'Kisan bhai ki jai! Sarson ke peele phool dekh ke dil khush ho jaata hai.' },
      { name: 'Hoshiyar Singh', category: 'FARMER', pos: new THREE.Vector3(65, 0.12, 135), wanderRadius: 11, dialogue: 'Tubewell chalu kar diya hai bhai, gehun ko paani lag raha hai.' },
      { name: 'Pappu Kisan', category: 'FARMER', pos: new THREE.Vector3(-140, 0.12, -90), wanderRadius: 12, dialogue: 'Murrah bhains ka dudh peeyo bhai, taakat aayegi!' },

      // 7. NH-19 Highway & Tractor Spares Mechanics
      { name: 'Manoj Mistri', category: 'MECHANIC', pos: new THREE.Vector3(-22, 0.12, 22), wanderRadius: 4, dialogue: 'Gaadi ya Bullet me koi fault ho ya puncture lagwana ho to batao bhai, workshop khuli hai.' },
      { name: 'Raju Helper', category: 'MECHANIC', pos: new THREE.Vector3(-48, 0.12, -18), wanderRadius: 4, dialogue: 'Palwal Tractor Spares me har gaadi aur tractor ka part mil jaata hai!' },
      { name: 'Highway Maintenance Om', category: 'ROADSIDE_WORKER', pos: new THREE.Vector3(18.5, 0.12, -85), wanderRadius: 6, dialogue: 'Highway speed pe nazar rakho bhai, road safety zaroori hai.' },

      // 8. CASA TOPKA Casino Surroundings
      { name: 'Arjun Visitor', category: 'CIVILIAN_MALE', pos: new THREE.Vector3(-135, 0.12, 152), wanderRadius: 6, dialogue: 'CASA TOPKA Casino aaj raat poora chamak raha hai bhai!' },
      { name: 'Neha Guest', category: 'PEDESTRIAN_FEMALE', pos: new THREE.Vector3(-152, 0.12, 152), wanderRadius: 5, dialogue: 'Roulette aur Blackjack table andar full chal rahi hain!' },

      // 9. Bakasua Patti, Ravia Patti, Sondhad & Khirbi Village Areas
      { name: 'Tau Daryao', category: 'VILLAGER_ELDER', pos: new THREE.Vector3(-555, 0.12, 115), wanderRadius: 0, initialState: 'SITTING', isSeated: true, dialogue: 'Bakasua Patti me aapka swagat hai bhai! Chopal pe baitho aur sukoon lo.' },
      { name: 'Shanti Devi', category: 'VILLAGER_FEMALE', pos: new THREE.Vector3(-548, 0.12, 118), wanderRadius: 8, dialogue: 'Gaon ke chopal par sab log mil-jul kar rehte hain.' },
      { name: 'Dharampal Pradhan', category: 'VILLAGER_MALE', pos: new THREE.Vector3(-825, 0.12, 245), wanderRadius: 10, dialogue: 'Ravia Patti gaon me bhai-chara hi hamari sabse badi taakat hai.' },
      { name: 'Sondhad Niwasi Satish', category: 'VILLAGER_MALE', pos: new THREE.Vector3(-485, 0.12, -485), wanderRadius: 10, dialogue: 'Sondhad road aage Nuh aur Rajasthan border tak jaati hai bhai.' },
      { name: 'Khirbi Kisan Mahender', category: 'FARMER', pos: new THREE.Vector3(620, 0.12, -70), wanderRadius: 10, dialogue: 'Khirbi gaon me gehun ki katai shuru hone wali hai!' }
    ];

    const listToSpawn = this.isMobile ? fixedSpawns.slice(0, this.maxAmbientNPCs) : fixedSpawns;
    listToSpawn.forEach((cfg, idx) => {
      const npc = new NPCBehavior(this.scene, {
        name: cfg.name,
        category: cfg.forcedCategory || cfg.category,
        seed: idx,
        position: cfg.pos,
        heading: cfg.heading,
        wanderRadius: cfg.wanderRadius,
        initialState: cfg.initialState,
        isSeated: cfg.isSeated,
        dialogue: cfg.dialogue,
        appearanceOverrides: cfg.appearanceOverrides
      });
      this.npcs.push(npc);

      if (cfg.pairWithPrev && this.npcs.length >= 2) {
        const prev = this.npcs[this.npcs.length - 2];
        prev.setPartner(npc);
        npc.setPartner(prev);
      }
    });
  }

  update(delta, playerPos, activeVehicle = null, isGunfireNearby = false, buildingsManager = null) {
    if (!playerPos) return;

    for (const npc of this.npcs) {
      const dist = npc.position.distanceTo(playerPos);

      // Distance-based LOD optimization: hide and skip updates beyond 145m
      if (dist > 145.0) {
        if (npc.mesh.visible) npc.mesh.visible = false;
        continue;
      }

      if (!npc.mesh.visible) npc.mesh.visible = true;
      npc.update(delta, playerPos, activeVehicle, isGunfireNearby, buildingsManager, this.npcs);
    }
  }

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
