import * as THREE from 'three';
import { Mission } from './Mission.js';
import { Buffalo } from '../entities/Buffalo.js';
import { Guard } from '../entities/Guard.js';
import { buildWorldCharacterProfile } from '../entities/characters/CharacterProfiles.js';
import { buildWorldCharacterRig } from '../entities/characters/WorldCharacterBuilder.js';

/**
 * BuffaloRescueMission: "THE GREAT ESCAPE"
 * Infiltrate the guarded southern wheat farmlands, liberate 3 restrained
 * Haryana Murrah buffaloes by releasing their chains, evade the guards,
 * and escape back to the designated Safe Zone at Hodal Chowk.
 */
export class BuffaloRescueMission extends Mission {
  constructor(scene) {
    super({
      id: 'buffalo_rescue',
      title: 'THE GREAT ESCAPE',
      subtitle: 'HODAL FARMLAND BUFFALO RESCUE',
      description: 'A group of prized Haryana Murrah buffaloes is being held behind iron chains in the southern wheat fields. Infiltrate the guarded enclosure, unchain all 3 buffaloes, evade the lathi-wielding guards, and reach the safe zone.',
      rewardCash: 5000,
      rewardXp: 250,
      objectives: [
        { id: 'reach_field', text: 'Travel to the guarded wheat field (South-West)', isCompleted: false },
        { id: 'release_buffaloes', text: 'Release the restrained buffaloes (0/3)', isCompleted: false },
        { id: 'reach_safe_zone', text: 'Escape the guards and reach the Safe Zone', isCompleted: false }
      ]
    });

    this.scene = scene;

    // Coordinates
    this.startLocation = new THREE.Vector3(-95, 0.1, 65); // Bhumik located near wheat field corral
    this.startPos = this.startLocation;
    this.contactName = 'Bhumik (Village Contact)';
    this.locationName = 'Farmland Corral (South-West Hodal)';
    this.enclosureCenter = new THREE.Vector3(-118, 0.1, 68); // Wheat field corral
    this.safeZoneLocation = new THREE.Vector3(-8, 0.1, 12); // Safe zone near Hodal Chowk

    this.buffaloes = [];
    this.guards = [];
    this.releasedCount = 0;
    this.totalBuffaloes = 3;

    // Visual world entities
    this.corralGroup = new THREE.Group();
    this.startMarkerGroup = new THREE.Group();
    this.safeZoneGroup = new THREE.Group();

    this.initStartMarker();
    this.initCorralEnvironment();
    this.initBuffaloes();
    this.initGuards();
    this.initSafeZone();

    this.safeZoneGroup.visible = false;
  }

  /**
   * 3D Golden Mission Start Beacon at Hodal Chowk
   */
  initStartMarker() {
    // 1. Glowing Cylinder Beacon
    const beaconGeo = new THREE.CylinderGeometry(1.6, 1.6, 4.0, 16, 1, true);
    const beaconMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.28,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.beaconMesh = new THREE.Mesh(beaconGeo, beaconMat);
    this.beaconMesh.position.set(0, 2.0, 0);
    this.startMarkerGroup.add(this.beaconMesh);

    // 2. Pulsing Ground Ring
    const ringGeo = new THREE.RingGeometry(1.4, 1.8, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    this.groundRing = new THREE.Mesh(ringGeo, ringMat);
    this.groundRing.position.set(0, 0.08, 0);
    this.startMarkerGroup.add(this.groundRing);

    // 3. Floating Spinning "M" Emblem
    const emblemGeo = new THREE.OctahedronGeometry(0.55, 0);
    const emblemMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.6,
      metalness: 0.8,
      roughness: 0.2
    });
    this.emblemMesh = new THREE.Mesh(emblemGeo, emblemMat);
    this.emblemMesh.position.set(0, 2.2, 0);
    this.startMarkerGroup.add(this.emblemMesh);

    // 4. Contact NPC: Bhumik standing near the marker
    this.initContactNPC();

