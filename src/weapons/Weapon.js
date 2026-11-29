import { createPistolModel, createAssaultRifleModel, createSniperRifleModel } from './WeaponModels.js';

export const WEAPON_CONFIGS = {
  pistol: {
    id: 'pistol',
    name: '9mm Tactical Pistol',
    shortName: 'PISTOL',
    slot: 2, // Secondary
    category: 'SECONDARY',
    damage: 35,
    fireRate: 0.26, // Semi-auto delay
    effectiveRange: 45,
    magCapacity: 15,
    initialReserve: 60,
    reloadTime: 1.3,
    isAutomatic: false,
    hasScope: false,
    recoilPitch: 0.05,
    description: 'Reliable semi-automatic sidearm with 15-round magazine. Ideal for close-quarters self defense.',
    createModel: createPistolModel
  },
  assault_rifle: {
    id: 'assault_rifle',
    name: 'Assault Rifle (AK-47)',
    shortName: 'ASSAULT RIFLE',
    slot: 1, // Primary
    category: 'PRIMARY',
    damage: 30,
    fireRate: 0.11, // ~550 RPM fully automatic
    effectiveRange: 85,
    magCapacity: 30,
    initialReserve: 150,
    reloadTime: 2.0,
    isAutomatic: true,
    hasScope: false,
    recoilPitch: 0.07,
    description: 'High rate-of-fire military assault rifle. Dominates medium-range engagements with automatic fire.',
    createModel: createAssaultRifleModel
  },
  sniper_rifle: {
    id: 'sniper_rifle',
    name: 'Marksman .338 Sniper',
    shortName: 'SNIPER RIFLE',
    slot: 1, // Primary
    category: 'PRIMARY',
    damage: 100, // 1-shot incapacitation
    fireRate: 1.25, // Bolt action cycle
    effectiveRange: 240,
    magCapacity: 5,
    initialReserve: 25,
    reloadTime: 2.6,
    isAutomatic: false,
    hasScope: true,
    recoilPitch: 0.15,
    description: 'Precision long-range rifle equipped with high-magnification optical scope. Massive single-shot stopping power.',
    createModel: createSniperRifleModel
  }
};

/**
 * Weapon represents an active firearm instance with ammunition state,
 * fire rate cooldown timers, and reload mechanics.
 */
export class Weapon {
  constructor(configKey) {
    const cfg = WEAPON_CONFIGS[configKey];
    if (!cfg) throw new Error(`Unknown weapon config: ${configKey}`);

    this.id = cfg.id;
    this.name = cfg.name;
    this.shortName = cfg.shortName;
    this.slot = cfg.slot;
    this.category = cfg.category;
    this.damage = cfg.damage;
    this.fireRate = cfg.fireRate;
    this.effectiveRange = cfg.effectiveRange;
    this.magCapacity = cfg.magCapacity;
    this.reloadDuration = cfg.reloadTime;
    this.isAutomatic = cfg.isAutomatic;
    this.hasScope = cfg.hasScope;
    this.recoilPitch = cfg.recoilPitch;
    this.description = cfg.description;

    this.currentAmmo = this.magCapacity;
    this.reserveAmmo = cfg.initialReserve;
    this.cooldownTimer = 0;
    this.isReloading = false;
    this.reloadTimer = 0;

    // 3D Model Instance
    this.model = cfg.createModel();
  }

  canFire() {
    return this.cooldownTimer <= 0 && !this.isReloading && this.currentAmmo > 0;
  }

  needsReload() {
    return this.currentAmmo === 0 && this.reserveAmmo > 0 && !this.isReloading;
  }

  canReload() {
    return !this.isReloading && this.currentAmmo < this.magCapacity && this.reserveAmmo > 0;
  }

  fire() {
    if (!this.canFire()) return false;
    this.currentAmmo--;
    this.cooldownTimer = this.fireRate;
    return true;
  }

  startReload() {
    if (!this.canReload()) return false;
    this.isReloading = true;
    this.reloadTimer = this.reloadDuration;
    return true;
  }

  update(delta) {
    if (this.cooldownTimer > 0) {
      this.cooldownTimer = Math.max(0, this.cooldownTimer - delta);
    }

    if (this.isReloading) {
      this.reloadTimer -= delta;
      if (this.reloadTimer <= 0) {
        this.isReloading = false;
        const needed = this.magCapacity - this.currentAmmo;
        const available = Math.min(needed, this.reserveAmmo);
        this.currentAmmo += available;
        this.reserveAmmo -= available;
      }
    }
  }

  reset() {
    this.currentAmmo = this.magCapacity;
    const cfg = WEAPON_CONFIGS[this.id];
    this.reserveAmmo = cfg.initialReserve;
    this.cooldownTimer = 0;
    this.isReloading = false;
    this.reloadTimer = 0;
  }
}
