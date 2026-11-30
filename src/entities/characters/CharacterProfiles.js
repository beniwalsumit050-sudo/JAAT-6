/**
 * CharacterProfiles.js
 * --------------------
 * Centralized, reusable character appearance definitions for JAAT-6 protagonists and hero NPCs.
 * Keeps colors, fabric textures, proportions, eyewear, facial hair, and accessory styling
 * cleanly separated from animation/physics controllers.
 */

export const SUMIT_PROFILE = {
  id: 'sumit_protagonist',
  displayName: 'Sumit',
  archetype: 'ATHLETIC_STREET',

  // Skin & Face
  skinColor: 0xc28047,      // Warm natural Indian medium-tan skin tone
  skinRoughness: 0.56,
  hairColor: 0x111318,      // Deep natural black styled hair
  beardColor: 0x16181e,     // Groomed short dark beard & mustache
  eyebrowColor: 0x14161b,
  lipColor: 0x9b5d47,

  // Eyewear (Black Sunglasses)
  sunglasses: {
    enabled: true,
    frameColor: 0x0b0d11,
    lensColor: 0x06080c,
    lensRoughness: 0.08,
    lensMetalness: 0.88
  },

  // Upper Outfit: Black Sporty Zip-Up Jacket + White Stripes + White 'H' Chest Emblem + White Inner Tee
  jacket: {
    color: 0x15181f,        // Charcoal-black sporty fabric (avoids crushing detail in shadow)
    trimColor: 0x20252f,    // Ribbed collar/cuff/hem accent
    stripeColor: 0xf8fafc,  // Crisp twin white shoulder & sleeve stripes
    zipperColor: 0xd1d5db,  // Metallic zipper & slider
    emblemLetter: 'H',
    emblemColor: '#f8fafc',
    roughness: 0.54
  },

  innerTee: {
    color: 0xf3f5f8,        // Clean white T-shirt underneath jacket
    roughness: 0.72
  },

  // Lower Outfit: Black Cargo Pants
  pants: {
    style: 'CARGO',
    color: 0x171a21,        // Matte black tactical cargo cotton
    pocketColor: 0x1d212a,  // Subtle seam contrast for 3D side cargo pockets
    beltColor: 0x111317,
    buckleColor: 0xcbd5e1,
    roughness: 0.78
  },

  // Footwear: White & Black Sneakers
  shoes: {
    style: 'SNEAKERS',
    primaryColor: 0xf8fafc, // Clean white leather sneaker body & midsole
    accentColor: 0x14171d,  // Black side stripe, heel tab, tongue & outsole
    laceColor: 0x181b22
  },

  // Accessories
  accessories: {
    silverChain: true,
    chainColor: 0xe2e8f0,
    wristwatch: true,
    watchSide: 'LEFT',
    watchStrapColor: 0x14171d,
    watchCaseColor: 0xd1d5db,
    watchDialColor: 0x0f172a
  },

  // Resort Swimwear alternate (used at Hodal Royal Oasis Pool cabana)
  swimwear: {
    shortsColor: 0x06b6d4
  },

  // Proportion multipliers (target standing height ~1.82m)
  proportions: {
    shoulderWidth: 0.56,
    waistWidth: 0.42,
    chestDepth: 0.28,
    headScale: 1.0
  }
};
