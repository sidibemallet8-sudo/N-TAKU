/**
 * Modular, scalable 3D Character Customization Catalog Architecture.
 * Designed to grow from dozens to hundreds/thousands of original items across collections
 * (Culture Urbaine, Animé & Shōnen, Savane Royale, Sport & Rue, Fantaisie, Cyber-Futur)
 * with zero third-party copyrighted assets.
 */

import { AvatarConfig } from '../types/avatar';

export type CatalogCategory =
  | 'face'
  | 'hair'
  | 'clothing'
  | 'shoes'
  | 'accessory'
  | 'equipment';

export type ItemRarity = 'commun' | 'rare' | 'epique' | 'legendaire';
export type ItemAvailability = 'disponible' | 'boutique' | 'quete' | 'saisonnier';
export type CatalogCollection =
  | 'Culture Urbaine'
  | 'Animé & Shōnen'
  | 'Savane Royale'
  | 'Sport & Rue'
  | 'Fantaisie'
  | 'Cyber-Futur';

export interface CatalogItemMetadata {
  id: string;
  category: CatalogCategory;
  subSlot:
    | 'faceShape'
    | 'eyeStyle'
    | 'eyebrowStyle'
    | 'noseStyle'
    | 'mouthStyle'
    | 'expression'
    | 'faceDetail'
    | 'hairStyle'
    | 'hairAccessory'
    | 'top'
    | 'bottom'
    | 'fullOutfit'
    | 'shoes'
    | 'glasses'
    | 'necklace'
    | 'bracelet'
    | 'bag'
    | 'headwear'
    | 'equipment';
  name: string;
  description: string;
  modelKey: string;
  rarity: ItemRarity;
  price: number;
  availability: ItemAvailability;
  unlockCondition: string;
  collection: CatalogCollection;
  compatibility: {
    bodyTypes: Array<'athletic' | 'slim' | 'heroic'>;
    layerSlot: string;
    supportsTint: boolean;
  };
}

export interface Character3DConfig {
  bodyType: 'athletic' | 'slim' | 'heroic';
  // 1. VISAGE
  faceShape: 'oval' | 'angular' | 'round';
  skinTone: string;
  eyeStyle: 'manga_bright' | 'sharp_hero' | 'warm_calm' | 'star_spark';
  eyeColor: string;
  eyebrowStyle: 'confident' | 'arched' | 'bold';
  noseStyle: 'classic' | 'sculpted' | 'soft';
  mouthStyle: 'smile' | 'grin' | 'calm';
  expression: 'joyeux' | 'determine' | 'serein' | 'energique';
  faceDetail: 'none' | 'cheek_marks' | 'beauty_mark' | 'hero_bandage';
  // 2. CHEVEUX
  hairStyle:
    | 'short_fade'
    | 'locs_braids'
    | 'curly_crown'
    | 'manga_spiky'
    | 'long_flowing'
    | 'samurai_topknot';
  hairColor: string;
  hairAccessory: 'none' | 'wax_headband' | 'gold_cuffs' | 'sport_band';
  // 3. VÊTEMENTS
  outfitStyle:
    | 'wax_urban_jacket'
    | 'street_hoodie'
    | 'savane_royal_tunic'
    | 'anime_haori'
    | 'sport_jersey'
    | 'fantasy_explorer';
  topColor: string;
  accentColor: string;
  bottomStyle: 'cargo_pants' | 'urban_joggers' | 'athletic_shorts' | 'tailored_trousers';
  bottomColor: string;
  // 4. CHAUSSURES
  shoeStyle: 'hightop_sneakers' | 'desert_boots' | 'pro_runners' | 'cyber_kicks';
  shoeColor: string;
  // 5. ACCESSOIRES
  glasses: 'none' | 'sun_shades' | 'round_vintage' | 'ar_visor';
  necklace: 'none' | 'beaded_sun' | 'gold_chain';
  bracelet: 'none' | 'wax_band' | 'gold_bangle';
  bag: 'none' | 'urban_backpack' | 'crossbody_pouch';
  headwear: 'none' | 'street_cap' | 'artisan_beret';
  // 6. ÉQUIPEMENTS
  equipment: 'none' | 'taco_holo_watch' | 'explorer_satchel' | 'solar_aura_ring' | 'market_basket';
}

