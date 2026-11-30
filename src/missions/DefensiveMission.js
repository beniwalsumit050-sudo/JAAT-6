import * as THREE from 'three';
import { Mission } from './Mission.js';
import { Guard } from '../entities/Guard.js';

/**
 * DefensiveMission: "THE LAST LINE"
 * 
 * Fictional tactical rooftop defense encounter:
 * - Defend the Hodal Communications & Civil Defense Array against 3 aggressive hostile waves
 * - Elevated fortified rooftop with sandbags, ammo crates, and defensive perimeter
 * - Staged waves with advancing attackers targeting the communications console
 * - ₹22,000 Cash + 900 XP prize upon successful defense
 */
export class DefensiveMission extends Mission {
  constructor(scene, world = null) {
    super({
      id: 'the_last_line',
      title: 'THE LAST LINE',
      subtitle: 'DEFENSE OF HODAL COMMUNICATIONS',
      description: 'Hostile syndicates are attempting to disable the Hodal Central Communications Array! Hold the fortified rooftop post, eliminate all attacking waves, and ensure the communications array stays operational!',
      rewardCash: 22000,
      rewardXp: 900,
      objectives: [
        { id: 'reach_defense_post', text: 'Reach the Fortified Communications Rooftop', isCompleted: false },
        { id: 'defend_wave_1', text: 'Defend Array: Wave 1/3 (Scout Incursion)', isCompleted: false },
        { id: 'defend_wave_2', text: 'Defend Array: Wave 2/3 (Assault Squad)', isCompleted: false },
        { id: 'defend_wave_3', text: 'Defend Array: Wave 3/3 (Heavy Mercenary Strike)', isCompleted: false }
      ]
    });

    this.scene = scene;
    this.world = world;

    // Defense post coordinates
    this.baseX = -65;
    this.baseZ = -150;
    this.rooftopY = 7.5;
    this.startLocation = new THREE.Vector3(this.baseX, 0.2, this.baseZ + 12);
    this.startPos = this.startLocation;
    this.contactName = 'Commander (Defense Chief)';
    this.locationName = 'Fortified Rooftop Command Post';
    this.consolePos = new THREE.Vector3(this.baseX, this.rooftopY + 0.6, this.baseZ);

    // Objective Integrity (Health)
    this.arrayHealth = 1000;
    this.maxArrayHealth = 1000;

    this.currentWave = 1;
    this.totalWaves = 3;
    this.enemies = [];
    this.waveSpawnTimer = 0;
    this.isWaveSpawning = false;

    this.initDefensiveStructure();
  }

