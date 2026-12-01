import * as THREE from 'three';

/**
 * CameraController is the unified, professional camera system for JAAT-6.
 * Features:
 * - 8 Selectable On-Foot Camera Angles (Eye-Level, Shoulder, Low-Angle, High-Angle, Ground-Level, Dutch, Over-The-Shoulder, Wide)
 * - Anti-Clipping Obstacle Avoidance (Raycast / AABB check with buildings, walls, and terrain)
 * - Vehicle Profiles: Royal Bullet 350 (banking/chase), BMW M-Sport (chase & cockpit), Lamborghini (supercar), Helicopter (cockpit/gunner/flight)
 * - Combat Aiming & Precision Sniper Optical Zoom
 * - Reusable Scripted Cinematic Camera Controller
 * - Smooth dampening, zero jitter, and mobile touch compatibility
 */
export class CameraController {
  constructor(camera, target = null) {
    this.camera = camera;
    this.target = target;
    this.worldBuildings = null;

    // Vehicle tracking state
    this.vehicleTarget = null;
    this.vehicleType = 'BIKE'; // 'BIKE' | 'CAR' | 'SUPERCAR' | 'HELI' | 'BUFFALO'
    this.isDriving = false;
    this.drivingViewMode = 'CHASE'; // 'CHASE' | 'COCKPIT' | 'GUNNER' | 'CLOSE'
    this.cockpitYaw = 0;
    this.cockpitPitch = 0;

    // Free orbit angles
    this.yaw = 0;
    this.pitch = 0.22;
    this.roll = 0;

    // -------------------------------------------------------------
    // 8 ON-FOOT CAMERA PERSPECTIVE MODES
    // -------------------------------------------------------------
    this.cameraModes = [
      { id: 'SHOULDER', name: 'SHOULDER-LEVEL', distance: 3.8, height: 1.85, fov: 62, shoulderOffset: 0.65, pitchBias: 0, roll: 0 },
      { id: 'EYE_LEVEL', name: 'EYE-LEVEL', distance: 2.2, height: 1.65, fov: 66, shoulderOffset: 0.45, pitchBias: 0, roll: 0 },
      { id: 'LOW_ANGLE', name: 'LOW-ANGLE (HEROIC)', distance: 4.2, height: 0.95, fov: 64, shoulderOffset: 0.55, pitchBias: -0.16, roll: 0 },
      { id: 'HIGH_ANGLE', name: 'HIGH-ANGLE (OVERVIEW)', distance: 8.5, height: 5.2, fov: 58, shoulderOffset: 0.0, pitchBias: 0.24, roll: 0 },
      { id: 'GROUND_LEVEL', name: 'GROUND-LEVEL (CINEMATIC)', distance: 3.6, height: 0.45, fov: 68, shoulderOffset: 0.40, pitchBias: -0.22, roll: 0 },
      { id: 'DUTCH_ANGLE', name: 'DUTCH ANGLE (TILT)', distance: 4.0, height: 1.70, fov: 62, shoulderOffset: 0.60, pitchBias: 0, roll: 0.20 },
      { id: 'OVER_SHOULDER', name: 'OVER-THE-SHOULDER', distance: 2.4, height: 1.55, fov: 54, shoulderOffset: 0.72, pitchBias: 0, roll: 0 },
      { id: 'WIDE', name: 'WIDE-ANGLE (EXPLORATION)', distance: 8.2, height: 2.6, fov: 75, shoulderOffset: 0.0, pitchBias: 0, roll: 0 }
    ];
    this.currentModeIndex = 0;

    // Combat & Sniper Zoom states
    this.isAiming = false;
    this.isSniperZoom = false;
    this.isSniperWeapon = false;
    this.sniperZoomLevel = 1.0;

    // Vehicle Camera Profiles
    this.bikeCamConfig = { distance: 6.8, height: 2.4, baseFov: 60, maxFov: 68, topSpeed: 95 };
    this.carCamConfig = { distance: 7.4, height: 2.3, lookHeight: 1.05, baseFov: 60, maxFov: 74, topSpeed: 180 };
    this.supercarCamConfig = { distance: 7.0, height: 1.85, lookHeight: 0.95, baseFov: 62, maxFov: 80, topSpeed: 240 };
    this.heliCamConfig = { distance: 14.5, height: 4.6, lookHeight: 1.0, baseFov: 62, maxFov: 72, topSpeed: 175 };
    this.buffaloCamConfig = { distance: 6.8, height: 2.35, lookHeight: 1.15, baseFov: 60, maxFov: 68, topSpeed: 48 };

    // Tracking positions
    this.currentPosition = new THREE.Vector3(0, 18, 45);
    this.currentLookAt = new THREE.Vector3(0, 2, 0);

    // Operational state: 'MENU' | 'TRANSITIONING' | 'GAMEPLAY' | 'CINEMATIC'
    this.state = 'MENU';
    this.menuTime = 0;
    this.transitionProgress = 0;
    this.transitionStartPos = new THREE.Vector3();
    this.transitionStartLook = new THREE.Vector3();

    // Scripted Cinematic Sequence player
    this.cinematicSequence = null;
    this.cinematicIndex = 0;
    this.cinematicTimer = 0;
    this.onCinematicComplete = null;

    this.mouseSensitivity = 0.0022;
    this.onModeChangeCallback = null;
  }

