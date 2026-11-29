import * as THREE from 'three';

/**
 * Ocean surrounds the 2,400m x 2,400m Hodal open world with a vast 6,000m x 6,000m
 * deep blue ocean, featuring animated specular waves and sloped sandy coastlines
 * ensuring seamless transition without voids or vertical drop-offs.
 */
export class Ocean {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.time = 0;

    this.waterLevel = -1.2; // Safe water elevation below all roads and inland terrain (Y = 0 to 0.35m)
    this.worldBounds = 1200; // Half-width of playable land
    this.oceanSize = 6000;   // Extends from -3000 to +3000

    this.initOceanWater();
    this.initShorelineCoast();

    this.scene.add(this.group);
  }

  /**
   * 6,000m x 6,000m animated specular ocean surface
   */
  initOceanWater() {
    const segments = 120;
    this.waterGeo = new THREE.PlaneGeometry(this.oceanSize, this.oceanSize, segments, segments);
    this.waterGeo.rotateX(-Math.PI / 2);

    this.initialY = new Float32Array(this.waterGeo.attributes.position.count);
    const pos = this.waterGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      this.initialY[i] = pos.getY(i);
    }

    // Procedural wave normal / foam texture
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 128, 128);

    // Wave ripples
    for (let i = 0; i < 400; i++) {
      const rx = Math.random() * 128;
      const ry = Math.random() * 128;
      ctx.fillStyle = Math.random() > 0.4 ? 'rgba(255, 255, 255, 0.22)' : 'rgba(2, 132, 199, 0.4)';
      ctx.fillRect(rx, ry, 2 + Math.random() * 3, 1);
    }

    const waveTex = new THREE.CanvasTexture(canvas);
    waveTex.wrapS = THREE.RepeatWrapping;
    waveTex.wrapT = THREE.RepeatWrapping;
    waveTex.repeat.set(80, 80);

    this.waterMat = new THREE.MeshStandardMaterial({
      color: 0x0369a1, // Deep Ocean Blue
      roughness: 0.16,
      metalness: 0.62,
      map: waveTex,
      transparent: true,
      opacity: 0.94
    });

    this.waterMesh = new THREE.Mesh(this.waterGeo, this.waterMat);
    this.waterMesh.position.set(0, this.waterLevel, 0);
    this.waterMesh.receiveShadow = true;
    this.group.add(this.waterMesh);
  }

  /**
   * Coastal shoreline transition slopes around the 4 borders of Hodal
   * Slopes smoothly from Y = 0.05m (land) down to Y = -1.25m (ocean)
   */
  initShorelineCoast() {
    const sandMat = new THREE.MeshStandardMaterial({
      color: 0xd4a373, // Warm sandy shoreline
      roughness: 0.92,
      metalness: 0.05
    });

    const wetSandMat = new THREE.MeshStandardMaterial({
      color: 0x8a6237, // Wet tidal sand
      roughness: 0.38,
      metalness: 0.2
    });

    const slopeWidth = 55; // 55 meters wide natural beach slope
    const coastLength = 2400;

    // 1. North Coast (Z = -1200)
    this.createCoastSlope(0, -1175, coastLength, slopeWidth, 0, sandMat, wetSandMat);

    // 2. South Coast (Z = +1200)
    this.createCoastSlope(0, 1175, coastLength, slopeWidth, Math.PI, sandMat, wetSandMat);

    // 3. West Coast (X = -1200)
    this.createCoastSlope(-1175, 0, slopeWidth, coastLength, Math.PI / 2, sandMat, wetSandMat);

    // 4. East Coast (X = +1200)
    this.createCoastSlope(1175, 0, slopeWidth, coastLength, -Math.PI / 2, sandMat, wetSandMat);
  }

  createCoastSlope(x, z, width, length, rotationY, sandMat, wetSandMat) {
    const group = new THREE.Group();

    // Sandy gentle slope plane
    const beachGeo = new THREE.PlaneGeometry(width, length, 12, 24);
    beachGeo.rotateX(-Math.PI / 2);

    // Slope vertices down towards the water
    const pos = beachGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const pz = pos.getZ(i);
      // Normalized slope across depth
      const t = Math.max(0, Math.min(1, (pz + length / 2) / length));
      const elevation = (1 - t) * 0.05 + t * (this.waterLevel - 0.15);
      pos.setY(i, elevation);
    }
    beachGeo.computeVertexNormals();

    const beachMesh = new THREE.Mesh(beachGeo, sandMat);
    beachMesh.receiveShadow = true;
    group.add(beachMesh);

    // Wet shoreline foam rim at water contact
    const rimGeo = new THREE.PlaneGeometry(width, 6);
    rimGeo.rotateX(-Math.PI / 2);
    const rimMesh = new THREE.Mesh(rimGeo, wetSandMat);
    rimMesh.position.set(0, this.waterLevel + 0.02, length / 2 - 3);
    rimMesh.receiveShadow = true;
    group.add(rimMesh);

    group.position.set(x, 0, z);
    group.rotation.y = rotationY;
    this.group.add(group);
  }

  /**
   * Animated specular wave swell & ripples
   */
  update(delta) {
    this.time += delta * 1.5;

    const pos = this.waterGeo.attributes.position;
    const count = pos.count;
    const waveFreq = 0.015;
    const waveAmp = 0.35;

    for (let i = 0; i < count; i += 4) { // Update every 4th vertex for 60fps performance
      const x = pos.getX(i);
      const z = pos.getZ(i);

      // Don't displace center inland water
      const distFromCenter = Math.max(Math.abs(x), Math.abs(z));
      if (distFromCenter < 1180) continue;

      const wave1 = Math.sin(x * waveFreq + this.time) * Math.cos(z * waveFreq * 0.8 + this.time * 0.7);
      const wave2 = Math.sin((x + z) * waveFreq * 0.5 + this.time * 1.2) * 0.5;

      pos.setY(i, this.initialY[i] + (wave1 + wave2) * waveAmp);
    }
    pos.needsUpdate = true;

    // Drift wave texture
    if (this.waterMat.map) {
      this.waterMat.map.offset.x = (this.time * 0.012) % 1;
      this.waterMat.map.offset.y = (this.time * 0.008) % 1;
    }
  }

  /**
   * Check vehicle or player boundary proximity to ocean
   * @param {THREE.Vector3} position
   * @returns {{ isNearEdge: boolean, isWaterDrag: boolean, isRepulsed: boolean, repulsionVec: THREE.Vector3 }}
   */
  checkBoundary(position) {
    const absX = Math.abs(position.x);
    const absZ = Math.abs(position.z);
    const maxCoord = Math.max(absX, absZ);

    const isNearEdge = maxCoord > 1150;
    const isWaterDrag = maxCoord > 1175;
    const isRepulsed = maxCoord > 1192;

    const repulsionVec = new THREE.Vector3();
    if (isRepulsed) {
      // Repulsion force pushing inward towards Hodal center (0, 0)
      if (absX > 1192) repulsionVec.x = position.x > 0 ? -1 : 1;
      if (absZ > 1192) repulsionVec.z = position.z > 0 ? -1 : 1;
      repulsionVec.normalize();
    }

    return {
      isNearEdge,
      isWaterDrag,
      isRepulsed,
      repulsionVec,
      maxCoord
    };
  }
}
