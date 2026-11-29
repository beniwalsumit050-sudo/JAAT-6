import * as THREE from 'three';

/**
 * Advanced procedural texture generators for realistic agricultural furrows,
 * granular soil, and countryside terrain in Hodal, Haryana.
 */
function createAgriculturalFurrowTexture(baseColor, stripeColor, speckleColor, isMustard = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // Base soil / crop fill
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 128, 128);

  // Agricultural plowed furrow stripes
  const stripeWidth = 8;
  for (let y = 0; y < 128; y += stripeWidth * 2) {
    ctx.fillStyle = stripeColor;
    ctx.fillRect(0, y, 128, stripeWidth);

    // Subtle furrow shadow edge
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, y + stripeWidth - 2, 128, 2);
  }

  // Add blossom / grain speckles
  const speckleCount = isMustard ? 480 : 260;
  for (let i = 0; i < speckleCount; i++) {
    const sx = Math.floor(Math.random() * 128);
    const sy = Math.floor(Math.random() * 128);
    ctx.fillStyle = Math.random() > 0.3 ? speckleColor : 'rgba(255,255,255,0.22)';
    ctx.fillRect(sx, sy, isMustard ? 2 : 1, isMustard ? 2 : 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createDetailedSoilTexture(c1, c2, c3) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = c1;
  ctx.fillRect(0, 0, 128, 128);

  // Gravel & sand particle noise
  for (let i = 0; i < 900; i++) {
    const x = Math.floor(Math.random() * 128);
    const y = Math.floor(Math.random() * 128);
    const r = Math.random();
    ctx.fillStyle = r > 0.6 ? c2 : (r > 0.3 ? c3 : 'rgba(0,0,0,0.12)');
    ctx.fillRect(x, y, 1, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Terrain creates the vast 2400m x 2400m open-world ground surface of Hodal,
 * Haryana, featuring extensive agricultural parcels (mustard blossoms, golden wheat,
 * plowed fields), village boundaries, earthen bunds (medhs), and tubewell irrigation.
 */
export class Terrain {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();

    this.initMasterGround();
    this.initAgriculturalPlots();
    this.initEmptyResidentialPlots();
    this.initTubeWells();

    this.scene.add(this.group);
  }

  initMasterGround() {
    // 2,400m x 2,400m master ground plane covering all Hodal districts, villages, and farmland
    const groundSize = 2400;
    const segments = 96;
    const groundGeo = new THREE.PlaneGeometry(groundSize, groundSize, segments, segments);
    groundGeo.rotateX(-Math.PI / 2);

    const pos = groundGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);

      let y = 0;
      // Gentle natural rolling Haryana topography outside core town
      const distFromChowk = Math.hypot(x, z);
      if (distFromChowk > 180) {
        y += Math.sin(x * 0.008) * Math.cos(z * 0.008) * 0.35;
      }
      pos.setY(i, y);
    }
    groundGeo.computeVertexNormals();

    const groundTex = createDetailedSoilTexture('#556b35', '#475a2b', '#6f8646');
    groundTex.repeat.set(160, 160);

    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.94,
      metalness: 0.03,
      color: 0x6e8749
    });

    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.receiveShadow = true;
    this.group.add(this.groundMesh);
  }

  /**
   * Extensive Haryana agricultural parcels:
   * - Brilliant yellow mustard fields (Sarson ke khet)
   * - Deep lush wheat rows (Gehun ke khet)
   * - Fallow / freshly plowed dark terracotta fields
   * - Spanning Northwest (Sondhad), Southwest (Bakasua/Ravia), East (Khirbi), Southeast (Hatana)
   */
  initAgriculturalPlots() {
    const plotsConfig = [
      // 1. Existing Legacy Core Plots (Preserved for Mission 1 & 2 proximity)
      { x: -110, z: -110, w: 90, h: 80, cropType: 'mustard', base: '#8fa82b', stripe: '#a3be34', speckle: '#fef08a' },
      { x: -110, z: -25, w: 85, h: 70, cropType: 'mustard', base: '#8fa82b', stripe: '#a9c438', speckle: '#fef08a' },
      { x: 30, z: -130, w: 95, h: 75, cropType: 'mustard', base: '#8fa82b', stripe: '#a3be34', speckle: '#facc15' },
      { x: -120, z: 65, w: 80, h: 85, cropType: 'wheat', base: '#436822', stripe: '#56802e', speckle: '#86a83e' },
      { x: -110, z: 155, w: 90, h: 75, cropType: 'wheat', base: '#3f6220', stripe: '#527c2b', speckle: '#86a83e' },
      { x: 35, z: 140, w: 100, h: 80, cropType: 'wheat', base: '#486d26', stripe: '#5c8632', speckle: '#94b348' },

      // 2. Northwest Zone (MDR-132 & Sondhad Agricultural Belt)
      { x: -320, z: -280, w: 180, h: 140, cropType: 'mustard', base: '#8ea728', stripe: '#a5c032', speckle: '#fef08a' },
      { x: -520, z: -340, w: 210, h: 160, cropType: 'wheat', base: '#3e631e', stripe: '#507a2a', speckle: '#82a53a' },
      { x: -380, z: -520, w: 190, h: 180, cropType: 'mustard', base: '#92ac2e', stripe: '#a7c336', speckle: '#fef08a' },
      { x: -680, z: -580, w: 260, h: 220, cropType: 'wheat', base: '#446824', stripe: '#588130', speckle: '#88ab40' },
      { x: -480, z: -780, w: 240, h: 180, cropType: 'mustard', base: '#8ea728', stripe: '#a5c032', speckle: '#facc15' },
      { x: -220, z: -740, w: 200, h: 160, cropType: 'fallow', base: '#5c462b', stripe: '#4a3720', speckle: '#7a6040' },

      // 3. Southwest Zone (MDR-131, Bakasua Patti & Ravia Patti Farmlands)
      { x: -280, z: 180, w: 170, h: 150, cropType: 'wheat', base: '#416620', stripe: '#537d2b', speckle: '#85a83d' },
      { x: -490, z: 120, w: 200, h: 170, cropType: 'mustard', base: '#90aa2a', stripe: '#a6c234', speckle: '#fef08a' },
      { x: -380, z: 360, w: 210, h: 180, cropType: 'fallow', base: '#584328', stripe: '#47341e', speckle: '#725a3a' },
      { x: -650, z: 380, w: 250, h: 200, cropType: 'wheat', base: '#3d611c', stripe: '#4f7828', speckle: '#7fa237' },
      { x: -840, z: 240, w: 220, h: 210, cropType: 'mustard', base: '#8ea728', stripe: '#a3be30', speckle: '#fef08a' },
      { x: -820, z: 520, w: 270, h: 230, cropType: 'wheat', base: '#436822', stripe: '#56802e', speckle: '#86a83e' },

      // 4. Far West / Punhana Highway Corridor
      { x: -950, z: -120, w: 240, h: 190, cropType: 'mustard', base: '#91ac2d', stripe: '#a8c437', speckle: '#fef08a' },
      { x: -1050, z: 180, w: 220, h: 210, cropType: 'fallow', base: '#5c452c', stripe: '#4b3621', speckle: '#775d3f' },
      { x: -740, z: -180, w: 200, h: 160, cropType: 'wheat', base: '#3f631f', stripe: '#517b29', speckle: '#84a73c' },

      // 5. Northeast Zone (Hodal-Hasanpur Road, Khirbi & Baptoili)
      { x: 380, z: -260, w: 210, h: 170, cropType: 'wheat', base: '#426721', stripe: '#557f2d', speckle: '#87aa3f' },
      { x: 620, z: -320, w: 240, h: 190, cropType: 'mustard', base: '#90aa2b', stripe: '#a5c133', speckle: '#fef08a' },
      { x: 520, z: -540, w: 220, h: 200, cropType: 'wheat', base: '#3c5f1a', stripe: '#4d7525', speckle: '#7da034' },
      { x: 820, z: -420, w: 260, h: 220, cropType: 'fallow', base: '#5a442a', stripe: '#48351f', speckle: '#785e40' },
      { x: 740, z: -140, w: 230, h: 180, cropType: 'mustard', base: '#92ac2e', stripe: '#a7c336', speckle: '#facc15' },

      // 6. Southeast Zone (Hatana, Karwan & Agra Canal Basin)
      { x: 320, z: 280, w: 180, h: 160, cropType: 'mustard', base: '#8fa82b', stripe: '#a3be34', speckle: '#fef08a' },
      { x: 540, z: 320, w: 220, h: 180, cropType: 'wheat', base: '#436822', stripe: '#56802e', speckle: '#86a83e' },
      { x: 440, z: 560, w: 230, h: 210, cropType: 'fallow', base: '#584227', stripe: '#47331d', speckle: '#755c3c' },
      { x: 740, z: 460, w: 250, h: 220, cropType: 'wheat', base: '#3e621d', stripe: '#507928', speckle: '#81a438' },
      { x: 880, z: 220, w: 240, h: 200, cropType: 'mustard', base: '#90aa2a', stripe: '#a6c234', speckle: '#fef08a' },
      { x: 680, z: 720, w: 270, h: 230, cropType: 'wheat', base: '#426721', stripe: '#557f2d', speckle: '#87aa3f' },

      // 7. North Peripheral Farmlands (Flanking Grand Hodal Speedway)
      { x: -320, z: -460, w: 190, h: 160, cropType: 'wheat', base: '#416620', stripe: '#537d2b', speckle: '#85a83d' },
      { x: 320, z: -460, w: 200, h: 170, cropType: 'mustard', base: '#91ac2d', stripe: '#a7c335', speckle: '#fef08a' },
      { x: -280, z: -720, w: 220, h: 180, cropType: 'fallow', base: '#5b452a', stripe: '#49351e', speckle: '#795e3e' },
      { x: 280, z: -720, w: 230, h: 180, cropType: 'wheat', base: '#3f631f', stripe: '#527c2a', speckle: '#84a73b' }
    ];

    plotsConfig.forEach((cfg) => {
      const geo = new THREE.PlaneGeometry(cfg.w, cfg.h, 16, 16);
      geo.rotateX(-Math.PI / 2);

      const tex = createAgriculturalFurrowTexture(
        cfg.base,
        cfg.stripe,
        cfg.speckle,
        cfg.cropType === 'mustard'
      );
      tex.repeat.set(Math.max(4, Math.floor(cfg.w / 6)), Math.max(4, Math.floor(cfg.h / 6)));

      const mat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.86,
        metalness: 0.04
      });

      const parcel = new THREE.Mesh(geo, mat);
      parcel.position.set(cfg.x, 0.08, cfg.z);
      parcel.receiveShadow = true;
      this.group.add(parcel);

      // Add raised earthen boundary ridges (Medhs)
      this.createFieldBund(cfg.x, cfg.z, cfg.w, cfg.h);
    });
  }

  createFieldBund(cx, cz, w, h) {
    const bundTex = createDetailedSoilTexture('#665134', '#524027', '#77603f');
    bundTex.repeat.set(Math.max(4, Math.floor(w / 14)), 1);

    const bundMat = new THREE.MeshStandardMaterial({
      map: bundTex,
      color: 0x665134,
      roughness: 0.95
    });

    const thickness = 0.95;
    const height = 0.44;

    const borders = [
      { x: cx, z: cz - h / 2, sx: w, sz: thickness },
      { x: cx, z: cz + h / 2, sx: w, sz: thickness },
      { x: cx - w / 2, z: cz, sx: thickness, sz: h },
      { x: cx + w / 2, z: cz, sx: thickness, sz: h },
    ];

    borders.forEach((b) => {
      const geo = new THREE.BoxGeometry(b.sx, height, b.sz);
      const mesh = new THREE.Mesh(geo, bundMat);
      mesh.position.set(b.x, height / 2 + 0.01, b.z);
      mesh.receiveShadow = true;
      mesh.castShadow = true;
      this.group.add(mesh);
    });
  }

  /**
   * Tubewell Irrigation Stations (Khet Ka Tubewell) dotted across rural sectors:
   * Small brick motor shed, open water discharge tank (Hauz), and irrigation channel.
   */
  initTubeWells() {
    const tubewellLocations = [
      { x: -210, z: -200, name: 'Sondhad Road Tubewell' },
      { x: -440, z: 260, name: 'Bakasua Patti Tubewell' },
      { x: 480, z: -220, name: 'Khirbi Farm Tubewell' },
      { x: 420, z: 420, name: 'Karwan Border Tubewell' }
    ];

    const brickMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9 });
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 });
    const waterMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.1, metalness: 0.6 });

    tubewellLocations.forEach((tw) => {
      const group = new THREE.Group();

      // 1. Brick Pump Motor Shed (4m x 3.5m x 3.2m)
      const shed = new THREE.Mesh(new THREE.BoxGeometry(4.0, 3.2, 3.5), brickMat);
      shed.position.set(0, 1.6, 0);
      shed.castShadow = true;
      shed.receiveShadow = true;
      group.add(shed);

      // Shed tin roof
      const roof = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.15, 4.0), concreteMat);
      roof.position.set(0, 3.25, 0);
      group.add(roof);

      // 2. Concrete Water Tank (Hauz)
      const tankWallMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
      const tankBase = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.8, 5.0), tankWallMat);
      tankBase.position.set(5.5, 0.4, 0);
      tankBase.castShadow = true;
      group.add(tankBase);

      const water = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 4.2), waterMat);
      water.position.set(5.5, 0.72, 0);
      group.add(water);

      // 3. Discharge Pipe
      const pipe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.12, 2.8, 12),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 })
      );
      pipe.rotateZ(Math.PI / 2);
      pipe.position.set(2.4, 1.2, 0);
      pipe.castShadow = true;
      group.add(pipe);

      group.position.set(tw.x, 0, tw.z);
      this.group.add(group);
    });
  }

  initEmptyResidentialPlots() {
    const residentialPlots = [
      // Central Hodal town sector plots
      { x: -35, z: -70, w: 26, h: 32, num: '101' },
      { x: -35, z: -35, w: 26, h: 32, num: '102' },
      { x: 35, z: -70, w: 28, h: 32, num: '103' },
      { x: 35, z: -35, w: 28, h: 32, num: '104' },
      { x: -35, z: 35, w: 26, h: 30, num: '105' },
      { x: 35, z: 35, w: 28, h: 30, num: '106' },

      // Expanding Town Sectors near NH-19 Bypass
      { x: -65, z: -150, w: 28, h: 34, num: '201' },
      { x: -65, z: -190, w: 28, h: 34, num: '202' },
      { x: 110, z: 45, w: 30, h: 35, num: '301' },
      { x: 110, z: 85, w: 30, h: 35, num: '302' },
    ];

    const plotSoilTex = createDetailedSoilTexture('#b89a74', '#997c58', '#caa982');
    plotSoilTex.repeat.set(4, 4);

    const soilMat = new THREE.MeshStandardMaterial({
      map: plotSoilTex,
      color: 0xb89a74,
      roughness: 0.95
    });

    const chalkMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });

    residentialPlots.forEach((p) => {
      // Cleared sandy earthen floor
      const soilGeo = new THREE.PlaneGeometry(p.w, p.h);
      soilGeo.rotateX(-Math.PI / 2);
      const soilMesh = new THREE.Mesh(soilGeo, soilMat);
      soilMesh.position.set(p.x, 0.07, p.z);
      soilMesh.receiveShadow = true;
      this.group.add(soilMesh);

      // Crisp chalk boundary markings
      const lineGeo = new THREE.EdgesGeometry(soilGeo);
      const line = new THREE.LineSegments(lineGeo, chalkMat);
      line.position.set(p.x, 0.09, p.z);
      this.group.add(line);
    });
  }
}
