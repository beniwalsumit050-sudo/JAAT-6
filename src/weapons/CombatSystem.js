import * as THREE from 'three';
import { Weapon } from './Weapon.js';

/**
 * CombatSystem orchestrates:
 * 1. Equipped loadout slots (Slot 1: Primary, Slot 2: Secondary)
 * 2. Raycasting hit detection through the aiming reticle
 * 3. Dynamic visual effects: Muzzle flash, bullet tracers, impact spark puffs
 * 4. Firing cooldowns, automatic burst firing, and mechanical reloading
 * 5. Guard hit reaction dispatching and incapacitation
 * 6. Scope zoom mode for Sniper Rifle
 */
export class CombatSystem {
  constructor(scene, camera, player, audioManager) {
    this.scene = scene;
    this.camera = camera;
    this.player = player;
    this.audioManager = audioManager;

    // Load saved loadout or default: Assault Rifle + Pistol
    const savedLoadout = this.loadSavedLoadout();
    this.primaryWeapon = new Weapon(savedLoadout.primary || 'assault_rifle');
    this.secondaryWeapon = new Weapon(savedLoadout.secondary || 'pistol');

    // Active equipped slot: 1 (Primary) or 2 (Secondary)
    this.activeSlot = 1;
    this.activeWeapon = this.primaryWeapon;

    // Combat states
    this.isAiming = false;
    this.isSniperZoom = false;
    this.autoFireAccumulator = 0;
    this.dryFireCooldown = 0;

    // Hit-detection raycaster
    this.raycaster = new THREE.Raycaster();
    this.centerScreen = new THREE.Vector2(0, 0);

    // Visual FX containers
    this.fxGroup = new THREE.Group();
    this.scene.add(this.fxGroup);

    this.muzzleLight = new THREE.PointLight(0xffaa33, 0, 8);
    this.scene.add(this.muzzleLight);

    this.activeTracers = [];
    this.activeImpactSparks = [];

    // Hit confirmation callback for HUD hitmarker
    this.onHitConfirmed = null;

    // Attach active weapon to player's right hand
    this.updatePlayerWeaponAttachment();
  }

  loadSavedLoadout() {
    try {
      const saved = localStorage.getItem('jaat6_game_save');
      if (saved) {
        const data = JSON.parse(saved);
        if (data.loadout) return data.loadout;
      }
    } catch (_) {}
    return { primary: 'assault_rifle', secondary: 'pistol' };
  }

  saveLoadout() {
    try {
      const saved = localStorage.getItem('jaat6_game_save');
      const data = saved ? JSON.parse(saved) : {};
      data.loadout = {
        primary: this.primaryWeapon.id,
        secondary: this.secondaryWeapon.id
      };
      localStorage.setItem('jaat6_game_save', JSON.stringify(data));
    } catch (_) {}
  }

  setLoadout(primaryId, secondaryId = 'pistol') {
    if (this.primaryWeapon.id !== primaryId) {
      this.primaryWeapon = new Weapon(primaryId);
    }
    if (this.secondaryWeapon.id !== secondaryId) {
      this.secondaryWeapon = new Weapon(secondaryId);
    }

    this.activeWeapon = this.activeSlot === 1 ? this.primaryWeapon : this.secondaryWeapon;
    this.saveLoadout();
    this.updatePlayerWeaponAttachment();
  }

  switchSlot(slotNum) {
    if (slotNum !== 1 && slotNum !== 2) return;
    if (this.activeSlot === slotNum) return;

    this.activeSlot = slotNum;
    this.activeWeapon = this.activeSlot === 1 ? this.primaryWeapon : this.secondaryWeapon;
    this.isSniperZoom = false; // Reset zoom on switch
    this.updatePlayerWeaponAttachment();
    this.audioManager?.playReload();
  }

  toggleSlot() {
    this.switchSlot(this.activeSlot === 1 ? 2 : 1);
  }

  updatePlayerWeaponAttachment() {
    if (!this.player) return;
    this.player.equipWeaponModel(this.activeWeapon.model, this.activeWeapon.id);
  }