  setWorldBuildings(buildings) {
    this.worldBuildings = buildings;
  }

  setOnModeChangeCallback(cb) {
    this.onModeChangeCallback = cb;
  }

  setMode(mode) {
    if (mode === 'TRANSITIONING') {
      this.state = 'TRANSITIONING';
      this.transitionProgress = 0;
      this.transitionStartPos.copy(this.camera.position);
      this.transitionStartLook.copy(this.currentLookAt);
    } else {
      this.state = mode;
    }
  }

  setDrivingTarget(vehicle, type = 'BIKE') {
    if (vehicle) {
      this.vehicleTarget = vehicle;
      this.vehicleType = type;
      this.isDriving = true;
      if (type === 'HELI') {
        this.drivingViewMode = 'COCKPIT';
      } else {
        this.drivingViewMode = 'CHASE';
      }
      this.cockpitYaw = 0;
      this.cockpitPitch = 0;
      this.yaw = (vehicle.heading || 0) + (vehicle.cameraHeadingOffset || 0);
      this.pitch = (type === 'CAR' || type === 'SUPERCAR') ? 0.18 : (type === 'HELI' ? 0.14 : (type === 'BUFFALO' ? 0.18 : 0.22));
    } else {
      this.vehicleTarget = null;
      this.isDriving = false;
      this.drivingViewMode = 'CHASE';
      this.camera.up.set(0, 1, 0);
      this.camera.rotation.z = 0;
      this.camera.fov = this.cameraModes[this.currentModeIndex].fov;
      this.camera.updateProjectionMatrix();
    }
  }

  /**
   * Cycle through perspective modes (V key / Mobile button)
   */
  cycleViewMode() {
    if (this.isDriving) {
      if (this.vehicleType === 'CAR' || this.vehicleType === 'SUPERCAR') {
        this.drivingViewMode = (this.drivingViewMode === 'CHASE') ? 'COCKPIT' : 'CHASE';
        this.cockpitYaw = 0;
        this.cockpitPitch = 0;
        if (this.onModeChangeCallback) {
          this.onModeChangeCallback(this.drivingViewMode === 'COCKPIT' ? 'COCKPIT INTERIOR' : 'CHASE CAMERA');
        }
      } else if (this.vehicleType === 'HELI') {
        if (this.drivingViewMode === 'COCKPIT') {
          this.drivingViewMode = 'GUNNER';
        } else if (this.drivingViewMode === 'GUNNER') {
          this.drivingViewMode = 'CHASE';
        } else {
          this.drivingViewMode = 'COCKPIT';
        }
        this.cockpitYaw = 0;
        this.cockpitPitch = 0;
        if (this.onModeChangeCallback) {
          this.onModeChangeCallback(`HELI: ${this.drivingViewMode}`);
        }
      } else if (this.vehicleType === 'BIKE') {
        this.drivingViewMode = (this.drivingViewMode === 'CHASE') ? 'CLOSE' : 'CHASE';
        if (this.onModeChangeCallback) {
          this.onModeChangeCallback(this.drivingViewMode === 'CLOSE' ? 'BULLET 350: CLOSE RIDER' : 'BULLET 350: CHASE');
        }
      }
      return;
    }

    // On-foot 8 mode cycle
    this.currentModeIndex = (this.currentModeIndex + 1) % this.cameraModes.length;
    const mode = this.cameraModes[this.currentModeIndex];
    if (this.onModeChangeCallback) {
      this.onModeChangeCallback(mode.name);
    }
  }

  getCurrentModeName() {
    if (this.isDriving) {
      return `${this.vehicleType} ${this.drivingViewMode}`;
    }
    return this.cameraModes[this.currentModeIndex].name;
  }

  getDrivingViewMode() {
    return this.drivingViewMode;
  }

