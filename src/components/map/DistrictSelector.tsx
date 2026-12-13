import React from 'react';
import { DISTRICTS } from '../../data/worldData';
import { DistrictId } from '../../types/world';
import { playWarpSound, playClickSound } from '../../utils/audio';

interface DistrictSelectorProps {
  currentDistrictId: DistrictId;
  onSelectDistrict: (districtId: DistrictId) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const DistrictSelector: React.FC<DistrictSelectorProps> = ({
  currentDistrictId,
  onSelectDistrict,
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-2xl bg-slate-900 border-2 border-cyan-500/50 rounded-2xl shadow-2xl shadow-cyan-950/60 overflow-hidden text-slate-100 flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="p-4 border-b border-slate-800 bg-gradient-to-r from-cyan-950/60 to-slate-900 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🚅</span>
            <div>
              <h3 className="text-lg font-bold text-white tracking-wide flex items-center gap-2">
                Transit Rapide Inter-Quartiers
                <span className="text-xs px-2 py-0.5 rounded bg-cyan-900/60 text-cyan-300 font-mono">
                  Neo-Taco Prime
                </span>
              </h3>
              <p className="text-xs text-slate-400">
                Choisis un quartier pour t'y téléporter instantanément via le réseau magnétique de la ville.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              playClickSound();
              onClose();
            }}
            aria-label="Fermer le transit inter-quartiers"
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            ✕
          </button>
        </div>

        {/* 8 Districts Grid */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
          {DISTRICTS.map((dist) => {
            const isCurrent = dist.id === currentDistrictId;
            return (
              <div
                key={dist.id}
                className={`p-3.5 rounded-xl border transition-all text-left flex flex-col justify-between ${
                  isCurrent
                    ? 'bg-cyan-950/40 border-cyan-400 ring-2 ring-cyan-500/30'
                    : 'bg-slate-800/40 border-slate-700 hover:border-slate-500 hover:bg-slate-800/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span
                      className="text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase tracking-wider"
                      style={{
                        backgroundColor: `${dist.color}20`,
                        color: dist.accent,
                        border: `1px solid ${dist.accent}50`,
                      }}
                    >
                      {dist.badge}
                    </span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {dist.japaneseName}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white mb-1 flex items-center gap-1.5">
                    <span style={{ color: dist.accent }}>●</span>
                    {dist.name}
                  </h4>

                  <p className="text-xs text-slate-300 line-clamp-2 leading-relaxed mb-3">
                    {dist.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                  <span className="text-[11px] text-slate-400 font-mono">
                    {dist.buildings.length} édifices majeurs
                  </span>

                  {isCurrent ? (
                    <span className="text-xs font-bold text-cyan-400 flex items-center gap-1">
                      <span>📍</span> Zone actuelle
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        playWarpSound();
                        onSelectDistrict(dist.id);
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs transition-colors flex items-center gap-1 shadow-md shadow-cyan-950"
                    >
                      <span>⚡</span> Téléporter
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="p-3 bg-slate-950 border-t border-slate-800 text-center text-xs text-slate-400">
          Système de transit métropolitain certifié par la Mairie de Neo-Taco Prime • Gratuit pour tous citoyens
        </div>
      </div>
    </div>
  );
};
