import * as THREE from 'three';
import { VehicleDamageFX } from './VehicleDamageFX.js';

/**
 * JAAT-6 – BMW M-SPORT 3.0
 * Complete Reference-Based Exterior & Cockpit Redesign
 * 
 * Modeled after the 4-Door BMW M-Sport Sedan references:
 * - REF 1 (FRONT): Sculpted bonnet, twin kidney grille with silver surround and black vertical slats,
 *                  bi-LED projector headlights with L-shaped DRL angel eye halos, M-Sport front bumper,
 *                  large central intake, side brake cooling ducts with aero fangs, front chin splitter,
 *                  and front number plate.
 * - REF 2 (SIDE):  4-door sports sedan proportions, long bonnet, sculpted door panels with shutlines,
 *                  flush door handles, front fender M air breathers, flared wheel arches, M side skirts,
 *                  M twin-stalk wing mirrors, thin A/B/C pillars with Hofmeister Kink, and multi-spoke silver alloy wheels.
 * - REF 3 (REAR):  Sculpted boot lid with integrated subtle carbon lip spoiler, 3D L-shaped OLED red taillights
 *                  with dynamic brake lights, sporty rear bumper with vertical reflector vents, rear diffuser
 *                  with 4 strakes, quad chrome exhaust tips, and rear number plate.
 * - REF 4 (INTERIOR): Wide horizontal dashboard with charcoal-grey upper surface and silver trim,
 *                     curved digital driver instrument cluster, wide central infotainment display,
 *                     center console with electronic gear selector, iDrive rotary controller, two sport bucket seats
 *                     with M-blue bolster piping, door panels, and 3-spoke rotating M-Sport steering wheel.
 * 
 * Preserves 100% of proven 180 km/h arcade physics, 6-speed transmission, and collision mechanics.
 */
export class BMW {
  constructor(scene, spawnPosition = new THREE.Vector3(-16, 0.1, 14), spawnHeading = 0) {
    this.scene = scene;
    this.position = spawnPosition.clone();
    this.heading = spawnHeading; // Yaw angle (radians)

    // Physics attributes (Preserved from proven mechanics)
    this.speed = 0; // m/s
    this.maxForwardSpeed = 50.0; // ~180 km/h
    this.maxReverseSpeed = 10.0; // ~36 km/h
    this.acceleration = 18.0;   // m/s^2 (0-100 in ~4.5s)
    this.brakeForce = 32.0;      // m/s^2 (progressive ABS brakes)
    this.handbrakeForce = 50.0;  // m/s^2 (power drift)
    this.naturalDrag = 0.99;
    this.turnRateMultiplier = 1.75;

    // Steering & Suspension
    this.steeringAngle = 0;
    this.maxSteeringAngle = 0.52; // ~30 degrees
    this.steeringSpeed = 6.0;
    this.wheelRotation = 0;
    this.wheelRadius = 0.38;
    this.collisionRadius = 1.65;

    // Suspension dynamics
    this.pitchAngle = 0; // Squat on acceleration / Dive on braking
    this.rollAngle = 0;  // Centrifugal roll in sharp turns

    // Lighting states
    this.headlightsOn = true;

    // Interaction states
    this.isMounted = false;
    this.mountedPlayer = null;
    this.interactionDistance = 3.2;

    // Vehicle Health & Damage Model
    this.health = 100;
    this.maxHealth = 100;
    this.damageState = 'PRISTINE'; // 'PRISTINE' | 'DAMAGED' | 'CRITICAL' | 'DISABLED'
    this.impactCooldown = 0;
    this.damageFX = new VehicleDamageFX(scene);
    this.fxTimer = 0;
    this.hazardTimer = 0;
    this.hazardOn = false;

    // 3D Model Hierarchy
    this.mesh = new THREE.Group();
    this.carBody = new THREE.Group();
    this.mesh.add(this.carBody);

    // Engine bay fire glow for critical damage
    this.fireLight = new THREE.PointLight(0xff4500, 0, 5);
    this.fireLight.position.set(0, 0.8, -1.2);
    this.carBody.add(this.fireLight);

    this.initBMWModel();

    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.heading;
    this.scene.add(this.mesh);
  }

  takeDamage(amount, source = 'collision', hitPoint = null) {
    this.health = Math.max(0, this.health - amount);
    if (this.health <= 0) {
      this.health = 0;
      this.damageState = 'DISABLED';
      this.speed = 0;
    } else if (this.health < 25) {
      this.damageState = 'CRITICAL';
    } else if (this.health < 50) {
      this.damageState = 'DAMAGED';
    } else {
      this.damageState = 'PRISTINE';
    }

    if (hitPoint) {
      this.damageFX.spawnSparks(hitPoint, source === 'gunfire' ? 8 : 5);
    }
  }

  applyCollisionImpact(impactVelocity, normal = null, audioManager = null) {
    if (this.impactCooldown > 0) return;
    this.impactCooldown = 0.32;

    const speedKmh = Math.abs(impactVelocity) * 3.6;
    let severity = 'light';
    let damage = 3;

    if (speedKmh > 42) {
      severity = 'strong';
      damage = Math.min(48, Math.round(20 + (speedKmh - 42) * 0.45));
      this.speed = -this.speed * 0.45;
      this.damageFX.spawnSparks(this.position, 14);
    } else if (speedKmh > 16) {
      severity = 'medium';
      damage = Math.min(22, Math.round(7 + (speedKmh - 16) * 0.35));
      this.speed = -this.speed * 0.28;
      this.damageFX.spawnSparks(this.position, 7);
    } else {
      severity = 'light';
      damage = 3;
      this.speed = -this.speed * 0.15;
    }

    this.takeDamage(damage, 'collision');
    audioManager?.playVehicleCollision(severity);
  }

  repair() {
    this.health = 100;
    this.damageState = 'PRISTINE';
    this.fireLight.intensity = 0;
    this.hazardOn = false;
  }