export const SKIN_TONES_3D: Array<{ label: string; hex: string }> = [
  { label: 'Ébène Profond', hex: '#4a2b1b' },
  { label: 'Cacao Chaud', hex: '#6f4028' },
  { label: 'Terre d’Ocre', hex: '#8d5534' },
  { label: 'Caramel Doré', hex: '#b37449' },
  { label: 'Miel Ambré', hex: '#d1986a' },
  { label: 'Sable Clair', hex: '#ebc098' },
  { label: 'Pêche Manga', hex: '#f7d5b4' },
];

export const HAIR_COLORS_3D = [
  '#16141a',
  '#3b2316',
  '#7c3f1d',
  '#d97706',
  '#dc2626',
  '#0284c7',
  '#7c3aed',
  '#e2e8f0',
];

export const FABRIC_COLORS_3D = [
  '#c84b31', // Terracotta / Wax Red
  '#d97706', // Safran Gold
  '#1d4ed8', // Indigo Royal
  '#0f766e', // Émeraude Savane
  '#1e293b', // Anthracite Urbain
  '#7e22ce', // Pourpre Festival
  '#f8fafc', // Blanc Coton
  '#3f6212', // Olive Explorateur
];

export const EYE_COLORS_3D = [
  '#3b2316',
  '#1e293b',
  '#b45309',
  '#0284c7',
  '#059669',
  '#7c3aed',
  '#dc2626',
];

export const DEFAULT_CHARACTER_3D: Character3DConfig = {
  bodyType: 'heroic',
  faceShape: 'oval',
  skinTone: '#8d5534',
  eyeStyle: 'manga_bright',
  eyeColor: '#3b2316',
  eyebrowStyle: 'confident',
  noseStyle: 'classic',
  mouthStyle: 'smile',
  expression: 'joyeux',
  faceDetail: 'none',
  hairStyle: 'locs_braids',
  hairColor: '#16141a',
  hairAccessory: 'wax_headband',
  outfitStyle: 'wax_urban_jacket',
  topColor: '#c84b31',
  accentColor: '#f59e0b',
  bottomStyle: 'cargo_pants',
  bottomColor: '#1e293b',
  shoeStyle: 'hightop_sneakers',
  shoeColor: '#f8fafc',
  glasses: 'none',
  necklace: 'beaded_sun',
  bracelet: 'wax_band',
  bag: 'urban_backpack',
  headwear: 'none',
  equipment: 'taco_holo_watch',
};

/**
 * Structured starter catalog — extensible data-driven registry ready for
 * hundreds/thousands of modular items from backend APIs or static bundles.
 */
