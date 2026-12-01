import * as THREE from 'three';

/**
 * BusinessManager
 * ---------------
 * Manages interactive Hodal businesses, services, and cash purchases
 * integrated with MissionManager's persistent wallet (jaat6_game_save).
 */
export class BusinessManager {
  constructor() {
    this.businesses = new Map();
    this.registerDefaultHodalBusinesses();
  }

  registerDefaultHodalBusinesses() {
    this.registerBusiness({
      id: 'jaat_dhaba',
      name: 'Jaat Dhaba',
      category: 'DHABA',
      position: new THREE.Vector3(-46, 0.12, -55),
      isOpen: true,
      items: [
        { id: 'kadak_chai', name: 'Kadak Chai', price: 20, healAmount: 15 },
        { id: 'tandoori_thali', name: 'Tandoori Roti & Makkhan', price: 120, healAmount: 50 }
      ]
    });

    this.registerBusiness({
      id: 'hodal_misthan',
      name: 'Hodal Misthan Bhandar',
      category: 'RESTAURANT',
      position: new THREE.Vector3(48, 0.12, -45),
      isOpen: true,
      items: [
        { id: 'samosa', name: 'Hot Samosa', price: 30, healAmount: 20 },
        { id: 'deshi_ghevar', name: 'Deshi Ghee Ghevar', price: 180, healAmount: 60 }
      ]
    });

    this.registerBusiness({
      id: 'tractor_spares',
      name: 'Palwal Tractor Spares & Garage',
      category: 'GARAGE',
      position: new THREE.Vector3(-48, 0.12, -18),
      isOpen: true,
      items: [
        { id: 'repair_kit', name: 'Vehicle Repair Service', price: 250, healAmount: 0 }
      ]
    });

    this.registerBusiness({
      id: 'club_hodal',
      name: 'Club Hodal Nights',
      category: 'NIGHTCLUB',
      position: new THREE.Vector3(85, 0.12, -120),
      isOpen: true,
      items: [
        { id: 'club_mocktail', name: 'VIP Lounge Mocktail', price: 150, healAmount: 25 }
      ]
    });

    this.registerBusiness({
      id: 'casa_topka',
      name: 'CASA TOPKA Casino',
      category: 'CASINO',
      position: new THREE.Vector3(-145, 0.12, 125),
      isOpen: true,
      items: [
        { id: 'vip_chips', name: 'Casino Chips Pack', price: 500, healAmount: 0 }
      ]
    });

    this.registerBusiness({
      id: 'hodal_clothing',
      name: 'Hodal Fashion & Kurtas',
      category: 'CLOTHING',
      position: new THREE.Vector3(36, 0.12, -38),
      isOpen: true,
      items: [
        { id: 'outfit_kurta', name: 'Desi Kurta-Pajama', price: 350, outfitId: 'DESI_KURTA' },
        { id: 'outfit_casual', name: 'Hodal Street Tee', price: 250, outfitId: 'CASUAL_TEE' }
      ]
    });

    this.registerBusiness({
      id: 'hodal_armory',
      name: 'Hodal Tactical Armory',
      category: 'WEAPON_SHOP',
      position: new THREE.Vector3(-30, 0.12, -30),
      isOpen: true,
      items: [
        { id: 'weapon_pistol', name: '9mm Pistol', price: 600, weaponId: 'pistol', slot: 'secondary' },
        { id: 'weapon_rifle', name: 'Assault Rifle', price: 1500, weaponId: 'assault_rifle', slot: 'primary' }
      ]
    });
  }

  registerBusiness(config) {
    if (!config || !config.id) return null;
    this.businesses.set(config.id, {
      id: config.id,
      name: config.name || config.id,
      category: config.category || 'GENERAL_STORE',
      position: config.position ? config.position.clone() : new THREE.Vector3(),
      isOpen: config.isOpen !== false,
      items: Array.isArray(config.items) ? config.items : []
    });
    return this.businesses.get(config.id);
  }

  getNearbyBusiness(playerPos, range = 4.0) {
    if (!playerPos) return null;
    for (const biz of this.businesses.values()) {
      if (biz.isOpen && playerPos.distanceTo(biz.position) <= range) {
        return biz;
      }
    }
    return null;
  }

  purchaseItem(businessId, itemId, missionManager, player = null) {
    const biz = this.businesses.get(businessId);
    if (!biz || !biz.isOpen) return { success: false, reason: 'Business unavailable' };

    const item = biz.items.find(i => i.id === itemId);
    if (!item) return { success: false, reason: 'Item not found' };

    const currentCash = Number(missionManager?.cash) || 0;
    if (currentCash < item.price) {
      return { success: false, reason: 'Insufficient cash', required: item.price, cash: currentCash };
    }

    missionManager.cash = currentCash - item.price;
    missionManager.saveGame?.();

    if (item.healAmount > 0 && player && typeof player.health === 'number') {
      player.health = Math.min(player.maxHealth || 100, player.health + item.healAmount);
    }

    if (item.outfitId && typeof localStorage !== 'undefined') {
      try {
        const raw = localStorage.getItem('jaat6_game_save');
        const data = raw ? JSON.parse(raw) : {};
        const owned = Array.isArray(data.ownedOutfits) ? data.ownedOutfits : [];
        if (!owned.includes(item.outfitId)) owned.push(item.outfitId);
        data.ownedOutfits = owned;
        data.equippedOutfit = item.outfitId;
        localStorage.setItem('jaat6_game_save', JSON.stringify(data));
      } catch (_) {}
    }

    return {
      success: true,
      item,
      remainingCash: missionManager.cash
    };
  }
}