  setAiming(isAiming) {
    this.isAiming = isAiming;
    if (!isAiming) {
      this.isSniperZoom = false;
    }
  }

  toggleSniperZoom() {
    if (this.activeWeapon.id === 'sniper_rifle' && this.isAiming) {
      this.isSniperZoom = !this.isSniperZoom;
    }
  }

  reload() {
    if (this.activeWeapon.isReloading) {
      return false;
    }
    if (this.activeWeapon.currentAmmo >= this.activeWeapon.magCapacity) {
      return false; // Magazine already full
    }
    if (this.activeWeapon.reserveAmmo <= 0) {
      // Reserve ammunition is empty: audio dry click feedback
      this.audioManager?.playDryFire();
      return false;
    }

    if (this.activeWeapon.startReload()) {
      this.audioManager?.playReload();
      this.player?.triggerReload();
      return true;
    }
    return false;
  }

  /**
   * Primary weapon discharge routine
   */
  fire(guards = [], buildings = null) {
    // 1. Prevent firing while weapon is reloading
    if (this.activeWeapon.isReloading) {
      return false;
    }

    // 2. Prevent firing when magazine is empty (play dry fire click, generate NO bullets)
    if (this.activeWeapon.currentAmmo <= 0) {
      if (this.dryFireCooldown <= 0) {
        this.audioManager?.playDryFire();
        this.dryFireCooldown = 0.32;
      }
      return false;
    }

    // 3. Check rate-of-fire cooldown
    if (!this.activeWeapon.canFire()) {
      return false;
    }

    // Deduct ammo & activate cooldown
    this.activeWeapon.fire();

    // 4. Play procedural weapon audio
    if (this.activeWeapon.id === 'pistol') {
      this.audioManager?.playPistolFire();
    } else if (this.activeWeapon.id === 'assault_rifle') {
      this.audioManager?.playRifleFire();
    } else if (this.activeWeapon.id === 'sniper_rifle') {
      this.audioManager?.playSniperFire();
    }

    // 5. Arm & weapon recoil
    this.player?.triggerRecoil(this.activeWeapon.recoilPitch);

    // 6. Muzzle position in world coordinates
    const muzzleWorldPos = this.player.getMuzzleWorldPosition();

    // 7. Raycasting from camera center through crosshair
    this.raycaster.setFromCamera(this.centerScreen, this.camera);
    this.raycaster.far = this.activeWeapon.effectiveRange;

    // Build hit candidates: guard & boss meshes
    const candidates = [];
    const targetMeshMap = new Map();

    const targetList = Array.isArray(guards) ? guards : [guards];
    targetList.forEach((target) => {
      if (target && !target.isStunned && !target.isDead && !target.isDefeated && target.mesh) {
        candidates.push(target.mesh);
        targetMeshMap.set(target.mesh, target);
      }
    });

    const intersects = this.raycaster.intersectObjects(candidates, true);

    let hitPoint = null;
    let hitTarget = null;

    if (intersects.length > 0) {
      const firstHit = intersects[0];
      hitPoint = firstHit.point;

      // Identify which target was hit (by traversing up parents)
      let cur = firstHit.object;
      while (cur) {
        if (targetMeshMap.has(cur)) {
          hitTarget = targetMeshMap.get(cur);
          break;
        }
        cur = cur.parent;
      }
    } else {
      // Ray did not hit an enemy: project ray forward to effective range
      hitPoint = this.raycaster.ray.origin.clone().add(
        this.raycaster.ray.direction.clone().multiplyScalar(this.activeWeapon.effectiveRange)
      );
    }

    // 8. Handle enemy hit
    if (hitTarget) {
      hitTarget.takeDamage(this.activeWeapon.damage, hitPoint, this.activeWeapon.id);
      this.audioManager?.playHitImpact();
      if (hitTarget.name && hitTarget.name.includes('RICKKY')) {
        this.audioManager?.playGuardAlert();
      } else {
        this.audioManager?.playGuardGroan();
      }
      this.spawnImpactSparks(hitPoint, true);
      this.onHitConfirmed?.(hitTarget, hitPoint, this.activeWeapon);
    } else {
      this.spawnImpactSparks(hitPoint, false);
    }

    // 9. Visual Effects: Tracer Ray & Muzzle Flash
    this.spawnBulletTracer(muzzleWorldPos, hitPoint);
    this.triggerMuzzleFlash(muzzleWorldPos);

    return true;
  }