    this.startMarkerGroup.position.copy(this.startLocation);
    this.scene.add(this.startMarkerGroup);
  }

  /**
   * Procedural model of Bhumik (Village ally contact)
   */
  initContactNPC() {
    const npcGroup = new THREE.Group();
    npcGroup.position.set(1.4, 0, 0.8);

    const skinMat = new THREE.MeshStandardMaterial({ color: 0xb97a38, roughness: 0.6 });
    const kurtaMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.7 }); // Blue kurta
    const pajamaMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }); // White pajama
    const turbanMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.75 }); // Red pagri

    // Body
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.65, 0.3), kurtaMat);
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
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.65, 0.18), pajamaMat);
      leg.position.set(lx, 0.32, 0);
      npcGroup.add(leg);
    });

    // Arms
    [-0.32, 0.32].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.55, 0.12), kurtaMat);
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
    bCtx.strokeStyle = '#facc15';
    bCtx.lineWidth = 4;
    bCtx.stroke();
    bCtx.fillStyle = '#ffffff';
    bCtx.font = 'bold 26px sans-serif';
    bCtx.textAlign = 'center';
    bCtx.fillText('BHUMIK', 192, 44);
    bCtx.fillStyle = '#facc15';
    bCtx.font = 'bold 16px sans-serif';
    bCtx.fillText('VILLAGE ALLY', 192, 68);

    const badgeTex = new THREE.CanvasTexture(badgeCanvas);
    const badgeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: badgeTex, transparent: true }));
    badgeSprite.scale.set(3.2, 0.8, 1);
    badgeSprite.position.set(0, 2.1, 0);
    npcGroup.add(badgeSprite);

    this.startMarkerGroup.add(npcGroup);
  }

  /**
   * Farmland Wooden Corral Fence, Hay Bales, and Water Trough
   */
  initCorralEnvironment() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x5b3a29, roughness: 0.85 });
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.95 }); // Golden straw
    const troughMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.2, metalness: 0.3 });

    const cx = this.enclosureCenter.x;
    const cz = this.enclosureCenter.z;
    const w = 22;
    const d = 16;

    // Fence Posts along perimeter
    const postHeight = 1.35;
    const postSpacing = 3.2;

    for (let x = -w / 2; x <= w / 2; x += postSpacing) {
      [-d / 2, d / 2].forEach((z) => {
        // Leave opening in front (z = -d/2, -3 < x < 3)
        if (z < 0 && Math.abs(x) < 2.5) return;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, postHeight, 8), woodMat);
        post.position.set(cx + x, postHeight / 2, cz + z);
        post.castShadow = true;
        this.corralGroup.add(post);
      });
    }

    for (let z = -d / 2; z <= d / 2; z += postSpacing) {
      [-w / 2, w / 2].forEach((x) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, postHeight, 8), woodMat);
        post.position.set(cx + x, postHeight / 2, cz + z);
        post.castShadow = true;
        this.corralGroup.add(post);
      });
    }

    // Horizontal Rails
    [0.45, 0.95].forEach((ry) => {
      // North & South rails
      const railNorth = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.06), woodMat);
      railNorth.position.set(cx, ry, cz + d / 2);
      this.corralGroup.add(railNorth);

      // East & West rails
      [-w / 2, w / 2].forEach((rx) => {
        const railSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, d), woodMat);
        railSide.position.set(cx + rx, ry, cz);
        this.corralGroup.add(railSide);
      });
    });

    // Hay Bales
    [
      { x: cx - 7.5, z: cz + 5.5, rot: 0.2 },
      { x: cx - 6.2, z: cz + 5.8, rot: -0.4 },
      { x: cx - 6.8, z: cz + 5.6, y: 0.65, rot: 0.1 },
      { x: cx + 7.2, z: cz + 5.2, rot: 0.3 }
    ].forEach((hb) => {
      const bale = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 0.9), hayMat);
      bale.position.set(hb.x, (hb.y || 0) + 0.35, hb.z);
      bale.rotation.y = hb.rot;
      bale.castShadow = true;
      this.corralGroup.add(bale);
    });

    // Water Trough
    const trough = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.1), troughMat);
    trough.position.set(cx + 6.5, 0.32, cz - 4.5);
    this.corralGroup.add(trough);

    const troughWater = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.9), waterMat);
    troughWater.rotateX(-Math.PI / 2);
    troughWater.position.set(cx + 6.5, 0.58, cz - 4.5);
    this.corralGroup.add(troughWater);

    this.scene.add(this.corralGroup);
  }

  /**
   * 3 Restrained Buffaloes
   */
  initBuffaloes() {
    const cx = this.enclosureCenter.x;
    const cz = this.enclosureCenter.z;

    const configs = [
      { pos: new THREE.Vector3(cx - 4.8, 0.1, cz + 1.2), rot: -Math.PI / 3, name: 'Murrah 1' },
      { pos: new THREE.Vector3(cx + 0.2, 0.1, cz + 3.5), rot: 0, name: 'Murrah 2' },
      { pos: new THREE.Vector3(cx + 4.2, 0.1, cz + 0.8), rot: Math.PI / 4, name: 'Murrah 3' },
    ];

    configs.forEach((cfg) => {
      const buffalo = new Buffalo(this.scene, cfg.pos, cfg.rot, cfg.name);
      this.buffaloes.push(buffalo);
    });
  }

  /**
   * 3 Security Guards patrolling the perimeter
   */
  initGuards() {
    const cx = this.enclosureCenter.x;
    const cz = this.enclosureCenter.z;

    // Guard 1: Northern approach patrol
    const g1Waypoints = [
      { x: cx - 14, z: cz - 11 },
      { x: cx + 14, z: cz - 11 }
    ];
    this.guards.push(new Guard(this.scene, g1Waypoints, 'North Guard'));

    // Guard 2: Eastern flank patrol
    const g2Waypoints = [
      { x: cx + 13, z: cz - 7 },
      { x: cx + 13, z: cz + 9 }
    ];
    this.guards.push(new Guard(this.scene, g2Waypoints, 'East Guard'));

    // Guard 3: Southern trees & backside patrol
    const g3Waypoints = [
      { x: cx + 10, z: cz + 10 },
      { x: cx - 11, z: cz + 10 }
    ];
    this.guards.push(new Guard(this.scene, g3Waypoints, 'South Guard'));
  }

  /**
   * Safe Zone visual beacon near Hodal Chowk
   */
  initSafeZone() {
    // Glowing green/cyan cylinder beacon
    const cylGeo = new THREE.CylinderGeometry(4.5, 4.5, 6.0, 24, 1, true);
    const cylMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    this.safeZoneCyl = new THREE.Mesh(cylGeo, cylMat);
    this.safeZoneCyl.position.set(0, 3.0, 0);
    this.safeZoneGroup.add(this.safeZoneCyl);

    // Pulsing ground circle
    const ringGeo = new THREE.RingGeometry(3.8, 4.5, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x34d399, side: THREE.DoubleSide });
    this.safeZoneRing = new THREE.Mesh(ringGeo, ringMat);
    this.safeZoneRing.position.set(0, 0.1, 0);
    this.safeZoneGroup.add(this.safeZoneRing);

    this.safeZoneGroup.position.copy(this.safeZoneLocation);
    this.scene.add(this.safeZoneGroup);
  }

  onStart() {
    this.releasedCount = 0;
    this.safeZoneGroup.visible = false;
    this.buffaloes.forEach(b => b.reset());
    this.guards.forEach(g => g.reset());
    this.startMarkerGroup.visible = false;
  }

  onReset() {
    this.releasedCount = 0;
    this.safeZoneGroup.visible = false;
    this.buffaloes.forEach(b => b.reset());
    this.guards.forEach(g => g.reset());
    this.startMarkerGroup.visible = true;
  }

  onComplete() {
    this.safeZoneGroup.visible = false;
    this.startMarkerGroup.visible = true;
  }

  onFail(reason) {
    this.safeZoneGroup.visible = false;
    this.startMarkerGroup.visible = true;
  }

  /**
   * Check proximity to mission start trigger
   */
  canInteractStart(playerPos, radius = 3.6) {
    if (this.status === 'ACTIVE') return false;
    const dist = Math.hypot(playerPos.x - this.startLocation.x, playerPos.z - this.startLocation.z);
    return dist <= radius;
  }

  /**
   * Check if player can unchain any nearby buffalo
   */
  getNearbyBuffaloToRelease(playerPos) {
    if (this.status !== 'ACTIVE') return null;
    return this.buffaloes.find(b => b.canInteract(playerPos));
  }

  /**
   * Release a specific buffalo
   */
  releaseBuffalo(buffalo, audioManager) {
    if (!buffalo || !buffalo.isChained) return false;

    const released = buffalo.release();
    if (released) {
      this.releasedCount++;
      audioManager?.playChainBreak();
      audioManager?.playBuffaloMoo();

      // Update objective text
      this.objectives[1].text = `Release the restrained buffaloes (${this.releasedCount}/${this.totalBuffaloes})`;

      if (this.releasedCount >= this.totalBuffaloes) {
        // Complete objective 2!
        this.completeObjective(1);
        audioManager?.playObjectiveComplete();

        // Reveal Safe Zone
        this.safeZoneGroup.visible = true;

        // Commotion immediately alerts nearby guards into chase!
        this.guards.forEach(g => {
          g.state = 'CHASE';
          g.alertMeter = 100;
        });
        audioManager?.playGuardAlert();
      }
      return true;
    }
    return false;
  }

  /**
   * Primary frame update loop
   */
  onUpdate(delta, player, world, audioManager, inputManager) {
    // 1. Idle start marker animations
    if (this.status !== 'ACTIVE') {
      const time = performance.now() * 0.002;
      if (this.emblemMesh) {
        this.emblemMesh.rotation.y += delta * 1.6;
        this.emblemMesh.position.y = 2.2 + Math.sin(time * 3) * 0.15;
      }
      if (this.beaconMesh) {
        this.beaconMesh.rotation.y -= delta * 0.8;
      }
      return;
    }

    const playerPos = player.position;
    const isPlayerInVehicle = Boolean(world.getMotorcycle()?.isMounted || world.getBMW()?.isMounted);
    const vehicleSpeed = isPlayerInVehicle
      ? (world.getBMW()?.isMounted ? world.getBMW().getSpeedKmh() : world.getMotorcycle().getSpeedKmh())
      : 0;

    // 2. Update Buffaloes
    this.buffaloes.forEach(b => b.update(delta));

    // 3. Update Guards
    let anyGuardChasing = false;
    this.guards.forEach((guard) => {
      guard.update(delta, playerPos, isPlayerInVehicle, vehicleSpeed, audioManager);
      if (guard.state === 'CHASE') {
        anyGuardChasing = true;
      }
      if (guard.hasCaughtPlayer) {
        this.fail('You were caught by the farmland security guards!');
        audioManager?.playMissionFail();
      }
    });

    // 4. Objective 1: Check arrival at wheat field corral
    if (!this.objectives[0].isCompleted) {
      const distToCorral = Math.hypot(playerPos.x - this.enclosureCenter.x, playerPos.z - this.enclosureCenter.z);
      if (distToCorral < 32.0) {
        this.completeObjective(0);
        audioManager?.playObjectiveComplete();
      }
    }

    // 5. Objective 3: Check arrival at Safe Zone
    if (this.objectives[1].isCompleted && !this.objectives[2].isCompleted) {
      // Pulse safe zone
      const time = performance.now() * 0.003;
      this.safeZoneCyl.rotation.y += delta * 1.2;
      this.safeZoneRing.scale.setScalar(1 + Math.sin(time * 4) * 0.08);

      const distToSafeZone = Math.hypot(playerPos.x - this.safeZoneLocation.x, playerPos.z - this.safeZoneLocation.z);
      if (distToSafeZone <= 6.5) {
        // Ensure guards are not right on top of player (< 16m)
        const closestGuardDist = Math.min(...this.guards.map(g => Math.hypot(g.position.x - playerPos.x, g.position.z - playerPos.z)));
        if (closestGuardDist > 16.0 || isPlayerInVehicle) {
          this.completeObjective(2);
          this.complete();
          audioManager?.playMissionSuccess();
        }
      }
    }
  }

  /**
   * Minimap blips for radar rendering
   */
  getMinimapMarkers() {
    const markers = [];

    // Mission Start Marker (when idle)
    if (this.status !== 'ACTIVE') {
      markers.push({
        type: 'MISSION_START',
        x: this.startLocation.x,
        z: this.startLocation.z,
        color: '#facc15',
        label: 'M'
      });
      return markers;
    }

    // When travelling to enclosure
    if (!this.objectives[0].isCompleted) {
      markers.push({
        type: 'DESTINATION',
        x: this.enclosureCenter.x,
        z: this.enclosureCenter.z,
        color: '#eab308',
        label: 'FIELD'
      });
    }

    // Chained / Wandering Buffaloes
    this.buffaloes.forEach((b) => {
      markers.push({
        type: 'BUFFALO',
        x: b.position.x,
        z: b.position.z,
        color: b.isChained ? '#22c55e' : '#86efac',
        isChained: b.isChained
      });
    });

    // Guards
    this.guards.forEach((g) => {
      markers.push({
        type: 'GUARD',
        x: g.position.x,
        z: g.position.z,
        color: g.isStunned ? '#64748b' : (g.state === 'CHASE' ? '#ef4444' : '#f97316'),
        isChasing: !g.isStunned && g.state === 'CHASE',
        isStunned: g.isStunned
      });
    });

    // Safe Zone (when unlocked)
    if (this.objectives[1].isCompleted) {
      markers.push({
        type: 'SAFE_ZONE',
        x: this.safeZoneLocation.x,
        z: this.safeZoneLocation.z,
        color: '#10b981',
        label: 'SAFE'
      });
    }

    return markers;
  }
}
