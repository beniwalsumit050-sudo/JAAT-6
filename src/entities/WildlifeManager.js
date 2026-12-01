import * as THREE from 'three';

/**
 * WildlifeManager
 * ---------------
 * Manages ambient rural Haryana wildlife (Murrah buffalo, cattle, dogs, birds)
 * across verified farmland and village outskirts with strict mobile/desktop caps,
 * 145m LOD culling, and bounded non-violent player-flee/return behaviour.
 */

export const WILDLIFE_LIMITS = {
  mobile:  { large: 4, dogs: 3, birds: 6 },
  desktop: { large: 8, dogs: 5, birds: 12 }
};

export const WILDLIFE_STATES = ['IDLE', 'WANDER', 'GRAZE', 'REST', 'FLEE', 'RETURN'];

export const RURAL_SPAWN_ZONES = [
  { id: 'sarson_west',  x: -95,  z: 85,  radius: 18 },
  { id: 'gehun_south',  x: 65,   z: 135, radius: 18 },
  { id: 'dairy_west',   x: -140, z: -90, radius: 16 },
  { id: 'bakasua_out',  x: -555, z: 115, radius: 16 },
  { id: 'khirbi_farm',  x: 620,  z: -70, radius: 18 }
];

export class WildlifeManager {
  constructor(scene = null, options = {}) {
    this.scene = scene;
    const isMobile = options.isMobile ?? (typeof window !== 'undefined' && (
      /Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent) ||
      (window.innerWidth <= 844 && window.innerHeight <= 420)
    ));
    this.isMobile = isMobile;
    this.limits = isMobile ? WILDLIFE_LIMITS.mobile : WILDLIFE_LIMITS.desktop;
    this.animals = [];

    this.initWildlife();
  }

  initWildlife() {
    // 1. Large animals (Buffalo & Cattle)
    for (let i = 0; i < this.limits.large; i++) {
      const zone = RURAL_SPAWN_ZONES[i % RURAL_SPAWN_ZONES.length];
      this.spawnAnimal(i % 2 === 0 ? 'BUFFALO' : 'CATTLE', zone, i);
    }
    // 2. Village Dogs
    for (let i = 0; i < this.limits.dogs; i++) {
      const zone = RURAL_SPAWN_ZONES[(i + 3) % RURAL_SPAWN_ZONES.length];
      this.spawnAnimal('DOG', zone, i);
    }
    // 3. Ambient Birds
    for (let i = 0; i < this.limits.birds; i++) {
      const zone = RURAL_SPAWN_ZONES[i % RURAL_SPAWN_ZONES.length];
      this.spawnAnimal('BIRD', zone, i);
    }
  }

  spawnAnimal(kind, zone, idx) {
    const angle = (idx * 1.7) % (Math.PI * 2);
    const dist = 3 + (idx % 4) * 2.5;
    const home = new THREE.Vector3(
      zone.x + Math.cos(angle) * dist,
      kind === 'BIRD' ? 4.5 + (idx % 3) * 1.2 : 0.12,
      zone.z + Math.sin(angle) * dist
    );

    let mesh = null;
    if (this.scene) {
      const color = kind === 'BUFFALO' ? 0x1e293b : (kind === 'CATTLE' ? 0xf8fafc : (kind === 'DOG' ? 0x92400e : 0x475569));
      const size = kind === 'BIRD' ? [0.25, 0.12, 0.3] : (kind === 'DOG' ? [0.4, 0.45, 0.8] : [0.9, 1.0, 1.7]);
      mesh = new THREE.Mesh(
        new THREE.BoxGeometry(size[0], size[1], size[2]),
        new THREE.MeshStandardMaterial({ color, roughness: 0.8 })
      );
      mesh.position.copy(home);
      this.scene.add(mesh);
    }

    this.animals.push({
      id: `${kind}_${idx}`,
      kind,
      homePosition: home.clone(),
      position: home.clone(),
      maxRadius: zone.radius,
      state: kind === 'BIRD' ? 'WANDER' : 'GRAZE',
      stateTimer: (idx % 5) * 1.1,
      heading: angle,
      speed: kind === 'BIRD' ? 3.2 : (kind === 'DOG' ? 1.8 : 0.9),
      mesh
    });
  }

  update(delta, playerPos = null) {
    const dt = Math.min(delta, 0.1);
    for (const a of this.animals) {
      const distToPlayer = playerPos ? a.position.distanceTo(playerPos) : 999;

      // 145m LOD culling
      if (a.mesh) a.mesh.visible = distToPlayer <= 145.0;
      if (distToPlayer > 145.0) continue;

      // Flee if player approaches closely
      if (distToPlayer < 6.0 && a.kind !== 'BIRD') {
        a.state = 'FLEE';
        a.heading = Math.atan2(a.position.x - playerPos.x, a.position.z - playerPos.z);
      } else if (a.state === 'FLEE' && distToPlayer > 12.0) {
        a.state = 'RETURN';
      }

      const distFromHome = a.position.distanceTo(a.homePosition);
      if (distFromHome > a.maxRadius && a.state !== 'FLEE') {
        a.state = 'RETURN';
      }

      if (a.state === 'RETURN') {
        a.heading = Math.atan2(a.homePosition.x - a.position.x, a.homePosition.z - a.position.z);
        a.position.x += Math.sin(a.heading) * a.speed * dt;
        a.position.z += Math.cos(a.heading) * a.speed * dt;
        if (distFromHome < 2.0) a.state = a.kind === 'BIRD' ? 'WANDER' : 'GRAZE';
      } else if (a.state === 'FLEE' || a.state === 'WANDER') {
        const mult = a.state === 'FLEE' ? 2.2 : 1.0;
        a.position.x += Math.sin(a.heading) * a.speed * mult * dt;
        a.position.z += Math.cos(a.heading) * a.speed * mult * dt;
      }

      if (a.mesh) {
        a.mesh.position.copy(a.position);
        a.mesh.rotation.y = a.heading;
      }
    }
  }

  dispose() {
    for (const a of this.animals) {
      if (a.mesh) {
        if (a.mesh.parent) a.mesh.parent.remove(a.mesh);
        a.mesh.geometry?.dispose();
        a.mesh.material?.dispose();
      }
    }
    this.animals = [];
  }
}
