import React from 'react';
import { UserProfile, PlayerPresence } from '../../types/player';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { getRankProgress, formatTacoCoins, RANK_THRESHOLDS } from '../../game/isometric';
import { playClickSound } from '../../utils/audio';

interface ProfileModalProps {
  player: UserProfile | PlayerPresence | null;
  isSelf?: boolean;
  onClose: () => void;
  onSendPrivateMessage?: (recipientId: string, recipientName: string) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  player,
  isSelf = false,
  onClose,
  onSendPrivateMessage,
}) => {
  if (!player) return null;

  const xp = 'xp' in player ? player.xp : 120;
  const tacoCoins = 'tacoCoins' in player ? player.tacoCoins : 500;
  const tag = 'tag' in player ? player.tag : `#TC-${player.userId.slice(0, 4).toUpperCase()}`;
  const title = 'title' in player ? player.title : 'Citoyen de Taco Prime';
  const clan = 'clan' in player ? player.clan : 'Indépendant';
  const bio = 'bio' in player ? player.bio : 'Résident actif explorant les 8 districts de Neo-Taco Prime.';
  const districtName = 'districtId' in player ? player.districtId : player.currentDistrictId;

  const rankProgress = getRankProgress(xp, player.rank);
  const rankMeta = RANK_THRESHOLDS[player.rank];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-md bg-slate-900 border-2 border-purple-500/50 rounded-2xl shadow-2xl shadow-purple-950/50 overflow-hidden text-slate-100 flex flex-col">
        {/* Banner with manga aura gradient */}
        <div className="relative h-28 bg-gradient-to-r from-indigo-900 via-purple-900 to-pink-900 p-4 flex items-start justify-between">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-black/40 backdrop-blur-md border border-white/10 text-xs font-mono text-cyan-300">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            {player.status || 'En ligne'}
          </div>

          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            aria-label="Fermer le profil"
            className="p-1.5 rounded-lg bg-black/30 hover:bg-black/50 text-white/80 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Avatar badge overlapping banner */}
        <div className="relative px-6 -mt-14 flex items-end justify-between">
          <div className="relative p-1 rounded-2xl bg-slate-900 border-2 border-purple-400 shadow-xl">
            <MangaAvatarCanvas avatar={player.avatar} size={88} showAura={true} />
            <div className="absolute -bottom-2 -right-2 px-2 py-0.5 rounded-md bg-purple-600 text-white font-black text-xs border border-purple-300 shadow">
              Rang {player.rank}
            </div>
          </div>

          <div className="text-right">
            <div className="text-xs font-mono text-amber-400 font-bold flex items-center justify-end gap-1">
              <span>🪙</span> {formatTacoCoins(tacoCoins)}
            </div>
            <div className="text-[11px] text-slate-400 font-mono mt-0.5">
              ID: {tag}
            </div>
          </div>
        </div>

        {/* Main profile content */}
        <div className="p-6 pt-3 space-y-4">
          <div>
            <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
              {player.name}
              {isSelf && (
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-950 text-cyan-400 border border-cyan-800 font-normal">
                  Vous
                </span>
              )}
            </h3>
            <p className="text-xs text-purple-300 font-medium">{title} • Clan {clan}</p>
          </div>

          {/* Bio */}
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 text-xs text-slate-300 leading-relaxed">
            {bio}
          </div>

          {/* Civic Rank Progress */}
          <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/60">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-semibold text-slate-300 flex items-center gap-1.5">
                <span>🎖️ Progression Civique</span>
                <span className="text-amber-400 font-mono font-bold">Rang {player.rank}</span>
              </span>
              <span className="font-mono text-slate-400">
                {xp} / {rankMeta.xpRequired} XP
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-purple-500 to-cyan-400 transition-all duration-500 rounded-full"
                style={{ width: `${rankProgress}%` }}
              />
            </div>
            <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1.5">
              <span>Palier actuel : {rankMeta.title}</span>
              <span>{rankMeta.nextRank ? `Vers Rang ${rankMeta.nextRank} (${rankProgress}%)` : 'Rang Ultime Atteint'}</span>
            </div>
          </div>

          {/* Social info summary */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase font-mono">Territoire</span>
              <span className="font-semibold text-slate-200">Neo-Taco Prime</span>
            </div>
            <div className="p-2.5 rounded-lg bg-slate-950/40 border border-slate-800">
              <span className="text-slate-500 block text-[10px] uppercase font-mono">Quartier</span>
              <span className="font-semibold text-cyan-400 truncate block">
                {districtName || 'Centre'}
              </span>
            </div>
          </div>

          {/* Action buttons */}
          <div className="pt-2 flex items-center gap-2">
            {!isSelf && onSendPrivateMessage && (
              <button
                onClick={() => {
                  playClickSound();
                  onSendPrivateMessage(player.userId, player.name);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-2 shadow-lg shadow-purple-950/50"
              >
                <span>💬</span> Message Privé
              </button>
            )}

            <button
              onClick={() => {
                playClickSound();
                onClose();
              }}
              className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
            >
              Fermer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
