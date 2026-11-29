import * as THREE from 'three';

/**
 * Procedural Livery Material Helper for AI Racers
 */
function createCarLiveryTexture(baseColorHex, stripeColorHex, number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColorHex;
  ctx.fillRect(0, 0, 256, 256);

  // Twin racing stripes down the center
  ctx.fillStyle = stripeColorHex;
  ctx.fillRect(100, 0, 24, 256);
  ctx.fillRect(132, 0, 24, 256);

  // Race Number Circle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(128, 128, 48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 48px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(number), 128, 130);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

/**
 * AIRacer represents an autonomous competitor in the Grand Hodal Racing Championship.
 * Supports:
 * - 3 Vehicle Categories: MOTORCYCLE, CAR, BUFFALO
 * - Realistic waypoint steering, corner braking, straightaway acceleration, and overtaking
 * - Animated driver/rider models
 * - Real-time leaderboard progress calculation
 */
export class AIRacer {
  constructor(scene, config, waypoints) {
    this.scene = scene;
    this.name = config.name;
    this.number = config.number;
    this.category = config.category; // 'MOTORCYCLE' | 'CAR' | 'BUFFALO'
    this.colorHex = config.colorHex || '#dc2626';
    this.stripeColor = config.stripeColor || '#ffffff';
    this.waypoints = waypoints;

    // Kinematics & Physics Attributes
    this.position = config.startPos.clone();
    this.heading = config.heading || 0;
    this.speed = 0;
    this.velocity = new THREE.Vector3();
    this.currentWaypointIndex = 0;
    this.currentLap = 1;
    this.isFinished = false;
    this.finishTime = 0;
    this.totalTime = 0;

    // Performance Tuning by Category
    if (this.category === 'CAR') {
      this.maxSpeed = 38.0 + (config.skillOffset || 0) * 4.0; // ~135-150 km/h
      this.cornerSpeed = 16.5;
      this.accel = 7.5;
      this.braking = 12.0;
      this.turnRate = 3.2;
    } else if (this.category === 'MOTORCYCLE') {
      this.maxSpeed = 28.0 + (config.skillOffset || 0) * 3.5; // ~95-108 km/h
      this.cornerSpeed = 14.0;
      this.accel = 9.2;
      this.braking = 14.0;
      this.turnRate = 3.8;
    } else {
      // BUFFALO
      this.maxSpeed = 11.5 + (config.skillOffset || 0) * 1.5; // ~38-45 km/h
      this.cornerSpeed = 7.0;
      this.accel = 3.8;
      this.braking = 6.0;
      this.turnRate = 2.4;
    }

    // Racing lane offset (+/- 3.0m across 15m wide track)
    this.laneOffset = config.laneOffset || (Math.random() - 0.5) * 4.0;
    this.targetLaneOffset = this.laneOffset;
    this.laneChangeTimer = Math.random() * 5.0;

    this.animTime = Math.random() * 10;
    this.mesh = new THREE.Group();
    this.buildVehicleModel();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);
  }

  buildVehicleModel() {
    if (this.category === 'CAR') {
      this.buildCarModel();
    } else if (this.category === 'MOTORCYCLE') {
      this.buildMotorcycleModel();
    } else {
      this.buildBuffaloModel();
    }
  }

  buildCarModel() {
    const liveryTex = createCarLiveryTexture(this.colorHex, this.stripeColor, this.number);
    const bodyMat = new THREE.MeshStandardMaterial({ map: liveryTex, metalness: 0.65, roughness: 0.28 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.8 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.9, roughness: 0.1, transparent: true, opacity: 0.85 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.1 });

    // Chassis / Lower Body
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.72, 4.6), bodyMat);
    chassis.position.set(0, 0.55, 0);
    chassis.castShadow = true;
    this.mesh.add(chassis);

    // Cabin Greenhouse & Windows
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.65, 2.4), glassMat);
    cabin.position.set(0, 1.15, -0.3);
    this.mesh.add(cabin);

    // Roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 2.3), bodyMat);
    roof.position.set(0, 1.48, -0.3);
    this.mesh.add(roof);

    // Rear Spoiler
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 0.4), darkMat);
    spoiler.position.set(0, 1.1, -2.15);
    this.mesh.add(spoiler);

    [-0.7, 0.7].forEach((sx) => {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.35, 0.18), darkMat);
      stand.position.set(sx, 0.95, -2.15);
      this.mesh.add(stand);
    });

    // 4 Wheels
    this.wheels = [];
    const wheelPositions = [
      { x: -1.05, y: 0.38, z: 1.45, isFront: true },
      { x: 1.05, y: 0.38, z: 1.45, isFront: true },
      { x: -1.05, y: 0.38, z: -1.45, isFront: false },
      { x: 1.05, y: 0.38, z: -1.45, isFront: false }
    ];

    wheelPositions.forEach((wp) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(wp.x, wp.y, wp.z);

      const tireGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.32, 16);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, darkMat);
      tire.castShadow = true;
      wGroup.add(tire);

      const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.33, 8);
      rimGeo.rotateZ(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, chromeMat);
      wGroup.add(rim);

      this.mesh.add(wGroup);
      this.wheels.push({ group: wGroup, isFront: wp.isFront });
    });

    // Helmeted Driver inside
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
    helmet.position.set(-0.35, 1.18, -0.2);
    this.mesh.add(helmet);
  }

  buildMotorcycleModel() {
    const bikeMat = new THREE.MeshStandardMaterial({ color: this.colorHex, metalness: 0.7, roughness: 0.25 });
    const chromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.95, roughness: 0.1 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 });

    // Chassis frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.55, 1.8), darkMat);
    frame.position.set(0, 0.65, 0);
    this.mesh.add(frame);

    // Fuel Tank
    const tank = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.75), bikeMat);
    tank.position.set(0, 0.95, 0.25);
    tank.castShadow = true;
    this.mesh.add(tank);

    // Front & Rear Wheels
    this.wheels = [];
    [1.0, -1.0].forEach((wz) => {
      const wGroup = new THREE.Group();
      wGroup.position.set(0, 0.42, wz);

      const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.16, 16);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, darkMat);
      tire.castShadow = true;
      wGroup.add(tire);

      const rimGeo = new THREE.CylinderGeometry(0.26, 0.26, 0.18, 12);
      rimGeo.rotateZ(Math.PI / 2);
      const rim = new THREE.Mesh(rimGeo, chromeMat);
      wGroup.add(rim);

      this.mesh.add(wGroup);
      this.wheels.push({ group: wGroup, isFront: wz > 0 });
    });

    // Exhaust Pipe
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 1.4, 8), chromeMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.24, 0.32, -0.35);
    this.mesh.add(exhaust);

    // Racer Model sitting on motorcycle
    const riderGroup = new THREE.Group();
    riderGroup.position.set(0, 0.75, -0.15);

    const riderJacket = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.32), bikeMat);
    riderJacket.position.set(0, 0.52, 0);
    riderJacket.rotation.x = 0.25; // Leaning into handlebars
    riderGroup.add(riderJacket);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    helmet.position.set(0, 0.95, 0.12);
    riderGroup.add(helmet);

    this.mesh.add(riderGroup);
  }

  buildBuffaloModel() {
    const hideMat = new THREE.MeshStandardMaterial({ color: 0x18191c, roughness: 0.85 });
    const hornMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.45 });
    const saddleMat = new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.7 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xba7b3b, roughness: 0.6 });
    const turbanMat = new THREE.MeshStandardMaterial({ color: this.colorHex, roughness: 0.7 });

    // Torso
    this.torso = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.90, 1.85), hideMat);
    this.torso.position.set(0, 1.05, 0);
    this.torso.castShadow = true;
    this.mesh.add(this.torso);

    // Horns & Head
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.50, 0.65), hideMat);
    head.position.set(0, 1.35, 1.25);
    this.mesh.add(head);

    [-0.32, 0.32].forEach((hx) => {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.1, 0.45, 8), hornMat);
      horn.position.set(hx, 1.62, 1.15);
      horn.rotation.z = (hx > 0 ? -1 : 1) * 0.7;
      horn.rotation.x = -0.4;
      this.mesh.add(horn);
    });

    // Racing Saddle Blanket
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 1.05), saddleMat);
    saddle.position.set(0, 1.52, 0);
    this.mesh.add(saddle);

    // 4 Articulated Legs
    this.legs = {};
    const legPositions = [
      { id: 'FL', x: -0.34, z: 0.55 },
      { id: 'FR', x: 0.34, z: 0.55 },
      { id: 'RL', x: -0.34, z: -0.65 },
      { id: 'RR', x: 0.34, z: -0.65 }
    ];

    legPositions.forEach((lp) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.75, 0.22), hideMat);
      leg.position.set(lp.x, 0.42, lp.z);
      leg.castShadow = true;
      this.mesh.add(leg);
      this.legs[lp.id] = leg;
    });

    // Desi Rider sitting astride buffalo
    const rider = new THREE.Group();
    rider.position.set(0, 1.55, -0.1);

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.60, 0.30), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    body.position.set(0, 0.42, 0);
    body.rotation.x = 0.18;
    rider.add(body);

    const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.24), skinMat);
    rHead.position.set(0, 0.85, 0.08);
    rider.add(rHead);

    const turban = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.15, 8), turbanMat);
    turban.position.set(0, 1.0, 0.08);
    rider.add(turban);

    this.mesh.add(rider);
  }

  update(delta, allRacers = []) {
    if (this.isFinished) {
      // Coast to gentle halt after crossing finish line
      this.speed = THREE.MathUtils.lerp(this.speed, 0, delta * 2.0);
      this.position.x += Math.sin(this.heading) * this.speed * delta;
      this.position.z += Math.cos(this.heading) * this.speed * delta;
      this.mesh.position.copy(this.position);
      return;
    }

    this.totalTime += delta;
    this.animTime += delta;

    // 1. Waypoint Navigation
    const currentWP = this.waypoints[this.currentWaypointIndex];
    const nextWP = this.waypoints[(this.currentWaypointIndex + 1) % this.waypoints.length];

    // Calculate tangent and normal across current track sector
    const trackDir = new THREE.Vector3().subVectors(nextWP, currentWP).normalize();
    const trackNormal = new THREE.Vector3(-trackDir.z, 0, trackDir.x);

    // Lane change AI (Dynamic overtaking and spacing)
    this.laneChangeTimer -= delta;
    if (this.laneChangeTimer <= 0) {
      this.laneChangeTimer = 3.5 + Math.random() * 4.0;
      this.targetLaneOffset = (Math.random() - 0.5) * 5.0; // +/- 2.5m lateral offset
    }
    this.laneOffset = THREE.MathUtils.lerp(this.laneOffset, this.targetLaneOffset, delta * 1.5);

    // Target point = next waypoint shifted by lane offset
    const targetPoint = currentWP.clone().addScaledVector(trackNormal, this.laneOffset);

    // Steer angle towards target
    const toTarget = new THREE.Vector3().subVectors(targetPoint, this.position);
    const targetHeading = Math.atan2(toTarget.x, toTarget.z);

    let diff = targetHeading - this.heading;
    while (diff < -Math.PI) diff += Math.PI * 2;
    while (diff > Math.PI) diff -= Math.PI * 2;

    this.heading += diff * Math.min(1.0, delta * this.turnRate);
    this.mesh.rotation.y = this.heading;

    // 2. Cornering & Braking Speed Control
    // Sharp turn detection based on angular delta between sectors
    const nextNextWP = this.waypoints[(this.currentWaypointIndex + 2) % this.waypoints.length];
    const nextDir = new THREE.Vector3().subVectors(nextNextWP, nextWP).normalize();
    const curvature = Math.abs(trackDir.angleTo(nextDir));

    let desiredSpeed = this.maxSpeed;
    if (curvature > 0.45) {
      // Approach to sharp turn/hairpin: brake
      desiredSpeed = THREE.MathUtils.lerp(this.maxSpeed, this.cornerSpeed, curvature / 1.5);
    }

    // Vehicle ahead collision avoidance / check distance to other racers
    for (const other of allRacers) {
      if (other === this || !other.position) continue;
      const d = this.position.distanceTo(other.position);
      if (d < 5.0 && d > 0.5) {
        // Nudge lateral lane away from opponent to avoid collisions & overtake
        if (this.position.x > other.position.x) {
          this.targetLaneOffset = Math.min(3.2, this.laneOffset + 1.8);
        } else {
          this.targetLaneOffset = Math.max(-3.2, this.laneOffset - 1.8);
        }
      }
    }

    if (this.speed < desiredSpeed) {
      this.speed = THREE.MathUtils.lerp(this.speed, desiredSpeed, delta * this.accel);
    } else {
      this.speed = THREE.MathUtils.lerp(this.speed, desiredSpeed, delta * this.braking);
    }

    // Advance position
    const stepX = Math.sin(this.heading) * this.speed * delta;
    const stepZ = Math.cos(this.heading) * this.speed * delta;

    this.position.x += stepX;
    this.position.z += stepZ;
    this.mesh.position.copy(this.position);

    // 3. Waypoint Checkpoint Progression
    const distToWP = Math.hypot(this.position.x - currentWP.x, this.position.z - currentWP.z);
    if (distToWP < 18.0) {
      this.currentWaypointIndex++;
      if (this.currentWaypointIndex >= this.waypoints.length) {
        this.currentWaypointIndex = 0;
        this.currentLap++;
        if (this.currentLap > 3) {
          this.isFinished = true;
          this.finishTime = this.totalTime;
        }
      }
    }

    // 4. Procedural Visual Animations
    if (this.category === 'CAR') {
      const rollAmount = diff * -0.08;
      this.mesh.rotation.z = rollAmount;
      if (this.wheels) {
        this.wheels.forEach((w) => {
          w.group.rotation.x += this.speed * delta * 2.2;
          if (w.isFront) {
            w.group.rotation.y = diff * 0.45;
          }
        });
      }
    } else if (this.category === 'MOTORCYCLE') {
      // Natural banking lean into corner
      const lean = diff * -0.42;
      this.mesh.rotation.z = THREE.MathUtils.lerp(this.mesh.rotation.z, lean, delta * 6.0);
      if (this.wheels) {
        this.wheels.forEach((w) => {
          w.group.rotation.x += this.speed * delta * 2.5;
        });
      }
    } else if (this.category === 'BUFFALO') {
      // Dynamic quadruped galloping animation
      const freq = 5.0 + this.speed * 0.8;
      const legSwing = Math.sin(this.animTime * freq) * 0.45;
      if (this.legs.FL) this.legs.FL.rotation.x = legSwing;
      if (this.legs.RR) this.legs.RR.rotation.x = legSwing;
      if (this.legs.FR) this.legs.FR.rotation.x = -legSwing;
      if (this.legs.RL) this.legs.RL.rotation.x = -legSwing;
      if (this.torso) {
        this.torso.position.y = 1.05 + Math.abs(Math.sin(this.animTime * freq * 2)) * 0.08;
      }
    }
  }

  /**
   * Numerical progress score for precise leaderboard position calculation
   */
  getLeaderboardScore() {
    const nextWP = this.waypoints[this.currentWaypointIndex];
    const dist = Math.hypot(this.position.x - nextWP.x, this.position.z - nextWP.z);
    return this.currentLap * 100000 + this.currentWaypointIndex * 1000 + Math.max(0, 1000 - dist);
  }

  reset(startSlot) {
    this.position.copy(startSlot.pos);
    this.heading = startSlot.heading;
    this.speed = 0;
    this.velocity.set(0, 0, 0);
    this.currentWaypointIndex = 0;
    this.currentLap = 1;
    this.isFinished = false;
    this.finishTime = 0;
    this.totalTime = 0;

    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, this.heading, 0);
  }
}