export const CHARACTER_3D_CATALOG: CatalogItemMetadata[] = [
  // --- VISAGE ---
  {
    id: 'face_shape_oval',
    category: 'face',
    subSlot: 'faceShape',
    name: 'Visage Ovale Harmonieux',
    description: 'Silhouette douce équilibrée inspirée de l’animation moderne.',
    modelKey: 'oval',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'head_base', supportsTint: true },
  },
  {
    id: 'face_shape_angular',
    category: 'face',
    subSlot: 'faceShape',
    name: 'Visage Anguleux Héroïque',
    description: 'Mâchoire affirmée au trait manga énergique.',
    modelKey: 'angular',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'head_base', supportsTint: true },
  },
  {
    id: 'face_shape_round',
    category: 'face',
    subSlot: 'faceShape',
    name: 'Visage Rond Expressif',
    description: 'Proportions chaleureuses et dynamiques.',
    modelKey: 'round',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'head_base', supportsTint: true },
  },
  {
    id: 'face_detail_none',
    category: 'face',
    subSlot: 'faceDetail',
    name: 'Peau Naturelle',
    description: 'Aucun marquage facial.',
    modelKey: 'none',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'face_overlay', supportsTint: false },
  },
  {
    id: 'face_detail_cheek_marks',
    category: 'face',
    subSlot: 'faceDetail',
    name: 'Peintures Solaires',
    description: 'Traits géométriques dorés de fête de quartier.',
    modelKey: 'cheek_marks',
    rarity: 'rare',
    price: 80,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Savane Royale',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'face_overlay', supportsTint: false },
  },
  {
    id: 'face_detail_hero_bandage',
    category: 'face',
    subSlot: 'faceDetail',
    name: 'Pansement d’Aventurier',
    description: 'Détail classique des héros urbains infatigables.',
    modelKey: 'hero_bandage',
    rarity: 'commun',
    price: 40,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'face_overlay', supportsTint: false },
  },

  // --- CHEVEUX ---
  {
    id: 'hair_locs_braids',
    category: 'hair',
    subSlot: 'hairStyle',
    name: 'Tresses & Locs Urbaines',
    description: 'Couronne de tresses sculptées tombant avec mouvement.',
    modelKey: 'locs_braids',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hair_mesh', supportsTint: true },
  },
  {
    id: 'hair_short_fade',
    category: 'hair',
    subSlot: 'hairStyle',
    name: 'Coupe Courte Dégradée',
    description: 'Dégradé net avec volume texturé sur le dessus.',
    modelKey: 'short_fade',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Sport & Rue',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hair_mesh', supportsTint: true },
  },
  {
    id: 'hair_curly_crown',
    category: 'hair',
    subSlot: 'hairStyle',
    name: 'Boucles Volumineuses',
    description: 'Chevelure bouclée dense et rayonnante.',
    modelKey: 'curly_crown',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Savane Royale',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hair_mesh', supportsTint: true },
  },
  {
    id: 'hair_manga_spiky',
    category: 'hair',
    subSlot: 'hairStyle',
    name: 'Pointes Shōnen Dynamiques',
    description: 'Mèches sculptées en relief façon héros d’animation.',
    modelKey: 'manga_spiky',
    rarity: 'rare',
    price: 120,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hair_mesh', supportsTint: true },
  },
  {
    id: 'hair_long_flowing',
    category: 'hair',
    subSlot: 'hairStyle',
    name: 'Chevelure Longue Fluide',
    description: 'Longues mèches souples tombant sur les épaules.',
    modelKey: 'long_flowing',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Fantaisie',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hair_mesh', supportsTint: true },
  },
  {
    id: 'hair_samurai_topknot',
    category: 'hair',
    subSlot: 'hairStyle',
    name: 'Chignon Haut & Mèches',
    description: 'Coupe attachée en hauteur d’inspiration martiale.',
    modelKey: 'samurai_topknot',
    rarity: 'epique',
    price: 220,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hair_mesh', supportsTint: true },
  },

  // --- VÊTEMENTS ---
  {
    id: 'outfit_wax_urban_jacket',
    category: 'clothing',
    subSlot: 'fullOutfit',
    name: 'Veste Urbaine Wax & Soleil',
    description: 'Blouson streetwear à col montant et bandes tissées géométriques.',
    modelKey: 'wax_urban_jacket',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'torso_outer', supportsTint: true },
  },
  {
    id: 'outfit_street_hoodie',
    category: 'clothing',
    subSlot: 'fullOutfit',
    name: 'Hoodie Streetwear Taco',
    description: 'Sweat à capuche structuré parfait pour explorer la ville.',
    modelKey: 'street_hoodie',
    rarity: 'commun',
    price: 90,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'torso_outer', supportsTint: true },
  },
  {
    id: 'outfit_savane_royal_tunic',
    category: 'clothing',
    subSlot: 'fullOutfit',
    name: 'Tunique Broderie Royale',
    description: 'Tunique contemporaine brodée d’or aux épaules structurées.',
    modelKey: 'savane_royal_tunic',
    rarity: 'rare',
    price: 180,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Savane Royale',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'torso_outer', supportsTint: true },
  },
  {
    id: 'outfit_anime_haori',
    category: 'clothing',
    subSlot: 'fullOutfit',
    name: 'Haori Hybride Néo-Taco',
    description: 'Veste ample d’inspiration manga aux revers contrastés.',
    modelKey: 'anime_haori',
    rarity: 'epique',
    price: 260,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'torso_outer', supportsTint: true },
  },
  {
    id: 'outfit_sport_jersey',
    category: 'clothing',
    subSlot: 'fullOutfit',
    name: 'Maillot Athlétique Métropole',
    description: 'Tenue sportive respirante taillée pour la course.',
    modelKey: 'sport_jersey',
    rarity: 'commun',
    price: 100,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Sport & Rue',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'torso_outer', supportsTint: true },
  },
  {
    id: 'outfit_fantasy_explorer',
    category: 'clothing',
    subSlot: 'fullOutfit',
    name: 'Manteau d’Éclaireur Céleste',
    description: 'Cape courte et plastron d’explorateur fantastique.',
    modelKey: 'fantasy_explorer',
    rarity: 'legendaire',
    price: 420,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Fantaisie',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'torso_outer', supportsTint: true },
  },

  // --- CHAUSSURES ---
  {
    id: 'shoes_hightop_sneakers',
    category: 'shoes',
    subSlot: 'shoes',
    name: 'Baskets Montantes Soleil',
    description: 'Semelle sculptée contrastée et maintien cheville.',
    modelKey: 'hightop_sneakers',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'feet', supportsTint: true },
  },
  {
    id: 'shoes_desert_boots',
    category: 'shoes',
    subSlot: 'shoes',
    name: 'Bottes Latérite',
    description: 'Bottes robustes adaptées aux pistes et pavés.',
    modelKey: 'desert_boots',
    rarity: 'rare',
    price: 110,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Savane Royale',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'feet', supportsTint: true },
  },
  {
    id: 'shoes_pro_runners',
    category: 'shoes',
    subSlot: 'shoes',
    name: 'Runners Aérodynamiques',
    description: 'Chaussures de sport légères à semelle amortissante.',
    modelKey: 'pro_runners',
    rarity: 'commun',
    price: 95,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Sport & Rue',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'feet', supportsTint: true },
  },
  {
    id: 'shoes_cyber_kicks',
    category: 'shoes',
    subSlot: 'shoes',
    name: 'Bottes Néo-Impulsion',
    description: 'Chaussures futuristes à liserés lumineux subtils.',
    modelKey: 'cyber_kicks',
    rarity: 'epique',
    price: 240,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Cyber-Futur',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'feet', supportsTint: true },
  },

  // --- ACCESSOIRES ---
  {
    id: 'acc_sun_shades',
    category: 'accessory',
    subSlot: 'glasses',
    name: 'Lunettes Solaires Dakar',
    description: 'Monture angulaire teintée ambre.',
    modelKey: 'sun_shades',
    rarity: 'commun',
    price: 60,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'face_glasses', supportsTint: false },
  },
  {
    id: 'acc_ar_visor',
    category: 'accessory',
    subSlot: 'glasses',
    name: 'Visière Optique AR',
    description: 'Visière translucide bleu cyan de Neo-Taco Prime.',
    modelKey: 'ar_visor',
    rarity: 'epique',
    price: 210,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Cyber-Futur',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'face_glasses', supportsTint: false },
  },
  {
    id: 'acc_beaded_sun',
    category: 'accessory',
    subSlot: 'necklace',
    name: 'Collier Perles du Soleil',
    description: 'Collier artisanal en perles dorées et rouges.',
    modelKey: 'beaded_sun',
    rarity: 'rare',
    price: 85,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Savane Royale',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'neck', supportsTint: false },
  },
  {
    id: 'acc_urban_backpack',
    category: 'accessory',
    subSlot: 'bag',
    name: 'Sac à Dos d’Explorateur',
    description: 'Sac urbain structuré visible en permanence de dos.',
    modelKey: 'urban_backpack',
    rarity: 'commun',
    price: 90,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Culture Urbaine',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'back', supportsTint: true },
  },
  {
    id: 'acc_street_cap',
    category: 'accessory',
    subSlot: 'headwear',
    name: 'Casquette Visière Urbaine',
    description: 'Casquette brodée compatible avec les coupes courtes.',
    modelKey: 'street_cap',
    rarity: 'commun',
    price: 70,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Sport & Rue',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'head_top', supportsTint: true },
  },

  // --- ÉQUIPEMENTS ---
  {
    id: 'eq_taco_holo_watch',
    category: 'equipment',
    subSlot: 'equipment',
    name: 'Chrono-Bracelet Citoyen',
    description: 'Équipement civique de navigation de quartier.',
    modelKey: 'taco_holo_watch',
    rarity: 'commun',
    price: 0,
    availability: 'disponible',
    unlockCondition: 'Inclus dès la création',
    collection: 'Cyber-Futur',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'wrist_equip', supportsTint: false },
  },
  {
    id: 'eq_explorer_satchel',
    category: 'equipment',
    subSlot: 'equipment',
    name: 'Sacoche de Cartographe',
    description: 'Équipement de hanche muni d’une boussole en laiton.',
    modelKey: 'explorer_satchel',
    rarity: 'rare',
    price: 150,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Fantaisie',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hip_equip', supportsTint: false },
  },
  {
    id: 'eq_solar_aura_ring',
    category: 'equipment',
    subSlot: 'equipment',
    name: 'Anneau d’Aura Solaire',
    description: 'Halo doré subtil gravitant derrière les épaules.',
    modelKey: 'solar_aura_ring',
    rarity: 'legendaire',
    price: 380,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Animé & Shōnen',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'aura_equip', supportsTint: false },
  },
  {
    id: 'eq_market_basket',
    category: 'equipment',
    subSlot: 'equipment',
    name: 'Panier Tressé du Marché',
    description: 'Panier artisanal garni de fruits frais du Grand Marché.',
    modelKey: 'market_basket',
    rarity: 'rare',
    price: 120,
    availability: 'disponible',
    unlockCondition: 'Prototype Ouvert',
    collection: 'Savane Royale',
    compatibility: { bodyTypes: ['athletic', 'slim', 'heroic'], layerSlot: 'hip_equip', supportsTint: false },
  },
];

