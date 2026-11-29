import * as THREE from 'three';

/**
 * SkyAndLighting creates an authentic Golden Hour / Sunset atmosphere:
 * - Rich sunset sky dome with multi-stop horizon gradient
 * - Low-angle warm golden sun with soft PCF shadows
 * - Procedural drifting cumulus sunset clouds
 * - Sun corona halo and atmospheric dust motes
 */
export class SkyAndLighting {
  constructor(scene) {
    this.scene = scene;
    this.cloudMeshes = [];
    this.initLighting();
    this.initSky();
    this.initSunsetClouds();
    this.initAtmosphericParticles();
  }

  initLighting() {
    // 1. Hemisphere light (Warm golden sky bounce + deep earth ground bounce)
    this.hemiLight = new THREE.HemisphereLight(0xffcaa0, 0x473322, 0.85);
    this.hemiLight.position.set(0, 100, 0);
    this.scene.add(this.hemiLight);

    // 2. Ambient light for baseline warmth
    this.ambientLight = new THREE.AmbientLight(0xffecd2, 0.45);
    this.scene.add(this.ambientLight);

    // 3. Directional Sun Light: Low golden-hour angle (~22 degrees above horizon)
    // Casts long, cinematic shadows across NH-19 and farmlands
    this.sunLight = new THREE.DirectionalLight(0xffaa44, 2.4);
    this.sunLight.position.set(160, 65, 120);
    this.sunLight.castShadow = true;

    // Shadow map tuning optimized for Intel i5 / MX330
    this.sunLight.shadow.mapSize.width = 2048;
    this.sunLight.shadow.mapSize.height = 2048;
    this.sunLight.shadow.camera.near = 1.0;
    this.sunLight.shadow.camera.far = 500;

    // Orthographic shadow camera bounds
    const shadowDist = 150;
    this.sunLight.shadow.camera.left = -shadowDist;
    this.sunLight.shadow.camera.right = shadowDist;
    this.sunLight.shadow.camera.top = shadowDist;
    this.sunLight.shadow.camera.bottom = -shadowDist;
    this.sunLight.shadow.bias = -0.0003;

    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);
  }

  initSky() {
    // Inverted hemisphere dome for golden sunset atmosphere (scaled for 2400m world)
    const skyGeo = new THREE.SphereGeometry(2400, 36, 28);
    const count = skyGeo.attributes.position.count;
    const colors = new Float32Array(count * 3);
    const pos = skyGeo.attributes.position;

    // Sunset gradient color palette
    const zenithColor = new THREE.Color(0x1e3a8a);   // Deep dusk twilight blue
    const midSkyColor = new THREE.Color(0xd97706);   // Rich amber sunset
    const horizonColor = new THREE.Color(0xfb923c);  // Brilliant golden peach
    const sunGlowColor = new THREE.Color(0xfef08a);  // Golden yellow haze
    const groundHaze = new THREE.Color(0x78350f);    // Deep earthen silhouette

    for (let i = 0; i < count; i++) {
      const y = pos.getY(i);
      const normalizedY = y / 2400; // -1 to 1

      const col = new THREE.Color();
      if (normalizedY > 0) {
        if (normalizedY > 0.4) {
          // Transition from amber to dusk blue
          const t = (normalizedY - 0.4) / 0.6;
          col.lerpColors(midSkyColor, zenithColor, Math.pow(t, 0.7));
        } else {
          // Low horizon sunset glow
          const t = normalizedY / 0.4;
          col.lerpColors(sunGlowColor, midSkyColor, Math.pow(t, 0.8));
        }
      } else {
        col.lerpColors(horizonColor, groundHaze, Math.min(1.0, Math.abs(normalizedY) * 2));
      }

      colors[i * 3 + 0] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
    }

    skyGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const skyMat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.BackSide,
      fog: false
    });

    this.skyDome = new THREE.Mesh(skyGeo, skyMat);
    this.scene.add(this.skyDome);

    // Glowing Sun Disc with Corona Glow
    const sunGroup = new THREE.Group();

    // Inner bright core
    const sunCoreGeo = new THREE.CircleGeometry(22, 32);
    const sunCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfffbeb,
      side: THREE.DoubleSide,
      fog: false
    });
    const sunCore = new THREE.Mesh(sunCoreGeo, sunCoreMat);
    sunGroup.add(sunCore);

    // Outer soft golden corona
    const coronaGeo = new THREE.CircleGeometry(55, 32);
    const coronaMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.38,
      side: THREE.DoubleSide,
      fog: false
    });
    const corona = new THREE.Mesh(coronaGeo, coronaMat);
    corona.position.z = -0.5;
    sunGroup.add(corona);

    sunGroup.position.set(380, 150, 280);
    sunGroup.lookAt(0, 0, 0);
    this.scene.add(sunGroup);
  }

  /**
   * Procedural billowing sunset clouds drifting at high altitude
   */
  initSunsetClouds() {
    this.cloudsGroup = new THREE.Group();

    const cloudPuffMat = new THREE.MeshStandardMaterial({
      color: 0xfde68a, // Soft golden-pink sunset illuminated clouds
      roughness: 0.9,
      flatShading: true,
      transparent: true,
      opacity: 0.88,
      fog: false
    });

    const puffGeo = new THREE.DodecahedronGeometry(1, 1);

    // Create 16 cloud clusters scattered at altitude y=110 to 140
    for (let c = 0; c < 16; c++) {
      const cluster = new THREE.Group();
      const puffCount = 5 + Math.floor(Math.random() * 4);

      for (let p = 0; p < puffCount; p++) {
        const puff = new THREE.Mesh(puffGeo, cloudPuffMat);
        const radius = 12 + Math.random() * 10;
        puff.scale.set(radius, radius * 0.45, radius * 0.8);
        puff.position.set(
          (p - puffCount / 2) * 11 + (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4,
          (Math.random() - 0.5) * 10
        );
        cluster.add(puff);
      }

      cluster.position.set(
        (Math.random() - 0.5) * 700,
        115 + Math.random() * 25,
        (Math.random() - 0.5) * 700
      );

      this.cloudMeshes.push(cluster);
      this.cloudsGroup.add(cluster);
    }

    this.scene.add(this.cloudsGroup);
  }

  /**
   * Atmospheric golden dust motes drifting in the evening air
   */
  initAtmosphericParticles() {
    const particleCount = 180;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      positions[i * 3 + 0] = (Math.random() - 0.5) * 140;
      positions[i * 3 + 1] = 1.0 + Math.random() * 18;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 140;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    // Warm golden glistening particles
    const mat = new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.28,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending
    });

    this.particles = new THREE.Points(geo, mat);
    this.scene.add(this.particles);
  }

  /**
   * Update sun tracking, drifting clouds, and floating dust motes
   */
  update(playerPosition, delta = 0.016) {
    // 1. Keep directional light target near player
    if (playerPosition) {
      this.sunLight.position.set(
        playerPosition.x + 140,
        65,
        playerPosition.z + 100
      );
      this.sunLight.target.position.copy(playerPosition);
      this.sunLight.target.updateMatrixWorld();

      if (this.skyDome) {
        this.skyDome.position.copy(playerPosition);
      }

      // Re-center dust particles around player
      if (this.particles) {
        this.particles.position.copy(playerPosition);
      }
    }

    // 2. Drift clouds slowly with the evening wind
    for (let i = 0; i < this.cloudMeshes.length; i++) {
      const c = this.cloudMeshes[i];
      c.position.x += delta * 2.5;
      if (c.position.x > 400) {
        c.position.x = -400;
      }
    }
  }
}
