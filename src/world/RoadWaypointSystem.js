import * as THREE from 'three';

/**
 * RoadWaypointSystem manages navigation graphs, routes, and waypoints
 * across the expanded Hodal open world road network.
 * 
 * Accurately models Indian traffic rules:
 * - Vehicles drive on the LEFT side of the road.
 * - On divided highways (NH-19), separate dual-lane corridors with speed limit 75 km/h.
 * - On two-way state highways (MDR-131, MDR-132, Hasanpur Rd), directional lanes offset left by 2.6m.
 * - On internal town bazaar streets, local urban traffic with speed limit 30 km/h.
 */
export class RoadWaypointSystem {
  constructor() {
    this.routes = [];
    this.initRoutes();
  }

  /**
   * Helper to create offset left-hand lane points from a centerline segment
   */
  createLeftLanePoints(centerline, offset = 2.6) {
    const leftPoints = [];
    for (let i = 0; i < centerline.length; i++) {
      const p = centerline[i];
      let dir = new THREE.Vector2();

      if (i < centerline.length - 1) {
        const next = centerline[i + 1];
        dir.set(next.x - p.x, next.z - p.z).normalize();
      } else if (i > 0) {
        const prev = centerline[i - 1];
        dir.set(p.x - prev.x, p.z - prev.z).normalize();
      } else {
        dir.set(0, 1);
      }

      // Normal to the left: (-dir.y, dir.x) in 2D (where X is east, Z is south)
      // Left normal when looking in direction (dx, dz):
      // Left vector in (X, Z) is (dz, -dx)
      const normalX = dir.y;
      const normalZ = -dir.x;

      leftPoints.push(new THREE.Vector3(
        p.x + normalX * offset,
        p.y || 0.12,
        p.z + normalZ * offset
      ));
    }
    return leftPoints;
  }

