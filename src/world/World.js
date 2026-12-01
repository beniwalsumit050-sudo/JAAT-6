import * as THREE from 'three';
import { SkyAndLighting } from './SkyAndLighting.js';
import { Terrain } from './Terrain.js';
import { RoadNetwork } from './RoadNetwork.js';
import { Buildings } from './Buildings.js';
import { Nature } from './Nature.js';
import { River } from './River.js';
import { Ocean } from './Ocean.js';
import { Props } from './Props.js';
import { Motorcycle } from '../entities/Motorcycle.js';
import { BMW } from '../entities/BMW.js';
import { Helicopter } from '../entities/Helicopter.js';
import { Buffalo } from '../entities/Buffalo.js';
import { OpenWorldVehicle } from '../entities/OpenWorldVehicle.js';
import { RacingDistrict } from './RacingDistrict.js';
import { SchoolDistrict } from './SchoolDistrict.js';
import { SportsComplex } from './SportsComplex.js';
import { ClubZone } from './ClubZone.js';
import { SwimmingPoolZone } from './SwimmingPoolZone.js';
import { CasinoZone } from './CasinoZone.js';

/**
 * World aggregates all procedural environmental components into a cohesive
 * Hodal, Haryana open-world blockout.
 */
export class World {
  constructor(scene) {
    this.scene = scene;

    // 1. Sky and Sun lighting
    this.skyAndLighting = new SkyAndLighting(this.scene);

    // 2. Base terrain & agriculture
    this.terrain = new Terrain(this.scene);

    // 3. Roads, NH-19 corridor, chowk, signage
    this.roads = new RoadNetwork(this.scene);

    // 4. Village houses, dhabas, shops, brick kiln
    this.buildings = new Buildings(this.scene);

    // 5. Trees (Banyan, Neem, Palm) and crops
    this.nature = new Nature(this.scene);

    // 6. River channel and boat dock
    this.river = new River(this.scene);

    // 6b. Surrounding 6,000m x 6,000m Deep Blue Ocean & Coastal Shorelines
    this.ocean = new Ocean(this.scene);

    // 7. Streetlights, plot boundary markers, and furniture
    this.props = new Props(this.scene);

    // 8. Playable starter motorcycle parked at spawn point (Hodal Chowk sidewalk)
    this.starterBike = new Motorcycle(this.scene, new THREE.Vector3(5, 0.1, 8), -Math.PI / 3);

    // 9. Playable BMW Sports Sedan parked in the commercial parking bay near Jaat Dhaba
    this.bmw = new BMW(this.scene, new THREE.Vector3(-16, 0.1, 14), 0);
    this.initParkingStall(-16, 14, 2.6, 5.4);

    // 9b. Lamborghini Aventador SV Supercar parked near Hodal Chowk VIP Plaza
    this.lamborghini = new OpenWorldVehicle(this.scene, {
      variant: 'SUPERCAR',
      name: 'LAMBORGHINI AVENTADOR SV',
      position: new THREE.Vector3(16, 0.1, 14),
      heading: 0
    });
    this.initParkingStall(16, 14, 2.6, 5.4);

    // 9c. Moonlander 4x4 Overland Truck parked near Jaat Dhaba / Tractor Spares
    this.moonlander = new OpenWorldVehicle(this.scene, {
      variant: 'MOONLANDER',
      name: 'MOONLANDER 4X4 OVERLAND',
      position: new THREE.Vector3(-32, 0.1, -24),
      heading: Math.PI * 0.5
    });

    // 10. Playable Military Utility Helicopter on dedicated Helipad near Hodal Chowk (North-East clearing)
    const heliSpawnPos = new THREE.Vector3(32, 0.15, -26);
    this.helicopter = new Helicopter(this.scene, heliSpawnPos, -Math.PI / 2);
    this.initHelipad(heliSpawnPos.x, heliSpawnPos.z);

    // 11. Expanded Grand Hodal Racing District (North Speedway Circuit & Facilities)
    this.racingDistrict = new RacingDistrict(this.scene);
    this.buildings.colliders.push(...this.racingDistrict.getColliders());

    // 12. 4-Storey Accessible Govt High School Compound (Mission 4 District)
    this.schoolDistrict = new SchoolDistrict(this.scene);
    this.buildings.colliders.push(...this.schoolDistrict.getColliders());
    this.buildings.setGroundHeightProvider((px, py, pz) => this.schoolDistrict.getGroundHeight(px, py, pz));

    // 13. Free-Roam Rideable Rescued Murrah Buffalo in southern farmlands paddock
    this.freeRoamBuffalo = new Buffalo(this.scene, new THREE.Vector3(-88, 0.1, 62), Math.PI / 4, 'Rescued Murrah Buffalo');
    this.freeRoamBuffalo.release(); // Liberated & rideable in free roam

    // 14. Recreational Sports Complex (Football, Cricket, Golf)
    this.sportsComplex = new SportsComplex(this.scene);
    this.buildings.colliders.push(...this.sportsComplex.getColliders());

    // 15. Club Hodal Nights VIP Lounge & Dance Arena (X: 85, Z: -120)
    this.clubZone = new ClubZone(this.scene);
    this.buildings.colliders.push(...this.clubZone.getColliders());

    // 16. Hodal Royal Oasis Luxury Pool & Resort Complex (Relocated West-Northwest: X: -230, Z: -85, ~346m from Rickky Arena)
    this.swimmingPoolZone = new SwimmingPoolZone(this.scene);
    this.buildings.colliders.push(...this.swimmingPoolZone.getColliders());

    // 17. CASA TOPKA Luxury Casino & VIP Gaming Lounge (X: -145, Z: 125)
    this.casinoZone = new CasinoZone(this.scene);
    this.buildings.colliders.push(...this.casinoZone.getColliders());
  }

