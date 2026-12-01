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

/**
 * Deterministic hashed pseudo-random helper so each named/seeded NPC retains a stable look.
 */
function seededIndex(seed, modulo) {
  const s = typeof seed === 'string'
    ? seed.split('').reduce((acc, ch, idx) => ((acc * 31 + ch.charCodeAt(0) + idx) | 0), 7)
    : Math.floor(Number(seed) || 0);
  return Math.abs(s) % modulo;
}

const INDIAN_SKIN_TONES = [
  0xc98a52, // Warm golden wheat
  0xb9773f, // Natural medium tan
  0xa96734, // Sun-kissed rural tan
  0x8e5229, // Deep warm bronze
  0xd59b6a  // Fair-medium northern Indian
];

const HAIR_BLACK_SHADES = [0x111318, 0x1a1a20, 0x26211e, 0x0d0f14];
const HAIR_ELDER_SHADES = [0x94a3b8, 0xb8c2cc, 0x64748b];

const MALE_SHIRT_PALETTE = [0x0284c7, 0x2563eb, 0xd97706, 0x16a34a, 0x7c3aed, 0x475569, 0xdc2626, 0xf1f5f9];
const KURTA_PALETTE = [0xf8fafc, 0xfef3c7, 0xe0f2fe, 0xfde68a, 0x0284c7, 0xd97706, 0xf1f5f9, 0xfed7aa];
const SAFA_PALETTE = [0xf97316, 0xdc2626, 0xeab308, 0x15803d, 0xe11d48, 0x0284c7];
const FEMALE_SUIT_PALETTE = [0xe11d48, 0x0284c7, 0x059669, 0xd97706, 0x7c3aed, 0xbe185d, 0x0d9488, 0xf59e0b];
const DUPATTA_PALETTE = [0xfacc15, 0xf43f5e, 0x38bdf8, 0xfef08a, 0xfb7185, 0xa78bfa];
const PANTS_PALETTE = [0x1e293b, 0x334155, 0x1e3a8a, 0x27272a, 0x3f3f46, 0x44403c];

/**
 * Generates an appearance profile for any JAAT-6 open-world character category.
 * Supports police, guards, villagers, farmers, mechanics, shopkeepers, civilians,
 * street gang operatives, Vikram "The Don", and named mission allies.
 */
