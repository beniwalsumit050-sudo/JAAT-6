import * as THREE from 'three';
import { Mission } from './Mission.js';
import { GangMember } from '../entities/GangMember.js';

/**
 * SchoolTakeoverMission: "OPERATION SCHOOL TAKEOVER"
 * 
 * Major open-world multi-floor tactical combat assault:
 * - Introduced by Sagar outside the Govt Senior Secondary School gate (83, 0.1, -112)
 * - 4 Accessible storeys with realistic Indian school interiors and physical staircases
 * - 12 Hostile gang combatants across 4 floors
 * - Climax boss encounter with Gang Leader Vikram "The Don" (350 HP) inside the top-floor Principal's Cabin
 * - Secure final objective: Recover the confidential registry from the executive safe
 * - Reward: ₹20,000 Cash + 1,000 XP
 */
export class SchoolTakeoverMission extends Mission {
  constructor(scene, schoolDistrict, world) {
    super({
      id: 'school_takeover',
      title: 'OPERATION SCHOOL TAKEOVER',
      subtitle: 'FOUR-FLOOR COMBAT ASSAULT & INTEL RECOVERY',
      description: 'A heavily armed gang led by Vikram has commandeered the Hodal Government Senior Secondary School, barricading all four floors and terrorizing the district. Infiltrate the campus, clear every floor from ground to the third floor, breach the Principal\'s Cabin, take down Vikram, and recover the confidential school registry!',
      rewardCash: 20000,
      rewardXp: 1000,
      objectives: [
        { id: 'enter_school', text: 'Reach the school entrance & breach the Ground Floor', isCompleted: false },
        { id: 'clear_ground', text: 'Clear the Ground Floor gang members (0/2 Defeated)', isCompleted: false },
        { id: 'clear_first', text: 'Ascend to 1st Floor and eliminate the gang (0/3 Defeated)', isCompleted: false },
        { id: 'clear_second', text: 'Secure the 2nd Floor Library & Classrooms (0/3 Defeated)', isCompleted: false },
        { id: 'clear_third', text: 'Defeat the Elite Enforcers on the 3rd Floor (0/3 Defeated)', isCompleted: false },
        { id: 'defeat_leader', text: 'Breach the Principal\'s Cabin & defeat Gang Leader Vikram', isCompleted: false },
        { id: 'secure_registry', text: 'Recover the Confidential School Registry from the Safe', isCompleted: false }
      ]
    });

    this.scene = scene;
    this.schoolDistrict = schoolDistrict;
    this.world = world;

    // Contact location (Sagar at gate)
    this.startLocation = this.schoolDistrict ? this.schoolDistrict.getSagarLocation() : new THREE.Vector3(83, 0.1, -112);
    this.startPos = this.startLocation;
    this.contactName = 'Sagar (Student Representative)';
    this.locationName = 'Govt Senior Secondary School Gate';
    this.entranceLocation = new THREE.Vector3(85, 0.1, -133);
    this.safeLocation = this.schoolDistrict ? this.schoolDistrict.getSafeLocation() : new THREE.Vector3(95, 10.8, -149);

    this.guards = [];
    this.boss = null;
    this.currentFloorName = 'GROUND FLOOR';
    this.hasBreachedEntrance = false;
    this.hasSecuredRegistry = false;

    // Callbacks
    this.onFloorChanged = null;
    this.onBossHealthChanged = null;

    this.initEnemies();
  }

