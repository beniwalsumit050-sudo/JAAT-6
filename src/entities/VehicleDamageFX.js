import * as THREE from 'three';

/**
 * VehicleDamageFX manages procedural smoke, fire, and collision spark particles
 * for damaged vehicles (BMW, Motorcycle, civilian traffic cars).
 */
export class VehicleDamageFX {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.particles = [];
    this.emitTimer = 0;
  }

  /**
   * Spawn a burst of metallic collision or gunfire sparks
   */
  spawnSparks(position, count = 8, color = 0xfacc15) {
    const sparkGeo = new THREE.BoxGeometry(0.06, 0.06, 0.06);
    const sparkMat = new THREE.MeshBasicMaterial({ color });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(sparkGeo, sparkMat);
      mesh.position.copy(position);

      const angle = Math.random() * Math.PI * 2;
      const speed = 2.5 + Math.random() * 4.5;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.random() * 3.5 + 1.2,
        Math.sin(angle) * speed
      );

      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel,
        gravity: -9.8,
        life: 0.28 + Math.random() * 0.15,
        maxLife: 0.4,
        type: 'spark'
      });
    }
  }

  /**
   * Spawn wood / debris splinter burst for destroyed props
   */
  spawnDebris(position, count = 10, color = 0x854d0e) {
    const debrisGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
    const debrisMat = new THREE.MeshStandardMaterial({ color, roughness: 0.9 });

    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(debrisGeo, debrisMat);
      mesh.position.copy(position);

      const angle = Math.random() * Math.PI * 2;
      const speed = 2.0 + Math.random() * 3.5;
      const vel = new THREE.Vector3(
        Math.cos(angle) * speed,
        Math.random() * 4.0 + 2.0,
        Math.sin(angle) * speed
      );

      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel,
        gravity: -12.0,
        life: 0.5 + Math.random() * 0.3,
        maxLife: 0.8,
        type: 'debris'
      });
    }
  }

  /**
   * Emit smoke and flame puffs based on vehicle damage state
   */
  emitDamagePuff(worldPos, damageState) {
    if (damageState === 'PRISTINE') return;

    const isCritical = damageState === 'CRITICAL' || damageState === 'DISABLED';
    const count = isCritical ? 2 : 1;

    for (let i = 0; i < count; i++) {
      const isFire = isCritical && Math.random() > 0.45;
      const color = isFire
        ? (Math.random() > 0.5 ? 0xf97316 : 0xef4444)
        : (isCritical ? 0x18181b : 0x94a3b8);

      const size = isFire ? (0.16 + Math.random() * 0.14) : (0.24 + Math.random() * 0.2);
      const geo = new THREE.DodecahedronGeometry(size, 0);
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: isFire ? 0.9 : (isCritical ? 0.75 : 0.55)
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(
        worldPos.x + (Math.random() - 0.5) * 0.4,
        worldPos.y + (Math.random() - 0.5) * 0.2,
        worldPos.z + (Math.random() - 0.5) * 0.4
      );

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * (isFire ? 0.8 : 0.5),
        isFire ? (1.8 + Math.random() * 1.5) : (1.4 + Math.random() * 1.2),
        (Math.random() - 0.5) * (isFire ? 0.8 : 0.5)
      );

      this.group.add(mesh);
      this.particles.push({
        mesh,
        vel,
        gravity: isFire ? -0.5 : 0.2, // smoke drifts slightly upwards
        life: isFire ? 0.25 : (0.55 + Math.random() * 0.35),
        maxLife: isFire ? 0.25 : 0.9,
        growRate: isFire ? 0.8 : 1.8,
        type: isFire ? 'fire' : 'smoke'
      });
    }
  }

  /**
   * Update particle kinematics and life
   */
  update(delta) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= delta;

      if (p.life <= 0) {
        this.group.remove(p.mesh);
        p.mesh.geometry.dispose();
        if (Array.isArray(p.mesh.material)) {
          p.mesh.material.forEach(m => m.dispose());
        } else {
          p.mesh.material.dispose();
        }
        this.particles.splice(i, 1);
        continue;
      }

      // Kinematics
      p.vel.y += (p.gravity || 0) * delta;
      p.mesh.position.addScaledVector(p.vel, delta);

      // Growth and fade
      if (p.growRate) {
        const scale = 1.0 + (1.0 - p.life / p.maxLife) * p.growRate;
        p.mesh.scale.set(scale, scale, scale);
      }

      if (p.mesh.material.transparent) {
        p.mesh.material.opacity = Math.max(0, p.life / p.maxLife) * (p.type === 'fire' ? 0.9 : 0.65);
      }
    }
  }

  clear() {
    for (const p of this.particles) {
      this.group.remove(p.mesh);
      p.mesh.geometry.dispose();
      p.mesh.material.dispose();
    }
    this.particles = [];
  }
}
