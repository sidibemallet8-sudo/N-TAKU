import React from 'react';
import { Building } from '../../types/world';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { DEFAULT_AVATAR } from '../../types/avatar';
import { playClickSound, playFanfareSound } from '../../utils/audio';

interface BuildingDetailModalProps {
  building: Building | null;
  onClose: () => void;
  onActionExecute: (actionId: string, actionLabel: string) => void;
}

export const BuildingDetailModal: React.FC<BuildingDetailModalProps> = ({
  building,
  onClose,
  onActionExecute,
}) => {
  if (!building) return null;

  const npcAvatar = {
    ...DEFAULT_AVATAR,
    ...building.npc.avatar,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
      <div className="relative w-full max-w-lg bg-slate-900 border-2 border-cyan-500/50 rounded-2xl shadow-2xl shadow-cyan-950/50 overflow-hidden text-slate-100 flex flex-col max-h-[90vh]">
        {/* Header with manga architectural banner */}
        <div
          className="relative p-5 pb-4 border-b border-slate-800"
          style={{
            background: `linear-gradient(135deg, ${building.accentColor}25 0%, #0f172a 100%)`,
          }}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <span className="text-3xl p-2 bg-slate-900/80 rounded-xl border border-slate-700/60 shadow-inner">
                {building.icon}
              </span>
              <div>
                <span className="text-xs font-mono tracking-widest text-cyan-400 font-semibold uppercase">
                  {building.japaneseTitle}
                </span>
                <h3 className="text-xl font-bold text-white tracking-wide">
                  {building.name}
                </h3>
                <span className="inline-block mt-0.5 text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                  {building.type} • {building.floors} Niveaux
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                playClickSound();
                onClose();
              }}
              aria-label="Fermer la fiche du bâtiment"
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Scrollable content */}
        <div className="p-5 space-y-5 overflow-y-auto">
          {/* Description & Lore */}
          <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 text-sm leading-relaxed text-slate-300">
            <p className="font-medium text-slate-200 mb-1">{building.description}</p>
            <p className="text-xs text-slate-400 italic border-l-2 border-cyan-500/60 pl-2 mt-2">
              « {building.lore} »
            </p>
          </div>

          {/* NPC Dialogue Box */}
          <div className="flex items-start gap-4 p-4 rounded-xl bg-gradient-to-r from-slate-800/60 to-slate-900/80 border border-slate-700/60">
            <div className="shrink-0 flex flex-col items-center">
              <MangaAvatarCanvas avatar={npcAvatar} size={64} showAura={false} />
              <span className="text-[10px] font-semibold text-cyan-300 mt-1 max-w-[70px] text-center leading-tight truncate">
                {building.npc.name}
              </span>
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold text-white">{building.npc.name}</span>
                <span className="text-[10px] text-amber-400 font-mono">[{building.npc.title}]</span>
              </div>
              <div className="relative text-xs text-slate-200 bg-slate-950/70 p-3 rounded-lg border border-slate-800 before:content-[''] before:absolute before:-left-2 before:top-3 before:border-y-4 before:border-y-transparent before:border-r-8 before:border-r-slate-950/70">
                {building.npc.dialogue}
              </div>
            </div>
          </div>

          {/* Available citizen actions */}
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
              <span>⚡ Actions Citoyennes Disponibles</span>
            </h4>
            <div className="space-y-2">
              {building.actions.map(action => (
                <button
                  key={action.id}
                  onClick={() => {
                    playFanfareSound();
                    onActionExecute(action.id, action.label);
                  }}
                  className="w-full text-left p-3 rounded-xl bg-slate-800/50 hover:bg-cyan-950/40 border border-slate-700 hover:border-cyan-500/60 transition-all flex items-center justify-between group"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-xl p-1.5 bg-slate-900 rounded-lg group-hover:scale-110 transition-transform">
                      {action.icon}
                    </span>
                    <div>
                      <div className="text-sm font-semibold text-white group-hover:text-cyan-300">
                        {action.label}
                      </div>
                      <div className="text-xs text-slate-400">
                        {action.description}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-cyan-500/10 text-cyan-400 font-mono group-hover:bg-cyan-500 group-hover:text-slate-950 transition-colors">
                    Activer
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950 flex items-center justify-between">
          <span className="text-xs text-slate-400 font-mono">
            Région NTP-01 • Coordonnées [{building.gridPosition.x}, {building.gridPosition.y}]
          </span>
          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition-colors"
          >
            Fermer l'interaction
          </button>
        </div>
      </div>
    </div>
  );
};