  triggerMuzzleFlash(pos) {
    this.muzzleLight.position.copy(pos);
    this.muzzleLight.intensity = this.activeWeapon.id === 'sniper_rifle' ? 4.5 : 2.5;

    // Player muzzle flash mesh
    this.player?.showMuzzleFlash(true);

    setTimeout(() => {
      this.muzzleLight.intensity = 0;
      this.player?.showMuzzleFlash(false);
    }, 45);
  }

  spawnBulletTracer(startPos, endPos) {
    const isSniper = this.activeWeapon.id === 'sniper_rifle';
    const tracerColor = isSniper ? 0x38bdf8 : 0xffea00;

    // 1. Instantaneous luminous path line
    const geo = new THREE.BufferGeometry().setFromPoints([startPos, endPos]);
    const mat = new THREE.LineBasicMaterial({
      color: tracerColor,
      transparent: true,
      opacity: 0.85,
      linewidth: 2
    });
    const line = new THREE.Line(geo, mat);
    this.fxGroup.add(line);

    // 2. High-speed 3D glowing tracer projectile slug traveling from startPos to endPos
    const dir = new THREE.Vector3().subVectors(endPos, startPos);
    const totalDist = dir.length();
    dir.normalize();

    const slugLength = Math.min(1.6, Math.max(0.5, totalDist * 0.12));
    const slugGeo = new THREE.CylinderGeometry(0.032, 0.032, slugLength, 6);
    slugGeo.rotateX(Math.PI / 2);
    const slugMat = new THREE.MeshBasicMaterial({
      color: tracerColor,
      transparent: true,
      opacity: 1.0
    });
    const slugMesh = new THREE.Mesh(slugGeo, slugMat);
    slugMesh.position.copy(startPos);
    slugMesh.lookAt(endPos);
    this.fxGroup.add(slugMesh);

    const speed = isSniper ? 450 : (this.activeWeapon.id === 'assault_rifle' ? 280 : 220);
    const maxLife = Math.max(0.08, totalDist / speed);

    this.activeTracers.push({
      line: line,
      slug: slugMesh,
      startPos: startPos.clone(),
      endPos: endPos.clone(),
      dir: dir,
      speed: speed,
      totalDist: totalDist,
      traveledDist: 0,
      life: maxLife,
      maxLife: maxLife
    });
  }