  initHelipad(cx, cz) {
    const padGroup = new THREE.Group();
    padGroup.position.set(cx, 0.08, cz);

    // 1. Concrete Octagonal Pad Base
    const padGeo = new THREE.CylinderGeometry(8.2, 8.5, 0.14, 16);
    const padMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 });
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.receiveShadow = true;
    padGroup.add(padMesh);

    // 2. Yellow & Black Perimeter Hazard Ring
    const hazardRingGeo = new THREE.RingGeometry(7.4, 8.2, 32);
    hazardRingGeo.rotateX(-Math.PI / 2);
    const hazardMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide });
    const hazardMesh = new THREE.Mesh(hazardRingGeo, hazardMat);
    hazardMesh.position.set(0, 0.08, 0);
    padGroup.add(hazardMesh);

    // 3. White Painted Inner Ring
    const innerRingGeo = new THREE.RingGeometry(4.8, 5.2, 32);
    innerRingGeo.rotateX(-Math.PI / 2);
    const whiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide });
    const innerRing = new THREE.Mesh(innerRingGeo, whiteMat);
    innerRing.position.set(0, 0.085, 0);
    padGroup.add(innerRing);

    // 4. White Bold "H" Emblem in Center
    const barGeo = new THREE.PlaneGeometry(0.85, 5.0);
    barGeo.rotateX(-Math.PI / 2);
    const leftBar = new THREE.Mesh(barGeo, whiteMat);
    leftBar.position.set(-1.6, 0.09, 0);
    padGroup.add(leftBar);

    const rightBar = new THREE.Mesh(barGeo, whiteMat);
    rightBar.position.set(1.6, 0.09, 0);
    padGroup.add(rightBar);

    const crossGeo = new THREE.PlaneGeometry(2.4, 0.85);
    crossGeo.rotateX(-Math.PI / 2);
    const crossBar = new THREE.Mesh(crossGeo, whiteMat);
    crossBar.position.set(0, 0.09, 0);
    padGroup.add(crossBar);

    // 5. Perimeter LED Landing Beacon Lights
    const beaconAngles = [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
    beaconAngles.forEach((a) => {
      const bx = Math.cos(a) * 7.8;
      const bz = Math.sin(a) * 7.8;

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.25, 0.25, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      base.position.set(bx, 0.15, bz);
      padGroup.add(base);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
      bulb.position.set(bx, 0.32, bz);
      padGroup.add(bulb);
    });

    this.scene.add(padGroup);
  }

  initParkingStall(cx, cz, w, l) {
    const stripeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    // Left, Right and Front stall lines
    const lineThickness = 0.18;
    const lines = [
      { x: cx - w / 2, z: cz, sx: lineThickness, sz: l },
      { x: cx + w / 2, z: cz, sx: lineThickness, sz: l },
      { x: cx, z: cz - l / 2, sx: w, sz: lineThickness }
    ];

    lines.forEach((ln) => {
      const geo = new THREE.PlaneGeometry(ln.sx, ln.sz);
      geo.rotateX(-Math.PI / 2);
      const mesh = new THREE.Mesh(geo, stripeMat);
      mesh.position.set(ln.x, 0.12, ln.z);
      this.scene.add(mesh);
    });
  }

  /**
   * Update dynamic world elements (water ripple waves, sun position tracking, racing facilities)
   */
  update(delta, playerPosition, player = null, audioManager = null, hud = null) {
    if (this.river) {
      this.river.update(delta);
    }
    if (this.ocean) {
      this.ocean.update(delta);
    }
    if (this.skyAndLighting && playerPosition) {
      this.skyAndLighting.update(playerPosition, delta);
    }
    if (this.racingDistrict) {
      this.racingDistrict.update(delta);
    }
    if (this.freeRoamBuffalo && !this.freeRoamBuffalo.isMounted) {
      this.freeRoamBuffalo.update(delta);
    }
    if (this.getTempleZone()) {
      this.getTempleZone().update(delta, player, audioManager, hud);
    }
    if (this.sportsComplex) {
      this.sportsComplex.update(delta, player, audioManager, hud);
    }
    if (this.clubZone) {
      this.clubZone.update(delta, player, audioManager, hud);
    }
    if (this.swimmingPoolZone) {
      this.swimmingPoolZone.update(delta, player, audioManager, hud);
    }
    if (this.casinoZone) {
      this.casinoZone.update(delta, player, audioManager, hud);
    }
  }

  /**
   * Fast query for building colliders
   */
  getBuildings() {
    return this.buildings;
  }

  /**
   * Access starter motorcycle
   */
  getMotorcycle() {
    return this.starterBike;
  }

  /**
   * Access BMW sports sedan
   */
  getBMW() {
    return this.bmw;
  }

  /**
   * Access Lamborghini Aventador SV supercar
   */
  getLamborghini() {
    return this.lamborghini;
  }

  /**
   * Access Moonlander 4x4 overland truck
   */
  getMoonlander() {
    return this.moonlander;
  }

  /**
   * Access military utility helicopter
   */
  getHelicopter() {
    return this.helicopter;
  }

  /**
   * Access Grand Hodal Racing District
   */
  getRacingDistrict() {
    return this.racingDistrict;
  }

  /**
   * Access rideable rescued Murrah buffalo
   */
  getBuffalo() {
    return this.freeRoamBuffalo;
  }

  getRescuedBuffalo() {
    return this.freeRoamBuffalo;
  }

  /**
   * Access 4-storey Govt High School Compound
   */
  getSchoolDistrict() {
    return this.schoolDistrict;
  }

  /**
   * Access surrounding ocean and boundary manager
   */
  getOcean() {
    return this.ocean;
  }

  /**
   * Access world props and destructibles
   */
  getProps() {
    return this.props;
  }

  /**
   * Access Kaali Murti Mandir Temple Zone
   */
  getTempleZone() {
    return this.buildings?.getTempleZone();
  }

  getSportsComplex() {
    return this.sportsComplex;
  }

  getClubZone() {
    return this.clubZone;
  }

  getSwimmingPoolZone() {
    return this.swimmingPoolZone;
  }

  getCasinoZone() {
    return this.casinoZone;
  }
}
