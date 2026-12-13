export type AvatarGender = 'shonen' | 'shojo' | 'cyber';
export type HairStyle = 'spiky' | 'shinobi' | 'samurai_ponytail' | 'cyber_bob' | 'twin_tails' | 'flowing';
export type EyeStyle = 'sharp_hero' | 'calm_orbs' | 'cyber_reticle' | 'mystic';
export type OutfitType = 'street_haori' | 'shinobi_tactical' | 'academy_uniform' | 'cyber_jacket' | 'champion_coat';
export type AccessoryType = 'none' | 'combat_scars' | 'shonen_bandage' | 'cyber_visor' | 'ninja_mask' | 'audio_headset';
export type AuraType = 'none' | 'golden_ki' | 'cyber_cyan' | 'purple_flame' | 'spirit_wind';

export interface AvatarConfig {
  gender: AvatarGender;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  eyeStyle: EyeStyle;
  eyeColor: string;
  outfit: OutfitType;
  outfitColor: string;
  accessory: AccessoryType;
  aura: AuraType;
}

export const DEFAULT_AVATAR: AvatarConfig = {
  gender: 'shonen',
  skinTone: '#fed7aa', // manga peach tone
  hairStyle: 'spiky',
  hairColor: '#0ea5e9', // cyber cyan
  eyeStyle: 'sharp_hero',
  eyeColor: '#38bdf8',
  outfit: 'cyber_jacket',
  outfitColor: '#1e1b4b',
  accessory: 'cyber_visor',
  aura: 'cyber_cyan',
};

export const HAIR_STYLES: { id: HairStyle; label: string; icon: string }[] = [
  { id: 'spiky', label: 'Mèches Shōnen', icon: '⚡' },
  { id: 'shinobi', label: 'Coupe Shinobi', icon: '🗡️' },
  { id: 'samurai_ponytail', label: 'Queue de Samouraï', icon: '🎋' },
  { id: 'cyber_bob', label: 'Carré Cyber', icon: '🤖' },
  { id: 'twin_tails', label: 'Double Couette', icon: '🎀' },
  { id: 'flowing', label: 'Chevelure Ondoyante', icon: '✨' },
];

export const EYE_STYLES: { id: EyeStyle; label: string; icon: string }[] = [
  { id: 'sharp_hero', label: 'Regard Déterminé', icon: '👁️' },
  { id: 'calm_orbs', label: 'Orbes Sérénité', icon: '🧘' },
  { id: 'cyber_reticle', label: 'Réticule Cyber-HUD', icon: '🎯' },
  { id: 'mystic', label: 'Pupilles Arcanes', icon: '🔮' },
];

export const OUTFITS: { id: OutfitType; label: string; icon: string; desc: string }[] = [
  { id: 'street_haori', label: 'Haori Néo-Tokyo', icon: '👘', desc: 'Kimono court traditionnel aux motifs urbains contemporains' },
  { id: 'shinobi_tactical', label: 'Combinaison Tactique Shinobi', icon: '🥷', desc: 'Tenue légère tissée en fibres de carbone furtives' },
  { id: 'academy_uniform', label: 'Uniforme d’Académie Fondatrice', icon: '🎓', desc: 'Veston d’élite aux insignes de la promotion Taco Prime' },
  { id: 'cyber_jacket', label: 'Blouson Cyberpunk Phosphorescent', icon: '🧥', desc: 'Veste à col relevé avec néons intégrés et poches modulaires' },
  { id: 'champion_coat', label: 'Manteau de Champion de l’Arène', icon: '👑', desc: 'Cape pourpre réservée aux combattants émérites' },
];

export const ACCESSORIES: { id: AccessoryType; label: string; icon: string }[] = [
  { id: 'none', label: 'Aucun accessoire', icon: '❌' },
  { id: 'combat_scars', label: 'Cicatrices de duel', icon: '⚔️' },
  { id: 'shonen_bandage', label: 'Pansement Shōnen', icon: '🩹' },
  { id: 'cyber_visor', label: 'Visière Tactique AR', icon: '🥽' },
  { id: 'ninja_mask', label: 'Masque d’Ombre', icon: '😷' },
  { id: 'audio_headset', label: 'Casque Audio Néo-Bite', icon: '🎧' },
];

export const AURAS: { id: AuraType; label: string; icon: string; color: string }[] = [
  { id: 'none', label: 'Sans Aura', icon: '⚪', color: 'transparent' },
  { id: 'golden_ki', label: 'Ki Doré Solaire', icon: '🌟', color: '#f59e0b' },
  { id: 'cyber_cyan', label: 'Énergie Cyber Cyan', icon: '💠', color: '#06b6d4' },
  { id: 'purple_flame', label: 'Flamme Abyssale Pourpre', icon: '🔥', color: '#a855f7' },
  { id: 'spirit_wind', label: 'Souffle Spirituel Émeraude', icon: '🍃', color: '#10b981' },
];

export const COLOR_PALETTES = {
  hair: ['#0f172a', '#f59e0b', '#ef4444', '#06b6d4', '#8b5cf6', '#ec4899', '#f8fafc', '#10b981', '#f97316'],
  eyes: ['#38bdf8', '#ef4444', '#10b981', '#f59e0b', '#a855f7', '#ec4899', '#64748b'],
  outfits: ['#090d16', '#1e1b4b', '#1e293b', '#831843', '#14532d', '#78350f', '#3b0764'],
  skin: ['#fed7aa', '#ffedd5', '#fcd34d', '#d97706', '#92400e', '#7c2d12', '#e0e7ff'],
};