  initEnemies() {
    this.guards = [];

    // 1. Ground Floor Guards (2 Thugs)
    const g1 = new GangMember(this.scene, {
      name: 'Ground Lookout',
      floorIndex: 0,
      floorY: 0.0,
      pos: new THREE.Vector3(84, 0.0, -137),
      rotationY: 0,
      health: 80,
      jacketColor: 0x18181b
    });
    const g2 = new GangMember(this.scene, {
      name: 'Staff Room Enforcer',
      floorIndex: 0,
      floorY: 0.0,
      pos: new THREE.Vector3(93, 0.0, -141),
      rotationY: -Math.PI / 2,
      health: 85,
      jacketColor: 0x27272a
    });

    // 2. First Floor Guards (3 Thugs - Science Lab & Classrooms)
    const f1 = new GangMember(this.scene, {
      name: '1st Floor Corridor Scout',
      floorIndex: 1,
      floorY: 3.6,
      pos: new THREE.Vector3(83, 3.6, -146),
      rotationY: 0,
      health: 90,
      jacketColor: 0x334155
    });
    const f2 = new GangMember(this.scene, {
      name: 'Classroom 201 Gunner',
      floorIndex: 1,
      floorY: 3.6,
      pos: new THREE.Vector3(93, 3.6, -140),
      rotationY: Math.PI,
      health: 90,
      jacketColor: 0x1e293b
    });
    const f3 = new GangMember(this.scene, {
      name: 'Science Lab Sentry',
      floorIndex: 1,
      floorY: 3.6,
      pos: new THREE.Vector3(94, 3.6, -154),
      rotationY: Math.PI / 2,
      health: 95,
      jacketColor: 0x475569
    });

    // 3. Second Floor Guards (3 Thugs - Library & Reading Room)
    const s1 = new GangMember(this.scene, {
      name: '2nd Floor Patrol',
      floorIndex: 2,
      floorY: 7.2,
      pos: new THREE.Vector3(83, 7.2, -145),
      rotationY: 0,
      health: 100,
      jacketColor: 0x1f2937
    });
    const s2 = new GangMember(this.scene, {
      name: 'Computer Lab Gunner',
      floorIndex: 2,
      floorY: 7.2,
      pos: new THREE.Vector3(76, 7.2, -155),
      rotationY: Math.PI,
      health: 100,
      jacketColor: 0x374151
    });
    const s3 = new GangMember(this.scene, {
      name: 'Library Sentry',
      floorIndex: 2,
      floorY: 7.2,
      pos: new THREE.Vector3(93, 7.2, -153),
      rotationY: -Math.PI / 2,
      health: 105,
      jacketColor: 0x111827
    });

    // 4. Third Floor Elite Enforcers (3 Strong Defenders)
    const t1 = new GangMember(this.scene, {
      name: 'Executive Bodyguard 1',
      floorIndex: 3,
      floorY: 10.8,
      pos: new THREE.Vector3(83, 10.8, -142),
      rotationY: 0,
      health: 120,
      jacketColor: 0x0f172a
    });
    const t2 = new GangMember(this.scene, {
      name: 'Principal Cabin Guard',
      floorIndex: 3,
      floorY: 10.8,
      pos: new THREE.Vector3(87, 10.8, -144),
      rotationY: -Math.PI / 4,
      health: 125,
      jacketColor: 0x09090b
    });
    const t3 = new GangMember(this.scene, {
      name: 'Stairwell Heavy Enforcer',
      floorIndex: 3,
      floorY: 10.8,
      pos: new THREE.Vector3(75, 10.8, -146),
      rotationY: Math.PI / 2,
      health: 130,
      jacketColor: 0x1c1917
    });

    // 5. Gang Leader Boss (Vikram "The Don") inside Principal's Cabin
    const boss = new GangMember(this.scene, {
      name: 'VIKRAM "THE DON"',
      floorIndex: 3,
      floorY: 10.8,
      pos: new THREE.Vector3(91.5, 10.8, -153),
      rotationY: 0,
      health: 350,
      isBoss: true
    });

    boss.onHealthChanged = (hp, maxHp) => {
      this.onBossHealthChanged?.(hp, maxHp, 'VIKRAM "THE DON"');
    };

    boss.onDefeated = () => {
      if (this.currentObjectiveIndex === 5) {
        this.completeObjective(5);
      }
    };

    this.boss = boss;
    this.gangLeader = boss;

    this.guards = [g1, g2, f1, f2, f3, s1, s2, s3, t1, t2, t3, boss];
  }