const STORAGE_KEY = 'world_taco_character_3d_v1';

export function loadSavedCharacter3D(fallbackAvatar?: AvatarConfig): Character3DConfig {
  if (typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Character3DConfig>;
        return { ...DEFAULT_CHARACTER_3D, ...parsed };
      }
    } catch {
      // ignore storage errors
    }
  }
  return fallbackAvatar ? avatarConfigToCharacter3D(fallbackAvatar) : { ...DEFAULT_CHARACTER_3D };
}

export function saveCharacter3DLocal(config: Character3DConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    // ignore storage errors
  }
}

/**
 * Non-destructive bridge from existing Firestore 2D AvatarConfig into 3D appearance.
 */
export function avatarConfigToCharacter3D(avatar: AvatarConfig): Character3DConfig {
  const hairMap: Record<AvatarConfig['hairStyle'], Character3DConfig['hairStyle']> = {
    spiky: 'manga_spiky',
    shinobi: 'short_fade',
    samurai_ponytail: 'samurai_topknot',
    cyber_bob: 'curly_crown',
    twin_tails: 'locs_braids',
    flowing: 'long_flowing',
  };

  const outfitMap: Record<AvatarConfig['outfit'], Character3DConfig['outfitStyle']> = {
    street_haori: 'anime_haori',
    shinobi_tactical: 'sport_jersey',
    academy_uniform: 'savane_royal_tunic',
    cyber_jacket: 'wax_urban_jacket',
    champion_coat: 'fantasy_explorer',
  };

  return {
    ...DEFAULT_CHARACTER_3D,
    skinTone: avatar.skinTone || DEFAULT_CHARACTER_3D.skinTone,
    hairStyle: hairMap[avatar.hairStyle] ?? DEFAULT_CHARACTER_3D.hairStyle,
    hairColor: avatar.hairColor || DEFAULT_CHARACTER_3D.hairColor,
    eyeColor: avatar.eyeColor || DEFAULT_CHARACTER_3D.eyeColor,
    outfitStyle: outfitMap[avatar.outfit] ?? DEFAULT_CHARACTER_3D.outfitStyle,
    topColor: avatar.outfitColor && avatar.outfitColor !== '#1e1b4b'
      ? avatar.outfitColor
      : DEFAULT_CHARACTER_3D.topColor,
    glasses: avatar.accessory === 'cyber_visor' ? 'ar_visor' : 'none',
    equipment: 'taco_holo_watch',
  };
}

