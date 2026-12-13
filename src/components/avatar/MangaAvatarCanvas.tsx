import React from 'react';
import { AvatarConfig, AURAS } from '../../types/avatar';

interface MangaAvatarCanvasProps {
  avatar: AvatarConfig;
  size?: number; // width & height in px
  showAura?: boolean;
  isWalking?: boolean;
  className?: string;
}

export const MangaAvatarCanvas: React.FC<MangaAvatarCanvasProps> = ({
  avatar,
  size = 96,
  showAura = true,
  isWalking = false,
  className = '',
}) => {
  const auraMeta = AURAS.find(a => a.id === avatar.aura);
  const auraColor = auraMeta?.color || 'transparent';

  // Hair color & highlights
  const hairBase = avatar.hairColor || '#0ea5e9';
  const hairHighlight = '#ffffff';

  // Eye color
  const eyeColor = avatar.eyeColor || '#38bdf8';

  // Skin tone
  const skin = avatar.skinTone || '#fed7aa';

  // Outfit color
  const outfit = avatar.outfitColor || '#1e1b4b';

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox="0 0 100 100"
        className={`w-full h-full drop-shadow-md transition-transform ${isWalking ? 'animate-bounce' : ''}`}
        style={{ overflow: 'visible' }}
      >
        <defs>
          {/* Radial Aura Gradient */}
          <radialGradient id={`aura-grad-${avatar.aura}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={auraColor} stopOpacity="0.8" />
            <stop offset="60%" stopColor={auraColor} stopOpacity="0.3" />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </radialGradient>

          {/* Cyber Visor Gradient */}
          <linearGradient id="cyber-visor-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.9" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.95" />
          </linearGradient>

          {/* Hair Gradient */}
          <linearGradient id="hair-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={hairBase} />
            <stop offset="80%" stopColor={hairBase} />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.3" />
          </linearGradient>
        </defs>

        {/* 1. Manga Aura Effect */}
        {showAura && avatar.aura !== 'none' && (
          <g className="animate-pulse">
            <circle
              cx="50"
              cy="52"
              r="46"
              fill={`url(#aura-grad-${avatar.aura})`}
              className="animate-spin"
              style={{ animationDuration: '6s', transformOrigin: '50px 52px' }}
            />
            {/* Energy Flame tendrils */}
            <path
              d="M30 40 Q25 20 50 12 Q75 20 70 40 Q85 30 75 75 Q25 75 15 50 Z"
              fill={auraColor}
              opacity="0.2"
            />
          </g>
        )}

        {/* 2. Body / Silhouette / Outfit */}
        <g id="torso">
          {/* Shoulders & Chest */}
          <path
            d="M26 88 L34 60 L66 60 L74 88 Z"
            fill={outfit}
            stroke="#0f172a"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Haori collar / Lapels */}
          {avatar.outfit === 'street_haori' && (
            <path
              d="M40 60 L50 78 L60 60"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          )}

          {/* Cyber Jacket neon stripes */}
          {avatar.outfit === 'cyber_jacket' && (
            <g>
              <line x1="36" y1="62" x2="30" y2="88" stroke="#06b6d4" strokeWidth="2" />
              <line x1="64" y1="62" x2="70" y2="88" stroke="#06b6d4" strokeWidth="2" />
              <rect x="46" y="66" width="8" height="14" fill="#38bdf8" opacity="0.8" rx="2" />
            </g>
          )}

          {/* Shinobi Tactical Armor harness */}
          {avatar.outfit === 'shinobi_tactical' && (
            <g>
              <line x1="34" y1="60" x2="66" y2="88" stroke="#334155" strokeWidth="2" />
              <line x1="66" y1="60" x2="34" y2="88" stroke="#334155" strokeWidth="2" />
              <circle cx="50" cy="74" r="3" fill="#cbd5e1" />
            </g>
          )}

          {/* Academy Uniform Tie / Brooch */}
          {avatar.outfit === 'academy_uniform' && (
            <polygon points="50,62 53,74 50,82 47,74" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1" />
          )}

          {/* Champion Coat golden pauldrons */}
          {avatar.outfit === 'champion_coat' && (
            <g>
              <path d="M24 64 Q32 58 40 62" stroke="#f59e0b" strokeWidth="3" fill="none" />
              <path d="M76 64 Q68 58 60 62" stroke="#f59e0b" strokeWidth="3" fill="none" />
            </g>
          )}

          {/* Neck */}
          <rect x="44" y="52" width="12" height="11" fill={skin} stroke="#0f172a" strokeWidth="1" />
          {/* Neck shadow */}
          <polygon points="44,52 56,52 50,58" fill="#e2a77a" opacity="0.6" />
        </g>

        {/* 3. Manga Face / Head Base */}
        <g id="head">
          {/* Ear left & right */}
          <ellipse cx="28" cy="42" rx="3.5" ry="5.5" fill={skin} stroke="#0f172a" strokeWidth="1" />
          <ellipse cx="72" cy="42" rx="3.5" ry="5.5" fill={skin} stroke="#0f172a" strokeWidth="1" />

          {/* Face Contour (Manga Chin) */}
          <path
            d="M30 34 C30 22 70 22 70 34 C70 47 57 56 50 58 C43 56 30 47 30 34 Z"
            fill={skin}
            stroke="#0f172a"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />

          {/* Cute anime cheek blush */}
          <circle cx="36" cy="45" r="3" fill="#f43f5e" opacity="0.25" />
          <circle cx="64" cy="45" r="3" fill="#f43f5e" opacity="0.25" />

          {/* Nose */}
          <path d="M49 44 L51 45" stroke="#ca8a04" strokeWidth="1.5" strokeLinecap="round" />

          {/* Mouth: subtle confident smile */}
          <path d="M47 50 Q50 52 53 50" fill="none" stroke="#713f12" strokeWidth="1.5" strokeLinecap="round" />

          {/* Manga Eyes */}
          <g id="eyes">
            {/* Left Eye */}
            <path d="M35 37 Q40 34 44 37" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="40" cy="41" rx="4" ry="4.5" fill={eyeColor} />
            <ellipse cx="40" cy="41" rx="2" ry="2.5" fill="#090d16" />
            {/* Eye sparkle highlight */}
            <circle cx="38.5" cy="39.5" r="1.3" fill={hairHighlight} />
            <circle cx="41.5" cy="42" r="0.7" fill={hairHighlight} />

            {/* Right Eye */}
            <path d="M56 37 Q60 34 65 37" fill="none" stroke="#0f172a" strokeWidth="2" strokeLinecap="round" />
            <ellipse cx="60" cy="41" rx="4" ry="4.5" fill={eyeColor} />
            <ellipse cx="60" cy="41" rx="2" ry="2.5" fill="#090d16" />
            {/* Eye sparkle highlight */}
            <circle cx="58.5" cy="39.5" r="1.3" fill={hairHighlight} />
            <circle cx="61.5" cy="42" r="0.7" fill={hairHighlight} />

            {/* Eyebrows */}
            <path d="M34 32 Q40 30 45 33" fill="none" stroke={hairBase} strokeWidth="2" strokeLinecap="round" />
            <path d="M55 33 Q60 30 66 32" fill="none" stroke={hairBase} strokeWidth="2" strokeLinecap="round" />
          </g>

          {/* Accessories: Face specifics */}
          {avatar.accessory === 'shonen_bandage' && (
            <rect x="58" y="44" width="7" height="3.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="0.8" rx="1" transform="rotate(-15 61 45)" />
          )}

          {avatar.accessory === 'combat_scars' && (
            <g stroke="#991b1b" strokeWidth="1.2" strokeLinecap="round">
              <line x1="38" y1="34" x2="36" y2="46" />
              <line x1="35" y1="40" x2="39" y2="38" />
            </g>
          )}

          {avatar.accessory === 'ninja_mask' && (
            <path
              d="M31 43 C31 43 50 46 69 43 L68 56 C58 59 42 59 32 56 Z"
              fill="#1e293b"
              stroke="#0f172a"
              strokeWidth="1.2"
            />
          )}

          {avatar.accessory === 'cyber_visor' && (
            <g>
              <rect x="30" y="35" width="40" height="11" rx="3" fill="url(#cyber-visor-grad)" stroke="#0ea5e9" strokeWidth="1.5" />
              {/* AR HUD grid lines */}
              <line x1="42" y1="36" x2="42" y2="45" stroke="#ffffff" strokeWidth="0.8" opacity="0.7" />
              <circle cx="58" cy="40" r="2.5" fill="none" stroke="#ffffff" strokeWidth="0.8" opacity="0.8" />
            </g>
          )}

          {avatar.accessory === 'audio_headset' && (
            <g>
              {/* Headband */}
              <path d="M26 38 C26 18 74 18 74 38" fill="none" stroke="#3b82f6" strokeWidth="3" strokeLinecap="round" />
              {/* Ear cushions */}
              <rect x="23" y="34" width="6" height="12" rx="3" fill="#1e293b" stroke="#3b82f6" strokeWidth="1" />
              <rect x="71" y="34" width="6" height="12" rx="3" fill="#1e293b" stroke="#3b82f6" strokeWidth="1" />
            </g>
          )}
        </g>

        {/* 4. Manga Hair Layer */}
        <g id="hair">
          {avatar.hairStyle === 'spiky' && (
            <path
              d="M26 34 Q22 20 28 14 Q35 18 36 10 Q45 15 50 6 Q55 15 64 10 Q65 18 72 14 Q78 20 74 34 Q66 22 58 28 Q50 18 42 28 Q34 22 26 34 Z"
              fill="url(#hair-grad)"
              stroke="#0f172a"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          )}

          {avatar.hairStyle === 'shinobi' && (
            <g>
              {/* Headband / Forehead protector */}
              <rect x="28" y="24" width="44" height="7" rx="2" fill="#1e293b" stroke="#0f172a" strokeWidth="1" />
              <rect x="42" y="25" width="16" height="5" rx="1" fill="#cbd5e1" stroke="#475569" strokeWidth="0.8" />
              {/* Shinobi short cut spikes */}
              <path
                d="M26 26 Q24 16 34 10 Q42 16 50 8 Q58 16 66 10 Q76 16 74 26"
                fill="url(#hair-grad)"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
            </g>
          )}

          {avatar.hairStyle === 'samurai_ponytail' && (
            <g>
              {/* Topknot ponytail */}
              <path d="M50 16 C48 6 60 2 64 6 C68 10 56 18 50 16 Z" fill="url(#hair-grad)" stroke="#0f172a" strokeWidth="1.5" />
              {/* Ribbon */}
              <rect x="47" y="14" width="6" height="3" fill="#ef4444" rx="1" />
              {/* Base hair */}
              <path
                d="M26 34 C26 18 74 18 74 34 C70 24 58 26 50 24 C42 26 30 24 26 34 Z"
                fill="url(#hair-grad)"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
            </g>
          )}

          {avatar.hairStyle === 'cyber_bob' && (
            <path
              d="M24 38 L24 24 C24 14 76 14 76 24 L76 38 C72 32 64 26 50 26 C36 26 28 32 24 38 Z"
              fill="url(#hair-grad)"
              stroke="#0f172a"
              strokeWidth="1.5"
            />
          )}

          {avatar.hairStyle === 'twin_tails' && (
            <g>
              {/* Left pigtail */}
              <path d="M26 30 C12 24 14 55 20 62 C22 55 20 40 28 34 Z" fill="url(#hair-grad)" stroke="#0f172a" strokeWidth="1.5" />
              {/* Right pigtail */}
              <path d="M74 30 C88 24 86 55 80 62 C78 55 80 40 72 34 Z" fill="url(#hair-grad)" stroke="#0f172a" strokeWidth="1.5" />
              {/* Hair ties */}
              <circle cx="26" cy="30" r="3" fill="#ec4899" />
              <circle cx="74" cy="30" r="3" fill="#ec4899" />
              {/* Fringe */}
              <path
                d="M26 34 C30 20 70 20 74 34 C66 26 58 30 50 24 C42 30 34 26 26 34 Z"
                fill="url(#hair-grad)"
                stroke="#0f172a"
                strokeWidth="1.5"
              />
            </g>
          )}

          {avatar.hairStyle === 'flowing' && (
            <path
              d="M22 46 C20 20 80 20 78 46 C72 34 64 24 50 24 C36 24 28 34 22 46 Z"
              fill="url(#hair-grad)"
              stroke="#0f172a"
              strokeWidth="1.5"
            />
          )}

          {/* Manga hair highlight arc */}
          <path d="M38 18 Q50 14 62 18" stroke={hairHighlight} strokeWidth="1.5" strokeLinecap="round" opacity="0.6" fill="none" />
        </g>
      </svg>
    </div>
  );
};