  update(delta, input) {
    if (this.state === 'MENU') {
      this.updateCinematicMenuCamera(delta);
      return;
    }

    if (this.state === 'CINEMATIC') {
      this.updateCinematicSequence(delta);
      return;
    }

    if (this.state === 'TRANSITIONING') {
      this.updateTransitionToGameplay(delta, input);
      return;
    }

    // Camera view toggle key (V)
    if (input && input.consumeChangeView && input.consumeChangeView()) {
      this.cycleViewMode();
    }

    if (this.isDriving && this.vehicleTarget) {
      this.updateVehicleCamera(delta, input);
      return;
    }

    // Standard On-Foot Gameplay Update
    this.updateGameplayCamera(delta, input);
  }

  // -------------------------------------------------------------
  // REUSABLE SCRIPTED CINEMATIC CAMERA SYSTEM
  // -------------------------------------------------------------
  playCinematicSequence(sequence, onComplete = null) {
    if (!sequence || sequence.length === 0) return;
    this.cinematicSequence = sequence;
    this.cinematicIndex = 0;
    this.cinematicTimer = 0;
    this.onCinematicComplete = onComplete;
    this.state = 'CINEMATIC';

    // Initialize first shot
    const firstShot = sequence[0];
    this.currentPosition.copy(firstShot.startPos);
    this.currentLookAt.copy(firstShot.startLook);
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
    if (firstShot.fov) {
      this.camera.fov = firstShot.fov;
      this.camera.updateProjectionMatrix();
    }
    if (firstShot.roll) {
      this.camera.rotation.z = firstShot.roll;
    } else {
      this.camera.rotation.z = 0;
    }
  }

  isCinematicActive() {
    return this.state === 'CINEMATIC';
  }

  updateCinematicSequence(delta) {
    if (!this.cinematicSequence || this.cinematicIndex >= this.cinematicSequence.length) {
      this.endCinematic();
      return;
    }

    const shot = this.cinematicSequence[this.cinematicIndex];
    this.cinematicTimer += delta;
    const progress = Math.min(1.0, this.cinematicTimer / (shot.duration || 3.0));
    const ease = shot.easeLinear ? progress : (progress < 0.5 ? 2 * progress * progress : -1 + (4 - 2 * progress) * progress);

    this.currentPosition.lerpVectors(shot.startPos, shot.endPos || shot.startPos, ease);
    this.currentLookAt.lerpVectors(shot.startLook, shot.endLook || shot.startLook, ease);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    if (shot.roll) {
      this.camera.rotation.z = THREE.MathUtils.lerp(shot.startRoll || 0, shot.roll, ease);
    }

    if (progress >= 1.0) {
      this.cinematicIndex++;
      this.cinematicTimer = 0;
      if (this.cinematicIndex >= this.cinematicSequence.length) {
        this.endCinematic();
      }
    }
  }

  endCinematic() {
    this.state = 'GAMEPLAY';
    this.camera.rotation.z = 0;
    this.camera.up.set(0, 1, 0);
    this.camera.fov = this.cameraModes[this.currentModeIndex].fov;
    this.camera.updateProjectionMatrix();
    if (this.onCinematicComplete) {
      const cb = this.onCinematicComplete;
      this.onCinematicComplete = null;
      cb();
    }
  }

