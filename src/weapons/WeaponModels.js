import * as THREE from 'three';

/**
 * Procedural Three.js 3D models for JAAT-6 weapons.
 * Designed with lightweight geometries, balanced PBR materials,
 * realistic silhouettes, and designated muzzle positions.
 */

// Shared PBR materials
const gunMetalMat = new THREE.MeshStandardMaterial({
  color: 0x1e242b,
  metalness: 0.85,
  roughness: 0.28
});

const darkSteelMat = new THREE.MeshStandardMaterial({
  color: 0x0f172a,
  metalness: 0.9,
  roughness: 0.22
});

const woodMat = new THREE.MeshStandardMaterial({
  color: 0x78350f,
  roughness: 0.65,
  metalness: 0.05
});

const sniperBodyMat = new THREE.MeshStandardMaterial({
  color: 0x334155,
  roughness: 0.55,
  metalness: 0.35
});

const glassLensMat = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  metalness: 0.9,
  roughness: 0.1,
  transparent: true,
  opacity: 0.85
});

/**
 * Procedural 9mm Tactical Pistol
 */
export function createPistolModel() {
  const group = new THREE.Group();
  group.name = 'Pistol_Model';

  // 1. Grip / Handle
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.14, 0.065), darkSteelMat);
  grip.position.set(0, -0.06, -0.02);
  grip.rotation.x = -0.22; // Natural pistol grip rake angle
  group.add(grip);

  // Magazine base plate
  const magBase = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.015, 0.07), darkSteelMat);
  magBase.position.set(0, -0.13, -0.035);
  magBase.rotation.x = -0.22;
  group.add(magBase);

  // 2. Lower Receiver & Trigger Guard
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.04, 0.15), gunMetalMat);
  receiver.position.set(0, 0.0, 0.03);
  group.add(receiver);

  // Trigger guard loop
  const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.045, 0.05), gunMetalMat);
  triggerGuard.position.set(0, -0.035, 0.02);
  group.add(triggerGuard);

  // Trigger blade
  const trigger = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.03, 0.015), darkSteelMat);
  trigger.position.set(0, -0.03, 0.015);
  trigger.rotation.x = 0.25;
  group.add(trigger);

  // 3. Slide & Barrel Assembly
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.048, 0.19), darkSteelMat);
  slide.position.set(0, 0.038, 0.035);
  group.add(slide);

  // Barrel front tip
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.04, 10), gunMetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.036, 0.135);
  group.add(barrel);

  // Iron Sights (Rear notch and front post)
  const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.015, 0.015), gunMetalMat);
  rearSight.position.set(0, 0.066, -0.05);
  group.add(rearSight);

  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.015, 0.015), gunMetalMat);
  frontSight.position.set(0, 0.066, 0.12);
  group.add(frontSight);

  // Muzzle position for raycasting, bullet tracer, and muzzle flash
  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'Pistol_MuzzleAnchor';
  muzzleAnchor.position.set(0, 0.036, 0.16);
  group.add(muzzleAnchor);
  group.userData.muzzleAnchor = muzzleAnchor;
  group.userData.muzzleOffset = new THREE.Vector3(0, 0.036, 0.16);
  return group;
}

/**
 * Procedural Assault Rifle (AK-47 / Commando Rifle)
 */
export function createAssaultRifleModel() {
  const group = new THREE.Group();
  group.name = 'AssaultRifle_Model';

  // 1. Stamped Steel Receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.075, 0.32), gunMetalMat);
  receiver.position.set(0, 0.01, 0.0);
  group.add(receiver);

  // Receiver top cover
  const topCover = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.26, 8, 1, false, 0, Math.PI), gunMetalMat);
  topCover.rotation.x = Math.PI / 2;
  topCover.position.set(0, 0.052, -0.01);
  group.add(topCover);

  // 2. Wooden Buttstock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.09, 0.24), woodMat);
  stock.position.set(0, -0.015, -0.27);
  stock.rotation.x = -0.08;
  group.add(stock);

  // 3. Wooden Handguard / Foregrip
  const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.065, 0.22), woodMat);
  handguard.position.set(0, 0.012, 0.26);
  group.add(handguard);

  // 4. Barrel & Gas Tube Assembly
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 10), darkSteelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, 0.46);
  group.add(barrel);

  const gasTube = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.24, 8), darkSteelMat);
  gasTube.rotation.x = Math.PI / 2;
  gasTube.position.set(0, 0.042, 0.34);
  group.add(gasTube);

  // Slanted Muzzle Brake
  const muzzleBrake = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.06, 10), gunMetalMat);
  muzzleBrake.rotation.x = Math.PI / 2;
  muzzleBrake.position.set(0, 0.012, 0.66);
  group.add(muzzleBrake);

  // Front Sight Post
  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.045, 0.025), gunMetalMat);
  frontSight.position.set(0, 0.052, 0.61);
  group.add(frontSight);

  // 5. Curved 30-Round Banana Magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.19, 0.09), darkSteelMat);
  mag.position.set(0, -0.10, 0.08);
  mag.rotation.x = 0.34; // Authentic curved magazine tilt forward
  group.add(mag);

  // 6. Pistol Grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.12, 0.055), woodMat);
  grip.position.set(0, -0.075, -0.09);
  grip.rotation.x = -0.28;
  group.add(grip);

  // Trigger guard
  const triggerGuard = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.04, 0.06), darkSteelMat);
  triggerGuard.position.set(0, -0.04, -0.03);
  group.add(triggerGuard);

  // Muzzle position
  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'AR_MuzzleAnchor';
  muzzleAnchor.position.set(0, 0.012, 0.69);
  group.add(muzzleAnchor);
  group.userData.muzzleAnchor = muzzleAnchor;
  group.userData.muzzleOffset = new THREE.Vector3(0, 0.012, 0.69);
  return group;
}