  initRoutes() {
    // -------------------------------------------------------------
    // 1. NH-19 GRAND TRUNK HIGHWAY (DIVIDED 4-LANE SPHERE)
    // -------------------------------------------------------------
    // Route 1A: NH-19 Southbound (Traveling from North Z: -1180 to South Z: +1180)
    // In India (drive on left), southbound traffic drives on the EAST / positive-X side (+5.6m)
    const nh19South = [];
    for (let z = -1180; z <= 1180; z += 60) {
      // Gentle bypass around central chowk roundabout
      let x = 5.6;
      if (Math.abs(z) < 30) {
        x = 9.8; // Curve slightly outward around chowk perimeter
      }
      nh19South.push(new THREE.Vector3(x, 0.12, z));
    }
    this.routes.push({
      id: 'nh19_southbound',
      name: 'NH-19 Delhi-Agra Highway (Southbound)',
      type: 'HIGHWAY',
      speedLimit: 75,
      isLoop: false,
      points: nh19South
    });

    // Route 1B: NH-19 Northbound (Traveling from South Z: +1180 to North Z: -1180)
    // Northbound traffic drives on the WEST / negative-X side (-5.6m)
    const nh19North = [];
    for (let z = 1180; z >= -1180; z -= 60) {
      let x = -5.6;
      if (Math.abs(z) < 30) {
        x = -9.8;
      }
      nh19North.push(new THREE.Vector3(x, 0.12, z));
    }
    this.routes.push({
      id: 'nh19_northbound',
      name: 'NH-19 Delhi-Agra Highway (Northbound)',
      type: 'HIGHWAY',
      speedLimit: 75,
      isLoop: false,
      points: nh19North
    });

    // -------------------------------------------------------------
    // 2. MDR-131 PUNHANA HIGHWAY (SOUTHWEST CORRIDOR)
    // -------------------------------------------------------------
    const mdr131Centerline = [
      { x: -28, z: 0 },
      { x: -120, z: 12 },
      { x: -220, z: 25 },
      { x: -380, z: 65 },
      { x: -550, z: 110 },
      { x: -680, z: 175 },
      { x: -820, z: 240 },
      { x: -1000, z: 330 },
      { x: -1180, z: 420 }
    ];

    // Outbound (Hodal -> Punhana): Left lane
    const mdr131Outbound = this.createLeftLanePoints(mdr131Centerline, 2.6);
    this.routes.push({
      id: 'mdr131_outbound',
      name: 'MDR-131 Punhana Road (Outbound to Bakasua & Ravia Patti)',
      type: 'STATE_HIGHWAY',
      speedLimit: 48,
      isLoop: false,
      points: mdr131Outbound
    });

    // Inbound (Punhana -> Hodal): Reverse centerline, left lane
    const mdr131InboundCenter = [...mdr131Centerline].reverse();
    const mdr131Inbound = this.createLeftLanePoints(mdr131InboundCenter, 2.6);
    this.routes.push({
      id: 'mdr131_inbound',
      name: 'MDR-131 Punhana Road (Inbound to Hodal Chowk)',
      type: 'STATE_HIGHWAY',
      speedLimit: 48,
      isLoop: false,
      points: mdr131Inbound
    });

    // -------------------------------------------------------------
    // 3. MDR-132 SONDHAD HIGHWAY (NORTHWEST CORRIDOR)
    // -------------------------------------------------------------
    const mdr132Centerline = [
      { x: -18, z: -45 },
      { x: -90, z: -120 },
      { x: -180, z: -210 },
      { x: -320, z: -340 },
      { x: -480, z: -480 },
      { x: -720, z: -710 },
      { x: -980, z: -960 }
    ];

    // Outbound (Hodal -> Sondhad / Nuh)
    const mdr132Outbound = this.createLeftLanePoints(mdr132Centerline, 2.6);
    this.routes.push({
      id: 'mdr132_outbound',
      name: 'MDR-132 Sondhad Road (Outbound)',
      type: 'STATE_HIGHWAY',
      speedLimit: 48,
      isLoop: false,
      points: mdr132Outbound
    });

    // Inbound (Sondhad -> Hodal)
    const mdr132InboundCenter = [...mdr132Centerline].reverse();
    const mdr132Inbound = this.createLeftLanePoints(mdr132InboundCenter, 2.6);
    this.routes.push({
      id: 'mdr132_inbound',
      name: 'MDR-132 Sondhad Road (Inbound)',
      type: 'STATE_HIGHWAY',
      speedLimit: 48,
      isLoop: false,
      points: mdr132Inbound
    });

    // -------------------------------------------------------------
    // 4. HODAL–HASANPUR ROAD (EAST CORRIDOR TO YAMUNA)
    // -------------------------------------------------------------
    const hasanpurCenterline = [
      { x: 28, z: 0 },
      { x: 130, z: -8 },
      { x: 240, z: -15 },
      { x: 410, z: -40 },
      { x: 580, z: -65 },
      { x: 750, z: -88 },
      { x: 920, z: -110 },
      { x: 1050, z: -125 },
      { x: 1180, z: -140 }
    ];

    const hasanpurOutbound = this.createLeftLanePoints(hasanpurCenterline, 2.6);
    this.routes.push({
      id: 'hasanpur_outbound',
      name: 'Hodal-Hasanpur Road (Outbound to Yamuna Basin)',
      type: 'STATE_HIGHWAY',
      speedLimit: 48,
      isLoop: false,
      points: hasanpurOutbound
    });

    const hasanpurInboundCenter = [...hasanpurCenterline].reverse();
    const hasanpurInbound = this.createLeftLanePoints(hasanpurInboundCenter, 2.6);
    this.routes.push({
      id: 'hasanpur_inbound',
      name: 'Hodal-Hasanpur Road (Inbound to Chowk)',
      type: 'STATE_HIGHWAY',
      speedLimit: 48,
      isLoop: false,
      points: hasanpurInbound
    });

    // -------------------------------------------------------------
    // 5. INTERNAL TOWN BAZAAR CIRCUITS (URBAN STREET GRID)
    // -------------------------------------------------------------
    // Circuit A: Clockwise Town Center Loop (West Street -> North Link -> East Street -> South Link)
    const townLoopCW = [
      new THREE.Vector3(-45, 0.12, -150),
      new THREE.Vector3(-45, 0.12, -80),
      new THREE.Vector3(-25, 0.12, -80),
      new THREE.Vector3(25, 0.12, -80),
      new THREE.Vector3(45, 0.12, -80),
      new THREE.Vector3(45, 0.12, 0),
      new THREE.Vector3(45, 0.12, 80),
      new THREE.Vector3(25, 0.12, 80),
      new THREE.Vector3(-25, 0.12, 80),
      new THREE.Vector3(-45, 0.12, 80),
      new THREE.Vector3(-45, 0.12, 0),
      new THREE.Vector3(-45, 0.12, -80)
    ];
    this.routes.push({
      id: 'town_bazaar_loop_cw',
      name: 'Hodal Main Bazaar Ring (Clockwise)',
      type: 'URBAN',
      speedLimit: 32,
      isLoop: true,
      points: townLoopCW
    });

    // Circuit B: Counter-Clockwise Outer Urban Ring
    const townLoopCCW = [
      new THREE.Vector3(45, 0.12, 140),
      new THREE.Vector3(45, 0.12, 0),
      new THREE.Vector3(45, 0.12, -140),
      new THREE.Vector3(0, 0.12, -160),
      new THREE.Vector3(-45, 0.12, -140),
      new THREE.Vector3(-45, 0.12, 0),
      new THREE.Vector3(-45, 0.12, 140),
      new THREE.Vector3(0, 0.12, 160)
    ];
    this.routes.push({
      id: 'town_outer_loop_ccw',
      name: 'Hodal Outer Residential Ring (Counter-Clockwise)',
      type: 'URBAN',
      speedLimit: 30,
      isLoop: true,
      points: townLoopCCW
    });
  }