  updateCinematicMenuCamera(delta) {
    this.menuTime += delta * 0.12;

    const radius = 65;
    const height = 24 + Math.sin(this.menuTime * 1.5) * 4.0;
    const camX = Math.sin(this.menuTime) * radius;
    const camZ = Math.cos(this.menuTime) * radius + 20;

    this.currentPosition.set(camX, height, camZ);
    this.currentLookAt.set(0, 4.5, 0);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  updateTransitionToGameplay(delta, input) {
    this.transitionProgress += delta * 0.85;

    const mode = this.cameraModes[this.currentModeIndex];
    const targetPos = this.target.position;

    const desiredGameplayPos = new THREE.Vector3(
      targetPos.x,
      targetPos.y + mode.height,
      targetPos.z + mode.distance
    );
    const desiredGameplayLook = new THREE.Vector3(
      targetPos.x,
      targetPos.y + 1.45,
      targetPos.z
    );

    const t = Math.min(1.0, this.transitionProgress);
    const ease = 1 - Math.pow(1 - t, 3);

    this.currentPosition.lerpVectors(this.transitionStartPos, desiredGameplayPos, ease);
    this.currentLookAt.lerpVectors(this.transitionStartLook, desiredGameplayLook, ease);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    if (t >= 1.0) {
      this.state = 'GAMEPLAY';
      this.yaw = 0;
      this.pitch = 0.22;
    }
  }

  // -------------------------------------------------------------
  // OBSTACLE ANTI-CLIPPING SYSTEM
  // -------------------------------------------------------------
  checkObstacleClipping(targetEyePos, desiredCamPos) {
    const rayDir = new THREE.Vector3().subVectors(desiredCamPos, targetEyePos);
    const maxDist = rayDir.length();
    if (maxDist < 0.2) return desiredCamPos;
    rayDir.normalize();

    let closestDist = maxDist;

    // Check collision against world building AABB colliders
    if (this.worldBuildings && this.worldBuildings.colliders) {
      const colliders = this.worldBuildings.colliders;
      for (let i = 0; i < colliders.length; i++) {
        const b = colliders[i];
        // Ray vs Box intersection
        const t = this.intersectRayAABB(
          targetEyePos.x, targetEyePos.y, targetEyePos.z,
          rayDir.x, rayDir.y, rayDir.z,
          b.minX - 0.35, b.maxX + 0.35,
          (b.minY || 0) - 0.2, (b.maxY || 25) + 0.2,
          b.minZ - 0.35, b.maxZ + 0.35
        );
        if (t !== null && t > 0.3 && t < closestDist) {
          closestDist = t;
        }
      }
    }

    if (closestDist < maxDist) {
      // Pull camera forward in front of obstacle
      const safeDist = Math.max(0.65, closestDist - 0.45);
      return new THREE.Vector3(
        targetEyePos.x + rayDir.x * safeDist,
        targetEyePos.y + rayDir.y * safeDist,
        targetEyePos.z + rayDir.z * safeDist
      );
    }

    return desiredCamPos;
  }

  intersectRayAABB(ox, oy, oz, dx, dy, dz, minX, maxX, minY, maxY, minZ, maxZ) {
    let tmin = (minX - ox) / (dx || 0.000001);
    let tmax = (maxX - ox) / (dx || 0.000001);
    if (tmin > tmax) { const temp = tmin; tmin = tmax; tmax = temp; }

    let tymin = (minY - oy) / (dy || 0.000001);
    let tymax = (maxY - oy) / (dy || 0.000001);
    if (tymin > tymax) { const temp = tymin; tymin = tymax; tymax = temp; }

    if ((tmin > tymax) || (tymin > tmax)) return null;
    if (tymin > tmin) tmin = tymin;
    if (tymax < tmax) tmax = tymax;

    let tzmin = (minZ - oz) / (dz || 0.000001);
    let tzmax = (maxZ - oz) / (dz || 0.000001);
    if (tzmin > tzmax) { const temp = tzmin; tzmin = tzmax; tzmax = temp; }

    if ((tmin > tzmax) || (tzmin > tmax)) return null;
    if (tzmin > tmin) tmin = tzmin;
    if (tzmax < tmax) tmax = tzmax;

    return tmin >= 0 ? tmin : (tmax >= 0 ? tmax : null);
  }

  // -------------------------------------------------------------
  // ON-FOOT THIRD-PERSON GAMEPLAY CAMERA
  // -------------------------------------------------------------
  updateGameplayCamera(delta, input) {
    if (!this.target) return;

    const mouseDelta = input.consumeMouseDelta ? input.consumeMouseDelta() : { x: 0, y: 0 };
    const sensModifier = (this.isAiming && this.isSniperWeapon && this.isSniperZoom)
      ? 0.32
      : (this.isAiming ? 0.65 : 1.0);

    this.yaw -= mouseDelta.x * this.mouseSensitivity * sensModifier;
    this.pitch += mouseDelta.y * this.mouseSensitivity * sensModifier;

    const minPitch = -0.15;
    const maxPitch = 1.25;
    this.pitch = Math.max(minPitch, Math.min(maxPitch, this.pitch));

    const targetPos = this.target.position;
    const targetEyePos = new THREE.Vector3(targetPos.x, targetPos.y + 1.55, targetPos.z);
    let desiredPos, desiredLookAt;
    let targetFov = this.cameraModes[this.currentModeIndex].fov;
    let targetRoll = this.cameraModes[this.currentModeIndex].roll || 0;

    if (this.isAiming) {
      if (this.isSniperWeapon && this.isSniperZoom) {
        // High Magnification Scope View
        targetFov = 16.0 / this.sniperZoomLevel;
        targetRoll = 0;
        if (this.camera.near !== 0.05) {
          this.camera.near = 0.05;
          this.camera.updateProjectionMatrix();
        }

        const eyePos = new THREE.Vector3(targetPos.x, targetPos.y + 1.62, targetPos.z);
        const lookDist = 50.0;
        const forwardX = -Math.sin(this.yaw) * Math.cos(this.pitch) * lookDist;
        const forwardY = -Math.sin(this.pitch) * lookDist;
        const forwardZ = -Math.cos(this.yaw) * Math.cos(this.pitch) * lookDist;

        desiredPos = eyePos;
        desiredLookAt = new THREE.Vector3(eyePos.x + forwardX, eyePos.y + forwardY, eyePos.z + forwardZ);
      } else {
        // Over-the-shoulder tactical combat framing
        targetFov = 48.0;
        targetRoll = 0;
        if (this.camera.near !== 0.2) {
          this.camera.near = 0.2;
          this.camera.updateProjectionMatrix();
        }

        const aimDist = 2.4;
        const aimHeight = 1.55;
        const shoulderOffset = 0.68;

        const horizontalDist = aimDist * Math.cos(this.pitch);
        const verticalDist = aimDist * Math.sin(this.pitch) + aimHeight;

        const offsetX = Math.sin(this.yaw) * horizontalDist;
        const offsetZ = Math.cos(this.yaw) * horizontalDist;
        const sideX = Math.cos(this.yaw) * shoulderOffset;
        const sideZ = -Math.sin(this.yaw) * shoulderOffset;

        const unclippedPos = new THREE.Vector3(
          targetPos.x + offsetX + sideX,
          targetPos.y + verticalDist,
          targetPos.z + offsetZ + sideZ
        );
        desiredPos = this.checkObstacleClipping(targetEyePos, unclippedPos);

        const lookDist = 35.0;
        const forwardX = -Math.sin(this.yaw) * Math.cos(this.pitch) * lookDist;
        const forwardY = -Math.sin(this.pitch) * lookDist;
        const forwardZ = -Math.cos(this.yaw) * Math.cos(this.pitch) * lookDist;

        desiredLookAt = new THREE.Vector3(
          desiredPos.x + forwardX,
          desiredPos.y + forwardY,
          desiredPos.z + forwardZ
        );
      }
    } else {
      // Normal third-person selected perspective mode
      if (this.camera.near !== 0.2) {
        this.camera.near = 0.2;
        this.camera.updateProjectionMatrix();
      }

      const mode = this.cameraModes[this.currentModeIndex];
      targetFov = mode.fov;
      targetRoll = mode.roll || 0;

      // Adapt camera framing dynamically when inside multi-floor interior corridors
      const isIndoors = targetPos.y > 0.5 || (targetPos.x >= 68 && targetPos.x <= 102 && targetPos.z >= -165 && targetPos.z <= -130);
      const camDist = isIndoors ? Math.min(mode.distance, 2.5) : mode.distance;
      const camHeight = isIndoors ? Math.min(mode.height, 1.35) : mode.height;

      const effectivePitch = this.pitch + (mode.pitchBias || 0);
      const horizontalDist = camDist * Math.cos(effectivePitch);
      const verticalDist = camDist * Math.sin(effectivePitch) + camHeight;

      const offsetX = Math.sin(this.yaw) * horizontalDist;
      const offsetZ = Math.cos(this.yaw) * horizontalDist;
      const sideX = Math.cos(this.yaw) * (isIndoors ? mode.shoulderOffset * 0.7 : mode.shoulderOffset);
      const sideZ = -Math.sin(this.yaw) * (isIndoors ? mode.shoulderOffset * 0.7 : mode.shoulderOffset);

      const unclippedPos = new THREE.Vector3(
        targetPos.x + offsetX + sideX,
        Math.max(targetPos.y + 0.25, Math.max(0.42, targetPos.y + verticalDist)),
        targetPos.z + offsetZ + sideZ
      );

      // Perform anti-clipping obstacle test
      desiredPos = this.checkObstacleClipping(targetEyePos, unclippedPos);

      desiredLookAt = new THREE.Vector3(
        targetPos.x + sideX * 0.4,
        targetPos.y + 1.45,
        targetPos.z + sideZ * 0.4
      );
    }

    // Smooth FOV & Roll interpolation
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 12.0);
      this.camera.updateProjectionMatrix();
    }
    if (Math.abs(this.camera.rotation.z - targetRoll) > 0.01) {
      this.camera.rotation.z = THREE.MathUtils.lerp(this.camera.rotation.z, targetRoll, delta * 8.0);
    }

