import * as THREE from 'three';

/**
 * PropertyManager
 * ---------------
 * Manages Hodal property discovery, purchasing, upgrades, and InteriorManager
 * integration, persisting ownership in jaat6_game_save without overwriting existing fields.
 */
export class PropertyManager {
  constructor(interiorManager = null) {
    this.interiorManager = interiorManager;
    this.properties = new Map();
    this.ownedProperties = new Set();
    this.propertyUpgrades = new Map(); // propertyId -> Set(upgradeId)

    this.registerDefaultProperties();
    this.loadFromSave();
  }

  registerDefaultProperties() {
    this.registerProperty({
      id: 'hodal_starter_house',
      name: 'Hodal Residential Cottage',
      type: 'SMALL_HOUSE',
      position: new THREE.Vector3(-34, 0.12, 28),
      price: 5000,
      garageId: 'garage_starter',
      garageType: 'SMALL_GARAGE',
      upgrades: [
        { id: 'SECURITY', name: 'Security Gate & CCTV', price: 1500 },
        { id: 'GARAGE_EXPANSION', name: 'Expand Garage (+2 Slots)', price: 2500 }
      ]
    });

    this.registerProperty({
      id: 'chowk_family_house',
      name: 'Hodal Chowk Family Home',
      type: 'FAMILY_HOUSE',
      position: new THREE.Vector3(28, 0.12, 34),
      price: 15000,
      garageId: 'garage_chowk',
      garageType: 'STANDARD_GARAGE',
      upgrades: [
        { id: 'LUXURY_INTERIOR', name: 'Modern Interior Furnishings', price: 4000 },
        { id: 'SECURITY', name: 'Security System', price: 2000 }
      ]
    });

    this.registerProperty({
      id: 'sarson_farmhouse',
      name: 'Sarson Belt Farmhouse',
      type: 'FARMHOUSE',
      position: new THREE.Vector3(-95, 0.12, 85),
      price: 25000,
      garageId: 'garage_farmhouse',
      garageType: 'LARGE_GARAGE',
      upgrades: [
        { id: 'GARAGE_EXPANSION', name: 'Tractor & SUV Barn (+2 Slots)', price: 5000 }
      ]
    });

    this.registerProperty({
      id: 'hodal_royal_villa',
      name: 'Hodal Royal Haveli Villa',
      type: 'VILLA',
      position: new THREE.Vector3(-210, 0.12, -75),
      price: 50000,
      garageId: 'garage_villa',
      garageType: 'LUXURY_GARAGE',
      upgrades: [
        { id: 'LUXURY_INTERIOR', name: 'Royal Haveli Lighting & Decor', price: 10000 },
        { id: 'SECURITY', name: 'Private Guardhouse', price: 6000 }
      ]
    });
  }

  registerProperty(config) {
    if (!config || !config.id) return null;
    const prop = {
      id: config.id,
      name: config.name || config.id,
      type: config.type || 'SMALL_HOUSE',
      position: config.position ? config.position.clone() : new THREE.Vector3(),
      price: Number(config.price) || 5000,
      garageId: config.garageId || null,
      garageType: config.garageType || 'SMALL_GARAGE',
      upgrades: Array.isArray(config.upgrades) ? config.upgrades : []
    };
    this.properties.set(prop.id, prop);

    if (this.interiorManager) {
      const room = this.interiorManager.createBusinessInteriorGroup({
        width: prop.type === 'VILLA' ? 14 : 10,
        depth: prop.type === 'VILLA' ? 14 : 10,
        wallColor: prop.type === 'FARMHOUSE' ? 0xfef3c7 : 0xf1f5f9
      });
      this.interiorManager.registerInterior({
        id: `prop_${prop.id}`,
        name: prop.name,
        exteriorEntryPos: prop.position,
        exteriorExitPos: prop.position.clone().add(new THREE.Vector3(0, 0, 3.0)),
        interiorSpawnPos: new THREE.Vector3(0, 0.12, 0),
        interiorExitPos: new THREE.Vector3(0, 0.12, 3.5),
        group: room
      });
    }
    return prop;
  }

  isOwned(propertyId) {
    return this.ownedProperties.has(propertyId);
  }

  getNearbyProperty(playerPos, range = 4.5) {
    if (!playerPos) return null;
    for (const prop of this.properties.values()) {
      if (playerPos.distanceTo(prop.position) <= range) {
        return { ...prop, owned: this.isOwned(prop.id) };
      }
    }
    return null;
  }

  purchaseProperty(propertyId, missionManager) {
    const prop = this.properties.get(propertyId);
    if (!prop) return { success: false, reason: 'Property not found' };
    if (this.isOwned(propertyId)) return { success: false, reason: 'Already owned' };

    const cash = Number(missionManager?.cash) || 0;
    if (cash < prop.price) {
      return { success: false, reason: 'Insufficient cash', required: prop.price, cash };
    }

    missionManager.cash = cash - prop.price;
    this.ownedProperties.add(propertyId);
    missionManager.saveGame?.();
    this.saveToStorage();
    return { success: true, property: prop, remainingCash: missionManager.cash };
  }

  purchaseUpgrade(propertyId, upgradeId, missionManager) {
    const prop = this.properties.get(propertyId);
    if (!prop || !this.isOwned(propertyId)) return { success: false, reason: 'Property not owned' };

    const upgrade = prop.upgrades.find(u => u.id === upgradeId);
    if (!upgrade) return { success: false, reason: 'Upgrade not found' };

    let ownedUpgrades = this.propertyUpgrades.get(propertyId);
    if (!ownedUpgrades) {
      ownedUpgrades = new Set();
      this.propertyUpgrades.set(propertyId, ownedUpgrades);
    }
    if (ownedUpgrades.has(upgradeId)) return { success: false, reason: 'Upgrade already owned' };

    const cash = Number(missionManager?.cash) || 0;
    if (cash < upgrade.price) return { success: false, reason: 'Insufficient cash' };

    missionManager.cash = cash - upgrade.price;
    ownedUpgrades.add(upgradeId);
    missionManager.saveGame?.();
    this.saveToStorage();
    return { success: true, upgrade, remainingCash: missionManager.cash };
  }

  saveToStorage() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_game_save');
      const data = raw ? JSON.parse(raw) : {};
      data.ownedProperties = Array.from(this.ownedProperties);
      const upgradesObj = {};
      for (const [k, set] of this.propertyUpgrades.entries()) {
        upgradesObj[k] = Array.from(set);
      }
      data.propertyUpgrades = upgradesObj;
      localStorage.setItem('jaat6_game_save', JSON.stringify(data));
    } catch (_) {}
  }

  loadFromSave() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_game_save');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (Array.isArray(data?.ownedProperties)) {
        data.ownedProperties.forEach(id => {
          if (this.properties.has(id)) this.ownedProperties.add(id);
        });
      }
      if (data?.propertyUpgrades && typeof data.propertyUpgrades === 'object') {
        for (const [propId, list] of Object.entries(data.propertyUpgrades)) {
          if (Array.isArray(list)) {
            this.propertyUpgrades.set(propId, new Set(list));
          }
        }
      }
    } catch (_) {}
  }
}