  canInteractStart(playerPos) {
    if (this.status !== 'IDLE') return false;
    const dist = Math.hypot(playerPos.x - this.startLocation.x, playerPos.z - this.startLocation.z);
    return dist <= 4.5;
  }

  onStart() {
    this.hasBreachedEntrance = false;
    this.hasSecuredRegistry = false;
    this.currentFloorName = 'GROUND FLOOR';

    // Reset and position all gang members
    this.guards.forEach((g) => g.reset());

    // Start School Rescue Mission Soundtrack (RAMBA HO + JAAN SE GUZARTE HAI sequential playlist)
    window.__JAAT6?.audioManager?.startSchoolMusic?.();
  }

  onReset() {
    this.hasBreachedEntrance = false;
    this.hasSecuredRegistry = false;
    this.currentFloorName = 'GROUND FLOOR';
    this.guards.forEach((g) => g.reset());
    window.__JAAT6?.audioManager?.stopSchoolMusic?.();
  }

  fail(reason = 'Mission Failed') {
    window.__JAAT6?.audioManager?.stopSchoolMusic?.();
    super.fail(reason);
  }

  onUpdate(delta, player, world, audioManager, inputManager) {
    if (this.schoolDistrict) {
      this.schoolDistrict.update(delta);
    }

    if (this.status !== 'ACTIVE' || !player) return;

    const pPos = player.position;

    // Detect player's current floor level
    if (pPos.y >= 10.2) {
      this.currentFloorName = '3RD FLOOR (CABIN)';
    } else if (pPos.y >= 6.6) {
      this.currentFloorName = '2ND FLOOR (LIBRARY)';
    } else if (pPos.y >= 3.0) {
      this.currentFloorName = '1ST FLOOR (LABS)';
    } else {
      this.currentFloorName = 'GROUND FLOOR';
    }

    // Update Gang AI
    this.guards.forEach((g) => {
      g.update(delta, player, audioManager);
    });

    // Objective Sequence Processing
    switch (this.currentObjectiveIndex) {
      case 0: {
        // Objective 1: Reach the entrance and breach ground floor
        const distToEntrance = Math.hypot(pPos.x - this.entranceLocation.x, pPos.z - this.entranceLocation.z);
        if (distToEntrance <= 4.2 || (pPos.z < -133 && pPos.x > 70 && pPos.x < 100)) {
          this.hasBreachedEntrance = true;
          this.completeObjective(0);
          audioManager?.playConfirm();
        }
        break;
      }

      case 1: {
        // Objective 2: Clear Ground Floor (g1 & g2)
        const groundGuards = [this.guards[0], this.guards[1]];
        const defeatedCount = groundGuards.filter((g) => g.isDead || g.isStunned).length;
        this.objectives[1].text = `Clear the Ground Floor gang members (${defeatedCount}/2 Defeated)`;

        if (defeatedCount >= 2) {
          this.completeObjective(1);
          audioManager?.playConfirm();
        }
        break;
      }

      case 2: {
        // Objective 3: Secure 1st Floor (f1, f2, f3)
        const firstGuards = [this.guards[2], this.guards[3], this.guards[4]];
        const defeatedCount = firstGuards.filter((g) => g.isDead || g.isStunned).length;
        this.objectives[2].text = `Ascend to 1st Floor and eliminate the gang (${defeatedCount}/3 Defeated)`;

        if (defeatedCount >= 3) {
          this.completeObjective(2);
          audioManager?.playConfirm();
        }
        break;
      }

      case 3: {
        // Objective 4: Secure 2nd Floor (s1, s2, s3)
        const secondGuards = [this.guards[5], this.guards[6], this.guards[7]];
        const defeatedCount = secondGuards.filter((g) => g.isDead || g.isStunned).length;
        this.objectives[3].text = `Secure the 2nd Floor Library & Classrooms (${defeatedCount}/3 Defeated)`;

        if (defeatedCount >= 3) {
          this.completeObjective(3);
          audioManager?.playConfirm();
        }
        break;
      }

      case 4: {
        // Objective 5: Secure 3rd Floor (t1, t2, t3)
        const thirdGuards = [this.guards[8], this.guards[9], this.guards[10]];
        const defeatedCount = thirdGuards.filter((g) => g.isDead || g.isStunned).length;
        this.objectives[4].text = `Defeat the Elite Enforcers on the 3rd Floor (${defeatedCount}/3 Defeated)`;

        if (defeatedCount >= 3) {
          this.completeObjective(4);
          audioManager?.playConfirm();
        }
        break;
      }

      case 5: {
        // Objective 6: Confront & Defeat Gang Leader Vikram in Principal's Cabin
        if (this.boss && (this.boss.isDead || this.boss.isStunned || this.boss.health <= 0)) {
          this.completeObjective(5);
          audioManager?.playConfirm();
        }
        break;
      }

      case 6: {
        // Objective 7: Secure the Registry from the Safe
        // Handled via interactSafe()
        break;
      }
    }
  }