    const damping = Math.min(1.0, delta * (this.isAiming ? 18.0 : 12.0));
    this.currentPosition.lerp(desiredPos, damping);
    this.currentLookAt.lerp(desiredLookAt, damping);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  // -------------------------------------------------------------
  // DEDICATED VEHICLE CAMERAS (BULLET 350, BMW, LAMBORGHINI, HELI)
  // -------------------------------------------------------------
  updateVehicleCamera(delta, input) {
    const vehicle = this.vehicleTarget;
    const vPos = vehicle.position;

    // A. FIRST-PERSON COCKPIT (BMW / SUPERCAR)
    if ((this.vehicleType === 'CAR' || this.vehicleType === 'SUPERCAR') && this.drivingViewMode === 'COCKPIT') {
      if (this.camera.near !== 0.05) {
        this.camera.near = 0.05;
        this.camera.updateProjectionMatrix();
      }

      const mouseDelta = input.consumeMouseDelta ? input.consumeMouseDelta() : { x: 0, y: 0 };
      this.cockpitYaw -= mouseDelta.x * this.mouseSensitivity;
      this.cockpitPitch += mouseDelta.y * this.mouseSensitivity;
      this.cockpitYaw = Math.max(-1.4, Math.min(1.4, this.cockpitYaw));
      this.cockpitPitch = Math.max(-0.45, Math.min(0.55, this.cockpitPitch));

      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 74, delta * 6.0);
      this.camera.updateProjectionMatrix();

      const eyePos = vehicle.getCockpitWorldPosition ? vehicle.getCockpitWorldPosition() : new THREE.Vector3(vPos.x, vPos.y + 1.2, vPos.z);
      const totalYaw = vehicle.heading + this.cockpitYaw;
      const totalPitch = (vehicle.pitchAngle || 0) + this.cockpitPitch - 0.05;

      const lookDist = 20.0;
      const forwardX = -Math.sin(totalYaw) * Math.cos(totalPitch) * lookDist;
      const forwardY = -Math.sin(totalPitch) * lookDist;
      const forwardZ = -Math.cos(totalYaw) * Math.cos(totalPitch) * lookDist;

      const lookTarget = new THREE.Vector3(
        eyePos.x + forwardX,
        eyePos.y + forwardY,
        eyePos.z + forwardZ
      );

      this.currentPosition.copy(eyePos);
      this.currentLookAt.lerp(lookTarget, Math.min(1.0, delta * 25.0));

      this.camera.position.copy(this.currentPosition);
      this.camera.lookAt(this.currentLookAt);
      return;
    }

