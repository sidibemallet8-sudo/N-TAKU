import React, { useState } from 'react';
import { UserProfile } from '../../types/player';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { formatTacoCoins } from '../../game/isometric';
import { toggleMute, playClickSound } from '../../utils/audio';

interface TopBarProps {
  userProfile: UserProfile | null;
  onOpenProfile: () => void;
  onLogin: () => void;
  onLogout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  userProfile,
  onOpenProfile,
  onLogin,
  onLogout,
}) => {
  const [muted, setMuted] = useState(false);

  const handleToggleSound = () => {
    const isNowMuted = toggleMute();
    setMuted(isNowMuted);
    if (!isNowMuted) {
      playClickSound();
    }
  };

  return (
    <header className="w-full h-14 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-3 sm:px-5 flex items-center justify-between z-40 select-none">
      {/* Brand Title Lockup */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 flex items-center justify-center font-black text-slate-950 text-base shadow-md shadow-orange-950/50">
          🌮
        </div>
        <div>
          <h1 className="text-sm sm:text-base font-black tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-amber-400 via-orange-300 to-cyan-300 leading-none">
            WORLD TACO
          </h1>
          <span className="text-[9px] font-mono tracking-widest text-cyan-400 font-bold uppercase">
            Univers Manga • Région NTP-01
          </span>
        </div>
      </div>

      {/* Center/Right: User Status & Utilities */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Audio Mute Toggle */}
        <button
          onClick={handleToggleSound}
          aria-label={muted ? 'Activer le son synthétiseur' : 'Couper le son'}
          className="p-1.5 sm:px-2.5 sm:py-1 rounded-xl bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs text-slate-300 flex items-center gap-1 transition-colors"
        >
          <span>{muted ? '🔇' : '🔊'}</span>
          <span className="hidden sm:inline text-[11px] font-mono">{muted ? 'Muet' : 'Audio ON'}</span>
        </button>

        {userProfile ? (
          <>
            {/* Taco Coins Balance */}
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-slate-900 border border-amber-500/30 text-xs font-mono font-bold text-amber-400 shadow-inner">
              <span>🪙</span>
              <span>{formatTacoCoins(userProfile.tacoCoins)}</span>
            </div>

            {/* Profile Capsule button */}
            <button
              onClick={() => {
                playClickSound();
                onOpenProfile();
              }}
              aria-label="Ouvrir mon profil de citoyen"
              className="flex items-center gap-2 p-1 pl-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700/80 transition-all group"
            >
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-white group-hover:text-cyan-300 leading-tight">
                  {userProfile.name}
                </div>
                <div className="text-[10px] text-purple-400 font-mono leading-tight">
                  Rang {userProfile.rank} • {userProfile.tag}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950 p-0.5 border border-purple-500/40">
                <MangaAvatarCanvas avatar={userProfile.avatar} size={28} showAura={false} />
              </div>
            </button>

            {/* Logout button */}
            <button
              onClick={() => {
                playClickSound();
                onLogout();
              }}
              aria-label="Se déconnecter"
              className="p-1.5 rounded-xl bg-slate-900 hover:bg-red-950 text-slate-400 hover:text-red-400 border border-slate-800 transition-colors text-xs"
              title="Déconnexion"
            >
              🚪
            </button>
          </>
        ) : (
          <button
            onClick={() => {
              playClickSound();
              onLogin();
            }}
            className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold text-xs transition-all shadow-md"
          >
            Se Connecter (Google)
          </button>
        )}
      </div>
    </header>
  );
};