  canInteractSafe(playerPos) {
    if (this.status !== 'ACTIVE' || this.currentObjectiveIndex !== 6 || this.hasSecuredRegistry) return false;
    const dist = Math.hypot(playerPos.x - this.safeLocation.x, playerPos.z - this.safeLocation.z);
    const vert = Math.abs(playerPos.y - this.safeLocation.y);
    return dist <= 2.8 && vert <= 2.0;
  }

  interactSafe(audioManager) {
    if (!this.canInteractSafe(this.safeLocation)) return false;

    this.hasSecuredRegistry = true;
    this.completeObjective(6);

    audioManager?.playConfirm();
    audioManager?.stopSchoolMusic?.();
    this.complete();
    return true;
  }

  getMinimapMarkers() {
    const markers = [];

    if (this.status === 'IDLE') {
      markers.push({
        x: this.startLocation.x,
        z: this.startLocation.z,
        type: 'MISSION_START',
        color: '#f97316' // Orange mission marker for Sagar
      });
    } else if (this.status === 'ACTIVE') {
      if (this.currentObjectiveIndex === 0) {
        // Entrance marker
        markers.push({
          x: this.entranceLocation.x,
          z: this.entranceLocation.z,
          type: 'DESTINATION',
          color: '#eab308'
        });
      } else if (this.currentObjectiveIndex >= 1 && this.currentObjectiveIndex <= 4) {
        // Active floor gang blips
        let activeGuards = [];
        if (this.currentObjectiveIndex === 1) activeGuards = [this.guards[0], this.guards[1]];
        else if (this.currentObjectiveIndex === 2) activeGuards = [this.guards[2], this.guards[3], this.guards[4]];
        else if (this.currentObjectiveIndex === 3) activeGuards = [this.guards[5], this.guards[6], this.guards[7]];
        else if (this.currentObjectiveIndex === 4) activeGuards = [this.guards[8], this.guards[9], this.guards[10]];

        activeGuards.forEach((g) => {
          if (!g.isDead && !g.isStunned) {
            markers.push({
              x: g.position.x,
              z: g.position.z,
              type: 'GUARD',
              isChasing: g.state === 'CHASE',
              color: '#ef4444'
            });
          }
        });
      } else if (this.currentObjectiveIndex === 5) {
        // Boss Vikram marker
        if (this.boss && !this.boss.isDead) {
          markers.push({
            x: this.boss.position.x,
            z: this.boss.position.z,
            type: 'BOSS',
            isEnraged: true,
            color: '#dc2626'
          });
        }
      } else if (this.currentObjectiveIndex === 6) {
        // Safe box objective marker
        markers.push({
          x: this.safeLocation.x,
          z: this.safeLocation.z,
          type: 'DESTINATION',
          color: '#22c55e'
        });
      }
    }

    return markers;
  }
}