    // B. HELICOPTER FLIGHT CAMERAS
    if (this.vehicleType === 'HELI') {
      const mouseDelta = input.consumeMouseDelta ? input.consumeMouseDelta() : { x: 0, y: 0 };

      if (this.drivingViewMode === 'COCKPIT') {
        if (this.camera.near !== 0.05) {
          this.camera.near = 0.05;
          this.camera.updateProjectionMatrix();
        }
        this.cockpitYaw -= mouseDelta.x * this.mouseSensitivity;
        this.cockpitPitch += mouseDelta.y * this.mouseSensitivity;
        this.cockpitYaw = Math.max(-1.45, Math.min(1.45, this.cockpitYaw));
        this.cockpitPitch = Math.max(-0.65, Math.min(0.55, this.cockpitPitch));

        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 76, delta * 6.0);
        this.camera.updateProjectionMatrix();

        const eyePos = vehicle.getCockpitWorldPosition();
        const lookDist = 30.0;
        const localLook = new THREE.Vector3(
          -0.45 + Math.sin(this.cockpitYaw) * Math.cos(this.cockpitPitch) * lookDist,
          1.58 + Math.sin(this.cockpitPitch) * lookDist - 0.7,
          1.28 + Math.cos(this.cockpitYaw) * Math.cos(this.cockpitPitch) * lookDist
        );
        localLook.applyMatrix4(vehicle.heliBody.matrixWorld);

        this.currentPosition.copy(eyePos);
        this.currentLookAt.lerp(localLook, Math.min(1.0, delta * 30.0));
        this.camera.position.copy(this.currentPosition);

        const worldUp = new THREE.Vector3(0, 1, 0).transformDirection(vehicle.heliBody.matrixWorld);
        this.camera.up.copy(worldUp);
        this.camera.lookAt(this.currentLookAt);
        return;
      }

      // Restore camera up
      if (this.camera.up.y !== 1 || this.camera.up.x !== 0 || this.camera.up.z !== 0) {
        this.camera.up.set(0, 1, 0);
      }