  spawnImpactSparks(pos, isHitEnemy) {
    const sparkCount = isHitEnemy ? 8 : 5;
    const color = isHitEnemy ? 0xfacc15 : 0xe2e8f0;

    for (let i = 0; i < sparkCount; i++) {
      const geo = new THREE.BoxGeometry(0.04, 0.04, 0.04);
      const mat = new THREE.MeshBasicMaterial({ color });
      const spark = new THREE.Mesh(geo, mat);
      spark.position.copy(pos);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.0,
        Math.random() * 3.5 + 1.0,
        (Math.random() - 0.5) * 4.0
      );

      this.fxGroup.add(spark);
      this.activeImpactSparks.push({
        mesh: spark,
        velocity: vel,
        life: 0.22
      });
    }
  }

  update(delta, input, guards = [], isDriving = false, isBlocked = false) {
    // 1. Cooldowns & timers
    if (this.dryFireCooldown > 0) {
      this.dryFireCooldown -= delta;
    }

    this.primaryWeapon.update(delta);
    this.secondaryWeapon.update(delta);

    // 2. If in vehicle or in menu/dialog, holster weapons, cancel aim, clear triggers
    if (isDriving || isBlocked) {
      this.setAiming(false);
      this.isSniperZoom = false;
      if (isDriving) {
        this.player?.setWeaponsVisible(false);
      }
      input.clearFireTriggers?.();
      return;
    } else {
      this.player?.setWeaponsVisible(true);
    }

    // 3. Handle Weapon Switching inputs
    if (input.consumeSelectSlot?.(1)) this.switchSlot(1);
    if (input.consumeSelectSlot?.(2)) this.switchSlot(2);
    if (input.consumeToggleWeapon?.()) this.toggleSlot();

    // 4. Handle Reload input
    if (input.consumeReload?.()) {
      this.reload();
    }

    // 5. Handle Aim input (Hold RMB or Mobile Aim toggle)
    const wantsAim = input.isAiming || input.touchAim;
    this.setAiming(wantsAim);

    // 6. Handle Sniper Scope Zoom toggle
    if (input.consumeZoomToggle?.()) {
      this.toggleSniperZoom();
    }

    // 7. Handle Weapon Firing (ENTER key, Left-Click, or Mobile FIRE button)
    const isAutoWeapon = this.activeWeapon.isAutomatic;
    const isTriggerHeld = input.isFiringRequested?.() || false;
    const isTriggerTapped = input.consumeFireTrigger?.() || false;

    if (isAutoWeapon) {
      // Continuous firing while ENTER or mobile FIRE is held down
      if (isTriggerHeld) {
        this.autoFireAccumulator += delta;
        if (this.autoFireAccumulator >= this.activeWeapon.fireRate) {
          this.fire(guards);
          this.autoFireAccumulator = 0;
        }
      } else {
        this.autoFireAccumulator = this.activeWeapon.fireRate;
      }
    } else {
      // Semi-auto (Pistol) and Bolt-Action (Sniper): Exactly one shot per valid press
      if (isTriggerTapped) {
        this.fire(guards);
      }
    }

    // 8. Update active visual FX (Tracers and Impact Sparks)
    for (let i = this.activeTracers.length - 1; i >= 0; i--) {
      const tracer = this.activeTracers[i];
      tracer.life -= delta;
      tracer.traveledDist += tracer.speed * delta;

      const progress = Math.min(1.0, tracer.traveledDist / tracer.totalDist);
      tracer.slug.position.lerpVectors(tracer.startPos, tracer.endPos, progress);

      const alpha = Math.max(0, tracer.life / tracer.maxLife);
      tracer.line.material.opacity = alpha * 0.85;
      tracer.slug.material.opacity = alpha;

      if (tracer.life <= 0 || progress >= 1.0) {
        this.fxGroup.remove(tracer.line);
        this.fxGroup.remove(tracer.slug);
        tracer.line.geometry.dispose();
        tracer.line.material.dispose();
        tracer.slug.geometry.dispose();
        tracer.slug.material.dispose();
        this.activeTracers.splice(i, 1);
      }
    }

    for (let i = this.activeImpactSparks.length - 1; i >= 0; i--) {
      const spark = this.activeImpactSparks[i];
      spark.life -= delta;
      spark.mesh.position.addScaledVector(spark.velocity, delta);
      spark.velocity.y -= 9.8 * delta; // Gravity on sparks
      if (spark.life <= 0) {
        this.fxGroup.remove(spark.mesh);
        spark.mesh.geometry.dispose();
        spark.mesh.material.dispose();
        this.activeImpactSparks.splice(i, 1);
      }
    }
  }

  getActiveWeaponInfo() {
    return {
      id: this.activeWeapon.id,
      name: this.activeWeapon.name,
      shortName: this.activeWeapon.shortName,
      slot: this.activeSlot,
      currentAmmo: this.activeWeapon.currentAmmo,
      magCapacity: this.activeWeapon.magCapacity,
      reserveAmmo: this.activeWeapon.reserveAmmo,
      isReloading: this.activeWeapon.isReloading,
      reloadProgress: this.activeWeapon.isReloading
        ? 1.0 - (this.activeWeapon.reloadTimer / this.activeWeapon.reloadDuration)
        : 1.0,
      isAiming: this.isAiming,
      isSniperZoom: this.isSniperZoom,
      hasScope: this.activeWeapon.hasScope
    };
  }
}
