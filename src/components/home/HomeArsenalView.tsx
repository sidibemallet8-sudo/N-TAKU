import React, { useState } from 'react';
import { UserProfile } from '../../types/player';
import { AvatarConfig, AURAS } from '../../types/avatar';
import { AvatarCustomizer } from '../avatar/AvatarCustomizer';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { playClickSound, playFanfareSound } from '../../utils/audio';

interface HomeArsenalViewProps {
  userProfile: UserProfile;
  onUpdateAvatar: (avatar: AvatarConfig) => Promise<void>;
}

type HomeSubTab = 'dressing' | 'arsenal' | 'auras' | 'residence';

export const HomeArsenalView: React.FC<HomeArsenalViewProps> = ({
  userProfile,
  onUpdateAvatar,
}) => {
  const [activeTab, setActiveTab] = useState<HomeSubTab>('dressing');

  const [arsenalItems] = useState([
    {
      id: 'item-katana',
      slot: 'Arme de Parade',
      name: 'Katana d’Éther de Novice',
      quality: 'Commune',
      icon: '🗡️',
      stats: '+12 Dextérité • Forge Néo-Tokyo',
      equipped: true,
    },
    {
      id: 'item-haori',
      slot: 'Armure Civique',
      name: 'Haori Renforcé en Fibres Solaires',
      quality: 'Raffinée',
      icon: '🥋',
      stats: '+18 Résistance aux Chocs Urbains',
      equipped: true,
    },
    {
      id: 'item-boots',
      slot: 'Bottes de Déplacement',
      name: 'Baskets Magnétiques Anti-Gravité',
      quality: 'Commune',
      icon: '👟',
      stats: '+10 Vitesse de Pas Isométrique',
      equipped: true,
    },
    {
      id: 'item-amulet',
      slot: 'Artefact d’Harmonie',
      name: 'Orbe de Résonance d’Aura',
      quality: 'Rare',
      icon: '🔮',
      stats: 'Amplifie la lueur d’aura manga',
      equipped: true,
    },
  ]);

  return (
    <div className="w-full max-w-5xl mx-auto h-full flex flex-col p-4 md:p-6 text-slate-100 overflow-y-auto">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
        <div className="flex items-center gap-3">
          <span className="text-3xl p-2.5 bg-purple-950/60 rounded-2xl border border-purple-500/40">
            🏯
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-wide">
              Maison, Dressing & Arsenal
            </h2>
            <p className="text-xs text-slate-400">
              Pavillon personnel dans le Quartier Résidentiel • Gestion d'apparence, équipement et auras.
            </p>
          </div>
        </div>

        {/* Sub-Tab Navigation */}
        <div className="flex bg-slate-900 p-1 rounded-xl border border-slate-800">
          {[
            { id: 'dressing', label: 'Dressing', icon: '🪞' },
            { id: 'arsenal', label: 'Arsenal', icon: '⚔️' },
            { id: 'auras', label: 'Auras', icon: '🔥' },
            { id: 'residence', label: 'Pavillon', icon: '🏠' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                playClickSound();
                setActiveTab(tab.id as HomeSubTab);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Tab View */}
      <div className="mt-4 flex-1">
        {activeTab === 'dressing' && (
          <AvatarCustomizer
            initialAvatar={userProfile.avatar}
            onSave={onUpdateAvatar}
          />
        )}

        {activeTab === 'arsenal' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center gap-6">
              <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 shrink-0">
                <MangaAvatarCanvas avatar={userProfile.avatar} size={110} showAura={true} />
              </div>

              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-purple-400 font-bold">
                  Configuration de Combat
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  Arsenal Actif de {userProfile.name}
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  Les armes et armures civiques confèrent prestige et statistiques d'affinité pour les tournois de l'Arène de Taco Prime.
                </p>
                <div className="mt-3 flex gap-2">
                  <span className="text-xs px-2.5 py-1 rounded-md bg-purple-950 text-purple-300 border border-purple-800 font-mono">
                    Puissance Civique : 142 pts
                  </span>
                  <span className="text-xs px-2.5 py-1 rounded-md bg-cyan-950 text-cyan-300 border border-cyan-800 font-mono">
                    Harmonie : 98%
                  </span>
                </div>
              </div>
            </div>

            {/* Equipment Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {arsenalItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <span className="text-3xl p-2 bg-slate-950 rounded-xl border border-slate-800">
                      {item.icon}
                    </span>
                    <div>
                      <span className="text-[10px] font-mono text-purple-400 uppercase">
                        {item.slot}
                      </span>
                      <h4 className="text-sm font-bold text-white">{item.name}</h4>
                      <p className="text-xs text-slate-400 mt-0.5">{item.stats}</p>
                    </div>
                  </div>

                  <span className="text-xs px-2 py-1 rounded bg-emerald-950/80 text-emerald-400 border border-emerald-800 font-mono">
                    Équipé
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'auras' && (
          <div className="space-y-4">
            <div className="bg-slate-900/80 p-5 rounded-2xl border border-slate-800">
              <h3 className="text-lg font-bold text-white mb-1">
                Autel de Résonance des Auras Manga
              </h3>
              <p className="text-xs text-slate-400 mb-4">
                L’aura reflète l’énergie spirituelle projetée par votre avatar sur la World Map et dans le profil public.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {AURAS.map((aura) => {
                  const isSelected = userProfile.avatar.aura === aura.id;
                  return (
                    <div
                      key={aura.id}
                      className={`p-4 rounded-xl border transition-all flex items-center justify-between ${
                        isSelected
                          ? 'bg-purple-950/50 border-purple-400 ring-1 ring-purple-500'
                          : 'bg-slate-900/40 border-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{aura.icon}</span>
                        <div>
                          <div className="text-xs font-bold text-white">{aura.label}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            Émission chromatique : {aura.color}
                          </div>
                        </div>
                      </div>

                      {isSelected ? (
                        <span className="text-xs font-bold text-purple-400">Actif</span>
                      ) : (
                        <button
                          onClick={async () => {
                            playFanfareSound();
                            await onUpdateAvatar({
                              ...userProfile.avatar,
                              aura: aura.id,
                            });
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-purple-600 text-white text-xs font-semibold transition-colors"
                        >
                          Harmoniser
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'residence' && (
          <div className="bg-slate-900/80 p-6 rounded-2xl border border-slate-800 text-center space-y-4">
            <span className="text-4xl block">🏡</span>
            <h3 className="text-lg font-bold text-white">
              Pavillon Foyer n° {userProfile.tag}
            </h3>
            <p className="text-xs text-slate-300 max-w-lg mx-auto leading-relaxed">
              Votre résidence est située au lotissement Est du Quartier Résidentiel de Neo-Taco Prime.
            </p>

            <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400 max-w-md mx-auto">
              <span className="text-amber-400 font-bold block mb-1">
                🔧 Aménagement Intérieur en Cours de Déploiement
              </span>
              L’agencement du mobilier, la pose de tatamis traditionnels et les trophées de quête interactifs seront intégrés dans la prochaine mise à jour du Ministère des Travaux.
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
