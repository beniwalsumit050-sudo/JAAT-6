/**
 * MobileControls implements a complete, ergonomic two-thumb touch control system
 * for JAAT-6 on mobile and tablet browsers:
 * - Left thumb: Analog virtual joystick for movement, steering & helicopter cyclic
 * - Right thumb: Dedicated drag-to-look zone for 360° camera orbit & tactical aiming
 * - Multi-touch tracking: simultaneous movement, camera rotation, and combat firing
 * - Context-sensitive switching: automatically adapts for On-Foot, Vehicle Driving,
 *   Helicopter Flight, and Menu states
 * - Safe area padding, notch awareness, and gesture prevention
 */
export class MobileControls {
  constructor(inputManager) {
    this.inputManager = inputManager;

    // Root containers
    this.container = document.getElementById('mobile-controls');
    this.rotateOverlay = document.getElementById('rotate-device-overlay');

    // Left-side Joystick elements
    this.joystickZone = document.getElementById('joystick-zone');
    this.joystickKnob = document.getElementById('joystick-knob');
    this.joystickTouchId = null;
    this.joystickOrigin = { x: 0, y: 0 };
    this.joystickVec = { x: 0, y: 0 };
    this.maxRadius = 48;

    // Right-side Touch Look Zone
    this.lookZone = document.getElementById('touch-look-zone');
    this.lookTouchId = null;
    this.lastLookPos = { x: 0, y: 0 };
    this.lookSensitivity = 1.6;

    // On-Foot Action Buttons (Right cluster)
    this.actionGroup = document.getElementById('touch-action-buttons');
    this.btnJump = document.getElementById('btn-jump');
    this.btnSprint = document.getElementById('btn-sprint');
    this.btnInteract = document.getElementById('btn-interact');
    this.btnCamToggle = document.getElementById('btn-cam-toggle');

    // Combat Buttons Group
    this.combatGroup = document.getElementById('touch-combat-group');
    this.btnCombatAim = document.getElementById('btn-combat-aim');
    this.btnCombatFire = document.getElementById('btn-combat-fire');
    this.btnCombatReload = document.getElementById('btn-combat-reload');
    this.btnCombatSwitch = document.getElementById('btn-combat-switch');
    this.btnCombatZoom = document.getElementById('btn-combat-zoom');

    // Dedicated Ground Vehicle Driving Controls (Car, Motorcycle, Buffalo)
    this.vehicleControls = document.getElementById('mobile-vehicle-controls');
    this.btnVehGas = document.getElementById('btn-vehicle-gas');
    this.btnVehBrake = document.getElementById('btn-vehicle-brake');
    this.btnVehHandbrake = document.getElementById('btn-vehicle-handbrake');
    this.btnVehCam = document.getElementById('btn-vehicle-cam');
    this.btnVehExit = document.getElementById('btn-vehicle-exit');
    this.btnVehLights = document.getElementById('btn-vehicle-lights');

    // Dedicated Helicopter Flight Controls
    this.flightControls = document.getElementById('mobile-flight-controls');
    this.btnHeliAscend = document.getElementById('btn-heli-ascend');
    this.btnHeliDescend = document.getElementById('btn-heli-descend');
    this.btnHeliYawL = document.getElementById('btn-heli-yaw-l');
    this.btnHeliYawR = document.getElementById('btn-heli-yaw-r');
    this.btnHeliFire = document.getElementById('btn-heli-fire');
    this.btnHeliCam = document.getElementById('btn-heli-cam');
    this.btnHeliExit = document.getElementById('btn-heli-exit');

    // State
    this.isTouchDevice = false;
    this.mode = 'ON_FOOT'; // 'ON_FOOT' | 'DRIVING' | 'HELI' | 'MENU'
    this.isSprinting = false;
    this.isJumping = false;
    this.isGasDown = false;
    this.isBrakeDown = false;
    this.isHandbrakeDown = false;

    this.init();
  }

  init() {
    this.isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 1024;

    if (this.isTouchDevice && this.container) {
      this.container.style.display = 'block';
    }

    // Check device orientation on load and resize
    this.checkOrientation();
    window.addEventListener('resize', () => this.checkOrientation());
    window.addEventListener('orientationchange', () => {
      setTimeout(() => this.checkOrientation(), 150);
    });

    this.initJoystick();
    this.initTouchLook();
    this.initOnFootButtons();
    this.initCombatButtons();
    this.initVehicleButtons();
    this.initFlightButtons();
    this.initSafetyEvents();
  }