      if (this.drivingViewMode === 'GUNNER') {
        if (this.camera.near !== 0.1) {
          this.camera.near = 0.1;
          this.camera.updateProjectionMatrix();
        }
        this.cockpitYaw -= mouseDelta.x * this.mouseSensitivity;
        this.cockpitPitch += mouseDelta.y * this.mouseSensitivity;
        this.cockpitYaw = Math.max(-1.25, Math.min(1.25, this.cockpitYaw));
        this.cockpitPitch = Math.max(-0.95, Math.min(0.40, this.cockpitPitch));

        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, 56, delta * 6.0);
        this.camera.updateProjectionMatrix();

        const gunnerPos = vehicle.getGunnerWorldPosition();
        const lookDist = 45.0;
        const localGunnerLook = new THREE.Vector3(
          Math.sin(this.cockpitYaw) * Math.cos(this.cockpitPitch) * lookDist,
          1.15 + Math.sin(this.cockpitPitch) * lookDist - 0.2,
          3.10 + Math.cos(this.cockpitYaw) * Math.cos(this.cockpitPitch) * lookDist
        );
        localGunnerLook.applyMatrix4(vehicle.heliBody.matrixWorld);

        this.currentPosition.copy(gunnerPos);
        this.currentLookAt.lerp(localGunnerLook, Math.min(1.0, delta * 30.0));
        this.camera.position.copy(this.currentPosition);
        this.camera.lookAt(this.currentLookAt);
        return;
      }

      // Helicopter Third-Person Chase
      const cfg = this.heliCamConfig;
      this.yaw -= mouseDelta.x * this.mouseSensitivity;
      this.pitch += mouseDelta.y * this.mouseSensitivity;
      this.pitch = Math.max(-0.45, Math.min(0.95, this.pitch));

      const currentSpeed = vehicle.getSpeedKmh();
      const isYawing = Boolean(input.keys?.rotateLeft || input.keys?.rotateRight || input.touchYawLeft || input.touchYawRight);
      if ((isYawing || currentSpeed > 4.0) && Math.abs(mouseDelta.x) < 0.5) {
        let diff = vehicle.heading - this.yaw;
        while (diff < -Math.PI) diff += Math.PI * 2;
        while (diff > Math.PI) diff -= Math.PI * 2;
        const alignRate = isYawing ? 4.2 : 2.8;
        this.yaw += diff * Math.min(1.0, delta * alignRate);
      }

      const speedNorm = Math.min(1.0, currentSpeed / cfg.topSpeed);
      const targetFov = cfg.baseFov + speedNorm * (cfg.maxFov - cfg.baseFov);
      this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 4.0);
      this.camera.updateProjectionMatrix();

      const horizontalDist = cfg.distance * Math.cos(this.pitch);
      const verticalDist = cfg.distance * Math.sin(this.pitch) + cfg.height;
      const offsetX = -Math.sin(this.yaw) * horizontalDist;
      const offsetZ = -Math.cos(this.yaw) * horizontalDist;

      const desiredPos = new THREE.Vector3(
        vPos.x + offsetX,
        Math.max(0.8, vPos.y + verticalDist),
        vPos.z + offsetZ
      );
      const desiredLook = new THREE.Vector3(
        vPos.x + Math.sin(this.yaw) * 6.0,
        vPos.y + (cfg.lookHeight || 1.0),
        vPos.z + Math.cos(this.yaw) * 6.0
      );

      const damping = Math.min(1.0, delta * 12.0);
      this.currentPosition.lerp(desiredPos, damping);
      this.currentLookAt.lerp(desiredLook, damping);

      this.camera.up.set(0, 1, 0);
      this.camera.position.copy(this.currentPosition);
      this.camera.lookAt(this.currentLookAt);

      if (vehicle.roll) {
        this.camera.rotateZ(vehicle.roll * 0.22);
      }
      return;
    }

    // C. THIRD-PERSON CHASE FOR BULLET 350, BMW, LAMBORGHINI & BUFFALO
    if (this.camera.near !== 0.2) {
      this.camera.near = 0.2;
      this.camera.updateProjectionMatrix();
    }

    let cfg;
    if (this.vehicleType === 'SUPERCAR') {
      cfg = this.supercarCamConfig;
    } else if (this.vehicleType === 'CAR') {
      cfg = this.carCamConfig;
    } else if (this.vehicleType === 'BUFFALO') {
      cfg = this.buffaloCamConfig;
    } else {
      // Royal Bullet 350
      cfg = (this.drivingViewMode === 'CLOSE')
        ? { distance: 4.8, height: 1.95, baseFov: 65, maxFov: 72, topSpeed: 95 }
        : this.bikeCamConfig;
    }

    const mouseDelta = input.consumeMouseDelta ? input.consumeMouseDelta() : { x: 0, y: 0 };
    this.yaw -= mouseDelta.x * this.mouseSensitivity;
    this.pitch += mouseDelta.y * this.mouseSensitivity;
    this.pitch = Math.max(-0.02, Math.min(0.85, this.pitch));

    // Smooth auto-alignment behind vehicle heading
    const camHeading = (vehicle.heading || 0) + (vehicle.cameraHeadingOffset || 0);
    if (Math.abs(vehicle.speed || 0) > 1.2 && Math.abs(mouseDelta.x) < 0.5) {
      let diff = camHeading - this.yaw;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      this.yaw += diff * Math.min(1.0, delta * ((this.vehicleType === 'CAR' || this.vehicleType === 'SUPERCAR') ? 3.8 : 3.2));
    }

    // Dynamic speed-sensitive FOV expansion
    const currentSpeed = vehicle.getSpeedKmh ? vehicle.getSpeedKmh() : Math.abs(vehicle.speed || 0) * 3.6;
    const speedRatio = Math.min(1.0, currentSpeed / cfg.topSpeed);
    const targetFov = cfg.baseFov + speedRatio * (cfg.maxFov - cfg.baseFov);
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, delta * 4.5);
    this.camera.updateProjectionMatrix();

    // Inertial effects (Car & Supercar)
    let accelDistOffset = 0;
    let accelHeightOffset = 0;
    let lateralSteerOffset = 0;

    if (this.vehicleType === 'CAR' || this.vehicleType === 'SUPERCAR') {
      const moveInput = input.getMovement ? input.getMovement() : { y: 0 };
      const isThrottling = moveInput.y > 0.05 && vehicle.speed >= 0;
      const isBraking = moveInput.y < -0.05 && vehicle.speed > 2.0;

      if (isThrottling) {
        accelDistOffset = speedRatio * 0.55;
        accelHeightOffset = -0.08 * speedRatio;
      }
      if (isBraking) {
        accelDistOffset = -0.45;
        accelHeightOffset = 0.14;
      }
      lateralSteerOffset = -(vehicle.steeringAngle || 0) * speedRatio * 0.75;
    }

    const dist = cfg.distance + speedRatio * 0.85 + accelDistOffset;
    const height = cfg.height + accelHeightOffset;

    const horizontalDist = dist * Math.cos(this.pitch);
    const verticalDist = dist * Math.sin(this.pitch) + height;

    const offsetX = Math.sin(this.yaw) * horizontalDist;
    const offsetZ = Math.cos(this.yaw) * horizontalDist;
    const sideX = Math.cos(this.yaw) * lateralSteerOffset;
    const sideZ = -Math.sin(this.yaw) * lateralSteerOffset;

    const desiredX = vPos.x + offsetX + sideX;
    const desiredY = Math.max(0.65, vPos.y + verticalDist);
    const desiredZ = vPos.z + offsetZ + sideZ;

    const unclippedPos = new THREE.Vector3(desiredX, desiredY, desiredZ);
    const vehicleEye = new THREE.Vector3(vPos.x, vPos.y + 1.2, vPos.z);
    const desiredPos = this.checkObstacleClipping(vehicleEye, unclippedPos);

    const lookTargetHeight = cfg.lookHeight || 1.1;
    const desiredLook = new THREE.Vector3(vPos.x, vPos.y + lookTargetHeight, vPos.z);

    const damping = Math.min(1.0, delta * (this.vehicleType === 'CAR' ? 12.0 : 11.0));
    this.currentPosition.lerp(desiredPos, damping);
    this.currentLookAt.lerp(desiredLook, damping);

    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    // Motorcycle banking tilt (local Z roll, never overwrites Euler Z after lookAt)
    if (this.vehicleType === 'BIKE' && vehicle.leanAngle) {
      this.camera.rotateZ(vehicle.leanAngle * 0.18);
    }
  }

  setAimMode(isAiming, isSniperZoom = false, isSniperWeapon = false) {
    this.isAiming = isAiming;
    this.isSniperZoom = isSniperZoom;
    this.isSniperWeapon = isSniperWeapon;
  }

  adjustSniperZoom(deltaFactor) {
    this.sniperZoomLevel = Math.max(1.0, Math.min(2.8, this.sniperZoomLevel + deltaFactor));
  }

  getYaw() {
    return this.yaw;
  }
}
