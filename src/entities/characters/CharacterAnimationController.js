import * as THREE from 'three';

/**
 * CharacterAnimationController
 * ----------------------------
 * Reusable skeletal pose & locomotion animator shared by all JAAT-6 world characters:
 * police officers, rural villagers, civilian pedestrians, security guards, gang members,
 * and mission allies.
 *
 * Keeps feet synced to actual movement speed (no ground sliding), drives smooth knee/elbow
 * bending, natural breathing, conversational gestures, seated posture, and vehicle takeover poses.
 */
export class CharacterAnimationController {
  constructor(rig, options = {}) {
    this.rig = rig;
    this.basePelvisY = rig.pelvis ? rig.pelvis.position.y : 0.92;
    this.time = Math.random() * 12;
    this.stridePhase = Math.random() * Math.PI * 2;
    this.hasWeapon = Boolean(options.hasWeapon);
    this.hasLathi = Boolean(options.hasLathi);
  }

  /**
   * Updates all articulated rig joints smoothly for the given state & ground speed.
   * @param {number} delta Frame delta time in seconds
   * @param {string} state 'IDLE' | 'WALK' | 'PATROL' | 'RUN' | 'CHASE' | 'PANIC' | 'FLEE_VEHICLE' | 'TALKING' | 'SITTING' | 'INVESTIGATING' | 'APPROACH_VEHICLE' | 'ALERT' | 'ATTACK' | 'ENTER_VEHICLE' | 'EXIT_VEHICLE' | 'DISABLED'
   * @param {number} speed Horizontal ground speed in m/s (used to sync stride rate & avoid sliding)
   */
  update(delta, state = 'IDLE', speed = 0) {
    if (!this.rig || !this.rig.pelvis) return;
    this.time += delta;

    const r = this.rig;
    const blend = Math.min(1.0, delta * 10.0);

    // Default neutral pose targets
    let pelvisY = this.basePelvisY;
    let torsoRotX = 0;
    let torsoRotY = 0;
    let headRotX = 0;
    let headRotY = 0;

    let lThighX = 0, rThighX = 0;
    let lShinX = 0, rShinX = 0;
    let lUpperX = 0, rUpperX = 0;
    let lUpperZ = -0.06, rUpperZ = 0.06;
    let lForeX = -0.14, rForeX = -0.14;

    if (state === 'DISABLED') {
      // Collapsed / Stunned Limbs
      lUpperX = -0.3;
      rUpperX = 0.25;
      lShinX = 0.2;
      rShinX = 0.15;
    } else if (state === 'SITTING') {
      pelvisY = this.basePelvisY - 0.36;
      torsoRotX = -0.04;
      lThighX = -Math.PI * 0.46;
      rThighX = -Math.PI * 0.46;
      lShinX = Math.PI * 0.46;
      rShinX = Math.PI * 0.46;
      lUpperX = -0.25 + Math.sin(this.time * 1.4) * 0.04;
      rUpperX = -0.25 - Math.sin(this.time * 1.4) * 0.04;
      lForeX = -0.45;
      rForeX = -0.45;
      headRotY = Math.sin(this.time * 0.7) * 0.16;
    } else if (state === 'ENTER_VEHICLE' || state === 'EXIT_VEHICLE') {
      pelvisY = this.basePelvisY - 0.14;
      torsoRotX = 0.16;
      const step = Math.sin(this.time * 10.0);
      lThighX = -0.52 + step * 0.25;
      rThighX = -0.35 - step * 0.25;
      lShinX = 0.65;
      rShinX = 0.45;
      lUpperX = -0.45;
      rUpperX = -0.58;
      lForeX = -0.5;
      rForeX = -0.6;
    } else if (speed > 0.15 || ['WALK', 'PATROL', 'RUN', 'CHASE', 'PANIC', 'FLEE_VEHICLE', 'APPROACH_VEHICLE'].includes(state)) {
      const effectiveSpeed = Math.max(0.8, speed);
      const isRun = effectiveSpeed > 3.6 || state === 'RUN' || state === 'CHASE' || state === 'PANIC' || state === 'FLEE_VEHICLE';
      // Sync stride frequency directly to actual displacement speed -> zero foot sliding!
      const strideLength = isRun ? 1.55 : 0.92;
      const stepFreq = (effectiveSpeed / strideLength) * Math.PI * 2;
      this.stridePhase += stepFreq * delta * 0.52;

      const s = Math.sin(this.stridePhase);
      const c = Math.cos(this.stridePhase);
      const legAmp = isRun ? 0.68 : Math.min(0.46, 0.24 + effectiveSpeed * 0.11);

      lThighX = s * legAmp;
      rThighX = -s * legAmp;

      // Realistic trailing knee bend during swing-through
      lShinX = Math.max(0.04, -c * (isRun ? 0.85 : 0.42) + (isRun ? 0.22 : 0.08));
      rShinX = Math.max(0.04, c * (isRun ? 0.85 : 0.42) + (isRun ? 0.22 : 0.08));

      pelvisY = this.basePelvisY + Math.abs(Math.sin(this.stridePhase)) * (isRun ? 0.065 : 0.032) - (isRun ? 0.03 : 0.01);
      torsoRotX = isRun ? 0.18 : 0.06;
      torsoRotY = -s * (isRun ? 0.12 : 0.06);

      if (state === 'PANIC' || state === 'FLEE_VEHICLE') {
        // Raised frantic arms while fleeing
        lUpperX = -2.15 + Math.sin(this.time * 12) * 0.25;
        rUpperX = -2.15 - Math.sin(this.time * 12) * 0.25;
        lForeX = -0.65;
        rForeX = -0.65;
      } else if (this.hasWeapon && (state === 'CHASE' || state === 'ATTACK')) {
        lUpperX = -0.45;
        rUpperX = -1.25;
        lForeX = -0.6;
        rForeX = -0.35;
      } else if (this.hasLathi && state === 'CHASE') {
        lUpperX = -0.45 + c * 0.35;
        rUpperX = -1.05 + Math.sin(this.time * 8) * 0.35;
        lForeX = -0.7;
        rForeX = -0.5;
      } else {
        const armAmp = legAmp * (isRun ? 1.05 : 0.72);
        lUpperX = -s * armAmp;
        rUpperX = s * armAmp;
        lForeX = isRun ? -0.85 : -0.24 - Math.max(0, s) * 0.18;
        rForeX = isRun ? -0.85 : -0.24 - Math.max(0, -s) * 0.18;
      }
    } else if (state === 'TALKING' || state === 'INVESTIGATING' || state === 'ALERT' || state === 'ATTACK') {
      const breathe = Math.sin(this.time * 2.4) * 0.012;
      pelvisY = this.basePelvisY + breathe;

      if (state === 'TALKING') {
        torsoRotY = Math.sin(this.time * 1.4) * 0.08;
        headRotX = Math.sin(this.time * 3.1) * 0.07;
        headRotY = Math.sin(this.time * 1.1) * 0.12;
        lUpperX = -0.42 + Math.sin(this.time * 3.8) * 0.18;
        rUpperX = -0.48 - Math.sin(this.time * 3.4) * 0.20;
        lForeX = -0.68;
        rForeX = -0.72;
      } else if (state === 'INVESTIGATING') {
        torsoRotX = 0.10;
        headRotY = Math.sin(this.time * 1.6) * 0.38;
        headRotX = 0.12;
        lUpperX = -0.18;
        rUpperX = -0.32;
        rForeX = -0.55;
      } else if (state === 'ATTACK' || (state === 'ALERT' && this.hasWeapon)) {
        torsoRotY = -0.22;
        rUpperX = -1.45;
        rForeX = -0.12;
        lUpperX = -0.55;
        lForeX = -0.65;
      } else {
        // ALERT / SUSPICIOUS guard posture
        lUpperX = -0.15;
        rUpperX = -0.42;
        rForeX = -0.45;
        headRotY = Math.sin(this.time * 2.2) * 0.28;
      }
    } else if (state === 'WAVING' || state === 'GREETING') {
      pelvisY = this.basePelvisY + Math.sin(this.time * 2.2) * 0.012;
      headRotY = Math.sin(this.time * 2.5) * 0.10;
      headRotX = -0.06;
      rUpperX = -2.25;
      rUpperZ = 0.25 + Math.sin(this.time * 8.0) * 0.22;
      rForeX = -0.35;
      lUpperX = -0.08;
    } else if (state === 'HANDSHAKE' || state === 'HIGH_FIVE') {
      pelvisY = this.basePelvisY;
      torsoRotX = 0.06;
      rUpperX = state === 'HIGH_FIVE' ? -2.05 : -1.15;
      rUpperZ = 0.08;
      rForeX = state === 'HIGH_FIVE' ? -0.20 : -0.45 + Math.sin(this.time * 6.0) * 0.10;
      lUpperX = -0.10;
    } else if (state === 'HUGGING') {
      pelvisY = this.basePelvisY - 0.02;
      torsoRotX = 0.12;
      lUpperX = -1.25;
      rUpperX = -1.25;
      lUpperZ = 0.35;
      rUpperZ = -0.35;
      lForeX = -0.95;
      rForeX = -0.95;
      headRotX = 0.10;
    } else if (state === 'HOLDING_HANDS') {
      pelvisY = this.basePelvisY + Math.sin(this.time * 2.0) * 0.01;
      lUpperX = -0.28;
      rUpperX = -0.28;
      lUpperZ = -0.22;
      rUpperZ = 0.22;
      lForeX = -0.25;
      rForeX = -0.25;
    } else if (state === 'KISSING') {
      pelvisY = this.basePelvisY - 0.01;
      torsoRotX = 0.10;
      headRotX = -0.12;
      headRotY = 0.08;
      lUpperX = -0.65;
      rUpperX = -0.65;
      lForeX = -0.75;
      rForeX = -0.75;
    } else if (state === 'DANCING') {
      const beat = Math.sin(this.time * 6.5);
      const bounce = Math.abs(beat) * 0.06;
      pelvisY = this.basePelvisY - 0.04 + bounce;
      torsoRotY = beat * 0.18;
      torsoRotX = 0.06 + Math.cos(this.time * 6.5) * 0.05;
      headRotY = -beat * 0.12;
      lThighX = -0.14 + beat * 0.14;
      rThighX = -0.14 - beat * 0.14;
      lShinX = 0.22;
      rShinX = 0.22;
      lUpperX = -1.15 + beat * 0.35;
      rUpperX = -1.15 - beat * 0.35;
      lForeX = -0.85;
      rForeX = -0.85;
    } else if (state === 'EATING' || state === 'DRINKING') {
      pelvisY = this.basePelvisY - 0.02;
      const sip = Math.sin(this.time * 3.0);
      rUpperX = -0.85 - Math.max(0, sip) * 0.45;
      rForeX = -1.05 - Math.max(0, sip) * 0.35;
      headRotX = 0.08 + Math.max(0, sip) * 0.08;
      lUpperX = -0.20;
      lForeX = -0.40;
    } else if (state === 'PHONE') {
      pelvisY = this.basePelvisY + Math.sin(this.time * 1.8) * 0.01;
      headRotX = 0.24;
      rUpperX = -0.75;
      rForeX = -1.15;
      lUpperX = -0.12;
    } else if (state === 'RELAXING') {
      pelvisY = this.basePelvisY - 0.02 + Math.sin(this.time * 1.5) * 0.01;
      torsoRotX = -0.04;
      headRotY = Math.sin(this.time * 0.5) * 0.18;
      lUpperX = 0.10;
      rUpperX = 0.10;
      lUpperZ = -0.18;
      rUpperZ = 0.18;
    } else {
      // Natural breathing IDLE with subtle glance and relaxed stance
      const breathe = Math.sin(this.time * 2.1) * 0.012;
      pelvisY = this.basePelvisY + breathe;
      torsoRotX = 0.02 + breathe * 0.4;
      headRotY = Math.sin(this.time * 0.65) * 0.14;
      headRotX = Math.sin(this.time * 1.05) * 0.04;
      lUpperX = Math.sin(this.time * 1.5) * 0.04;
      rUpperX = -Math.sin(this.time * 1.5) * 0.04 - (this.hasLathi ? 0.16 : 0);
      lForeX = -0.16;
      rForeX = this.hasLathi ? -0.36 : -0.16;
    }

    r.pelvis.position.y = THREE.MathUtils.lerp(r.pelvis.position.y, pelvisY, blend);
    r.torso.rotation.x = THREE.MathUtils.lerp(r.torso.rotation.x, torsoRotX, blend);
    r.torso.rotation.y = THREE.MathUtils.lerp(r.torso.rotation.y, torsoRotY, blend);
    r.head.rotation.x = THREE.MathUtils.lerp(r.head.rotation.x, headRotX, blend);
    r.head.rotation.y = THREE.MathUtils.lerp(r.head.rotation.y, headRotY, blend);

    r.leftThigh.rotation.x = THREE.MathUtils.lerp(r.leftThigh.rotation.x, lThighX, blend);
    r.rightThigh.rotation.x = THREE.MathUtils.lerp(r.rightThigh.rotation.x, rThighX, blend);
    r.leftShin.rotation.x = THREE.MathUtils.lerp(r.leftShin.rotation.x, lShinX, blend);
    r.rightShin.rotation.x = THREE.MathUtils.lerp(r.rightShin.rotation.x, rShinX, blend);

    r.leftUpperArm.rotation.x = THREE.MathUtils.lerp(r.leftUpperArm.rotation.x, lUpperX, blend);
    r.rightUpperArm.rotation.x = THREE.MathUtils.lerp(r.rightUpperArm.rotation.x, rUpperX, blend);
    r.leftUpperArm.rotation.z = THREE.MathUtils.lerp(r.leftUpperArm.rotation.z, lUpperZ, blend);
    r.rightUpperArm.rotation.z = THREE.MathUtils.lerp(r.rightUpperArm.rotation.z, rUpperZ, blend);
    r.leftForeArm.rotation.x = THREE.MathUtils.lerp(r.leftForeArm.rotation.x, lForeX, blend);
    r.rightForeArm.rotation.x = THREE.MathUtils.lerp(r.rightForeArm.rotation.x, rForeX, blend);
  }
}
