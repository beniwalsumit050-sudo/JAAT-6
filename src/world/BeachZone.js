import * as THREE from 'three';
import { ENTERTAINMENT_CONFIG } from './EntertainmentConfig.js';

/**
 * BeachZone
 * ---------
 * Lightweight procedural beach environment along Hodal's southern coastline:
 * - Beach umbrellas, sun loungers, towels, volleyball court, lifeguard stand, and night lanterns.
 * - Interactive Beach Volleyball & Relaxation mini-activities.
 */
export class BeachZone {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.center = new THREE.Vector3(
      ENTERTAINMENT_CONFIG.beachCenter.x,
      0.05,
      ENTERTAINMENT_CONFIG.beachCenter.z
    );

    this.loungers = [];
    this.lanternLights = [];
    this.isNight = false;

    // Volleyball mini-game state
    this.volleyball = {
      active: false,
      playerScore: 0,
      npcScore: 0,
      targetScore: 5,
      ballMesh: null,
      courtCenter: new THREE.Vector3(this.center.x + 16, 0.08, this.center.z - 6),
      velocity: new THREE.Vector3(0, 0, 0)
    };

    this.initBeachProps();
    this.scene.add(this.group);
  }

  initBeachProps() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.8 });
    const fabricMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 });
    const umbrellaColors = [0xef4444, 0x3b82f6, 0xf59e0b, 0x10b981];

    const poleGeo = new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8);
    const canopyGeo = new THREE.ConeGeometry(1.5, 0.65, 8);
    const loungerGeo = new THREE.BoxGeometry(0.85, 0.16, 2.0);

    for (let i = 0; i < 6; i++) {
      const x = this.center.x - 18 + i * 6.0;
      const z = this.center.z - 4 + (i % 2) * 2.5;

      const pole = new THREE.Mesh(poleGeo, woodMat);
      pole.position.set(x, 1.2, z);
      this.group.add(pole);

      const canopyMat = new THREE.MeshStandardMaterial({
        color: umbrellaColors[i % umbrellaColors.length],
        roughness: 0.6,
        side: THREE.DoubleSide
      });
      const canopy = new THREE.Mesh(canopyGeo, canopyMat);
      canopy.position.set(x, 2.35, z);
      this.group.add(canopy);

      const lounger = new THREE.Mesh(loungerGeo, fabricMat);
      lounger.position.set(x + 1.1, 0.2, z + 0.3);
      this.group.add(lounger);
      this.loungers.push(lounger.position.clone());
    }

    // Volleyball net & ball
    const vc = this.volleyball.courtCenter;
    const netPostGeo = new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8);
    const leftPost = new THREE.Mesh(netPostGeo, woodMat);
    leftPost.position.set(vc.x - 4.5, 1.25, vc.z);
    const rightPost = new THREE.Mesh(netPostGeo, woodMat);
    rightPost.position.set(vc.x + 4.5, 1.25, vc.z);
    const netMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(9.0, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0, wireframe: true })
    );
    netMesh.position.set(vc.x, 1.9, vc.z);
    this.group.add(leftPost, rightPost, netMesh);

    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    ball.position.set(vc.x, 1.2, vc.z + 2.0);
    this.group.add(ball);
    this.volleyball.ballMesh = ball;
  }

  startVolleyball() {
    this.volleyball.active = true;
    this.volleyball.playerScore = 0;
    this.volleyball.npcScore = 0;
    this.volleyball.velocity.set(0, 4.5, -3.5);
    return true;
  }

  hitVolleyball() {
    if (!this.volleyball.active) this.startVolleyball();
    this.volleyball.playerScore += 1;
    this.volleyball.velocity.set((Math.random() - 0.5) * 2.0, 5.2, -4.0);
    if (this.volleyball.playerScore >= this.volleyball.targetScore) {
      this.volleyball.active = false;
      return { finished: true, playerScore: this.volleyball.playerScore };
    }
    return { finished: false, playerScore: this.volleyball.playerScore };
  }

  update(delta) {
    if (!this.volleyball.active || !this.volleyball.ballMesh) return;
    const b = this.volleyball.ballMesh;
    this.volleyball.velocity.y -= 9.8 * delta;
    b.position.addScaledVector(this.volleyball.velocity, delta);
    if (b.position.y < 0.3) {
      b.position.y = 0.3;
      this.volleyball.velocity.y = Math.abs(this.volleyball.velocity.y) * 0.65;
      this.volleyball.velocity.z *= -0.8;
    }
  }

  updateAtmosphere(isNight) {
    this.isNight = Boolean(isNight);
    for (const light of this.lanternLights) {
      light.intensity = this.isNight ? 1.5 : 0;
    }
  }

  dispose() {
    if (this.group.parent) this.group.parent.remove(this.group);
    this.group.traverse(obj => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
        else obj.material.dispose();
      }
    });
  }
}