  /**
   * Get all registered road routes
   */
  getRoutes() {
    return this.routes;
  }

  /**
   * Get a random route suitable for ambient vehicle spawning
   */
  getRandomRoute(type = null) {
    let pool = this.routes;
    if (type) {
      pool = this.routes.filter(r => r.type === type);
    }
    if (pool.length === 0) pool = this.routes;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  /**
   * Find a valid road spawn position near referencePos (within minRadius to maxRadius)
   * Ensures vehicles never spawn directly on the player, but are ready along road paths.
   */
  findRoadSpawn(referencePos, minRadius = 45, maxRadius = 180) {
    const candidates = [];

    for (const route of this.routes) {
      for (let i = 0; i < route.points.length - 1; i++) {
        const pt = route.points[i];
        const nextPt = route.points[i + 1];
        const dist = pt.distanceTo(referencePos);

        if (dist >= minRadius && dist <= maxRadius) {
          // Calculate heading along the segment
          const dx = nextPt.x - pt.x;
          const dz = nextPt.z - pt.z;
          const heading = Math.atan2(dx, dz);

          candidates.push({
            route,
            waypointIndex: i,
            position: pt.clone(),
            heading,
            speedLimit: route.speedLimit
          });
        }
      }
    }

    if (candidates.length === 0) {
      // Fallback: pick random waypoint on highway
      const highway = this.routes[0];
      const idx = Math.floor(Math.random() * (highway.points.length - 1));
      const pt = highway.points[idx];
      const nextPt = highway.points[idx + 1];
      const heading = Math.atan2(nextPt.x - pt.x, nextPt.z - pt.z);
      return {
        route: highway,
        waypointIndex: idx,
        position: pt.clone(),
        heading,
        speedLimit: highway.speedLimit
      };
    }

    return candidates[Math.floor(Math.random() * candidates.length)];
  }
}
