/**
 * GarageManager
 * -------------
 * Manages personal garages associated with owned properties, enforcing
 * capacity limits, vehicle ownership eligibility, duplicate prevention,
 * and jaat6_game_save persistence.
 */

export const GARAGE_CAPACITIES = {
  SMALL_GARAGE: 2,
  STANDARD_GARAGE: 4,
  LARGE_GARAGE: 6,
  LUXURY_GARAGE: 8
};

export const OWNABLE_VEHICLE_KINDS = [
  'BMW',
  'MOTORCYCLE',
  'SUPERCAR',
  'MOONLANDER',
  'HELI',
  'BOAT'
];

export class GarageManager {
  constructor(propertyManager = null) {
    this.propertyManager = propertyManager;
    this.garages = new Map();
    this.activeRetrievedIds = new Set();

    this.registerDefaultGarages();
    this.loadFromSave();
  }

  registerDefaultGarages() {
    this.registerGarage('garage_starter', 'hodal_starter_house', 'SMALL_GARAGE');
    this.registerGarage('garage_chowk', 'chowk_family_house', 'STANDARD_GARAGE');
    this.registerGarage('garage_farmhouse', 'sarson_farmhouse', 'LARGE_GARAGE');
    this.registerGarage('garage_villa', 'hodal_royal_villa', 'LUXURY_GARAGE');
  }

  registerGarage(id, propertyId, type = 'SMALL_GARAGE') {
    this.garages.set(id, {
      id,
      propertyId,
      type,
      capacity: GARAGE_CAPACITIES[type] || 2,
      storedVehicles: []
    });
  }

  isVehicleEligible(vehicle) {
    if (!vehicle || vehicle.isMissionReserved || vehicle.missionReserved) return false;
    if (vehicle.hasNPCDriver) return false;
    if (vehicle.hasBeenCommandeered && !vehicle.isPlayerOwned) return false;
    if (vehicle.isPlayerOwned) return true;
    const kind = vehicle.variant || vehicle.kind || vehicle.type || '';
    if (OWNABLE_VEHICLE_KINDS.includes(kind)) return true;
    return Boolean(vehicle.name === 'BMW M-Sport' || vehicle.name === 'Royal Bullet 350');
  }

  storeVehicle(garageId, vehicle) {
    const garage = this.garages.get(garageId);
    if (!garage) return { success: false, reason: 'Garage not found' };
    if (this.propertyManager && !this.propertyManager.isOwned(garage.propertyId)) {
      return { success: false, reason: 'Property not owned' };
    }
    if (!this.isVehicleEligible(vehicle)) {
      return { success: false, reason: 'Vehicle not eligible for permanent storage' };
    }
    if (garage.storedVehicles.length >= garage.capacity) {
      return { success: false, reason: 'Garage is full' };
    }

    const vId = vehicle.id || vehicle.name || `${vehicle.type || 'VEH'}_${garage.storedVehicles.length + 1}`;
    if (garage.storedVehicles.some(v => v.id === vId)) {
      return { success: false, reason: 'Vehicle already stored in this garage' };
    }

    const record = {
      id: vId,
      name: vehicle.name || vId,
      kind: vehicle.variant || vehicle.kind || vehicle.type || 'CAR',
      colorHex: vehicle.colorHex ?? null
    };
    garage.storedVehicles.push(record);
    this.activeRetrievedIds.delete(vId);
    this.saveToStorage();
    return { success: true, record, count: garage.storedVehicles.length, capacity: garage.capacity };
  }

  retrieveVehicle(garageId, vehicleId) {
    const garage = this.garages.get(garageId);
    if (!garage) return { success: false, reason: 'Garage not found' };
    const idx = garage.storedVehicles.findIndex(v => v.id === vehicleId);
    if (idx === -1) return { success: false, reason: 'Vehicle not found in garage' };
    if (this.activeRetrievedIds.has(vehicleId)) {
      return { success: false, reason: 'Vehicle already retrieved' };
    }

    const [record] = garage.storedVehicles.splice(idx, 1);
    this.activeRetrievedIds.add(record.id);
    this.saveToStorage();
    return { success: true, record };
  }

  saveToStorage() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_game_save');
      const data = raw ? JSON.parse(raw) : {};
      const garagesObj = {};
      for (const [id, g] of this.garages.entries()) {
        garagesObj[id] = g.storedVehicles;
      }
      data.storedVehicles = garagesObj;
      localStorage.setItem('jaat6_game_save', JSON.stringify(data));
    } catch (_) {}
  }

  loadFromSave() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem('jaat6_game_save');
      if (!raw) return;
      const data = JSON.parse(raw);
      if (data?.storedVehicles && typeof data.storedVehicles === 'object') {
        for (const [id, list] of Object.entries(data.storedVehicles)) {
          const g = this.garages.get(id);
          if (g && Array.isArray(list)) {
            g.storedVehicles = list.slice(0, g.capacity);
          }
        }
      }
    } catch (_) {}
  }
}