  /**
   * Fortified communications building & rooftop barricades
   */
  initDefensiveStructure() {
    this.structureGroup = new THREE.Group();

    // 2-Storey Concrete Command Facility
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.8 });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.8, roughness: 0.3 });
    const consoleMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.5 });
    const sandbagMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.95 });

    const building = new THREE.Mesh(new THREE.BoxGeometry(22, this.rooftopY, 22), wallMat);
    building.position.set(this.baseX, this.rooftopY / 2, this.baseZ);
    building.castShadow = true;
    building.receiveShadow = true;
    this.structureGroup.add(building);

    // Rooftop Parapet Wall (Fall protection)
    [-11, 11].forEach(px => {
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.2, 22), wallMat);
      pWall.position.set(this.baseX + px, this.rooftopY + 0.6, this.baseZ);
      this.structureGroup.add(pWall);
    });
    [-11, 11].forEach(pz => {
      const pWall = new THREE.Mesh(new THREE.BoxGeometry(22, 1.2, 0.8), wallMat);
      pWall.position.set(this.baseX, this.rooftopY + 0.6, this.baseZ + pz);
      this.structureGroup.add(pWall);
    });

    // Exterior Steel Staircase Access Tower
    const stairs = new THREE.Mesh(new THREE.BoxGeometry(4.0, this.rooftopY, 4.0), metalMat);
    stairs.position.set(this.baseX + 12, this.rooftopY / 2, this.baseZ + 8);
    this.structureGroup.add(stairs);

    // Communications Array Radio Mast
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.45, 12.0, 8), metalMat);
    mast.position.set(this.baseX, this.rooftopY + 6.0, this.baseZ);
    mast.castShadow = true;
    this.structureGroup.add(mast);

    // Flashing Red Aviation Beacon
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.3, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    beacon.position.set(this.baseX, this.rooftopY + 12.2, this.baseZ);
    this.structureGroup.add(beacon);

    // Communications Transceiver Console (The Protected Objective)
    this.consoleMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 1.6), consoleMat);
    this.consoleMesh.position.copy(this.consolePos);
    this.consoleMesh.castShadow = true;
    this.structureGroup.add(this.consoleMesh);

    // Sandbag Bunkers around Console
    const sandbagPositions = [
      { x: -3.5, z: 2.5, rot: 0 },
      { x: 3.5, z: 2.5, rot: 0 },
      { x: -5.5, z: -1.0, rot: Math.PI / 2 },
      { x: 5.5, z: -1.0, rot: Math.PI / 2 }
    ];

    sandbagPositions.forEach(sb => {
      const bag = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.85, 0.9), sandbagMat);
      bag.position.set(this.baseX + sb.x, this.rooftopY + 0.425, this.baseZ + sb.z);
      bag.rotation.y = sb.rot;
      bag.castShadow = true;
      this.structureGroup.add(bag);
    });

    // Glowing Defense Perimeter Boundary Ring (Radius: 18m)
    const ringGeo = new THREE.RingGeometry(17.8, 18.2, 48);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65
    });
    this.boundaryRing = new THREE.Mesh(ringGeo, ringMat);
    this.boundaryRing.rotation.x = -Math.PI / 2;
    this.boundaryRing.position.set(this.baseX, 0.12, this.baseZ);
    this.structureGroup.add(this.boundaryRing);

    // Perimeter warning posts
    const postMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 2.0, 8), postMat);
      post.position.set(this.baseX + Math.cos(a) * 18, 1.0, this.baseZ + Math.sin(a) * 18);
      this.structureGroup.add(post);
    }

    this.scene.add(this.structureGroup);
  }

  canInteractStart(playerPos) {
    if (this.status !== 'IDLE') return false;
    return playerPos.distanceTo(this.startLocation) < 5.0;
  }

  onStart() {
    this.arrayHealth = this.maxArrayHealth;
    this.currentWave = 1;
    this.spawnWave(1);
    window.__JAAT6?.audioManager?.startLastLineMusic?.();
  }

  onReset() {
    this.clearEnemies();
    this.currentWave = 1;
    this.arrayHealth = this.maxArrayHealth;
    window.__JAAT6?.audioManager?.stopLastLineMusic?.();
  }

  fail(reason = 'Mission Failed') {
    window.__JAAT6?.audioManager?.stopLastLineMusic?.();
    super.fail(reason);
  }

  complete() {
    window.__JAAT6?.audioManager?.stopLastLineMusic?.();
    super.complete();
  }
    this.spawnWave(1);
  }

  spawnWave(waveNum) {
    this.currentWave = waveNum;
    this.clearEnemies();

    const waveEnemyCounts = [4, 6, 8];
    const count = waveEnemyCounts[waveNum - 1] || 4;

    const spawnOffsets = [
      { x: -28, z: 22 },
      { x: 26, z: 24 },
      { x: -25, z: -25 },
      { x: 25, z: -22 },
      { x: 0, z: 32 },
      { x: 0, z: -32 },
      { x: 32, z: 0 },
      { x: -32, z: 0 }
    ];

    for (let i = 0; i < count; i++) {
      const off = spawnOffsets[i % spawnOffsets.length];
      const spawnPos = new THREE.Vector3(
        this.baseX + off.x,
        0.2,
        this.baseZ + off.z
      );

      const isBossWave = waveNum === 3 && i === 0;
      const guard = new Guard(
        this.scene,
        spawnPos,
        isBossWave ? 'MERCENARY LEADER' : `Assault Raider ${i + 1}`,
        [spawnPos.clone(), this.consolePos.clone()],
        isBossWave ? 'rifle' : (waveNum === 1 ? 'pistol' : 'rifle')
      );

      if (isBossWave) {
        guard.health = 300;
        guard.maxHealth = 300;
      }

      this.enemies.push(guard);
    }
  }

  clearEnemies() {
    this.enemies.forEach(g => {
      if (g.mesh && g.mesh.parent) {
        this.scene.remove(g.mesh);
      }
    });
    this.enemies = [];
  }

  update(delta, player, audioManager = null, hud = null) {
    if (this.status !== 'ACTIVE') return;

    // 1. Check Console Objective Integrity
    if (this.arrayHealth <= 0) {
      hud?.showNotification('❌ DEFENSIVE OBJECTIVE DESTROYED! MISSION FAILED', 'warning');
      this.fail('Communications Array Destroyed');
      this.clearEnemies();
      return;
    }

    // 2. Update Wave Enemies
    let aliveEnemies = 0;
    let perimeterBreached = false;
    this.enemies.forEach(guard => {
      if (!guard.isDead && !guard.isDefeated && guard.health > 0) {
        aliveEnemies++;

        // Enemies advance towards the console or engage player
        const distToCenter = Math.hypot(guard.position.x - this.baseX, guard.position.z - this.baseZ);
        if (distToCenter < 18.0) {
          perimeterBreached = true;
          // Inflict boundary defense breach damage
          this.arrayHealth = Math.max(0, this.arrayHealth - delta * 15.0);
        }

        guard.update(delta, player, audioManager);
      }
    });

    // Animate glowing boundary ring
    if (this.boundaryRing && this.boundaryRing.material) {
      this.boundaryRing.material.opacity = 0.5 + Math.sin(Date.now() * 0.006) * 0.25;
      this.boundaryRing.material.color.setHex(perimeterBreached ? 0xef4444 : 0x06b6d4);
    }

    // 3. Update Objective HUD Readout
    const objPercent = Math.round((this.arrayHealth / this.maxArrayHealth) * 100);
    const obj = this.getCurrentObjective();
    if (obj) {
      if (perimeterBreached) {
        obj.text = `⚠️ PERIMETER BREACHED! Wave ${this.currentWave}/3 | Hostiles: ${aliveEnemies} | Array Health: ${objPercent}%`;
      } else {
        obj.text = `Hold Fortified Rooftop: Wave ${this.currentWave}/3 | Hostiles: ${aliveEnemies} | Array Health: ${objPercent}%`;
      }
    }

    // 4. Wave Completion Check
    if (aliveEnemies === 0) {
      this.completeObjective(this.currentWave);

      if (this.currentWave < this.totalWaves) {
        audioManager?.playCheckpoint();
        hud?.showNotification(`🛡️ WAVE ${this.currentWave} CLEARED! PREPARE FOR NEXT WAVE...`, 'success');
        this.spawnWave(this.currentWave + 1);
      } else {
        // Complete Mission
        this.clearEnemies();
        hud?.showNotification(`🏆 ALL HOSTILES ELIMINATED! ₹${this.rewardCash} CASH + ${this.rewardXp} XP EARNED!`, 'success');
        audioManager?.playMissionSuccess();
        this.complete();
      }
    }
  }

  onUpdate(delta, player, world, audioManager, inputManager) {
    const hud = window.gameHUD || window.__JAAT6?.hud || null;
    this.update(delta, player, audioManager, hud);
  }

  getMinimapMarkers() {
    const markers = [];
    if (this.status === 'IDLE') {
      markers.push({
        x: this.startLocation.x,
        z: this.startLocation.z,
        type: 'MISSION_START',
        color: '#dc2626' // Red defense combat marker
      });
    } else if (this.status === 'ACTIVE') {
      markers.push({
        x: this.consolePos.x,
        z: this.consolePos.z,
        type: 'OBJECTIVE',
        color: '#38bdf8'
      });
      this.enemies.forEach(guard => {
        if (!guard.isDead && !guard.isDefeated) {
          markers.push({
            x: guard.position.x,
            z: guard.position.z,
            type: 'ENEMY',
            color: '#ef4444'
          });
        }
      });
    }
    return markers;
  }

  onFail(reason) {
    this.clearEnemies();
  }

  onComplete() {
    this.clearEnemies();
  }

  getAllTargets() {
    return this.enemies.filter(e => !e.isDead && !e.isDefeated);
  }
}
