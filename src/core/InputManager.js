/**
 * InputManager aggregates Keyboard, Mouse, and Touch events into a clean,
 * platform-agnostic movement, driving, and interaction vector.
 */
export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;

    // Digital states
    this.keys = {
      forward: false,
      backward: false,
      left: false,
      right: false,
      sprint: false,
      jump: false,
      changeView: false,
      interact: false,
      headlights: false,
      descend: false,
      rotateLeft: false,
      rotateRight: false,
      exitVehicle: false
    };

    this.interactPending = false;
    this.exitPending = false;
    this.headlightsPending = false;

    // Combat & Weapon states
    this.isAiming = false;
    this.isFiring = false;
    this.firePending = false;
    this.isEnterDown = false;
    this.enterFirePending = false;
    this.reloadPending = false;
    this.selectSlotPending = null;
    this.toggleWeaponPending = false;
    this.zoomTogglePending = false;

    // Mobile touch combat & flight inputs
    this.touchAim = false;
    this.touchFire = false;
    this.touchFirePending = false;
    this.touchAscend = false;
    this.touchDescend = false;
    this.touchYawLeft = false;
    this.touchYawRight = false;
    this.touchExit = false;

    // Virtual touch joystick offset (-1 to 1)
    this.touchMove = { x: 0, y: 0 };
    this.touchSprint = false;
    this.touchJump = false;

    // Mouse look deltas
    this.mouseDelta = { x: 0, y: 0 };
    this.isPointerLocked = false;
    this.isMouseDown = false;
    this.lastMousePos = { x: 0, y: 0 };

    this.initKeyboard();
    this.initMouse();

    // Release all inputs on window blur or app minimize to prevent stuck controls
    window.addEventListener('blur', () => this.releaseAllInputs());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.releaseAllInputs();
    });
  }

  initKeyboard() {
    window.addEventListener('keydown', (e) => {
      // Allow normal typing inside input fields and textareas
      const isTyping = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (isTyping) {
        return;
      }

      // Prevent buttons from stealing keyboard focus during active gameplay
      if (document.activeElement && document.activeElement !== document.body && document.activeElement.tagName === 'BUTTON') {
        document.activeElement.blur();
      }

      // Prevent default page scroll or form submit for game keys
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
        e.preventDefault();
      }

      this.handleKey(e.code, true, e.repeat);
    });

    window.addEventListener('keyup', (e) => {
      const isTyping = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (isTyping) {
        return;
      }

      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') {
        e.preventDefault();
      }

      this.handleKey(e.code, false, false);
    });
  }

  handleKey(code, isPressed, isRepeat = false) {
    if (this.onFlightKey) {
      const flightKeys = ['KeyW', 'KeyS', 'KeyA', 'KeyD', 'Space', 'ControlLeft', 'ControlRight', 'KeyC', 'KeyQ', 'KeyE', 'ShiftLeft', 'ShiftRight', 'Enter', 'NumpadEnter', 'KeyF', 'KeyV'];
      if (flightKeys.includes(code)) {
        this.onFlightKey(code, isPressed);
      }
    }

    switch (code) {
      case 'Enter':
      case 'NumpadEnter':
        this.isEnterDown = isPressed;
        if (isPressed && !isRepeat) {
          this.enterFirePending = true;
        }
        break;
      case 'KeyW':
      case 'ArrowUp':
        this.keys.forward = isPressed;
        break;
      case 'KeyS':
      case 'ArrowDown':
        this.keys.backward = isPressed;
        break;
      case 'KeyA':
      case 'ArrowLeft':
        this.keys.left = isPressed;
        break;
      case 'KeyD':
      case 'ArrowRight':
        this.keys.right = isPressed;
        break;
      case 'ShiftLeft':
      case 'ShiftRight':
        this.keys.sprint = isPressed;
        break;
      case 'Space':
        this.keys.jump = isPressed;
        break;
      case 'KeyV':
        if (isPressed) this.keys.changeView = true;
        break;
      case 'KeyH':
        if (isPressed) this.headlightsPending = true;
        this.keys.headlights = isPressed;
        break;
      case 'KeyE':
        if (isPressed) this.interactPending = true;
        this.keys.interact = isPressed;
        this.keys.rotateRight = isPressed;
        break;
      case 'KeyF':
        if (isPressed) this.exitPending = true;
        this.keys.exitVehicle = isPressed;
        break;
      case 'ControlLeft':
      case 'ControlRight':
      case 'KeyC':
        this.keys.descend = isPressed;
        break;
      case 'Digit1':
        if (isPressed) this.selectSlotPending = 1;
        break;
      case 'Digit2':
        if (isPressed) this.selectSlotPending = 2;
        break;
      case 'KeyQ':
        if (isPressed) this.toggleWeaponPending = true;
        this.keys.rotateLeft = isPressed;
        break;
      case 'KeyR':
        if (isPressed) this.reloadPending = true;
        break;
    }
  }

  initMouse() {
    // Prevent browser context menu on right click so aiming works smoothly
    this.canvas.addEventListener('contextmenu', (e) => {
      e.preventDefault();
    });

    this.canvas.addEventListener('click', () => {
      if (!this.isPointerLocked && document.pointerLockElement !== this.canvas) {
        try {
          const lockPromise = this.canvas.requestPointerLock?.();
          if (lockPromise && typeof lockPromise.catch === 'function') lockPromise.catch(() => {});
        } catch {}
      }
    });

    document.addEventListener('pointerlockchange', () => {
      this.isPointerLocked = (document.pointerLockElement === this.canvas);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isPointerLocked) {
        this.mouseDelta.x += e.movementX;
        this.mouseDelta.y += e.movementY;
      } else if (this.isMouseDown) {
        this.mouseDelta.x += (e.clientX - this.lastMousePos.x) * 1.2;
        this.mouseDelta.y += (e.clientY - this.lastMousePos.y) * 1.2;
        this.lastMousePos.x = e.clientX;
        this.lastMousePos.y = e.clientY;
      }
    });

    this.canvas.addEventListener('mousedown', (e) => {
      this.isMouseDown = true;
      this.lastMousePos.x = e.clientX;
      this.lastMousePos.y = e.clientY;

      if (e.button === 0) {
        // Left click = Fire
        this.isFiring = true;
        this.firePending = true;
      } else if (e.button === 2) {
        // Right click = Aim
        this.isAiming = true;
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.isFiring = false;
      } else if (e.button === 2) {
        this.isAiming = false;
      }
      if (!this.isFiring && !this.isAiming) {
        this.isMouseDown = false;
      }
    });

    window.addEventListener('wheel', (e) => {
      if (this.isAiming) {
        this.zoomTogglePending = true;
      }
    }, { passive: true });
  }

  setTouchInput(x, y, sprint, jump) {
    this.touchMove.x = x;
    this.touchMove.y = y;
    this.touchSprint = sprint;
    this.touchJump = jump;
  }

  addTouchLookDelta(dx, dy) {
    this.mouseDelta.x += dx;
    this.mouseDelta.y += dy;
  }

  releaseAllInputs() {
    for (const k in this.keys) {
      this.keys[k] = false;
    }
    this.touchMove.x = 0;
    this.touchMove.y = 0;
    this.touchSprint = false;
    this.touchJump = false;
    this.isFiring = false;
    this.isAiming = false;
    this.touchFire = false;
    this.touchAscend = false;
    this.touchDescend = false;
    this.touchYawLeft = false;
    this.touchYawRight = false;
    this.touchExit = false;
    this.isMouseDown = false;
  }

  triggerInteract() {
    this.interactPending = true;
  }

  consumeInteract() {
    const p = this.interactPending;
    this.interactPending = false;
    return p;
  }

  triggerExit() {
    this.exitPending = true;
  }

  consumeExit() {
    const p = this.exitPending || this.touchExit;
    this.exitPending = false;
    this.touchExit = false;
    return p;
  }

  getMovement() {
    let x = 0;
    let y = 0;

    if (this.keys.forward) y += 1;
    if (this.keys.backward) y -= 1;
    if (this.keys.right) x += 1;
    if (this.keys.left) x -= 1;

    if (Math.abs(this.touchMove.x) > 0.05 || Math.abs(this.touchMove.y) > 0.05) {
      x += this.touchMove.x;
      y += this.touchMove.y;
    }

    const len = Math.hypot(x, y);
    if (len > 1.0) {
      x /= len;
      y /= len;
    }

    const sprint = this.keys.sprint || this.touchSprint;
    const jump = this.keys.jump || this.touchJump;

    return { x, y, sprint, jump };
  }

  getMovementInput() {
    return this.getMovement();
  }

  consumeMouseDelta() {
    const delta = { x: this.mouseDelta.x, y: this.mouseDelta.y };
    this.mouseDelta.x = 0;
    this.mouseDelta.y = 0;
    return delta;
  }

  consumeChangeView() {
    const pressed = this.keys.changeView;
    this.keys.changeView = false;
    return pressed;
  }

  consumeToggleHeadlights() {
    const p = this.headlightsPending;
    this.headlightsPending = false;
    return p;
  }

  // Combat consumers
  isFiringRequested() {
    return Boolean(this.isEnterDown || this.isFiring || this.touchFire);
  }

  consumeFireTrigger() {
    const triggered = this.enterFirePending || this.firePending || this.touchFirePending;
    this.enterFirePending = false;
    this.firePending = false;
    this.touchFirePending = false;
    return Boolean(triggered);
  }

  clearFireTriggers() {
    this.enterFirePending = false;
    this.firePending = false;
    this.touchFirePending = false;
  }

  resetCombatInputs() {
    this.isEnterDown = false;
    this.isFiring = false;
    this.touchFire = false;
    this.enterFirePending = false;
    this.firePending = false;
    this.touchFirePending = false;
  }

  consumeFirePending() {
    const p = this.firePending || this.enterFirePending;
    this.firePending = false;
    this.enterFirePending = false;
    return p;
  }

  consumeTouchFirePending() {
    const p = this.touchFirePending;
    this.touchFirePending = false;
    return p;
  }

  consumeReload() {
    const p = this.reloadPending;
    this.reloadPending = false;
    return p;
  }

  consumeSelectSlot(slot) {
    if (this.selectSlotPending === slot) {
      this.selectSlotPending = null;
      return true;
    }
    return false;
  }

  consumeToggleWeapon() {
    const p = this.toggleWeaponPending;
    this.toggleWeaponPending = false;
    return p;
  }

  consumeZoomToggle() {
    const p = this.zoomTogglePending;
    this.zoomTogglePending = false;
    return p;
  }
}