  initBMWModel() {
    // ==========================================
    // 1. PBR AUTOMOTIVE MATERIALS (REFERENCE-BASED)
    // ==========================================
    // Primary Body Paint: Bright Metallic Estoril / Portimao Blue (#1769C2)
    const paintMat = new THREE.MeshStandardMaterial({
      color: 0x1769c2,
      metalness: 0.65,
      roughness: 0.26
    });

    // Shadowline Gloss Black for M-Sport trims, kidney grille slats, window frames, diffuser
    const blackGlossMat = new THREE.MeshStandardMaterial({
      color: 0x0c0f14,
      metalness: 0.70,
      roughness: 0.20
    });

    // Matte Carbon Composite for lower splitter, side aero blades, and rear spoiler
    const carbonMat = new THREE.MeshStandardMaterial({
      color: 0x16181d,
      roughness: 0.50,
      metalness: 0.35
    });

    // Satin Silver / Chrome for kidney grille surround frame, badge rims, and door handle accents
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      metalness: 0.95,
      roughness: 0.06
    });

    // Multi-spoke Silver Alloy for wheels
    const wheelAlloyMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      metalness: 0.92,
      roughness: 0.15
    });

    // Crystal Clear Lightly Tinted Glass (High visibility inside and out)
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0xcfe2f7,
      metalness: 0.90,
      roughness: 0.04,
      transparent: true,
      opacity: 0.26
    });

    // Darker Rear Privacy Glass
    const privacyGlassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.88,
      roughness: 0.08,
      transparent: true,
      opacity: 0.55
    });

    // Headlight materials
    this.headlightHaloMat = new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x93c5fd,
      emissiveIntensity: 2.5,
      roughness: 0.2
    });

    this.headlightProjectorMat = new THREE.MeshBasicMaterial({
      color: 0xffffff
    });

    // Taillight materials with dynamic brake/reverse response
    this.taillightBaseMat = new THREE.MeshStandardMaterial({
      color: 0x991b1b,
      emissive: 0xef4444,
      emissiveIntensity: 0.6,
      roughness: 0.3
    });

    this.brakeLightMat = new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xef4444,
      emissiveIntensity: 0.5,
      roughness: 0.2
    });

    this.reverseLightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 0.0,
      roughness: 0.2
    });

    // Cockpit interior materials (Ref 4)
    const dashCharcoalMat = new THREE.MeshStandardMaterial({
      color: 0x22262e,
      roughness: 0.80
    });

    const interiorTrimSilverMat = new THREE.MeshStandardMaterial({
      color: 0xd1d5db,
      metalness: 0.85,
      roughness: 0.25
    });

    const seatCharcoalMat = new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.75
    });

    const mBlueAccentMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      roughness: 0.40
    });

    const screenClusterMat = new THREE.MeshStandardMaterial({
      color: 0x0a1120,
      emissive: 0x60a5fa,
      emissiveIntensity: 0.90
    });

    const screenNavMat = new THREE.MeshStandardMaterial({
      color: 0x0a1426,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.80
    });

    // Wheels & brakes
    const tireRubberMat = new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.92 });
    const brakeRotorMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.92, roughness: 0.24 });
    const mCaliperMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, metalness: 0.65, roughness: 0.25 });

    // Number plate material
    const plateMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const plateTextMat = new THREE.MeshBasicMaterial({ color: 0x111827 });

    // ==========================================
    // 2. CHASSIS LOWER FLOOR PAN & SIDE SKIRTS (REF 2)
    // ==========================================
    // Low-profile floor plate giving full driver legroom
    const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 3.6), carbonMat);
    floorPan.position.set(0, 0.24, 0);
    this.carBody.add(floorPan);

    // Sculpted M Side Skirts with Aero Winglet (Left & Right)
    [-0.92, 0.92].forEach((sx) => {
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 2.85), paintMat);
      skirt.position.set(sx, 0.24, 0);
      skirt.castShadow = true;
      this.carBody.add(skirt);

      // Lower gloss black aero blade
      const lowerBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 2.85), blackGlossMat);
      lowerBlade.position.set(sx * 1.04, 0.18, 0);
      this.carBody.add(lowerBlade);

      // Rear aero winglet in front of rear wheel
      const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.22), blackGlossMat);
      winglet.position.set(sx * 1.05, 0.28, 1.25);
      this.carBody.add(winglet);
    });

    // ==========================================
    // 3. FRONT CLIP: BONNET, BUMPER & AIR INTAKES (REF 1)
    // ==========================================
    // Lower front chassis bulkhead
    const frontBulkhead = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.38, 1.25), paintMat);
    frontBulkhead.position.set(0, 0.44, -1.55);
    frontBulkhead.castShadow = true;
    this.carBody.add(frontBulkhead);

    // Sculpted Front Bumper in Bright Blue
    const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.34, 0.50), paintMat);
    frontBumper.position.set(0, 0.38, -2.25);
    frontBumper.castShadow = true;
    this.carBody.add(frontBumper);

    // Front Chin Splitter (Gloss Black / Carbon)
    const chinSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.045, 0.32), blackGlossMat);
    chinSplitter.position.set(0, 0.19, -2.36);
    chinSplitter.castShadow = true;
    this.carBody.add(chinSplitter);

    // Large Central Lower Air Intake with Honeycomb Mesh
    const centerIntake = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.18, 0.12), blackGlossMat);
    centerIntake.position.set(0, 0.29, -2.46);
    this.carBody.add(centerIntake);

    // Side Brake Cooling Ducts with Aero Fangs (Left & Right)
    [-0.68, 0.68].forEach((bx) => {
      const duct = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.14), blackGlossMat);
      duct.position.set(bx, 0.33, -2.44);
      this.carBody.add(duct);

      const fang = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.16), paintMat);
      fang.position.set(bx + (bx > 0 ? -0.13 : 0.13), 0.33, -2.45);
      this.carBody.add(fang);
    });

    // Sculpted Bonnet with Twin Power Domes (Ref 1)
    const bonnet = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.07, 1.55), paintMat);
    bonnet.position.set(0, 0.70, -1.45);
    bonnet.rotation.x = -0.07; // Raked downward
    bonnet.castShadow = true;
    this.carBody.add(bonnet);

    // Dual Sharp Power Dome Crease Ridges
    [-0.32, 0.32].forEach((px) => {
      const crease = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 1.35), paintMat);
      crease.position.set(px, 0.74, -1.45);
      crease.rotation.x = -0.07;
      this.carBody.add(crease);
    });

    // Front Number Plate ("HR 26 JAAT 0001")
    const frontPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.03), plateMat);
    frontPlate.position.set(0, 0.42, -2.48);
    this.carBody.add(frontPlate);

    const frontPlateText = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.035), plateTextMat);
    frontPlateText.position.set(0, 0.42, -2.48);
    this.carBody.add(frontPlateText);

    // ==========================================
    // 4. TWIN KIDNEY GRILLE & HOOD EMBLEM (REF 1)
    // ==========================================
    // Symmetrical Dual Kidney Pods
    [-0.23, 0.23].forEach((gx) => {
      // Outer Chrome/Silver Surround Ring
      const ring = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.26, 0.08), chromeMat);
      ring.position.set(gx, 0.58, -2.40);
      ring.rotation.y = gx > 0 ? -0.08 : 0.08;
      this.carBody.add(ring);

      // Inner Deep Black Recess
      const backing = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.20, 0.09), blackGlossMat);
      backing.position.set(gx, 0.58, -2.40);
      backing.rotation.y = gx > 0 ? -0.08 : 0.08;
      this.carBody.add(backing);

      // Vertical Slat Bars (7 individual slats per pod)
      for (let s = -3; s <= 3; s++) {
        const slat = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.18, 0.10), blackGlossMat);
        slat.position.set(gx + s * 0.042, 0.58, -2.40);
        slat.rotation.y = gx > 0 ? -0.08 : 0.08;
        this.carBody.add(slat);
      }
    });

    // BMW Hood Roundel Badge
    const badgeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), chromeMat);
    badgeRing.rotation.x = -Math.PI / 2 - 0.07;
    badgeRing.position.set(0, 0.69, -2.25);
    this.carBody.add(badgeRing);

    const badgeCore = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.022, 16), mBlueAccentMat);
    badgeCore.rotation.x = -Math.PI / 2 - 0.07;
    badgeCore.position.set(0, 0.69, -2.25);
    this.carBody.add(badgeCore);

    // ==========================================
    // 5. BI-LED HEADLIGHTS & ROAD ILLUMINATION (REF 1)
    // ==========================================
    [-0.72, 0.72].forEach((hx) => {
      // Dark Housing
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.15, 0.18), blackGlossMat);
      housing.position.set(hx, 0.61, -2.34);
      housing.rotation.y = hx > 0 ? -0.16 : 0.16;
      this.carBody.add(housing);

      // Dual L-shaped / Hexagonal Daytime Angel Eye Halos (Inner & Outer)
      [-0.10, 0.10].forEach((ox) => {
        const halo = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.012, 8, 16), this.headlightHaloMat);
        halo.position.set(hx + ox, 0.61, -2.41);
        halo.rotation.y = hx > 0 ? -0.16 : 0.16;
        this.carBody.add(halo);

        // Center Bi-LED Projector Lens
        const lens = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), this.headlightProjectorMat);
        lens.position.set(hx + ox, 0.61, -2.41);
        this.carBody.add(lens);
      });

      // Clear Outer Protective Lens Cover
      const lampCover = new THREE.Mesh(new THREE.BoxGeometry(0.43, 0.14, 0.03), glassMat);
      lampCover.position.set(hx, 0.61, -2.44);
      lampCover.rotation.y = hx > 0 ? -0.16 : 0.16;
      this.carBody.add(lampCover);
    });

    // Real Forward Road Spotlights
    this.headlightLeft = new THREE.SpotLight(0xfff7ed, 2.8, 55, Math.PI / 6, 0.55, 1.2);
    this.headlightLeft.position.set(-0.70, 0.65, -2.4);
    this.headlightLeftTarget = new THREE.Object3D();
    this.headlightLeftTarget.position.set(-0.70, 0, -25);
    this.carBody.add(this.headlightLeft);
    this.carBody.add(this.headlightLeftTarget);
    this.headlightLeft.target = this.headlightLeftTarget;

    this.headlightRight = new THREE.SpotLight(0xfff7ed, 2.8, 55, Math.PI / 6, 0.55, 1.2);
    this.headlightRight.position.set(0.70, 0.65, -2.4);
    this.headlightRightTarget = new THREE.Object3D();
    this.headlightRightTarget.position.set(0.70, 0, -25);
    this.carBody.add(this.headlightRight);
    this.carBody.add(this.headlightRightTarget);
    this.headlightRight.target = this.headlightRightTarget;

    // ==========================================
    // 6. FOUR-DOOR SPORTS SEDAN GREENHOUSE (REF 2)
    // ==========================================
    // Lower Door Panels (Outer Body Shell Left & Right)
    [-0.91, 0.91].forEach((dx) => {
      const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 2.5), paintMat);
      doorPanel.position.set(dx, 0.52, 0.12);
      doorPanel.castShadow = true;
      this.carBody.add(doorPanel);

      // High Shoulder Swage Crease Line
      const crease = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2.45), paintMat);
      crease.position.set(dx * 1.02, 0.68, 0.12);
      this.carBody.add(crease);

      // Engraved Door Shutlines (separating front and rear doors)
      const doorLine = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.45, 0.015), blackGlossMat);
      doorLine.position.set(dx * 1.03, 0.52, 0.15);
      this.carBody.add(doorLine);

      // Flush Door Handles on Front & Rear Doors
      [-0.45, 0.48].forEach((hz) => {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.032, 0.16), chromeMat);
        handle.position.set(dx * 1.03, 0.67, hz);
        this.carBody.add(handle);
      });

      // Front Fender M Air Breather / Side Gill
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.12, 0.08), blackGlossMat);
      gill.position.set(dx * 1.02, 0.54, -0.95);
      this.carBody.add(gill);

      const gillChrome = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.03, 0.07), chromeMat);
      gillChrome.position.set(dx * 1.025, 0.57, -0.95);
      this.carBody.add(gillChrome);
    });

    // Thin, Realistic A-Pillars (Left & Right) - Thin so cockpit view is totally unobstructed!
    [-0.72, 0.72].forEach((ax) => {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.66, 0.045), blackGlossMat);
      aPillar.position.set(ax, 1.08, -0.65);
      aPillar.rotation.x = -0.56;
      aPillar.rotation.z = ax > 0 ? 0.08 : -0.08;
      this.carBody.add(aPillar);
    });

    // Shadowline B-Pillars (Left & Right)
    [-0.78, 0.78].forEach((bx) => {
      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.07), blackGlossMat);
      bPillar.position.set(bx, 1.06, 0.15);
      this.carBody.add(bPillar);
    });

    // C-Pillars with Iconic Hofmeister Kink (Left & Right)
    [-0.74, 0.74].forEach((cx) => {
      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.62, 0.10), blackGlossMat);
      cPillar.position.set(cx, 1.08, 0.95);
      cPillar.rotation.x = 0.52;
      cPillar.rotation.z = cx > 0 ? -0.08 : 0.08;
      this.carBody.add(cPillar);

      // Hofmeister Kink forward angle tab
      const kink = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.08, 0.12), blackGlossMat);
      kink.position.set(cx * 1.02, 0.82, 0.78);
      this.carBody.add(kink);
    });

    // Gloss Black Roof Panel with Shark-Fin Antenna
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 1.75), blackGlossMat);
    roof.position.set(0, 1.38, 0.22);
    roof.castShadow = true;
    this.carBody.add(roof);

    const antenna = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.10, 4), blackGlossMat);
    antenna.position.set(0, 1.45, 0.92);
    antenna.rotation.x = -0.35;
    this.carBody.add(antenna);

    // Front Windshield (Crystal Transparent with Black Ceramic Perimeter)
    const frontWindshield = new THREE.Mesh(new THREE.PlaneGeometry(1.44, 0.70), glassMat);
    frontWindshield.position.set(0, 1.06, -0.64);
    frontWindshield.rotation.x = -Math.PI / 2 + 0.56;
    this.carBody.add(frontWindshield);

    // Rear Windshield
    const rearWindshield = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.66), privacyGlassMat);
    rearWindshield.position.set(0, 1.07, 1.05);
    rearWindshield.rotation.x = Math.PI / 2 - 0.52;
    this.carBody.add(rearWindshield);

    // Transparent Side Windows (Front Driver/Passenger & Rear)
    [-0.80, 0.80].forEach((wx) => {
      const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 0.44), glassMat);
      sideGlass.position.set(wx, 1.06, 0.18);
      sideGlass.rotation.y = wx > 0 ? Math.PI / 2 : -Math.PI / 2;
      this.carBody.add(sideGlass);
    });

    // M Twin-Stalk Aerodynamic Wing Mirrors (Left & Right)
    [-0.96, 0.96].forEach((mx) => {
      const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.025, 0.05), blackGlossMat);
      mirrorArm.position.set(mx * 0.90, 0.84, -0.52);
      this.carBody.add(mirrorArm);

      const mirrorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.085, 0.14), paintMat);
      mirrorHousing.position.set(mx, 0.87, -0.52);
      mirrorHousing.castShadow = true;
      this.carBody.add(mirrorHousing);

      // Reflective Chrome Mirror Face
      const mirrorGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.068), chromeMat);
      mirrorGlass.position.set(mx, 0.87, -0.44);
      this.carBody.add(mirrorGlass);
    });

    // ==========================================
    // 7. HIGH-DETAIL COCKPIT & DRIVER SEATING (REF 4)
    // ==========================================
    // Wide Horizontal Dashboard (Charcoal upper surface with silver trim line)
    // Sits at y=0.74 so it occupies only bottom 20-22% in cockpit view!
    const dashUpper = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.18, 0.48), dashCharcoalMat);
    dashUpper.position.set(0, 0.74, -0.50);
    this.carBody.add(dashUpper);

    // Silver Decorative Horizontal Accent Trim Strip (Ref 4)
    const dashSilverTrim = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.025, 0.02), interiorTrimSilverMat);
    dashSilverTrim.position.set(0, 0.69, -0.27);
    this.carBody.add(dashSilverTrim);

    // Air-Conditioning Vents (Left, Center Dual, Right)
    [-0.62, -0.06, 0.06, 0.62].forEach((vx) => {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.045, 0.02), blackGlossMat);
      vent.position.set(vx, 0.71, -0.26);
      this.carBody.add(vent);

      const ventBezel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.008, 0.025), interiorTrimSilverMat);
      ventBezel.position.set(vx, 0.69, -0.26);
      this.carBody.add(ventBezel);
    });

    // Curved Digital Driver Instrument Display (Speedometer, Tachometer, Gear)
    const clusterBinnacle = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.10), blackGlossMat);
    clusterBinnacle.position.set(-0.38, 0.83, -0.44);
    this.carBody.add(clusterBinnacle);

    const clusterScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.40, 0.11), screenClusterMat);
    clusterScreen.position.set(-0.38, 0.83, -0.38);
    this.carBody.add(clusterScreen);

    // Wide Central Infotainment Screen (Ref 4: wide horizontal display)
    const infoScreen = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.035), screenNavMat);
    infoScreen.position.set(0.12, 0.84, -0.40);
    infoScreen.rotation.y = -0.14; // Angled toward driver
    this.carBody.add(infoScreen);

    // Center Console in Charcoal Leather with Silver Borders
    const centerConsole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 1.1), dashCharcoalMat);
    centerConsole.position.set(0, 0.38, 0.1);
    this.carBody.add(centerConsole);

    // Electronic Gear Selector Lever (P/R/N/D)
    const shifterBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.12), blackGlossMat);
    shifterBase.position.set(-0.06, 0.49, -0.15);
    this.carBody.add(shifterBase);

    const shifterKnob = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.045), interiorTrimSilverMat);
    shifterKnob.position.set(-0.06, 0.54, -0.15);
    this.carBody.add(shifterKnob);

    // iDrive-Style Rotary Controller Dial with Silver Ring
    const idriveDial = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.025, 16), chromeMat);
    idriveDial.position.set(0.06, 0.50, -0.05);
    this.carBody.add(idriveDial);

    // Center Armrest
    const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.35), seatCharcoalMat);
    armrest.position.set(0, 0.52, 0.35);
    this.carBody.add(armrest);

    // 3-Spoke M-Sport Steering Wheel (Rotates dynamically with player steering!)
    this.steeringWheelGroup = new THREE.Group();
    this.steeringWheelGroup.position.set(-0.38, 0.77, -0.27);
    this.steeringWheelGroup.rotation.x = -0.38; // Tilted toward driver chest
    this.carBody.add(this.steeringWheelGroup);

    // Steering Column Shaft
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.20, 12), blackGlossMat);
    column.rotation.x = Math.PI / 2;
    column.position.set(0, 0, -0.10);
    this.steeringWheelGroup.add(column);

    // Thick Circular Steering Rim Grip
    const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 24), dashCharcoalMat);
    this.steeringWheelGroup.add(wheelRim);

    // Center Horn Boss with BMW Roundel
    const wheelHub = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.03, 16), blackGlossMat);
    wheelHub.rotation.x = Math.PI / 2;
    this.steeringWheelGroup.add(wheelHub);

    const wheelEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.032, 16), mBlueAccentMat);
    wheelEmblem.rotation.x = Math.PI / 2;
    this.steeringWheelGroup.add(wheelEmblem);

    // 3 Spokes with Silver Multi-Function Buttons (Left, Right, Bottom)
    [-Math.PI / 2, Math.PI / 2, 0].forEach((spokeAngle) => {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.115, 0.015), interiorTrimSilverMat);
      spoke.position.set(Math.cos(spokeAngle) * 0.068, Math.sin(spokeAngle) * 0.068, 0);
      spoke.rotation.z = spokeAngle - Math.PI / 2;
      this.steeringWheelGroup.add(spoke);
    });

    // Two Front Sport Bucket Seats (Driver on Left x=-0.38, Passenger on Right x=+0.38)
    const createFrontSportSeat = () => {
      const seatGroup = new THREE.Group();

      // Contoured Lower Cushion
      const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.56), seatCharcoalMat);
      cushion.position.set(0, 0.07, 0);
      seatGroup.add(cushion);

      // Reclined Sport Backrest
      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.13), seatCharcoalMat);
      backrest.position.set(0, 0.42, 0.25);
      backrest.rotation.x = 0.16;
      seatGroup.add(backrest);

      // Deep Lateral Bolsters with M-Blue Piping
      [-0.21, 0.21].forEach((bx) => {
        const bolster = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.50, 0.16), mBlueAccentMat);
        bolster.position.set(bx, 0.38, 0.22);
        bolster.rotation.x = 0.16;
        seatGroup.add(bolster);
      });

      // Integrated Headrest
      const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.09), seatCharcoalMat);
      headrest.position.set(0, 0.78, 0.33);
      headrest.rotation.x = 0.16;
      seatGroup.add(headrest);

      return seatGroup;
    };

    const driverSeatMesh = createFrontSportSeat();
    driverSeatMesh.position.set(-0.38, 0.26, 0.05);
    this.carBody.add(driverSeatMesh);

    const passengerSeatMesh = createFrontSportSeat();
    passengerSeatMesh.position.set(0.38, 0.26, 0.05);
    this.carBody.add(passengerSeatMesh);

    // Rear Bench Seat
    const rearBench = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.32, 0.55), seatCharcoalMat);
    rearBench.position.set(0, 0.40, 0.85);
    this.carBody.add(rearBench);

    // Driver's Seat Anchor (Where player character attaches)
    // Sits at (x: -0.38, y: 0.28, z: 0.10) so the head sits naturally at y = ~1.15m inside cabin!
    this.driverSeatAnchor = new THREE.Group();
    this.driverSeatAnchor.position.set(-0.38, 0.28, 0.10);
    this.carBody.add(this.driverSeatAnchor);

    // ==========================================
    // 8. REAR CLIP: BOOT, SPOILER, DIFFUSER & EXHAUSTS (REF 3)
    // ==========================================
    // Sculpted Boot / Trunk Lid
    const trunkLid = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.36, 1.2), paintMat);
    trunkLid.position.set(0, 0.56, 1.75);
    trunkLid.castShadow = true;
    this.carBody.add(trunkLid);

    // Subtle Integrated Carbon Lip Spoiler (Ref 3)
    const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.038, 0.16), carbonMat);
    spoiler.position.set(0, 0.76, 2.24);
    spoiler.rotation.x = 0.12;
    spoiler.castShadow = true;
    this.carBody.add(spoiler);

    // Sporty Rear Bumper
    const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.38, 0.48), paintMat);
    rearBumper.position.set(0, 0.40, 2.25);
    rearBumper.castShadow = true;
    this.carBody.add(rearBumper);

    // Rear Diffuser with 4 Vertical Aerodynamic Strakes
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.25, 0.35), blackGlossMat);
    diffuser.position.set(0, 0.27, 2.36);
    this.carBody.add(diffuser);

    [-0.30, -0.10, 0.10, 0.30].forEach((finX) => {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.14, 0.30), carbonMat);
      fin.position.set(finX, 0.25, 2.38);
      this.carBody.add(fin);
    });

    // Quad Chrome Exhaust Tips (Dual twin pipes on left & right)
    [-0.58, -0.46, 0.46, 0.58].forEach((exX) => {
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.22, 16), chromeMat);
      tip.rotation.x = Math.PI / 2;
      tip.position.set(exX, 0.23, 2.50);
      tip.castShadow = true;
      this.carBody.add(tip);

      const innerBore = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.04, 16), blackGlossMat);
      innerBore.rotation.x = Math.PI / 2;
      innerBore.position.set(exX, 0.23, 2.61);
      this.carBody.add(innerBore);
    });

    // Rear Number Plate ("HR 26 JAAT 0001")
    const rearPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.03), plateMat);
    rearPlate.position.set(0, 0.48, 2.49);
    this.carBody.add(rearPlate);

    const rearPlateText = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.035), plateTextMat);
    rearPlateText.position.set(0, 0.48, 2.49);
    this.carBody.add(rearPlateText);

    // ==========================================
    // 9. DISTINCTIVE 3D L-SHAPED OLED TAILLIGHTS (REF 3)
    // ==========================================
    [-0.68, 0.68].forEach((tx) => {
      // Horizontal Light Bar
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.11, 0.12), this.taillightBaseMat);
      tailBar.position.set(tx, 0.64, 2.41);
      this.carBody.add(tailBar);

      // Vertical Upright Hook (creating iconic BMW L-shape)
      const tailHook = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.12), this.taillightBaseMat);
      tailHook.position.set(tx + (tx > 0 ? 0.16 : -0.16), 0.70, 2.41);
      this.carBody.add(tailHook);

      // Active Dynamic Brake Light Strip
      const brakeStrip = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.13), this.brakeLightMat);
      brakeStrip.position.set(tx, 0.65, 2.42);
      this.carBody.add(brakeStrip);

      // Reverse White Lamp
      const revStrip = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.13), this.reverseLightMat);
      revStrip.position.set(tx + (tx > 0 ? -0.12 : 0.12), 0.60, 2.42);
      this.carBody.add(revStrip);
    });

    // Center High-Mounted Stop Lamp (CHMSL)
    const centerBrakeLamp = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.025, 0.03), this.brakeLightMat);
    centerBrakeLamp.position.set(0, 1.35, 1.06);
    this.carBody.add(centerBrakeLamp);

    // ==========================================
    // 10. PREMIUM MULTI-SPOKE SILVER ALLOY WHEELS (REF 2 & 3)
    // ==========================================
    const createMAlloyWheel = () => {
      const wheelGroup = new THREE.Group();

      // Performance Black Rubber Tire with Curved Sidewall
      const tireGeo = new THREE.CylinderGeometry(this.wheelRadius, this.wheelRadius, 0.26, 28);
      tireGeo.rotateZ(Math.PI / 2);
      const tire = new THREE.Mesh(tireGeo, tireRubberMat);
      tire.castShadow = true;
      wheelGroup.add(tire);

      // Inner Alloy Barrel
      const rimBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.26, 24), blackGlossMat);
      rimBarrel.rotateZ(Math.PI / 2);
      wheelGroup.add(rimBarrel);

      // Polished Silver Outer Lip
      const lipRing = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.015, 8, 24), wheelAlloyMat);
      lipRing.position.set(0.132, 0, 0);
      lipRing.rotation.y = Math.PI / 2;
      wheelGroup.add(lipRing);

      // Double-Spoke M-Sport Pattern (5 pairs = 10 spokes)
      for (let s = 0; s < 5; s++) {
        const baseAngle = (s * Math.PI * 2) / 5;

        [-0.07, 0.07].forEach((subOffset) => {
          const spokeAngle = baseAngle + subOffset;
          const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.25, 0.02), wheelAlloyMat);
          spoke.position.set(0.125, Math.cos(spokeAngle) * 0.135, Math.sin(spokeAngle) * 0.135);
          spoke.rotation.x = -spokeAngle;
          wheelGroup.add(spoke);
        });
      }

      // Center Hub Cap with BMW Roundel Accent
      const centerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.035, 16), chromeMat);
      centerCap.rotateZ(Math.PI / 2);
      centerCap.position.set(0.12, 0, 0);
      wheelGroup.add(centerCap);

      const capEmblem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.038, 16), mBlueAccentMat);
      capEmblem.rotateZ(Math.PI / 2);
      capEmblem.position.set(0.12, 0, 0);
      wheelGroup.add(capEmblem);

      // Cross-Drilled Steel Brake Rotor Disc
      const rotorGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.028, 24);
      rotorGeo.rotateZ(Math.PI / 2);
      const rotor = new THREE.Mesh(rotorGeo, brakeRotorMat);
      rotor.position.set(0.02, 0, 0);
      wheelGroup.add(rotor);

      // Estoril M-Sport Blue Brake Caliper
      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.16, 0.09), mCaliperMat);
      caliper.position.set(0.04, 0.13, 0);
      wheelGroup.add(caliper);

      return wheelGroup;
    };

    // Wheelbase: Front at z = -1.45, Rear at z = 1.45. Track: x = +/- 0.95
    // Front Left Steering Knuckle
    this.frontLeftKnuckle = new THREE.Group();
    this.frontLeftKnuckle.position.set(-0.95, this.wheelRadius, -1.45);
    this.frontLeftWheel = createMAlloyWheel();
    this.frontLeftKnuckle.add(this.frontLeftWheel);
    this.carBody.add(this.frontLeftKnuckle);

    // Front Right Steering Knuckle
    this.frontRightKnuckle = new THREE.Group();
    this.frontRightKnuckle.position.set(0.95, this.wheelRadius, -1.45);
    this.frontRightWheel = createMAlloyWheel();
    this.frontRightWheel.rotation.y = Math.PI; // Inverted for right side
    this.frontRightKnuckle.add(this.frontRightWheel);
    this.carBody.add(this.frontRightKnuckle);

    // Rear Left Wheel (Fixed to body axle)
    this.rearLeftWheel = createMAlloyWheel();
    this.rearLeftWheel.position.set(-0.95, this.wheelRadius, 1.45);
    this.carBody.add(this.rearLeftWheel);

    // Rear Right Wheel (Fixed to body axle)
    this.rearRightWheel = createMAlloyWheel();
    this.rearRightWheel.position.set(0.95, this.wheelRadius, 1.45);
    this.rearRightWheel.rotation.y = Math.PI;
    this.carBody.add(this.rearRightWheel);
  }

  /**
   * Toggle headlights on/off (H key)
   */
  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    const intensity = this.headlightsOn ? 2.8 : 0.0;
    this.headlightLeft.intensity = intensity;
    this.headlightRight.intensity = intensity;
    this.headlightHaloMat.emissiveIntensity = this.headlightsOn ? 2.5 : 0.4;
  }

  /**
   * Check if player is close enough to enter
   */
  canInteract(playerPos) {
    if (!playerPos) return false;
    const dist = Math.hypot(this.position.x - playerPos.x, this.position.z - playerPos.z);
    return dist < this.interactionDistance;
  }

  /**
   * Enter BMW driver's seat
   */
  enter(player) {
    this.isMounted = true;
    this.mountedPlayer = player;

    // Attach player into driver seat anchor
    player.mesh.position.set(0, 0, 0);
    player.mesh.rotation.set(0, 0, 0);
    this.driverSeatAnchor.add(player.mesh);

    // Set seated automotive driving posture holding steering wheel
    player.setDrivingCarPose(true);
  }

  /**
   * Exit BMW safely to driver side pavement
   */
  exit(player, scene) {
    this.isMounted = false;
    this.speed = 0;
    this.pitchAngle = 0;
    this.rollAngle = 0;
    this.carBody.rotation.set(0, 0, 0);

    // Detach player and place beside driver door
    this.driverSeatAnchor.remove(player.mesh);
    scene.add(player.mesh);

    // Place 1.85m to the left of the car
    const sideX = -Math.cos(this.heading) * 1.85;
    const sideZ = Math.sin(this.heading) * 1.85;

    player.position.set(
      this.position.x + sideX,
      this.position.y,
      this.position.z + sideZ
    );
    player.mesh.position.copy(player.position);
    player.mesh.rotation.set(0, this.heading, 0);
    player.velocity.set(0, 0, 0);

    // Restore upright on-foot posture & scale
    player.setDrivingCarPose(false);
    player.setCockpitMode(false);
    this.mountedPlayer = null;
  }

  mount(player) {
    this.enter(player);
  }

  dismount(player, scene) {
    this.exit(player, scene);
  }

  /**
   * Primary sports sedan kinematics, suspension, animations and physics loop
   */
  update(delta, input, buildingsManager, audioManager = null) {
    // 0. Update damage FX and cooldowns (runs continuously regardless of mount state)
    this.impactCooldown = Math.max(0, this.impactCooldown - delta);
    this.damageFX.update(delta);

    // Engine hood smoke & fire emission
    if (this.damageState !== 'PRISTINE') {
      this.fxTimer += delta;
      const emitInterval = (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') ? 0.08 : 0.18;
      if (this.fxTimer >= emitInterval) {
        this.fxTimer = 0;
        const hoodWorldPos = new THREE.Vector3(0, 0.8, -1.2).applyMatrix4(this.carBody.matrixWorld);
        this.damageFX.emitDamagePuff(hoodWorldPos, this.damageState);
      }
    }

    // Engine bay fire glow intensity
    if (this.damageState === 'CRITICAL' || this.damageState === 'DISABLED') {
      this.fireLight.intensity = Math.random() * 2.8 + 1.2;
    } else {
      this.fireLight.intensity = 0;
    }

    // Hazard lights blink when wrecked / disabled
    if (this.damageState === 'DISABLED') {
      this.hazardTimer += delta;
      if (this.hazardTimer >= 0.45) {
        this.hazardOn = !this.hazardOn;
        this.hazardTimer = 0;
      }
      this.brakeLightMat.emissiveIntensity = this.hazardOn ? 2.5 : 0.1;
      this.brakeLightMat.color.setHex(0xf59e0b); // Amber hazard blink
    }

    if (!this.isMounted) {
      this.carBody.rotation.set(0, 0, 0);
      if (this.damageState !== 'DISABLED') {
        this.brakeLightMat.emissiveIntensity = 0.5;
        this.brakeLightMat.color.setHex(0xef4444);
      }
      this.reverseLightMat.emissiveIntensity = 0.0;
      return;
    }

    // Disabled vehicle cannot drive
    if (this.damageState === 'DISABLED') {
      this.speed = 0;
      return;
    }

    const moveInput = input.getMovement();
    const isAccelerating = moveInput.y > 0.05;
    const isBraking = moveInput.y < -0.05;
    const isHandbrake = input.keys.jump || input.touchJump;

    // Performance degradation below 30% health
    const isDegraded = this.health < 30;
    const currentAccel = isDegraded ? (this.acceleration * 0.5) : this.acceleration;
    const currentMaxSpeed = isDegraded ? (this.maxForwardSpeed * 0.55) : this.maxForwardSpeed;

    // Headlight toggle key support (H key)
    if (input.consumeToggleHeadlights?.()) {
      this.toggleHeadlights();
    }

    // 1. Acceleration / Throttle
    if (isAccelerating) {
      if (this.speed < 0) {
        this.speed += this.brakeForce * delta;
      } else {
        this.speed += currentAccel * delta * moveInput.y;
        if (this.speed > currentMaxSpeed) {
          this.speed = currentMaxSpeed;
        }
      }
    } else if (isBraking) {
      if (this.speed > 0.8) {
        this.speed -= this.brakeForce * delta * Math.abs(moveInput.y);
      } else {
        // Reverse
        this.speed -= currentAccel * 0.55 * delta * Math.abs(moveInput.y);
        if (this.speed < -this.maxReverseSpeed) {
          this.speed = -this.maxReverseSpeed;
        }
      }
    } else {
      this.speed *= Math.pow(this.naturalDrag, delta * 60);
      if (Math.abs(this.speed) < 0.05) this.speed = 0;
    }

    // Emergency Handbrake / Drift
    if (isHandbrake) {
      this.speed = THREE.MathUtils.lerp(this.speed, 0, Math.min(1.0, this.handbrakeForce * delta * 0.15));
    }

    // 2. High-speed Adaptive Steering
    // As car reaches 180 km/h, steering sensitivity smoothly drops to prevent highway rollovers
    const speedKmh = this.getSpeedKmh();
    const speedRatio = Math.min(1.0, speedKmh / 180.0);
    const dynamicMaxSteering = this.maxSteeringAngle * (1.0 - speedRatio * 0.65);

    const steerInput = -moveInput.x;
    const targetSteering = steerInput * dynamicMaxSteering;
    this.steeringAngle = THREE.MathUtils.lerp(
      this.steeringAngle,
      targetSteering,
      Math.min(1.0, this.steeringSpeed * delta)
    );

    // Pivot front wheel knuckles
    this.frontLeftKnuckle.rotation.y = this.steeringAngle;
    this.frontRightKnuckle.rotation.y = this.steeringAngle;

    // Rotate Steering Wheel smoothly inside cockpit!
    if (this.steeringWheelGroup) {
      this.steeringWheelGroup.rotation.z = -this.steeringAngle * 3.2;
    }

    // 3. Heading & Turning Update
    if (Math.abs(this.speed) > 0.1) {
      const dynamicTurnRate = this.steeringAngle * this.turnRateMultiplier;
      const turnDir = this.speed >= 0 ? 1 : -1;
      this.heading += dynamicTurnRate * turnDir * delta * Math.min(1.8, Math.abs(this.speed) / 6.0);
      this.mesh.rotation.y = this.heading;
    }

    // 4. Body Suspension Movement: Pitch & Roll Sway
    // Pitch: Squat on acceleration (rear dips, -pitch), Dive on hard braking (+pitch)
    let targetPitch = 0;
    if (isAccelerating && this.speed >= 0) targetPitch = -0.038; // Nose lifts
    if (isBraking && this.speed > 2.0) targetPitch = 0.058;     // Nose dives
    this.pitchAngle = THREE.MathUtils.lerp(this.pitchAngle, targetPitch, delta * 8.0);
    this.carBody.rotation.x = this.pitchAngle;

    // Roll: Centrifugal chassis sway on cornering (body leans outward)
    const targetRoll = -this.steeringAngle * speedRatio * 0.14;
    this.rollAngle = THREE.MathUtils.lerp(this.rollAngle, targetRoll, delta * 9.0);
    this.carBody.rotation.z = this.rollAngle;

    // 5. Four Wheel Spin
    const wheelRotDelta = (this.speed * delta) / this.wheelRadius;
    this.wheelRotation += wheelRotDelta;
    this.frontLeftWheel.rotation.x = this.wheelRotation;
    this.frontRightWheel.rotation.x = -this.wheelRotation; // Inverted for flipped right wheel
    this.rearLeftWheel.rotation.x = this.wheelRotation;
    this.rearRightWheel.rotation.x = -this.wheelRotation;

    // 6. Dynamic Brake Lights & Reverse Lights
    const isHardBraking = isBraking && (this.speed > 0.6 || isHandbrake);
    this.brakeLightMat.emissiveIntensity = isHardBraking ? 2.8 : 0.5;
    this.brakeLightMat.color.setHex(isHardBraking ? 0xff3333 : 0xef4444);

    const isReversing = this.speed < -0.2;
    this.reverseLightMat.emissiveIntensity = isReversing ? 2.5 : 0.0;

    // 7. Proposed Translation & Building Collision
    // Forward vector in world space: (-sin(heading), 0, -cos(heading))
    const forwardX = -Math.sin(this.heading);
    const forwardZ = -Math.cos(this.heading);

    const nextX = this.position.x + forwardX * this.speed * delta;
    const nextZ = this.position.z + forwardZ * this.speed * delta;

    if (buildingsManager && buildingsManager.checkCollision(nextX, nextZ, this.collisionRadius)) {
      // Rebound with realistic impact reaction, speed reduction & collision damage
      this.applyCollisionImpact(this.speed, null, audioManager);
    } else {
      this.position.x = nextX;
      this.position.z = nextZ;
    }

    // 8. Ground elevation tracking (slope on eastern riverbank)
    let groundHeight = 0.0;
    if (this.position.x > 135) {
      const factor = Math.min(1.0, (this.position.x - 135) / 60);
      groundHeight = -factor * 3.8;
      if (Math.abs(this.position.z) < 3.2 && this.position.x >= 144 && this.position.x <= 178) {
        groundHeight = -0.95;
      }
    }

    this.position.y = groundHeight + 0.1;
    this.mesh.position.copy(this.position);
  }

  /**
   * Driver's Eye World Coordinates (for First-Person Cockpit Camera)
   * Positioned so dashboard covers bottom 20-25% and windshield gives full view of road!
   */
  getCockpitWorldPosition() {
    const eyeLocal = new THREE.Vector3(-0.38, 1.14, 0.12);
    eyeLocal.applyMatrix4(this.carBody.matrixWorld);
    return eyeLocal;
  }

  /**
   * Speed in KM/H (0 - 180 km/h)
   */
  getSpeedKmh() {
    return Math.round(Math.abs(this.speed) * 3.6);
  }

  /**
   * 6-speed automatic transmission gear calculation
   */
  getGear() {
    if (!this.isMounted) return 'P';
    if (this.speed < -0.5) return 'R';
    if (Math.abs(this.speed) < 0.5) return 'N';

    const kmh = this.getSpeedKmh();
    if (kmh < 35) return 'D1';
    if (kmh < 65) return 'D2';
    if (kmh < 100) return 'D3';
    if (kmh < 135) return 'D4';
    if (kmh < 165) return 'D5';
    return 'D6';
  }

  getDriveStatus() {
    if (!this.isMounted) return 'PARKED';
    if (this.speed > 0.5) return 'DRIVE';
    if (this.speed < -0.5) return 'REVERSE';
    return 'IDLE';
  }
}