/**
 * Procedural .338 Heavy Precision Bolt-Action Sniper Rifle
 */
export function createSniperRifleModel() {
  const group = new THREE.Group();
  group.name = 'SniperRifle_Model';

  // 1. Long Ergonomic Sniper Chassis / Stock
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.52), sniperBodyMat);
  chassis.position.set(0, 0.0, 0.0);
  group.add(chassis);

  // Buttstock with adjustable cheek pad
  const buttstock = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.11, 0.28), sniperBodyMat);
  buttstock.position.set(0, 0.01, -0.38);
  group.add(buttstock);

  const cheekPad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.035, 0.14), darkSteelMat);
  cheekPad.position.set(0, 0.075, -0.34);
  group.add(cheekPad);

  // Rubber recoil buttpad
  const buttpad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 0.03), darkSteelMat);
  buttpad.position.set(0, 0.01, -0.53);
  group.add(buttpad);

  // 2. Heavy Fluted Free-Floating Barrel
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.68, 12), darkSteelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.025, 0.54);
  group.add(barrel);

  // Massive Multi-Port Muzzle Brake
  const muzzleBrake = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.042, 0.09), darkSteelMat);
  muzzleBrake.position.set(0, 0.025, 0.90);
  group.add(muzzleBrake);

  // 3. High-Power Optical Sniper Scope Assembly
  const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.28, 12), darkSteelMat);
  scopeTube.rotation.x = Math.PI / 2;
  scopeTube.position.set(0, 0.095, -0.01);
  group.add(scopeTube);

  // Front Objective Bell (Large lens)
  const frontBell = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.08, 12), darkSteelMat);
  frontBell.rotation.x = -Math.PI / 2;
  frontBell.position.set(0, 0.095, 0.15);
  group.add(frontBell);

  const frontLens = new THREE.Mesh(new THREE.CircleGeometry(0.029, 12), glassLensMat);
  frontLens.position.set(0, 0.095, 0.191);
  group.add(frontLens);

  // Rear Ocular Eyepiece
  const rearBell = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.06, 12), darkSteelMat);
  rearBell.rotation.x = Math.PI / 2;
  rearBell.position.set(0, 0.095, -0.16);
  group.add(rearBell);

  const rearLens = new THREE.Mesh(new THREE.CircleGeometry(0.026, 12), glassLensMat);
  rearLens.rotation.y = Math.PI;
  rearLens.position.set(0, 0.095, -0.191);
  group.add(rearLens);

  // Scope Mount Rings
  [-0.08, 0.07].forEach((ringZ) => {
    const ring = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.05, 0.025), gunMetalMat);
    ring.position.set(0, 0.068, ringZ);
    group.add(ring);
  });

  // Scope Turrets (Elevation and Windage adjustment dials)
  const turretTop = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), gunMetalMat);
  turretTop.position.set(0, 0.125, -0.01);
  group.add(turretTop);

  const turretSide = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 10), gunMetalMat);
  turretSide.rotation.z = Math.PI / 2;
  turretSide.position.set(0.03, 0.095, -0.01);
  group.add(turretSide);

  // 4. Detachable 5-Round Box Magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.11, 0.09), darkSteelMat);
  mag.position.set(0, -0.075, 0.06);
  group.add(mag);

  // 5. Tactical Pistol Grip
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.13, 0.055), darkSteelMat);
  grip.position.set(0, -0.08, -0.14);
  grip.rotation.x = -0.25;
  group.add(grip);

  // 6. Bolt Action Handle (turned downward on right side)
  const boltStem = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.05, 8), gunMetalMat);
  boltStem.rotation.z = -Math.PI / 3;
  boltStem.position.set(0.04, 0.045, -0.08);
  group.add(boltStem);

  const boltKnob = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), darkSteelMat);
  boltKnob.position.set(0.065, 0.028, -0.08);
  group.add(boltKnob);

  // Folded / Low-profile Bipod under front barrel
  const bipodMount = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.025, 0.045), gunMetalMat);
  bipodMount.position.set(0, -0.02, 0.38);
  group.add(bipodMount);

  [-0.025, 0.025].forEach((bx) => {
    const bipodLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.18, 6), darkSteelMat);
    bipodLeg.rotation.x = -Math.PI / 2 + 0.15;
    bipodLeg.position.set(bx, -0.035, 0.46);
    group.add(bipodLeg);
  });

  // Muzzle position
  const muzzleAnchor = new THREE.Object3D();
  muzzleAnchor.name = 'Sniper_MuzzleAnchor';
  muzzleAnchor.position.set(0, 0.025, 0.95);
  group.add(muzzleAnchor);
  group.userData.muzzleAnchor = muzzleAnchor;
  group.userData.muzzleOffset = new THREE.Vector3(0, 0.025, 0.95);
  return group;
}