export function buildWorldCharacterProfile(category = 'PEDESTRIAN', seed = 0, overrides = {}) {
  const h1 = seededIndex(seed, 997);
  const h2 = seededIndex(seed + '_a', 991);
  const h3 = seededIndex(seed + '_b', 983);
  const h4 = seededIndex(seed + '_c', 977);

  const skinColor = overrides.skinColor ?? INDIAN_SKIN_TONES[h1 % INDIAN_SKIN_TONES.length];
  let gender = 'MALE';
  let ageGroup = 'ADULT'; // 'YOUNG' | 'ADULT' | 'ELDER'
  let clothingStyle = 'SHIRT_PANTS'; // 'SHIRT_PANTS' | 'KURTA_PAJAMA' | 'DHOTI_KURTA' | 'SALWAR_DUPATTA' | 'SAREE_TRADITIONAL' | 'POLICE_KHAKI' | 'POLICE_TRAFFIC' | 'SECURITY' | 'GANG_JACKET' | 'TRENCH_BOSS' | 'WORKWEAR'
  let topColor = MALE_SHIRT_PALETTE[h2 % MALE_SHIRT_PALETTE.length];
  let bottomColor = PANTS_PALETTE[h3 % PANTS_PALETTE.length];
  let accentColor = 0xfacc15;
  let hairStyle = ['SHORT_CROP', 'SIDE_PART', 'MESSY_CROP', 'POMPADOUR'][h4 % 4];
  let hairColor = HAIR_BLACK_SHADES[h1 % HAIR_BLACK_SHADES.length];
  let facialHair = ['NONE', 'MUSTACHE', 'TRIMMED_BEARD', 'NONE'][h2 % 4];
  let headwear = 'NONE';
  let headwearColor = 0x1e293b;
  let footwear = 'SHOES'; // 'SHOES' | 'BOOTS' | 'SANDALS' | 'SNEAKERS'
  let footwearColor = 0x18181b;
  let sunglasses = false;
  let glasses = false;
  let goldChain = false;
  let highVisVest = false;
  let beltColor = 0x111317;
  let badgeType = 'NONE'; // 'NONE' | 'POLICE_CONSTABLE' | 'POLICE_SENIOR' | 'POLICE_TRAFFIC' | 'SECURITY'
  let nameplateText = overrides.nameplateText || '';
  let heightScale = 0.96 + (h3 % 9) * 0.012; // ~0.96 to 1.056
  let buildScale = 0.94 + (h4 % 7) * 0.022;  // ~0.94 to 1.072

  switch (category) {
    case 'POLICE_CONSTABLE':
      clothingStyle = 'POLICE_KHAKI';
      topColor = 0xa6895b; // Authentic Haryana Police khaki tunic
      bottomColor = 0x917448;
      beltColor = 0x18130f;
      headwear = 'POLICE_BERET';
      headwearColor = 0x1e3a8a;
      footwear = 'BOOTS';
      facialHair = (h2 % 2 === 0) ? 'MUSTACHE' : 'TRIMMED_BEARD';
      badgeType = 'POLICE_CONSTABLE';
      nameplateText = nameplateText || 'HARYANA POLICE';
      heightScale = 1.00 + (h3 % 5) * 0.015;
      buildScale = 1.02 + (h4 % 4) * 0.02;
      break;

    case 'POLICE_SENIOR':
      clothingStyle = 'POLICE_KHAKI';
      topColor = 0xb09262;
      bottomColor = 0x96794c;
      accentColor = 0xdc2626;
      beltColor = 0x2b1d12; // Brown Sam Browne officer belt
      headwear = 'POLICE_PEAKED';
      headwearColor = 0x8a6d43;
      footwear = 'BOOTS';
      facialHair = 'HANDLEBAR';
      sunglasses = (h1 % 2 === 0);
      badgeType = 'POLICE_SENIOR';
      nameplateText = nameplateText || 'INSP. HARYANA';
      heightScale = 1.03 + (h3 % 4) * 0.012;
      buildScale = 1.04;
      break;

    case 'POLICE_TRAFFIC':
      clothingStyle = 'POLICE_TRAFFIC';
      topColor = 0xf8fafc; // Crisp white Haryana Traffic Police shirt
      bottomColor = 0x1e293b; // Navy blue trousers
      accentColor = 0x84cc16; // Fluorescent traffic safety vest
      highVisVest = true;
      beltColor = 0xf8fafc;
      headwear = 'POLICE_TRAFFIC_CAP';
      headwearColor = 0xf8fafc;
      footwear = 'BOOTS';
      facialHair = (h2 % 2 === 0) ? 'MUSTACHE' : 'NONE';
      badgeType = 'POLICE_TRAFFIC';
      nameplateText = nameplateText || 'TRAFFIC HP';
      break;

    case 'POLICE_PATROL':
      clothingStyle = 'POLICE_KHAKI';
      topColor = 0x9e8255;
      bottomColor = 0x856b42;
      beltColor = 0x111317;
      headwear = 'POLICE_PATROL_CAP';
      headwearColor = 0x1e293b;
      footwear = 'BOOTS';
      facialHair = (h3 % 2 === 0) ? 'TRIMMED_BEARD' : 'MUSTACHE';
      badgeType = 'POLICE_CONSTABLE';
      nameplateText = nameplateText || 'PCR PATROL';
      break;

    case 'SECURITY_GUARD':
      clothingStyle = 'SECURITY';
      topColor = [0x3b4d30, 0x334155, 0x4b5563][h2 % 3];
      bottomColor = [0x1f2a1b, 0x0f172a, 0x1f2937][h2 % 3];
      headwear = (h3 % 3 === 0) ? 'POLICE_PATROL_CAP' : 'BERET';
      headwearColor = [0x78350f, 0x1e293b, 0x7f1d1d][h2 % 3];
      footwear = 'BOOTS';
      facialHair = ['HANDLEBAR', 'MUSTACHE', 'TRIMMED_BEARD'][h4 % 3];
      badgeType = 'SECURITY';
      buildScale = 1.02 + (h4 % 4) * 0.025;
      break;

    case 'VILLAGER':
    case 'VILLAGER_MALE':
      ageGroup = (h3 % 3 === 0) ? 'ELDER' : ((h3 % 3 === 1) ? 'ADULT' : 'YOUNG');
      clothingStyle = (ageGroup === 'YOUNG' && h2 % 2 === 0) ? 'SHIRT_PANTS' : 'KURTA_PAJAMA';
      topColor = (clothingStyle === 'KURTA_PAJAMA') ? KURTA_PALETTE[h2 % KURTA_PALETTE.length] : MALE_SHIRT_PALETTE[h2 % MALE_SHIRT_PALETTE.length];
      bottomColor = (clothingStyle === 'KURTA_PAJAMA') ? 0xf1f5f9 : PANTS_PALETTE[h4 % PANTS_PALETTE.length];
      headwear = (ageGroup === 'ELDER' || h1 % 3 === 0) ? 'SAFA_TURBAN' : 'NONE';
      headwearColor = SAFA_PALETTE[h3 % SAFA_PALETTE.length];
      hairColor = (ageGroup === 'ELDER') ? HAIR_ELDER_SHADES[h1 % HAIR_ELDER_SHADES.length] : hairColor;
      facialHair = (ageGroup === 'ELDER') ? 'FULL_BEARD' : ((h2 % 2 === 0) ? 'MUSTACHE' : 'TRIMMED_BEARD');
      footwear = (clothingStyle === 'KURTA_PAJAMA') ? 'SANDALS' : 'SHOES';
      footwearColor = 0x5c3a21;
      break;

    case 'VILLAGER_ELDER':
      ageGroup = 'ELDER';
      clothingStyle = 'KURTA_PAJAMA';
      topColor = 0xf8fafc;
      bottomColor = 0xe2e8f0;
      headwear = 'SAFA_TURBAN';
      headwearColor = SAFA_PALETTE[h3 % SAFA_PALETTE.length];
      hairColor = HAIR_ELDER_SHADES[0];
      facialHair = 'FULL_BEARD';
      footwear = 'SANDALS';
      footwearColor = 0x6b4423;
      heightScale = 0.96;
      break;

    case 'VILLAGER_FEMALE':
      gender = 'FEMALE';
      ageGroup = (h3 % 4 === 0) ? 'ELDER' : ((h3 % 2 === 0) ? 'YOUNG' : 'ADULT');
      clothingStyle = (ageGroup === 'ELDER') ? 'SAREE_TRADITIONAL' : 'SALWAR_DUPATTA';
      topColor = (ageGroup === 'ELDER') ? 0xfef3c7 : FEMALE_SUIT_PALETTE[h2 % FEMALE_SUIT_PALETTE.length];
      bottomColor = (ageGroup === 'ELDER') ? 0xf8fafc : 0xf1f5f9;
      accentColor = DUPATTA_PALETTE[h4 % DUPATTA_PALETTE.length];
      hairStyle = (ageGroup === 'ELDER') ? 'BUN' : ((h1 % 2 === 0) ? 'BRAID' : 'BUN');
      hairColor = (ageGroup === 'ELDER') ? HAIR_ELDER_SHADES[1] : 0x111318;
      facialHair = 'NONE';
      footwear = 'SANDALS';
      footwearColor = 0x7c2d12;
      heightScale = 0.94 + (h3 % 5) * 0.01;
      buildScale = 0.94 + (h4 % 4) * 0.015;
      break;

    case 'WORKING_WOMAN':
      gender = 'FEMALE';
      clothingStyle = (h2 % 2 === 0) ? 'SALWAR_DUPATTA' : 'SAREE_TRADITIONAL';
      topColor = [0x0369a1, 0x0f766e, 0x6d28d9, 0xbe123c][h2 % 4];
      bottomColor = 0x0f172a;
      accentColor = [0xfef08a, 0xbae6fd, 0xfecdd3][h3 % 3];
      hairStyle = (h1 % 2 === 0) ? 'BUN' : 'WAVY_SHOULDER';
      facialHair = 'NONE';
      glasses = (h4 % 3 === 0);
      footwear = 'SANDALS';
      footwearColor = 0x1e1b4b;
      heightScale = 0.95 + (h3 % 4) * 0.01;
      break;

    case 'FARMER':
      ageGroup = (h2 % 2 === 0) ? 'ADULT' : 'ELDER';
      clothingStyle = 'DHOTI_KURTA';
      topColor = [0xf1f5f9, 0xe7e5e4, 0xfef3c7][h2 % 3];
      bottomColor = [0xe2e8f0, 0xd6d3d1][h3 % 2];
      headwear = 'SAFA_TURBAN';
      headwearColor = [0x15803d, 0xf97316, 0xeab308][h4 % 3];
      hairColor = (ageGroup === 'ELDER') ? HAIR_ELDER_SHADES[0] : hairColor;
      facialHair = 'HANDLEBAR';
      footwear = 'SANDALS';
      footwearColor = 0x451a03;
      break;

    case 'MECHANIC':
    case 'ROADSIDE_WORKER':
      clothingStyle = 'WORKWEAR';
      topColor = (category === 'MECHANIC') ? 0x1e40af : 0xea580c;
      bottomColor = 0x1f2937;
      highVisVest = (category === 'ROADSIDE_WORKER');
      headwear = (category === 'ROADSIDE_WORKER') ? 'HARDHAT' : ((h2 % 2 === 0) ? 'BASEBALL_CAP' : 'NONE');
      headwearColor = (category === 'ROADSIDE_WORKER') ? 0xfacc15 : 0x1e293b;
      footwear = 'BOOTS';
      facialHair = 'TRIMMED_BEARD';
      break;

    case 'SHOPKEEPER':
      gender = (h4 % 4 === 0) ? 'FEMALE' : 'MALE';
      if (gender === 'FEMALE') {
        clothingStyle = 'SALWAR_DUPATTA';
        topColor = FEMALE_SUIT_PALETTE[h2 % FEMALE_SUIT_PALETTE.length];
        bottomColor = 0xf8fafc;
        accentColor = DUPATTA_PALETTE[h3 % DUPATTA_PALETTE.length];
        hairStyle = 'BUN';
        facialHair = 'NONE';
      } else {
        clothingStyle = (h1 % 2 === 0) ? 'SHIRT_PANTS' : 'KURTA_PAJAMA';
        topColor = [0x0284c7, 0xd97706, 0xf8fafc, 0x0d9488][h2 % 4];
        bottomColor = (clothingStyle === 'KURTA_PAJAMA') ? 0xf1f5f9 : 0x334155;
        accentColor = 0xfacc15; // Merchant gamcha
        facialHair = 'MUSTACHE';
        glasses = (h3 % 2 === 0);
      }
      footwear = 'SANDALS';
      break;

    case 'DHABA_CUSTOMER':
    case 'DHABA_WORKER':
      clothingStyle = (category === 'DHABA_WORKER' || h2 % 2 === 0) ? 'KURTA_PAJAMA' : 'SHIRT_PANTS';
      topColor = (category === 'DHABA_WORKER') ? 0xf8fafc : [0xb45309, 0x0369a1, 0x15803d, 0x7c2d12][h2 % 4];
      bottomColor = 0x1e293b;
      accentColor = 0xdc2626;
      facialHair = 'HANDLEBAR';
      footwear = 'SANDALS';
      break;

    case 'PRIEST':
      clothingStyle = 'DHOTI_KURTA';
      topColor = 0xf97316; // Sacred saffron kurta
      bottomColor = 0xfef3c7; // Cream dhoti
      accentColor = 0xea580c;
      hairStyle = 'ELDER_RECEDING';
      hairColor = HAIR_ELDER_SHADES[0];
      facialHair = (h2 % 2 === 0) ? 'FULL_BEARD' : 'MUSTACHE';
      footwear = 'SANDALS';
      break;

    case 'GANG_MEMBER':
      clothingStyle = 'GANG_JACKET';
      // 4 distinct gang color factions / silhouettes
      {
        const faction = h2 % 4;
        const factionTop = [0x18181b, 0x3f1d2b, 0x1e293b, 0x14532d][faction];
        const factionTrim = [0xdc2626, 0xf59e0b, 0x38bdf8, 0xa3e635][faction];
        topColor = overrides.jacketColor ?? factionTop;
        bottomColor = overrides.cargoColor ?? [0x111827, 0x27272a, 0x0f172a, 0x1c1917][faction];
        accentColor = factionTrim;
        hairStyle = ['POMPADOUR', 'MESSY_CROP', 'SIDE_PART', 'SHORT_CROP'][h3 % 4];
        facialHair = ['TRIMMED_BEARD', 'NONE', 'MUSTACHE', 'FULL_BEARD'][h4 % 4];
        sunglasses = (h1 % 2 === 0);
        headwear = (h1 % 4 === 1) ? 'BASEBALL_CAP' : 'NONE';
        headwearColor = accentColor;
        footwear = 'BOOTS';
        buildScale = 1.02 + (h4 % 4) * 0.025;
      }
      break;

    case 'GANG_BOSS_VIKRAM':
      clothingStyle = 'TRENCH_BOSS';
      topColor = 0x7f1d1d; // Crimson tailored boss coat
      bottomColor = 0x0f172a;
      accentColor = 0xfacc15;
      hairStyle = 'POMPADOUR';
      facialHair = 'TRIMMED_BEARD';
      sunglasses = true;
      goldChain = true;
      footwear = 'BOOTS';
      heightScale = 1.07;
      buildScale = 1.12;
      break;

    case 'PEDESTRIAN_FEMALE':
      gender = 'FEMALE';
      ageGroup = (h3 % 4 === 0) ? 'ELDER' : 'YOUNG';
      clothingStyle = (h2 % 2 === 0) ? 'SALWAR_DUPATTA' : 'SHIRT_PANTS';
      topColor = FEMALE_SUIT_PALETTE[h2 % FEMALE_SUIT_PALETTE.length];
      bottomColor = (clothingStyle === 'SHIRT_PANTS') ? 0x1e3a8a : 0xf8fafc;
      accentColor = DUPATTA_PALETTE[h4 % DUPATTA_PALETTE.length];
      hairStyle = ['WAVY_SHOULDER', 'BRAID', 'BUN'][h1 % 3];
      hairColor = (ageGroup === 'ELDER') ? HAIR_ELDER_SHADES[0] : 0x111318;
      facialHair = 'NONE';
      footwear = (clothingStyle === 'SHIRT_PANTS') ? 'SNEAKERS' : 'SANDALS';
      heightScale = 0.94 + (h3 % 4) * 0.012;
      buildScale = 0.94;
      break;

    case 'PEDESTRIAN':
    case 'CIVILIAN_MALE':
    default:
      gender = (h1 % 5 === 0) ? 'FEMALE' : 'MALE';
      if (gender === 'FEMALE') {
        clothingStyle = (h2 % 2 === 0) ? 'SALWAR_DUPATTA' : 'SHIRT_PANTS';
        topColor = FEMALE_SUIT_PALETTE[h2 % FEMALE_SUIT_PALETTE.length];
        bottomColor = (clothingStyle === 'SHIRT_PANTS') ? 0x1e3a8a : 0xf8fafc;
        accentColor = DUPATTA_PALETTE[h4 % DUPATTA_PALETTE.length];
        hairStyle = ['WAVY_SHOULDER', 'BRAID', 'BUN'][h3 % 3];
        facialHair = 'NONE';
        footwear = 'SANDALS';
        heightScale = 0.95;
        buildScale = 0.94;
      } else {
        ageGroup = (h3 % 4 === 0) ? 'ELDER' : 'YOUNG';
        clothingStyle = (h2 % 3 === 0) ? 'KURTA_PAJAMA' : 'SHIRT_PANTS';
        topColor = MALE_SHIRT_PALETTE[h2 % MALE_SHIRT_PALETTE.length];
        bottomColor = PANTS_PALETTE[h3 % PANTS_PALETTE.length];
        hairColor = (ageGroup === 'ELDER') ? HAIR_ELDER_SHADES[1] : hairColor;
        facialHair = (ageGroup === 'ELDER') ? 'FULL_BEARD' : (['NONE', 'TRIMMED_BEARD', 'MUSTACHE'][h4 % 3]);
        footwear = (clothingStyle === 'SHIRT_PANTS' && h1 % 2 === 0) ? 'SNEAKERS' : 'SHOES';
      }
      break;
  }

  const faceShapes = ['OVAL', 'SQUARE', 'ROUND', 'ANGULAR'];
  const bodyBuilds = ['SLIM', 'AVERAGE', 'ATHLETIC', 'STOCKY'];
  const faceShape = overrides.faceShape ?? faceShapes[h1 % faceShapes.length];
  const bodyBuild = overrides.bodyBuild ?? bodyBuilds[h2 % bodyBuilds.length];
  const resolvedAgeGroup = overrides.ageGroup ?? (ageGroup === 'YOUNG' && (h4 % 3 === 0) ? 'MIDDLE_AGED' : ageGroup);
  const hasWatch = overrides.watch ?? (h3 % 2 === 0);
  const hasEarrings = overrides.earrings ?? (gender === 'FEMALE' && h4 % 2 === 0);
  const hasBracelet = overrides.bracelet ?? (h2 % 3 === 0);
  const hasBag = overrides.bag ?? ((category === 'WORKING_WOMAN' || category === 'SHOPKEEPER') && h1 % 2 === 0);

  return {
    id: `${category}_${seed}`,
    category,
    gender,
    isAdult: true,
    ageGroup: resolvedAgeGroup,
    faceShape,
    bodyBuild,
    hairDensity: overrides.hairDensity ?? (resolvedAgeGroup === 'ELDER' ? 'THINNING' : 'FULL'),
    skinColor,
    clothingStyle,
    topColor: overrides.topColor ?? topColor,
    bottomColor: overrides.bottomColor ?? bottomColor,
    accentColor: overrides.accentColor ?? accentColor,
    hairStyle: overrides.hairStyle ?? hairStyle,
    hairColor: overrides.hairColor ?? hairColor,
    facialHair: overrides.facialHair ?? facialHair,
    headwear: overrides.headwear ?? headwear,
    headwearColor: overrides.headwearColor ?? headwearColor,
    footwear: overrides.footwear ?? footwear,
    footwearColor: overrides.footwearColor ?? footwearColor,
    sunglasses: overrides.sunglasses ?? sunglasses,
    glasses: overrides.glasses ?? glasses,
    goldChain: overrides.goldChain ?? goldChain,
    highVisVest: overrides.highVisVest ?? highVisVest,
    beltColor: overrides.beltColor ?? beltColor,
    badgeType: overrides.badgeType ?? badgeType,
    nameplateText,
    heightScale: overrides.heightScale ?? heightScale,
    buildScale: overrides.buildScale ?? buildScale,
    accessories: {
      glasses: overrides.glasses ?? glasses,
      sunglasses: overrides.sunglasses ?? sunglasses,
      watch: hasWatch,
      chain: overrides.goldChain ?? goldChain,
      earrings: hasEarrings,
      bracelet: hasBracelet,
      bag: hasBag,
      headwear: overrides.headwear ?? headwear
    }
  };
}