  checkOrientation() {
    const isPortrait = window.innerHeight > window.innerWidth && window.innerWidth <= 840;
    if (this.rotateOverlay) {
      this.rotateOverlay.style.display = isPortrait ? 'flex' : 'none';
    }
  }

  /**
   * Helper to bind touch start & end events cleanly
   */
  bindButton(el, onPress, onRelease) {
    if (!el) return;

    const startHandler = (e) => {
      e.preventDefault();
      e.stopPropagation();
      el.classList.add('active');
      onPress?.();
    };

    const stopHandler = (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      el.classList.remove('active');
      onRelease?.();
    };

    el.addEventListener('touchstart', startHandler, { passive: false });
    el.addEventListener('touchend', stopHandler);
    el.addEventListener('touchcancel', stopHandler);

    // Support browser device emulator mouse testing
    el.addEventListener('mousedown', startHandler);
    el.addEventListener('mouseup', stopHandler);
    el.addEventListener('mouseleave', stopHandler);
  }

  /* ==========================================================
     1. VIRTUAL ANALOG JOYSTICK (LEFT THUMB)
     ========================================================== */
  initJoystick() {
    if (!this.joystickZone || !this.joystickKnob) return;

    this.joystickZone.addEventListener('touchstart', (e) => {
      e.preventDefault();
      if (this.joystickTouchId !== null) return;

      const touch = e.changedTouches[0];
      this.joystickTouchId = touch.identifier;

      const rect = this.joystickZone.getBoundingClientRect();
      this.joystickOrigin.x = rect.left + rect.width / 2;
      this.joystickOrigin.y = rect.top + rect.height / 2;

      this.updateJoystick(touch.clientX, touch.clientY);
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (this.joystickTouchId === null) return;

      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === this.joystickTouchId) {
          e.preventDefault();
          this.updateJoystick(touch.clientX, touch.clientY);
          break;
        }
      }
    }, { passive: false });

    const endJoystick = (e) => {
      if (this.joystickTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.joystickTouchId) {
          this.joystickTouchId = null;
          this.joystickVec.x = 0;
          this.joystickVec.y = 0;
          if (this.joystickKnob) {
            this.joystickKnob.style.transform = 'translate(0px, 0px)';
          }
          this.syncMovement();
          break;
        }
      }
    };

    window.addEventListener('touchend', endJoystick);
    window.addEventListener('touchcancel', endJoystick);
  }

  updateJoystick(clientX, clientY) {
    const dx = clientX - this.joystickOrigin.x;
    const dy = clientY - this.joystickOrigin.y;
    const dist = Math.hypot(dx, dy);

    let normX = 0;
    let normY = 0;

    if (dist > 0) {
      const clampedDist = Math.min(dist, this.maxRadius);
      normX = (dx / dist) * (clampedDist / this.maxRadius);
      normY = -(dy / dist) * (clampedDist / this.maxRadius);

      if (this.joystickKnob) {
        const knobX = (dx / dist) * clampedDist;
        const knobY = (dy / dist) * clampedDist;
        this.joystickKnob.style.transform = `translate(${knobX}px, ${knobY}px)`;
      }
    }

    this.joystickVec.x = normX;
    this.joystickVec.y = normY;
    this.syncMovement();
  }

  syncMovement() {
    this.inputManager.setTouchInput(
      this.joystickVec.x,
      this.joystickVec.y,
      this.isSprinting,
      this.isJumping || this.isHandbrakeDown
    );
  }

  /* ==========================================================
     2. DEDICATED DRAG-TO-LOOK ZONE (RIGHT THUMB)
     ========================================================== */
  initTouchLook() {
    if (!this.lookZone) return;

    this.lookZone.addEventListener('touchstart', (e) => {
      // Ignore if user tapped directly on an interactive button inside look zone
      if (e.target !== this.lookZone) return;
      e.preventDefault();

      if (this.lookTouchId !== null) return;

      const touch = e.changedTouches[0];
      this.lookTouchId = touch.identifier;
      this.lastLookPos.x = touch.clientX;
      this.lastLookPos.y = touch.clientY;
    }, { passive: false });

    window.addEventListener('touchmove', (e) => {
      if (this.lookTouchId === null) return;

      for (let i = 0; i < e.changedTouches.length; i++) {
        const touch = e.changedTouches[i];
        if (touch.identifier === this.lookTouchId) {
          e.preventDefault();
          const dx = (touch.clientX - this.lastLookPos.x) * this.lookSensitivity;
          const dy = (touch.clientY - this.lastLookPos.y) * this.lookSensitivity;

          this.lastLookPos.x = touch.clientX;
          this.lastLookPos.y = touch.clientY;

          this.inputManager.addTouchLookDelta(dx, dy);
          break;
        }
      }
    }, { passive: false });

    const endLook = (e) => {
      if (this.lookTouchId === null) return;
      for (let i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === this.lookTouchId) {
          this.lookTouchId = null;
          break;
        }
      }
    };

    window.addEventListener('touchend', endLook);
    window.addEventListener('touchcancel', endLook);
  }

  /* ==========================================================
     3. ON-FOOT BUTTONS (JUMP, SPRINT, INTERACT, CAM)
     ========================================================== */
  initOnFootButtons() {
    // Jump
    this.bindButton(
      this.btnJump,
      () => { this.isJumping = true; this.syncMovement(); },
      () => { this.isJumping = false; this.syncMovement(); }
    );

    // Sprint / Run (Hold or Toggle)
    this.bindButton(
      this.btnSprint,
      () => {
        this.isSprinting = !this.isSprinting;
        this.btnSprint?.classList.toggle('sprint-active', this.isSprinting);
        this.syncMovement();
      },
      null
    );

    // Context Interact / Talk / Mount / Ride
    if (this.btnInteract) {
      this.bindButton(
        this.btnInteract,
        () => { this.inputManager.triggerInteract(); },
        null
      );
    }

    // Camera view toggle
    if (this.btnCamToggle) {
      this.bindButton(
        this.btnCamToggle,
        () => { this.inputManager.keys.changeView = true; },
        null
      );
    }
  }

  /* ==========================================================
     4. COMBAT BUTTONS (AIM, FIRE, RELOAD, SWITCH, ZOOM)
     ========================================================== */
  initCombatButtons() {
    // Aim Toggle
    if (this.btnCombatAim) {
      this.bindButton(
        this.btnCombatAim,
        () => {
          this.inputManager.touchAim = !this.inputManager.touchAim;
          this.btnCombatAim.classList.toggle('active', this.inputManager.touchAim);
        },
        null
      );
    }

    // Fire Button (Continuous hold for automatic weapons + tap for semi-auto)
    if (this.btnCombatFire) {
      this.bindButton(
        this.btnCombatFire,
        () => {
          this.inputManager.touchFire = true;
          this.inputManager.touchFirePending = true;
          this.btnCombatFire.classList.add('fire-pulse');
        },
        () => {
          this.inputManager.touchFire = false;
          this.btnCombatFire.classList.remove('fire-pulse');
        }
      );
    }

    // Reload
    if (this.btnCombatReload) {
      this.bindButton(
        this.btnCombatReload,
        () => { this.inputManager.reloadPending = true; },
        null
      );
    }

    // Switch Slot (Slot 1 <-> Slot 2)
    if (this.btnCombatSwitch) {
      this.bindButton(
        this.btnCombatSwitch,
        () => { this.inputManager.toggleWeaponPending = true; },
        null
      );
    }

    // Sniper Optical Zoom
    if (this.btnCombatZoom) {
      this.bindButton(
        this.btnCombatZoom,
        () => { this.inputManager.zoomTogglePending = true; },
        null
      );
    }
  }

  /* ==========================================================
     5. VEHICLE DRIVING BUTTONS (CAR, MOTORCYCLE, BUFFALO)
     ========================================================== */
  initVehicleButtons() {
    // Gas / Accelerate
    this.bindButton(
      this.btnVehGas,
      () => {
        this.isGasDown = true;
        this.inputManager.keys.forward = true;
      },
      () => {
        this.isGasDown = false;
        this.inputManager.keys.forward = false;
      }
    );

    // Brake / Reverse
    this.bindButton(
      this.btnVehBrake,
      () => {
        this.isBrakeDown = true;
        this.inputManager.keys.backward = true;
      },
      () => {
        this.isBrakeDown = false;
        this.inputManager.keys.backward = false;
      }
    );

    // Handbrake / Gallop
    this.bindButton(
      this.btnVehHandbrake,
      () => {
        this.isHandbrakeDown = true;
        this.inputManager.keys.jump = true;
      },
      () => {
        this.isHandbrakeDown = false;
        this.inputManager.keys.jump = false;
      }
    );

    // Camera
    if (this.btnVehCam) {
      this.bindButton(
        this.btnVehCam,
        () => { this.inputManager.keys.changeView = true; },
        null
      );
    }

    // Exit / Dismount
    if (this.btnVehExit) {
      this.bindButton(
        this.btnVehExit,
        () => {
          this.inputManager.touchExit = true;
          this.inputManager.triggerExit();
        },
        null
      );
    }

    // Headlights
    if (this.btnVehLights) {
      this.bindButton(
        this.btnVehLights,
        () => { this.inputManager.headlightsPending = true; },
        null
      );
    }
  }

  /* ==========================================================
     6. HELICOPTER FLIGHT BUTTONS
     ========================================================== */
  initFlightButtons() {
    this.bindButton(
      this.btnHeliAscend,
      () => { this.inputManager.touchAscend = true; },
      () => { this.inputManager.touchAscend = false; }
    );

    this.bindButton(
      this.btnHeliDescend,
      () => { this.inputManager.touchDescend = true; },
      () => { this.inputManager.touchDescend = false; }
    );

    this.bindButton(
      this.btnHeliYawL,
      () => { this.inputManager.touchYawLeft = true; },
      () => { this.inputManager.touchYawLeft = false; }
    );

    this.bindButton(
      this.btnHeliYawR,
      () => { this.inputManager.touchYawRight = true; },
      () => { this.inputManager.touchYawRight = false; }
    );

    this.bindButton(
      this.btnHeliFire,
      () => {
        this.inputManager.touchFire = true;
        this.inputManager.touchFirePending = true;
      },
      () => { this.inputManager.touchFire = false; }
    );

    if (this.btnHeliCam) {
      this.bindButton(
        this.btnHeliCam,
        () => { this.inputManager.keys.changeView = true; },
        null
      );
    }

    if (this.btnHeliExit) {
      this.bindButton(
        this.btnHeliExit,
        () => {
          this.inputManager.touchExit = true;
          this.inputManager.triggerExit();
        },
        null
      );
    }
  }

  /* ==========================================================
     7. SAFETY & MULTI-TOUCH RELEASE
     ========================================================== */
  initSafetyEvents() {
    const releaseAll = () => {
      this.joystickTouchId = null;
      this.lookTouchId = null;
      this.joystickVec.x = 0;
      this.joystickVec.y = 0;
      this.isJumping = false;
      this.isSprinting = false;
      this.isGasDown = false;
      this.isBrakeDown = false;
      this.isHandbrakeDown = false;

      if (this.joystickKnob) {
        this.joystickKnob.style.transform = 'translate(0px, 0px)';
      }
      this.inputManager.releaseAllInputs();
    };

    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) releaseAll();
    });
  }

  /* ==========================================================
     8. CONTEXT STATE SWITCHER
     ========================================================== */
  setDrivingMode(isDriving, vehicleLabel = 'VEHICLE') {
    this.mode = isDriving ? 'DRIVING' : 'ON_FOOT';

    if (this.actionGroup) {
      this.actionGroup.style.display = isDriving ? 'none' : 'flex';
    }

    if (this.combatGroup) {
      this.combatGroup.style.display = isDriving ? 'none' : 'flex';
      if (isDriving) {
        this.inputManager.touchAim = false;
        this.inputManager.touchFire = false;
        this.btnCombatAim?.classList.remove('active');
      }
    }

    if (this.vehicleControls) {
      this.vehicleControls.style.display = isDriving ? 'block' : 'none';
      if (this.btnVehHandbrake) {
        this.btnVehHandbrake.textContent = vehicleLabel.includes('BUFFALO') ? 'SPRINT' : 'HANDBRAKE';
      }
    }

    if (this.flightControls) {
      this.flightControls.style.display = 'none';
    }
  }

  setHelicopterFlightMode(isPiloting) {
    this.mode = isPiloting ? 'HELI' : 'ON_FOOT';

    if (this.flightControls) {
      this.flightControls.style.display = isPiloting ? 'block' : 'none';
    }

    if (this.combatGroup) {
      this.combatGroup.style.display = isPiloting ? 'none' : 'flex';
    }

    if (this.actionGroup) {
      this.actionGroup.style.display = isPiloting ? 'none' : 'flex';
    }

    if (this.vehicleControls) {
      this.vehicleControls.style.display = 'none';
    }

    if (!isPiloting) {
      this.inputManager.touchAscend = false;
      this.inputManager.touchDescend = false;
      this.inputManager.touchYawLeft = false;
      this.inputManager.touchYawRight = false;
      this.inputManager.touchFire = false;
      this.inputManager.touchExit = false;
    }
  }

  setZoomVisible(visible) {
    if (this.btnCombatZoom) {
      this.btnCombatZoom.style.display = visible ? 'flex' : 'none';
    }
  }

  setInteractButton(visible, label = 'INTERACT') {
    if (!this.btnInteract) return;
    if (visible && this.mode === 'ON_FOOT') {
      this.btnInteract.style.display = 'flex';
      this.btnInteract.textContent = label;
    } else {
      this.btnInteract.style.display = 'none';
    }
  }
}
