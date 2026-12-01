import * as THREE from 'three';
import { Mission } from './Mission.js';
import { RickkyBoss } from '../entities/RickkyBoss.js';
import { buildWorldCharacterProfile } from '../entities/characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from '../entities/characters/WorldCharacterBuilder.js';

/**
 * RickkyBossMission: "RICKKY – THE WHITE BEAST"
 * 
 * Major weapon-based boss encounter:
 * - Unlocks through Bhumik after Mission 1 (The Great Escape)
 * - Intense boss arena located in the secluded South-East orchard clearing
 * - Multi-phase battle against Rickky featuring Charge, Leap, Bite, and Chase attacks
 * - ₹10,000 cash and +500 XP reward upon victory
 */
export class RickkyBossMission extends Mission {
  constructor(scene) {
    super({
      id: 'rickky_boss',
      title: 'RICKKY – THE WHITE BEAST',
      subtitle: 'LEGENDARY APEX PREDATOR',
      description: 'A terrifying beast has taken over the old southern orchard. Rickky, the giant white dog, broke free of his iron chains and is fiercely mauling anyone approaching his territory! Infiltrate his arena, equip your firearms, and defeat the beast before he attacks the village.',
      rewardCash: 10000,
      rewardXp: 500,
      objectives: [
        { id: 'reach_arena', text: "Travel to Rickky's Territory (South-East Orchard)", isCompleted: false },
        { id: 'defeat_rickky', text: "Defeat Rickky – The White Beast", isCompleted: false }
      ]
    });

    this.scene = scene;

    // Key Coordinates
    this.startLocation = new THREE.Vector3(45, 0.1, 93); // Krishn near Rickky's orchard arena entrance
    this.startPos = this.startLocation;
    this.contactName = 'Krishn (Orchard Keeper)';
    this.locationName = 'Orchard Arena (South-East Hodal)';
    this.arenaCenter = new THREE.Vector3(45, 0.1, 125); // South-East orchard arena
    this.arenaRadius = 26.0;

    // 3D Environment Groups
    this.arenaGroup = new THREE.Group();
    this.startMarkerGroup = new THREE.Group();

    this.initStartMarker();
    this.initArenaEnvironment();

    // Boss entity instance
    this.boss = new RickkyBoss(this.scene, this.arenaCenter);
    this.boss.onDefeated = () => this.handleBossDefeated();

    this.scene.add(this.arenaGroup);
  }

