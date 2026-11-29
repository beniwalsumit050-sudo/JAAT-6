import * as THREE from 'three';

/**
 * JAAT-6 – Milestone 4.2: Helicopter Flight, Mounted Guns & Aerial Combat System
 * 
 * Complete procedural military utility helicopter featuring:
 * - Detailed aerodynamic fuselage, cockpit bubble, seating, landing skids, tail boom, stabilizers
 * - Animated 4-blade main rotor and 2-blade tail rotor with realistic motion blur discs
 * - Full 3D flight physics model: vertical collective (Space/Ctrl), cyclic pitch (W/S), cyclic roll (A/D),
 *   yaw rudder (Q/E), flight stabilization, auto-hover, ground landing detection and building collision
 * - Aimable chin-mounted machine gun turret tracking screen-center reticle with rapid auto-fire (ENTER)
 * - Navigation lights, rotating searchlight, and rotor-wash ground dust motes
 */
export class Helicopter {
  constructor(scene, spawnPosition = new THREE.Vector3(32, 0.15, -26), spawnHeading = -Math.PI / 2) {
    this.scene = scene;
    this.spawnPosition = spawnPosition.clone();
    this.position = spawnPosition.clone();
    this.heading = spawnHeading; // Yaw in radians

    // Flight Kinematics & Attributes
    this.velocity = new THREE.Vector3(0, 0, 0);
    this.pitch = 0; // Tilt nose down (-) or up (+)
    this.roll = 0;  // Bank left (+) or right (-)
    this.targetPitch = 0;
    this.targetRoll = 0;
    this.rotorRpm = 0.0; // 0.0 to 1.0 (engine power)
    this.collective = 0.0; // Lift command

    // Flight Constants
    this.groundY = 0.15; // Skid level on ground
    this.maxAltitude = 145.0; // Ceiling
    this.maxHorizontalSpeed = 38.0; // ~137 km/h normal, ~175 km/h boosted
    this.maxVerticalSpeed = 14.0; // ~50 km/h climb/descent
    this.turnSpeed = 1.85; // Yaw rotation speed rad/s
    this.horizontalAccel = 24.0; // Cyclic acceleration m/s^2
    this.verticalAccel = 18.0;   // Collective acceleration m/s^2
    this.dragCoeff = 0.982;
    this.collisionRadius = 3.6;
    this.isBoosting = false;

    // Flight States: 'GROUNDED', 'SPOOLING_UP', 'HOVER', 'CRUISE', 'LANDING', 'SPOOLING_DOWN'
    this.flightState = 'GROUNDED';
    this.isMounted = false;
    this.mountedPlayer = null;
    this.interactionDistance = 4.8;
    this.touchdownCooldown = 0;

    // Mounted Minigun System
    this.mountedGunAmmo = 500;
    this.maxGunAmmo = 500;
    this.gunFireRate = 0.082; // ~730 RPM
    this.gunCooldown = 0;
    this.gunDamage = 45; // Rapidly neutralizes farmland guards in 2-3 hits
    this.gunRange = 260.0;
    this.gunRecoilOffset = 0;

    // Tracers & FX
    this.activeTracers = [];
    this.activeImpactSparks = [];
    this.activeDustMotes = [];
    this.strobeTimer = 0;
    this.strobeState = false;

    // 3D Model Hierarchy
    this.mesh = new THREE.Group();
    this.heliBody = new THREE.Group();
    this.mesh.add(this.heliBody);

    this.initMaterials();
    this.initHelicopterModel();
    this.initMountedGunTurret();
    this.initVisualFX();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);
  }

  initMaterials() {
    // Military Gunship Olive-Charcoal PBR
    this.hullMat = new THREE.MeshStandardMaterial({
      color: 0x222a24,
      roughness: 0.45,
      metalness: 0.4
    });

    // Dark Steel Accents & Engine Trim
    this.darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x111618,
      roughness: 0.35,
      metalness: 0.85
    });

    // Chrome / Silver Skid Tubes
    this.chromeMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.25,
      metalness: 0.95
    });

    // Cockpit Tinted Aero Glass
    this.glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.1,
      metalness: 0.9,
      transparent: true,
      opacity: 0.52
    });

    // Interior Cockpit Charcoal
    this.interiorMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.6
    });

    // Rotor Blades (Matte Carbon Fiber)
    this.bladeMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.5,
      metalness: 0.2
    });

    // High-Speed Rotor Motion Blur Disk
    this.rotorBlurMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide
    });

    // Navigation & Strobe Lights
    this.navRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    this.navGreenMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
    this.strobeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  }

  initHelicopterModel() {
    // 1. Main Cabin / Fuselage (Streamlined aerocraft hull)
    const cabinGeo = new THREE.BoxGeometry(2.1, 1.85, 4.4);
    const cabin = new THREE.Mesh(cabinGeo, this.hullMat);
    cabin.position.set(0, 1.45, 0.2);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    this.heliBody.add(cabin);

    // Aerodynamic Nose Cone
    const noseGeo = new THREE.CylinderGeometry(0.55, 1.05, 1.6, 10);
    noseGeo.rotateX(-Math.PI / 2);
    const nose = new THREE.Mesh(noseGeo, this.hullMat);
    nose.position.set(0, 1.35, 2.85);
    nose.castShadow = true;
    this.heliBody.add(nose);

    // 2. Cockpit Canopy & Windshield
    const windshieldGeo = new THREE.BoxGeometry(1.95, 1.15, 1.8);
    const windshield = new THREE.Mesh(windshieldGeo, this.glassMat);
    windshield.position.set(0, 1.65, 1.7);
    windshield.rotation.x = -0.26;
    this.heliBody.add(windshield);

    // Chin Glass (Downward ground observation)
    const chinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.65, 1.1), this.glassMat);
    chinGlass.position.set(0, 0.95, 2.3);
    chinGlass.rotation.x = 0.38;
    this.heliBody.add(chinGlass);

    // 3. Cockpit Interior (Seats & Instrument Dashboard)
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.5), this.interiorMat);
    dash.position.set(0, 1.35, 1.95);
    this.heliBody.add(dash);

    // Avionics MFD Glow Screen
    const screenGeo = new THREE.PlaneGeometry(0.7, 0.25);
    screenGeo.rotateX(-Math.PI / 4);
    const screenMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4 });
    const screenMesh = new THREE.Mesh(screenGeo, screenMat);
    screenMesh.position.set(0, 1.48, 1.92);
    this.heliBody.add(screenMesh);

    // Pilot and Co-Pilot Bucket Seats
    [-0.45, 0.45].forEach((sx) => {
      const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.2, 0.65), this.interiorMat);
      seatBase.position.set(sx, 0.95, 1.25);
      this.heliBody.add(seatBase);

      const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.75, 0.15), this.interiorMat);
      seatBack.position.set(sx, 1.38, 0.95);
      seatBack.rotation.x = -0.15;
      this.heliBody.add(seatBack);

      // Center Cyclic Joystick between knees
      const cyclicBase = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.1, 8), this.darkMetalMat);
      cyclicBase.position.set(sx, 0.95, 1.55);
      this.heliBody.add(cyclicBase);

      const cyclicShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.34, 8), this.chromeMat);
      cyclicShaft.position.set(sx, 1.12, 1.52);
      cyclicShaft.rotation.x = -0.18;
      this.heliBody.add(cyclicShaft);

      const cyclicGrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.05), this.darkMetalMat);
      cyclicGrip.position.set(sx, 1.25, 1.48);
      this.heliBody.add(cyclicGrip);

      // Red Weapon Trigger on top of cyclic grip
      const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.02), this.navRedMat);
      trigger.position.set(sx, 1.28, 1.50);
      this.heliBody.add(trigger);

      // Left Collective Pitch Control Lever
      const collSide = sx < 0 ? sx - 0.26 : sx - 0.26;
      const collBase = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.08, 8), this.darkMetalMat);
      collBase.position.set(collSide, 0.95, 1.18);
      this.heliBody.add(collBase);

      const collLever = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), this.chromeMat);
      collLever.position.set(collSide, 1.05, 1.28);
      collLever.rotation.x = 0.55;
      this.heliBody.add(collLever);

      const collGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.1, 8), this.darkMetalMat);
      collGrip.rotation.x = Math.PI / 2;
      collGrip.position.set(collSide, 1.12, 1.36);
      this.heliBody.add(collGrip);

      // Anti-Torque Rudder Pedals in footwell
      [-0.1, 0.1].forEach((px) => {
        const pedal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.025), this.darkMetalMat);
        pedal.position.set(sx + px, 0.92, 1.82);
        pedal.rotation.x = -0.4;
        this.heliBody.add(pedal);
      });
    });

    // Pilot Seat Anchor Group (Player character mounts here)
    this.pilotSeatAnchor = new THREE.Group();
    this.pilotSeatAnchor.position.set(-0.45, 0.95, 1.25);
    this.heliBody.add(this.pilotSeatAnchor);

    // 4. Twin Turboshaft Engine Nacelles (Roof Cowling)
    const engineCowling = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.75, 2.8), this.darkMetalMat);
    engineCowling.position.set(0, 2.45, -0.2);
    engineCowling.castShadow = true;
    this.heliBody.add(engineCowling);

    // Dual Engine Intakes
    [-0.55, 0.55].forEach((ix) => {
      const intake = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.4, 12), this.darkMetalMat);
      intake.rotation.x = Math.PI / 2;
      intake.position.set(ix, 2.5, 1.25);
      this.heliBody.add(intake);

      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.5, 12), this.darkMetalMat);
      exhaust.rotation.x = -Math.PI / 2 + 0.15;
      exhaust.position.set(ix, 2.5, -1.65);
      this.heliBody.add(exhaust);
    });

    // 5. Tail Boom & Empennage
    const tailBoomGeo = new THREE.CylinderGeometry(0.25, 0.55, 6.2, 8);
    tailBoomGeo.rotateX(Math.PI / 2);
    const tailBoom = new THREE.Mesh(tailBoomGeo, this.hullMat);
    tailBoom.position.set(0, 1.7, -4.6);
    tailBoom.castShadow = true;
    this.heliBody.add(tailBoom);

    // Horizontal Stabilizer Fins
    const hStab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 0.7), this.hullMat);
    hStab.position.set(0, 1.85, -6.8);
    this.heliBody.add(hStab);

    // Vertical Tail Fin
    const vFinGeo = new THREE.BoxGeometry(0.12, 1.6, 1.2);
    const vFin = new THREE.Mesh(vFinGeo, this.hullMat);
    vFin.position.set(0, 2.35, -7.4);
    vFin.rotation.x = 0.35;
    this.heliBody.add(vFin);

    // 6. Tubular Landing Skids
    this.initLandingSkids();

    // 7. Main Rotor Assembly (Mast, Hub, 4 Blades & Motion Blur Disc)
    this.initMainRotor();

    // 8. Tail Rotor Assembly
    this.initTailRotor();

    // 9. Navigation Lights & Strobe Beacon
    this.initNavLights();
  }

  initLandingSkids() {
    const skidGeo = new THREE.CylinderGeometry(0.065, 0.065, 5.2, 10);
    skidGeo.rotateX(Math.PI / 2);

    [-1.25, 1.25].forEach((sx) => {
      // Longitudinal ground skid
      const skid = new THREE.Mesh(skidGeo, this.chromeMat);
      skid.position.set(sx, 0.15, 0.3);
      skid.castShadow = true;
      this.heliBody.add(skid);

      // Curved front skid tip
      const curvedTip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.7, 8), this.chromeMat);
      curvedTip.rotation.x = Math.PI / 2 - 0.65;
      curvedTip.position.set(sx, 0.32, 2.95);
      this.heliBody.add(curvedTip);

      // Diagonal mounting struts
      [-0.9, 1.5].forEach((sz) => {
        const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.95, 8), this.chromeMat);
        strut.position.set(sx * 0.65, 0.58, sz);
        strut.rotation.z = sx > 0 ? -0.45 : 0.45;
        this.heliBody.add(strut);
      });
    });
  }

  initMainRotor() {
    // Rotor Hub Group
    this.mainRotorHub = new THREE.Group();
    this.mainRotorHub.position.set(0, 2.95, 0.1);
    this.heliBody.add(this.mainRotorHub);

    // Rotor Mast shaft
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.6, 12), this.darkMetalMat);
    mast.position.set(0, -0.2, 0);
    this.heliBody.add(mast);

    // Swashplate assembly
    const swashplate = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 12), this.chromeMat);
    swashplate.position.set(0, 0.0, 0);
    this.mainRotorHub.add(swashplate);

    // 4 Articulated Rotor Blades (Diameter ~11.6m)
    this.bladeMeshes = [];
    const bladeLength = 5.4;
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2;
      const bladeArm = new THREE.Group();
      bladeArm.rotation.y = angle;

      const bladeGeo = new THREE.BoxGeometry(0.32, 0.035, bladeLength);
      bladeGeo.translate(0, 0, bladeLength / 2 + 0.35);

      const blade = new THREE.Mesh(bladeGeo, this.bladeMat);
      blade.castShadow = true;
      bladeArm.add(blade);

      this.mainRotorHub.add(bladeArm);
      this.bladeMeshes.push(bladeArm);
    }

    // Motion Blur Semi-Transparent Rotor Disc (Spins fast during flight)
    const discGeo = new THREE.RingGeometry(0.4, 5.8, 32);
    discGeo.rotateX(-Math.PI / 2);
    this.mainRotorBlur = new THREE.Mesh(discGeo, this.rotorBlurMat);
    this.mainRotorBlur.position.set(0, 0.05, 0);
    this.mainRotorHub.add(this.mainRotorBlur);
  }

  initTailRotor() {
    this.tailRotorHub = new THREE.Group();
    this.tailRotorHub.position.set(0.24, 2.65, -7.5);
    this.heliBody.add(this.tailRotorHub);

    // Tail gearbox shaft
    const tailShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.3, 8), this.darkMetalMat);
    tailShaft.rotation.z = Math.PI / 2;
    this.tailRotorHub.add(tailShaft);

    // 2 Tail blades (Diameter ~1.9m)
    const tailBladeGeo = new THREE.BoxGeometry(0.12, 1.85, 0.02);
    const tailBlades = new THREE.Mesh(tailBladeGeo, this.bladeMat);
    this.tailRotorHub.add(tailBlades);

    // Tail rotor blur disc
    const tailDiscGeo = new THREE.CircleGeometry(0.95, 16);
    tailDiscGeo.rotateY(Math.PI / 2);
    this.tailRotorBlur = new THREE.Mesh(tailDiscGeo, this.rotorBlurMat);
    this.tailRotorHub.add(this.tailRotorBlur);
  }

  initNavLights() {
    // Port (Left) Red Navigation Light
    const portLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.navRedMat);
    portLight.position.set(-1.1, 1.45, 0.2);
    this.heliBody.add(portLight);

    // Starboard (Right) Green Navigation Light
    const starLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), this.navGreenMat);
    starLight.position.set(1.1, 1.45, 0.2);
    this.heliBody.add(starLight);

    // Tail Strobe Flashing White Light
    const strobeMesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), this.strobeMat);
    strobeMesh.position.set(0, 3.15, -7.6);
    this.heliBody.add(strobeMesh);
    this.strobeMesh = strobeMesh;

    // Searchlight (Under nose chin)
    this.searchlight = new THREE.SpotLight(0xfffaed, 0, 85, Math.PI / 6, 0.45, 1.2);
    this.searchlight.position.set(0, 0.85, 2.6);
    this.searchlight.target.position.set(0, -10, 20);
    this.heliBody.add(this.searchlight);
    this.heliBody.add(this.searchlight.target);
  }

  initMountedGunTurret() {
    // Under-chin automated minigun turret base
    this.turretBase = new THREE.Group();
    this.turretBase.position.set(0, 0.75, 2.65);
    this.heliBody.add(this.turretBase);

    // Yaw Gimbal
    this.gunYawGroup = new THREE.Group();
    this.turretBase.add(this.gunYawGroup);

    // Pitch Gimbal
    this.gunPitchGroup = new THREE.Group();
    this.gunYawGroup.add(this.gunPitchGroup);

    // Receiver Pod
    const receiverPod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.55), this.darkMetalMat);
    receiverPod.position.set(0, 0, 0.15);
    this.gunPitchGroup.add(receiverPod);

    // Twin Rotary Barrels (Cluster)
    this.gunBarrels = new THREE.Group();
    this.gunBarrels.position.set(0, 0, 0.45);
    this.gunPitchGroup.add(this.gunBarrels);

    [-0.08, 0.08].forEach((bx) => {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.85, 8), this.darkMetalMat);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 0, 0.42);
      this.gunBarrels.add(barrel);
    });

    // Gun Muzzle Anchor (Exact world-space origin for bullet trajectories)
    this.gunMuzzleAnchor = new THREE.Object3D();
    this.gunMuzzleAnchor.position.set(0, 0, 0.88);
    this.gunPitchGroup.add(this.gunMuzzleAnchor);

    // Muzzle Point Light & Flash Mesh
    this.gunMuzzleLight = new THREE.PointLight(0xffaa22, 0, 15);
    this.gunMuzzleAnchor.add(this.gunMuzzleLight);

    const flashGeo = new THREE.OctahedronGeometry(0.24, 0);
    const flashMat = new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.95 });
    this.gunMuzzleFlash = new THREE.Mesh(flashGeo, flashMat);
    this.gunMuzzleFlash.visible = false;
    this.gunMuzzleAnchor.add(this.gunMuzzleFlash);
  }

  initVisualFX() {
    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);
  }

  get gunAmmo() {
    return this.mountedGunAmmo;
  }

  set gunAmmo(val) {
    this.mountedGunAmmo = val;
  }

  canExit() {
    return this.altitude <= 1.5;
  }

  /**
   * World-space coordinates of pilot's eye inside first-person cockpit
   */
  getCockpitWorldPosition() {
    const eyeLocal = new THREE.Vector3(-0.45, 1.58, 1.28);
    eyeLocal.applyMatrix4(this.heliBody.matrixWorld);
    return eyeLocal;
  }

  /**
   * World-space coordinates of chin-mounted minigun targeting optic
   */
  getGunnerWorldPosition() {
    const gunnerLocal = new THREE.Vector3(0, 1.15, 3.10);
    gunnerLocal.applyMatrix4(this.heliBody.matrixWorld);
    return gunnerLocal;
  }

  /**
   * Aim the mounted gun turret towards target world point
   */
  aimGunAt(targetPoint) {
    if (!targetPoint || !this.gunYawGroup || !this.gunPitchGroup) return;

    // Convert target point to turret local coordinate space
    const localTarget = targetPoint.clone();
    this.turretBase.worldToLocal(localTarget);

    // Calculate Yaw & Pitch angles
    const yaw = Math.atan2(localTarget.x, localTarget.z);
    const horizDist = Math.hypot(localTarget.x, localTarget.z);
    const pitch = -Math.atan2(localTarget.y, horizDist);

    // Gimbal constraints: Yaw +/- 75 degrees, Pitch -60 deg down to +15 deg up
    const clampedYaw = Math.max(-1.3, Math.min(1.3, yaw));
    const clampedPitch = Math.max(-1.05, Math.min(0.25, pitch));

    this.gunYawGroup.rotation.y = THREE.MathUtils.lerp(this.gunYawGroup.rotation.y, clampedYaw, 0.4);
    this.gunPitchGroup.rotation.x = THREE.MathUtils.lerp(this.gunPitchGroup.rotation.x, clampedPitch, 0.4);
  }

  aimMountedGunAt(targetPoint) {
    this.aimGunAt(targetPoint);
  }

  /**
   * Primary Mounted Minigun Discharge Routine with Crosshair Raycast and Enemy Damage
   */
  /**
   * Primary Mounted Minigun Discharge Routine with Crosshair Raycast and Multi-Target Damage
   * (Guards, NPCs, Vehicles, Civilian Traffic, Destructible Props, and Farmland/Soil)
   */
  fireMountedGun(cameraOrTarget, targetsContext = [], audioManager = null, damageFX = null) {
    if (this.gunCooldown > 0 || this.mountedGunAmmo <= 0) {
      if (this.mountedGunAmmo <= 0 && this.gunCooldown <= 0) {
        audioManager?.playDryFire();
        this.gunCooldown = 0.35;
      }
      return { fired: false, hit: false, defeated: false };
    }

    // Deduct ammo and activate firing rate cooldown
    this.mountedGunAmmo--;
    this.gunCooldown = this.gunFireRate;

    // 1. Play procedural helicopter minigun audio
    audioManager?.playHelicopterMinigun();

    // 2. Muzzle Flash & Dynamic Light
    this.gunMuzzleLight.intensity = 4.2;
    this.gunMuzzleFlash.visible = true;
    this.gunMuzzleFlash.rotation.z = Math.random() * Math.PI;

    setTimeout(() => {
      this.gunMuzzleLight.intensity = 0;
      this.gunMuzzleFlash.visible = false;
    }, 45);

    // 3. Recoil Barrel Spin
    this.gunBarrels.rotation.z += 1.4;

    // 4. Muzzle world position
    const muzzleWorldPos = new THREE.Vector3();
    this.gunMuzzleAnchor.getWorldPosition(muzzleWorldPos);

    // 5. Establish Crosshair Aim Ray
    let aimRay;
    if (cameraOrTarget && cameraOrTarget.isCamera) {
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(new THREE.Vector2(0, 0), cameraOrTarget);
      aimRay = raycaster.ray;
    } else if (cameraOrTarget && cameraOrTarget.isVector3) {
      const dir = new THREE.Vector3().subVectors(cameraOrTarget, muzzleWorldPos).normalize();
      aimRay = new THREE.Ray(muzzleWorldPos, dir);
    } else {
      const forward = new THREE.Vector3(0, 0, 1).transformDirection(this.heliBody.matrixWorld);
      aimRay = new THREE.Ray(muzzleWorldPos, forward);
    }

    // Unpack target lists
    let guards = [];
    let vehicles = [];
    let traffic = [];
    let props = [];
    let npcs = [];

    if (Array.isArray(targetsContext)) {
      guards = targetsContext;
    } else if (targetsContext && typeof targetsContext === 'object') {
      guards = targetsContext.guards || [];
      vehicles = targetsContext.vehicles || [];
      traffic = targetsContext.traffic || [];
      props = targetsContext.props || [];
      npcs = targetsContext.npcs || [];
    }

    let closestHit = null;
    let closestDist = this.gunRange;
    const hitPoint = new THREE.Vector3();

    // Helper to test ray against cylindrical bounding targets
    const testTarget = (target, centerPos, radius, type) => {
      const toTarget = centerPos.clone().sub(aimRay.origin);
      const projection = toTarget.dot(aimRay.direction);
      if (projection > 1.0 && projection < closestDist) {
        const closestPointOnRay = aimRay.origin.clone().addScaledVector(aimRay.direction, projection);
        const distToRay = centerPos.distanceTo(closestPointOnRay);
        if (distToRay <= radius) {
          closestDist = projection;
          closestHit = { target, type, center: centerPos.clone(), radius };
          hitPoint.copy(closestPointOnRay);
        }
      }
    };

    // 6a. Check Guards & Bosses
    for (const guard of guards) {
      if (!guard || guard.isStunned || guard.isDead || guard.isDefeated || !guard.position) continue;
      const isBoss = Boolean(guard.name && guard.name.includes('RICKKY'));
      const guardTorso = guard.position.clone();
      guardTorso.y += isBoss ? 1.4 : 0.9;
      testTarget(guard, guardTorso, isBoss ? 2.5 : 1.25, 'guard');
    }

    // 6b. Check Ambient NPCs
    for (const npc of npcs) {
      if (!npc || npc.isDead || !npc.position) continue;
      const npcTorso = npc.position.clone();
      npcTorso.y += 0.9;
      testTarget(npc, npcTorso, 1.1, 'npc');
    }

    // 6c. Check Player Vehicles (BMW, Motorcycle, Buffalo)
    for (const veh of vehicles) {
      if (!veh || !veh.position || veh === this) continue;
      const vehCenter = veh.position.clone();
      vehCenter.y += 0.75;
      const r = veh.collisionRadius || 1.8;
      testTarget(veh, vehCenter, r, 'vehicle');
    }

    // 6d. Check Civilian Traffic Vehicles
    for (const tv of traffic) {
      if (!tv || tv.isDead || !tv.position) continue;
      const tvCenter = tv.position.clone();
      tvCenter.y += 0.8;
      const r = (tv.bodyLength || 4.0) * 0.45;
      testTarget(tv, tvCenter, r, 'traffic');
    }

    // 6e. Check Destructible Props (Stalls, Crates)
    for (const prop of props) {
      if (!prop || prop.isDestroyed || !prop.position) continue;
      testTarget(prop, prop.position, prop.radius || 1.3, 'prop');
    }

    let isDefeated = false;

    // Apply material-specific impact and damage
    if (closestHit) {
      const { target, type } = closestHit;

      if (type === 'guard' || type === 'npc') {
        target.takeDamage?.(this.gunDamage, hitPoint, 'minigun');
        isDefeated = Boolean(target.isStunned || target.isDead || target.isDefeated || target.health <= 0);
        audioManager?.playHitImpact();
        if (target.name && target.name.includes('RICKKY')) {
          audioManager?.playGuardAlert();
        } else {
          audioManager?.playGuardGroan();
        }
        this.spawnImpactSparks(hitPoint, 'flesh');
      } else if (type === 'vehicle' || type === 'traffic') {
        target.takeDamage?.(this.gunDamage, 'gunfire', hitPoint);
        isDefeated = Boolean(target.damageState === 'DISABLED' || target.health <= 0);
        audioManager?.playMetalPing();
        this.spawnImpactSparks(hitPoint, 'metal');
        damageFX?.spawnSparks(hitPoint, 8, 0xfacc15);
      } else if (type === 'prop') {
        target.takeDamage?.(this.gunDamage, hitPoint, audioManager, damageFX);
        isDefeated = Boolean(target.isDestroyed);
        this.spawnImpactSparks(hitPoint, target.materialType || 'wood');
      }
    } else {
      // Find ground impact or default horizon point
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.groundY);
      const groundHit = new THREE.Vector3();
      const hitsGround = aimRay.intersectPlane(groundPlane, groundHit);

      if (hitsGround && aimRay.direction.y < -0.01 && groundHit.distanceTo(aimRay.origin) <= this.gunRange) {
        hitPoint.copy(groundHit);
      } else {
        aimRay.at(Math.min(130, this.gunRange), hitPoint);
      }

      // Material-specific ground impact: Farmland / Soil vs Highway Asphalt
      const isNearHighway = Math.abs(hitPoint.x) < 22;
      const groundMaterial = isNearHighway ? 'concrete' : 'soil';
      this.spawnImpactSparks(hitPoint, groundMaterial);
    }

    // 7. Visual high-velocity bullet tracer from muzzle to hit point
    this.spawnAerialTracer(muzzleWorldPos, hitPoint);

    return {
      fired: true,
      hit: Boolean(closestHit),
      defeated: isDefeated,
      targetType: closestHit ? closestHit.type : null,
      target: closestHit ? closestHit.target : null,
      hitPoint
    };
  }

  spawnAerialTracer(startPos, endPos) {
    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const totalDist = dir.length();
    dir.normalize();

    // High-visibility glowing 3D tracer projectile
    const slugGeo = new THREE.CylinderGeometry(0.045, 0.045, Math.min(2.4, totalDist * 0.2), 6);
    slugGeo.rotateX(Math.PI / 2);
    const slugMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });
    const slug = new THREE.Mesh(slugGeo, slugMat);
    slug.position.copy(startPos);
    slug.lookAt(endPos);
    this.fxGroup.add(slug);

    // Tracer line trail
    const lineGeo = new THREE.BufferGeometry().setFromPoints([startPos, endPos]);
    const lineMat = new THREE.LineBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.85 });
    const line = new THREE.Line(lineGeo, lineMat);
    this.fxGroup.add(line);

    const speed = 360.0; // 360 m/s
    const life = Math.max(0.06, totalDist / speed);

    this.activeTracers.push({
      slug,
      line,
      startPos: startPos.clone(),
      endPos: endPos.clone(),
      speed,
      totalDist,
      traveledDist: 0,
      life,
      maxLife: life
    });
  }

  spawnImpactSparks(pos, materialType = 'metal') {
    const isMetal = materialType === 'metal';
    const isSoil = materialType === 'soil' || materialType === 'dirt';
    const isWood = materialType === 'wood';
    const isFlesh = materialType === 'flesh' || materialType === true;

    const count = isMetal ? 8 : (isSoil ? 6 : (isWood ? 7 : 4));
    let color = 0xfacc15;
    if (isSoil) color = 0x854d0e;
    else if (isWood) color = 0xa16207;
    else if (isFlesh) color = 0xef4444;
    else if (materialType === 'concrete') color = 0xe2e8f0;

    for (let i = 0; i < count; i++) {
      const size = isSoil ? 0.09 : (isWood ? 0.08 : 0.05);
      const spark = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshBasicMaterial({ color }));
      spark.position.copy(pos);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * (isSoil ? 3.0 : 6.0),
        Math.random() * (isSoil ? 2.5 : 5.0) + 1.0,
        (Math.random() - 0.5) * (isSoil ? 3.0 : 6.0)
      );

      this.fxGroup.add(spark);
      this.activeImpactSparks.push({ mesh: spark, velocity: vel, life: isSoil ? 0.35 : 0.22 });
    }
  }

  spawnRotorWashDust() {
    if (this.altitude > 8.0 || this.rotorRpm < 0.6) return;

    for (let i = 0; i < 3; i++) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 1.8 + Math.random() * 3.5;
      const dustGeo = new THREE.CircleGeometry(0.35 + Math.random() * 0.45, 6);
      dustGeo.rotateX(-Math.PI / 2);
      const dustMat = new THREE.MeshBasicMaterial({
        color: 0xca8a04,
        transparent: true,
        opacity: 0.4
      });
      const dust = new THREE.Mesh(dustGeo, dustMat);
      dust.position.set(
        this.position.x + Math.cos(angle) * radius,
        this.groundY + 0.06,
        this.position.z + Math.sin(angle) * radius
      );
      this.fxGroup.add(dust);

      this.activeDustMotes.push({
        mesh: dust,
        vel: new THREE.Vector3(Math.cos(angle) * 7.5, 0.4, Math.sin(angle) * 7.5),
        life: 0.45
      });
    }
  }

  /**
   * Main Helicopter Update (Flight Physics, Rotors, Lighting, FX)
   */
  update(delta, input, buildingsManager = null, audioManager = null) {
    this.altitude = Math.max(0, this.position.y - this.groundY);

    if (this.gunCooldown > 0) {
      this.gunCooldown = Math.max(0, this.gunCooldown - delta);
    }
    if (this.touchdownCooldown > 0) {
      this.touchdownCooldown -= delta;
    }

    // 1. Piloted Flight Controls
    if (this.isMounted && input) {
      this.updateFlightPhysics(delta, input, buildingsManager, audioManager);
    } else {
      // Unpiloted / Idle grounded state
      this.updateIdleState(delta);
    }

    // 2. Animated Rotors
    this.updateRotors(delta);

    // 3. Strobe and Navigation Lighting
    this.updateLighting(delta);

    // 4. Visual Particle FX (Tracers, Sparks, Dust Motes)
    this.updateFX(delta);

    // 5. Sync mesh transformation with physics state
    this.mesh.position.copy(this.position);
    this.mesh.rotation.set(0, this.heading, 0);

    // Body pitch and roll lean
    this.heliBody.rotation.x = this.pitch;
    this.heliBody.rotation.z = this.roll;
  }

  updateFlightPhysics(delta, input, buildingsManager, audioManager) {
    const isAscend = Boolean(input.keys?.jump || input.touchAscend);
    const isDescend = Boolean(input.keys?.descend || input.touchDescend);
    const isBoost = Boolean(input.keys?.sprint);
    this.isBoosting = isBoost;

    // A. Engine / Rotor Spool Up
    if (this.flightState === 'GROUNDED' || this.flightState === 'SPOOLING_UP') {
      this.rotorRpm = Math.min(1.0, this.rotorRpm + delta * 1.25);
      if (this.rotorRpm >= 0.70) {
        if (this.flightState === 'SPOOLING_UP') {
          this.flightState = 'HOVER';
        }
      }
    } else if (this.rotorRpm < 1.0) {
      this.rotorRpm = Math.min(1.0, this.rotorRpm + delta * 0.85);
    }

    // Update audio engine pitch with rotor RPM
    audioManager?.updateHelicopterEngine(this.rotorRpm, this.getSpeedKmh(), isAscend);

    // B. Collective (Vertical Climb & Descent)
    let targetVy = 0;
    if (isAscend && this.rotorRpm >= 0.40) {
      targetVy = this.maxVerticalSpeed * (isBoost ? 1.35 : 1.0);
    } else if (isDescend) {
      targetVy = -this.maxVerticalSpeed * 0.85;
    } else if (this.altitude > 0.08) {
      // Auto-hover altitude stabilization
      targetVy = Math.sin(performance.now() * 0.003) * 0.15; // Gentle hover breathing
    }

    this.velocity.y = THREE.MathUtils.lerp(this.velocity.y, targetVy, delta * 3.8);

    // C. Cyclic Pitch (Forward / Backward: W/S)
    const moveInput = input.getMovement();
    let forwardCmd = moveInput.y; // +1 = forward, -1 = backward
    this.targetPitch = forwardCmd * 0.34; // Nose down on forward (+Z dips down when X rot is positive)

    // D. Cyclic Roll (Bank Left / Right: A/D)
    let bankCmd = moveInput.x; // +1 = right, -1 = left
    this.targetRoll = bankCmd * 0.36; // Bank right on right turn

    // Smoothly interpolate pitch & roll (natural flight inertia)
    this.pitch = THREE.MathUtils.lerp(this.pitch, this.targetPitch, delta * 4.8);
    this.roll = THREE.MathUtils.lerp(this.roll, this.targetRoll, delta * 4.8);

    // E. Yaw Rudder Rotation (Q / E or mobile turn buttons)
    let yawInput = 0;
    if (input.keys?.rotateLeft || input.touchYawLeft) yawInput += 1;
    if (input.keys?.rotateRight || input.touchYawRight) yawInput -= 1;

    if (yawInput !== 0) {
      this.heading += yawInput * this.turnSpeed * delta;
      // Tail rotor reactive yaw roll
      this.roll += yawInput * -0.06;
    }

    // F. Horizontal Velocity Translation (+Z is forward nose in local space)
    const speedMultiplier = isBoost ? 1.45 : 1.0;
    const forwardX = Math.sin(this.heading);
    const forwardZ = Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    const liftPower = Math.min(1.0, this.rotorRpm / 0.55);
    const desiredVx = (forwardX * (this.pitch * 3.4) + rightX * (-this.roll * 3.0)) * this.maxHorizontalSpeed * speedMultiplier * liftPower;
    const desiredVz = (forwardZ * (this.pitch * 3.4) + rightZ * (-this.roll * 3.0)) * this.maxHorizontalSpeed * speedMultiplier * liftPower;

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredVx, delta * 2.6);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredVz, delta * 2.6);

    // G. Apply Velocity to Position
    this.position.x += this.velocity.x * delta;
    this.position.y += this.velocity.y * delta;
    this.position.z += this.velocity.z * delta;

    // H. Ceiling & Ground Collision Handling
    if (this.position.y > this.maxAltitude) {
      this.position.y = this.maxAltitude;
      this.velocity.y = 0;
    }

    if (this.position.y <= this.groundY) {
      this.position.y = this.groundY;

      // Landing Touchdown
      if (this.velocity.y < -1.5 && this.touchdownCooldown <= 0) {
        audioManager?.playHelicopterLandingThud();
        this.touchdownCooldown = 0.8;
      }
      this.velocity.y = 0;

      // When resting on the ground with low speed, settle skids level
      if (Math.abs(this.velocity.x) < 2.0 && Math.abs(this.velocity.z) < 2.0 && !isAscend) {
        if (this.flightState !== 'SPOOLING_UP') {
          this.flightState = 'GROUNDED';
        }
        this.pitch = THREE.MathUtils.lerp(this.pitch, 0, delta * 8.0);
        this.roll = THREE.MathUtils.lerp(this.roll, 0, delta * 8.0);
      }
    } else {
      this.flightState = this.altitude > 4.0 ? 'CRUISE' : 'HOVER';
      this.spawnRotorWashDust();
    }

    // I. Building Collisions
    if (buildingsManager && this.altitude < 22.0) {
      const colliders = buildingsManager.getColliders?.() || [];
      for (const b of colliders) {
        const dist = Math.hypot(this.position.x - b.x, this.position.z - b.z);
        const minDist = this.collisionRadius + (b.radius || 6.0);
        if (dist < minDist) {
          const pushAngle = Math.atan2(this.position.x - b.x, this.position.z - b.z);
          this.position.x = b.x + Math.sin(pushAngle) * minDist;
          this.position.z = b.z + Math.cos(pushAngle) * minDist;
          this.velocity.x *= -0.3;
          this.velocity.z *= -0.3;
          break;
        }
      }
    }
  }

  updateIdleState(delta) {
    if (this.rotorRpm > 0) {
      this.rotorRpm = Math.max(0, this.rotorRpm - delta * 0.35);
      if (this.rotorRpm === 0) {
        this.flightState = 'GROUNDED';
      }
    }
    this.position.y = this.groundY;
    this.velocity.set(0, 0, 0);
    this.pitch = 0;
    this.roll = 0;
  }

  updateRotors(delta) {
    if (this.rotorRpm <= 0) {
      this.rotorBlurMat.opacity = 0;
      return;
    }

    // Main rotor spin speed
    const spinSpeed = this.rotorRpm * 38.0;
    this.mainRotorHub.rotation.y += spinSpeed * delta;

    // Tail rotor spin speed (spins ~4x faster than main rotor)
    this.tailRotorHub.rotation.x += spinSpeed * 4.2 * delta;

    // Motion blur opacity rises with RPM
    const blurAlpha = Math.max(0, Math.min(0.68, (this.rotorRpm - 0.4) * 1.5));
    this.rotorBlurMat.opacity = blurAlpha;
  }

  updateLighting(delta) {
    // Top Fin Strobe Flasher (1.2 Hz pulse)
    this.strobeTimer += delta * 1.8;
    const isFlash = Math.sin(this.strobeTimer * Math.PI * 2) > 0.85;
    if (this.strobeMesh) {
      this.strobeMesh.visible = isFlash && this.rotorRpm > 0.2;
    }

    // Downward Searchlight active during flight
    if (this.searchlight) {
      this.searchlight.intensity = this.flightState !== 'GROUNDED' ? 2.8 : 0;
    }
  }

  updateFX(delta) {
    // Tracers
    for (let i = this.activeTracers.length - 1; i >= 0; i--) {
      const t = this.activeTracers[i];
      t.life -= delta;
      t.traveledDist += t.speed * delta;

      const progress = Math.min(1.0, t.traveledDist / t.totalDist);
      t.slug.position.lerpVectors(t.startPos, t.endPos, progress);

      const alpha = Math.max(0, t.life / t.maxLife);
      t.slug.material.opacity = alpha;
      t.line.material.opacity = alpha * 0.85;

      if (t.life <= 0 || progress >= 1.0) {
        this.fxGroup.remove(t.slug);
        this.fxGroup.remove(t.line);
        t.slug.geometry.dispose();
        t.slug.material.dispose();
        t.line.geometry.dispose();
        t.line.material.dispose();
        this.activeTracers.splice(i, 1);
      }
    }

    // Sparks
    for (let i = this.activeImpactSparks.length - 1; i >= 0; i--) {
      const s = this.activeImpactSparks[i];
      s.life -= delta;
      s.mesh.position.addScaledVector(s.velocity, delta);
      s.velocity.y -= 9.8 * delta;
      if (s.life <= 0) {
        this.fxGroup.remove(s.mesh);
        s.mesh.geometry.dispose();
        s.mesh.material.dispose();
        this.activeImpactSparks.splice(i, 1);
      }
    }

    // Rotor wash dust motes
    for (let i = this.activeDustMotes.length - 1; i >= 0; i--) {
      const d = this.activeDustMotes[i];
      d.life -= delta;
      d.mesh.position.addScaledVector(d.vel, delta);
      d.mesh.scale.multiplyScalar(1.0 + delta * 1.5);
      d.mesh.material.opacity = (d.life / 0.45) * 0.35;
      if (d.life <= 0) {
        this.fxGroup.remove(d.mesh);
        d.mesh.geometry.dispose();
        d.mesh.material.dispose();
        this.activeDustMotes.splice(i, 1);
      }
    }
  }

  canInteract(playerPos) {
    if (this.altitude > 1.8) return false;
    const dist = Math.hypot(playerPos.x - this.position.x, playerPos.z - this.position.z);
    return dist <= this.interactionDistance;
  }

  enter(player) {
    this.isMounted = true;
    this.mountedPlayer = player;
    this.flightState = 'SPOOLING_UP';
    this.rotorRpm = Math.max(0.35, this.rotorRpm); // Start turbine and rotor spinning immediately

    // Mount player into pilot seat inside cockpit
    player.mesh.position.set(0, 0, 0);
    player.mesh.rotation.set(0, 0, 0);
    this.pilotSeatAnchor.add(player.mesh);

    player.setHelicopterPilotPose(true);
    player.mesh.visible = true;
  }

  exit(player, scene) {
    this.isMounted = false;
    this.mountedPlayer = null;

    // Detach player from cockpit seat anchor and re-add to scene
    this.pilotSeatAnchor.remove(player.mesh);
    scene.add(player.mesh);

    // Place player safely beside helicopter on ground level
    const exitOffset = new THREE.Vector3(2.5, 0, 0.4);
    exitOffset.applyAxisAngle(new THREE.Vector3(0, 1, 0), this.heading);
    player.position.set(this.position.x + exitOffset.x, this.groundY, this.position.z + exitOffset.z);
    player.mesh.position.copy(player.position);
    player.mesh.rotation.set(0, this.heading, 0);
    player.velocity.set(0, 0, 0);

    player.setHelicopterPilotPose(false);
    player.setCockpitMode(false);
    player.mesh.visible = true;

    if (this.altitude < 1.5) {
      this.flightState = 'GROUNDED';
    }
  }

  getSpeedKmh() {
    return Math.round(Math.hypot(this.velocity.x, this.velocity.z) * 3.6);
  }

  getAltitudeMeters() {
    return Math.round(this.altitude);
  }

  getFlightStatus() {
    return this.flightState;
  }

  getRotorRpmPercent() {
    return Math.round(this.rotorRpm * 100);
  }
}