/**
 * Syncs compatible fields back to existing Firestore AvatarConfig without breaking schema.
 */
export function character3DToAvatarPatch(
  char3d: Character3DConfig,
  existing: AvatarConfig,
): AvatarConfig {
  const reverseHair: Record<Character3DConfig['hairStyle'], AvatarConfig['hairStyle']> = {
    manga_spiky: 'spiky',
    short_fade: 'shinobi',
    samurai_topknot: 'samurai_ponytail',
    curly_crown: 'cyber_bob',
    locs_braids: 'twin_tails',
    long_flowing: 'flowing',
  };
  const reverseOutfit: Record<Character3DConfig['outfitStyle'], AvatarConfig['outfit']> = {
    anime_haori: 'street_haori',
    sport_jersey: 'shinobi_tactical',
    savane_royal_tunic: 'academy_uniform',
    wax_urban_jacket: 'cyber_jacket',
    street_hoodie: 'cyber_jacket',
    fantasy_explorer: 'champion_coat',
  };
  return {
    ...existing,
    skinTone: char3d.skinTone,
    hairStyle: reverseHair[char3d.hairStyle],
    hairColor: char3d.hairColor,
    eyeColor: char3d.eyeColor,
    outfit: reverseOutfit[char3d.outfitStyle],
    outfitColor: char3d.topColor,
    accessory: char3d.glasses === 'ar_visor' ? 'cyber_visor' : existing.accessory,
    aura: char3d.equipment === 'solar_aura_ring' ? 'golden_ki' : existing.aura,
  };
}