  initStartMarker() {
    // Mission 2 Start Beacon (Crimson glowing beacon over Krishn when unlocked)
    const beamGeo = new THREE.CylinderGeometry(0.35, 0.35, 12, 16);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide
    });
    this.beaconMesh = new THREE.Mesh(beamGeo, beamMat);
    this.beaconMesh.position.set(0, 6, 0);
    this.startMarkerGroup.add(this.beaconMesh);

    // Glowing Red Crest
    const crestGeo = new THREE.OctahedronGeometry(0.65, 0);
    const crestMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.8,
      metalness: 0.8,
      roughness: 0.2
    });
    this.crestMesh = new THREE.Mesh(crestGeo, crestMat);
    this.crestMesh.position.set(0, 2.4, 0);
    this.startMarkerGroup.add(this.crestMesh);

    // Contact NPC: Krishn (Village Defender)
    const npcGroup = new THREE.Group();
    npcGroup.position.set(1.4, 0, 0.8);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xba7b3b, roughness: 0.6 });
    const jacketMat = new THREE.MeshStandardMaterial({ color: 0x854d0e, roughness: 0.7 }); // Khaki/brown jacket
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 }); // Dark cargo trousers
    const turbanMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.75 }); // Saffron pagri

    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.32), jacketMat);
    body.position.set(0, 0.95, 0);
    npcGroup.add(body);

    // Head & Turban
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.26), skinMat);
    head.position.set(0, 1.45, 0);
    npcGroup.add(head);

    const turban = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.16, 10), turbanMat);
    turban.position.set(0, 1.62, 0);
    npcGroup.add(turban);

    // Legs
    [-0.14, 0.14].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), pantsMat);
      leg.position.set(lx, 0.32, 0);
      npcGroup.add(leg);
    });

    // Arms
    [-0.32, 0.32].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.12), jacketMat);
      arm.position.set(ax, 0.95, 0);
      npcGroup.add(arm);
    });

    // 3D Name Badge Sprite
    const badgeCanvas = document.createElement('canvas');
    badgeCanvas.width = 384;
    badgeCanvas.height = 96;
    const bCtx = badgeCanvas.getContext('2d');
    bCtx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    bCtx.roundRect(12, 12, 360, 72, 16);
    bCtx.fill();
    bCtx.strokeStyle = '#ef4444';
    bCtx.lineWidth = 4;
    bCtx.stroke();
    bCtx.fillStyle = '#ffffff';
    bCtx.font = 'bold 26px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.fillText('KRISHN', 192, 44);
    bCtx.fillStyle = '#ef4444';
    bCtx.font = 'bold 16px sans-serif';
    bCtx.fillText('VILLAGE DEFENDER', 192, 68);

    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    const badgeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex, transparent: true }));
    badgeSprite.scale.set(3.4, 0.85, 1);
    badgeSprite.position.set(0, 2.1, 0);
    npcGroup.add(badgeSprite);

    this.startMarkerGroup.add(npcGroup);

    this.startMarkerGroup.position.copy(this.startLocation);
    this.scene.add(this.startMarkerGroup);
  }

  initArenaEnvironment() {
    this.arenaGroup.position.copy(this.arenaCenter);

    // 1. Weathered Arena Earthen Pit Ground
    const groundGeo = new THREE.CircleGeometry(this.arenaRadius + 1.5, 32);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x574328,
      roughness: 0.95,
      metalness: 0.05
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = 0.04;
    groundMesh.receiveShadow = true;
    this.arenaGroup.add(groundMesh);

    // Arena Perimeter Warning Ring
    const ringGeo = new THREE.RingGeometry(this.arenaRadius - 0.4, this.arenaRadius + 0.2, 48);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.position.y = 0.05;
    this.arenaGroup.add(ringMesh);

    // 2. Heavy Rustic Timber Fencing & Barricades around boundary
    const fencePosts = 24;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const ropeMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9 });

    for (let i = 0; i < fencePosts; i++) {
      // Leave an entrance gap on North side (towards Chowk)
      if (i === 18 || i === 19) continue;

      const angle = (i * Math.PI * 2) / fencePosts;
      const px = Math.cos(angle) * this.arenaRadius;
      const pz = Math.sin(angle) * this.arenaRadius;

      // Heavy timber post
      const postGeo = new THREE.CylinderGeometry(0.22, 0.26, 2.6, 8);
      const post = new THREE.Mesh(postGeo, woodMat);
      post.position.set(px, 1.3, pz);
      post.castShadow = true;
      this.arenaGroup.add(post);

      // Horizontal rails
      const nextAngle = ((i + 1) * Math.PI * 2) / fencePosts;
      const nx = Math.cos(nextAngle) * this.arenaRadius;
      const nz = Math.sin(nextAngle) * this.arenaRadius;

      const railLen = Math.hypot(nx - px, nz - pz);
      const railGeo = new THREE.CylinderGeometry(0.08, 0.08, railLen, 6);
      railGeo.rotateZ(Math.PI / 2);

      [0.8, 1.6].forEach((ry) => {
        const rail = new THREE.Mesh(railGeo, ropeMat);
        rail.position.set((px + nx) / 2, ry, (pz + nz) / 2);
        rail.rotation.y = -Math.atan2(nz - pz, nx - px);
        this.arenaGroup.add(rail);
      });
    }

    // 3. Rustic Arena Entrance Archway
    const archMat = new THREE.MeshStandardMaterial({ color: 0x3f2e1a, roughness: 0.95 });
    const archLeft = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 0.6), archMat);
    archLeft.position.set(-3.2, 2.1, -this.arenaRadius);
    this.arenaGroup.add(archLeft);

    const archRight = new THREE.Mesh(new THREE.BoxGeometry(0.6, 4.2, 0.6), archMat);
    archRight.position.set(3.2, 2.1, -this.arenaRadius);
    this.arenaGroup.add(archRight);

    const archTop = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.8, 0.6), archMat);
    archTop.position.set(0, 4.1, -this.arenaRadius);
    this.arenaGroup.add(archTop);

    // Warning Sign Board on Arch
    const signGeo = new THREE.BoxGeometry(5.4, 1.1, 0.15);
    const signMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.6 });
    const signBoard = new THREE.Mesh(signGeo, signMat);
    signBoard.position.set(0, 3.2, -this.arenaRadius + 0.35);
    this.arenaGroup.add(signBoard);

    // 4. Tactical Cover Objects inside Arena (Hay bales, crates, rock clusters, old trees)
    this.initCoverObjects();
  }

  initCoverObjects() {
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.95 });
    const crateMat = new THREE.MeshStandardMaterial({ color: 0x5c3d19, roughness: 0.85 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 });

    // Stacked golden hay bales for tactical kiting
    const hayClusters = [
      { x: -12, z: -8, r: 0.2 },
      { x: 14, z: -10, r: -0.3 },
      { x: -10, z: 12, r: 0.5 },
      { x: 12, z: 10, r: -0.4 }
    ];

    hayClusters.forEach((hc) => {
      // Bottom 2 bales
      [-0.8, 0.8].forEach((bx) => {
        const bale = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), hayMat);
        bale.position.set(hc.x + bx, 0.55, hc.z);
        bale.rotation.y = hc.r;
        bale.castShadow = true;
        this.arenaGroup.add(bale);
      });
      // Top bale
      const topBale = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.1, 1.2), hayMat);
      topBale.position.set(hc.x, 1.65, hc.z);
      topBale.rotation.y = hc.r;
      topBale.castShadow = true;
      this.arenaGroup.add(topBale);
    });

    // Sturdy wooden crates
    const crates = [
      { x: -6, z: -15, s: 1.2 },
      { x: 8, z: -16, s: 1.4 },
      { x: 16, z: 2, s: 1.3 },
      { x: -15, z: 3, s: 1.3 }
    ];

    crates.forEach((c) => {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(c.s, c.s, c.s), crateMat);
      crate.position.set(c.x, c.s / 2, c.z);
      crate.rotation.y = Math.random() * Math.PI;
      crate.castShadow = true;
      this.arenaGroup.add(crate);
    });

    // Ancient Neem / Banyan Trees inside arena corners
    const treePositions = [
      { x: -16, z: -16 },
      { x: 17, z: -15 },
      { x: -16, z: 15 },
      { x: 16, z: 16 }
    ];

    treePositions.forEach((tp) => {
      // Trunk
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 5.5, 8), trunkMat);
      trunk.position.set(tp.x, 2.75, tp.z);
      trunk.castShadow = true;
      this.arenaGroup.add(trunk);

      // Canopy layers
      const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), foliageMat);
      canopy.position.set(tp.x, 6.2, tp.z);
      canopy.castShadow = true;
      this.arenaGroup.add(canopy);
    });

    // Central Stone Pillar (Battle monument)
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.4, 3.2, 8), stoneMat);
    pillar.position.set(0, 1.6, 0);
    pillar.castShadow = true;
    this.arenaGroup.add(pillar);
  }

  canInteractStart(playerPos) {
    if (this.status !== 'IDLE') return false;
    const dist = Math.hypot(playerPos.x - this.startLocation.x, playerPos.z - this.startLocation.z);
    return dist <= 4.2;
  }

  onStart() {
    this.boss.reset();
  }

  onReset() {
    this.boss.reset();
  }

  handleBossDefeated() {
    if (this.status !== 'ACTIVE') return;

    this.completeObjective(1);
    this.complete();
  }

  onUpdate(delta, player, world, audioManager, inputManager) {
    // Pulse start beacon and crest
    if (this.beaconMesh && this.crestMesh) {
      this.beaconMesh.rotation.y += delta * 0.8;
      this.crestMesh.rotation.y += delta * 1.4;
      this.crestMesh.position.y = 2.4 + Math.sin(performance.now() * 0.003) * 0.2;
    }

    if (this.status !== 'ACTIVE') {
      return;
    }

    // Objective 1: Travel to Rickky's Territory
    if (this.currentObjectiveIndex === 0) {
      const distToArena = Math.hypot(
        player.position.x - this.arenaCenter.x,
        player.position.z - this.arenaCenter.z
      );

      if (distToArena <= this.arenaRadius + 2.0) {
        this.completeObjective(0);
        audioManager?.playMissionStart();
      }
    }

    // Objective 2: Defeat Rickky
    if (this.currentObjectiveIndex === 1) {
      this.boss.update(delta, player, audioManager);
    }
  }

  getMinimapMarkers() {
    const markers = [];

    if (this.status === 'IDLE') {
      markers.push({
        x: this.startLocation.x,
        z: this.startLocation.z,
        type: 'MISSION_START',
        color: '#ef4444' // Red mission marker for boss fight
      });
    } else if (this.status === 'ACTIVE') {
      if (this.currentObjectiveIndex === 0) {
        // Destination marker at the arena
        markers.push({
          x: this.arenaCenter.x,
          z: this.arenaCenter.z,
          type: 'DESTINATION',
          color: '#ef4444'
        });
      } else {
        // Live boss blip on minimap
        markers.push({
          x: this.boss.position.x,
          z: this.boss.position.z,
          type: 'BOSS',
          isEnraged: this.boss.phase === 3,
          color: this.boss.phase === 3 ? '#dc2626' : '#ef4444'
        });
      }
    }

    return markers;
  }
}
