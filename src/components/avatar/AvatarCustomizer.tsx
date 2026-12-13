import React, { useState } from 'react';
import {
  AvatarConfig,
  HAIR_STYLES,
  EYE_STYLES,
  OUTFITS,
  ACCESSORIES,
  AURAS,
  COLOR_PALETTES,
} from '../../types/avatar';
import { MangaAvatarCanvas } from './MangaAvatarCanvas';
import { playClickSound, playFanfareSound } from '../../utils/audio';

interface AvatarCustomizerProps {
  initialAvatar: AvatarConfig;
  onSave: (avatar: AvatarConfig) => Promise<void>;
  onClose?: () => void;
}

type TabType = 'gender' | 'hair' | 'eyes' | 'outfit' | 'accessories' | 'aura';

export const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({
  initialAvatar,
  onSave,
  onClose,
}) => {
  const [avatar, setAvatar] = useState<AvatarConfig>(initialAvatar);
  const [activeTab, setActiveTab] = useState<TabType>('hair');
  const [saving, setSaving] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    playFanfareSound();
    try {
      await onSave(avatar);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 2500);
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6 bg-slate-900 border border-purple-500/40 rounded-3xl shadow-2xl text-slate-100 flex flex-col md:flex-row gap-6">
      {/* Left side: Live Avatar Preview Canvas */}
      <div className="w-full md:w-72 shrink-0 flex flex-col items-center justify-between p-6 rounded-2xl bg-gradient-to-b from-slate-950 to-slate-900 border border-slate-800">
        <div className="text-center mb-2">
          <span className="text-[10px] font-mono uppercase tracking-widest text-purple-400 font-bold">
            Aperçu en Direct
          </span>
          <h4 className="text-sm font-bold text-white">Identité Citoyenne</h4>
        </div>

        <div className="relative my-4 p-4 rounded-2xl bg-slate-950/80 border-2 border-purple-500/50 shadow-2xl shadow-purple-950/60 flex items-center justify-center">
          <MangaAvatarCanvas avatar={avatar} size={150} showAura={true} />
        </div>

        <div className="w-full space-y-2 mt-2">
          {savedSuccess && (
            <div className="w-full py-2 text-center text-xs text-emerald-400 bg-emerald-950/40 border border-emerald-800/60 rounded-xl font-medium animate-fadeIn">
              ✨ Avatar harmonisé avec succès !
            </div>
          )}

          <button
            onClick={handleSave}
            disabled={saving}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs uppercase tracking-wider transition-all shadow-lg shadow-purple-950/50 disabled:opacity-50"
          >
            {saving ? 'Sauvegarde...' : 'Enregistrer mon Avatar'}
          </button>

          {onClose && (
            <button
              onClick={() => {
                playClickSound();
                onClose();
              }}
              className="w-full py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white text-xs font-semibold transition-colors"
            >
              Fermer le Dressing
            </button>
          )}
        </div>
      </div>

      {/* Right side: Customization Tabs and Options */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-800 pb-2 gap-1 overflow-x-auto no-scrollbar">
          {[
            { id: 'hair', label: 'Coiffure', icon: '💇' },
            { id: 'eyes', label: 'Regard', icon: '👁️' },
            { id: 'outfit', label: 'Tenue', icon: '👘' },
            { id: 'accessories', label: 'Accessoires', icon: '🥽' },
            { id: 'aura', label: 'Aura Manga', icon: '🔥' },
            { id: 'gender', label: 'Morphologie', icon: '🧬' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                playClickSound();
                setActiveTab(tab.id as TabType);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                activeTab === tab.id
                  ? 'bg-purple-600 text-white shadow-md shadow-purple-950'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Tab Content Panes */}
        <div className="py-4 space-y-4 overflow-y-auto max-h-[420px] pr-1">
          {/* 1. Hair */}
          {activeTab === 'hair' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Style de Coupe
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {HAIR_STYLES.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, hairStyle: style.id }));
                      }}
                      className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-center gap-2 ${
                        avatar.hairStyle === style.id
                          ? 'bg-purple-950/60 border-purple-400 text-white ring-1 ring-purple-500'
                          : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-lg">{style.icon}</span>
                      <span>{style.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Teinte des Cheveux
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTES.hair.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, hairColor: color }));
                      }}
                      className={`w-9 h-9 rounded-xl border-2 transition-transform ${
                        avatar.hairColor === color ? 'scale-110 border-white ring-2 ring-purple-500 shadow-md' : 'border-slate-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 2. Eyes */}
          {activeTab === 'eyes' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Forme des Yeux
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {EYE_STYLES.map((style) => (
                    <button
                      key={style.id}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, eyeStyle: style.id }));
                      }}
                      className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-center gap-2 ${
                        avatar.eyeStyle === style.id
                          ? 'bg-purple-950/60 border-purple-400 text-white ring-1 ring-purple-500'
                          : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-lg">{style.icon}</span>
                      <span>{style.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Couleur des Pupilles
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTES.eyes.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, eyeColor: color }));
                      }}
                      className={`w-9 h-9 rounded-xl border-2 transition-transform ${
                        avatar.eyeColor === color ? 'scale-110 border-white ring-2 ring-purple-500 shadow-md' : 'border-slate-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 3. Outfits */}
          {activeTab === 'outfit' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Tenue Manga & Streetwear
                </label>
                <div className="space-y-2">
                  {OUTFITS.map((outfitItem) => (
                    <button
                      key={outfitItem.id}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, outfit: outfitItem.id }));
                      }}
                      className={`w-full p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                        avatar.outfit === outfitItem.id
                          ? 'bg-purple-950/60 border-purple-400 ring-1 ring-purple-500'
                          : 'bg-slate-800/50 border-slate-700 hover:bg-slate-800'
                      }`}
                    >
                      <span className="text-2xl p-2 bg-slate-900 rounded-lg">{outfitItem.icon}</span>
                      <div className="flex-1">
                        <div className="text-xs font-bold text-white">{outfitItem.label}</div>
                        <div className="text-[11px] text-slate-400">{outfitItem.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Coloris Principal de la Tenue
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTES.outfits.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, outfitColor: color }));
                      }}
                      className={`w-9 h-9 rounded-xl border-2 transition-transform ${
                        avatar.outfitColor === color ? 'scale-110 border-white ring-2 ring-purple-500 shadow-md' : 'border-slate-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* 4. Accessories */}
          {activeTab === 'accessories' && (
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block font-mono">
                Accessoire de Visage
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ACCESSORIES.map((acc) => (
                  <button
                    key={acc.id}
                    onClick={() => {
                      playClickSound();
                      setAvatar(prev => ({ ...prev, accessory: acc.id }));
                    }}
                    className={`p-3 rounded-xl border text-left text-xs font-semibold transition-all flex items-center gap-2 ${
                      avatar.accessory === acc.id
                        ? 'bg-purple-950/60 border-purple-400 text-white ring-1 ring-purple-500'
                        : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="text-xl">{acc.icon}</span>
                    <span>{acc.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 5. Aura */}
          {activeTab === 'aura' && (
            <div className="space-y-4">
              <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block font-mono">
                Aura Énergétique Manga
              </label>
              <div className="space-y-2">
                {AURAS.map((auraItem) => (
                  <button
                    key={auraItem.id}
                    onClick={() => {
                      playClickSound();
                      setAvatar(prev => ({ ...prev, aura: auraItem.id }));
                    }}
                    className={`w-full p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      avatar.aura === auraItem.id
                        ? 'bg-purple-950/60 border-purple-400 ring-1 ring-purple-500'
                        : 'bg-slate-800/50 border-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{auraItem.icon}</span>
                      <span className="text-xs font-bold text-white">{auraItem.label}</span>
                    </div>
                    <div
                      className="w-4 h-4 rounded-full border border-white/40 shadow-inner"
                      style={{ backgroundColor: auraItem.color }}
                    />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* 6. Morphology & Skin */}
          {activeTab === 'gender' && (
            <div className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Morphologie & Archétype
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'shonen', label: 'Shōnen', icon: '⚡' },
                    { id: 'shojo', label: 'Shōjo', icon: '🌸' },
                    { id: 'cyber', label: 'Cyber-Android', icon: '🤖' },
                  ].map((g) => (
                    <button
                      key={g.id}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, gender: g.id as any }));
                      }}
                      className={`p-3 rounded-xl border text-center text-xs font-semibold transition-all ${
                        avatar.gender === g.id
                          ? 'bg-purple-950/60 border-purple-400 text-white ring-1 ring-purple-500'
                          : 'bg-slate-800/50 border-slate-700 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="text-xl mb-1">{g.icon}</div>
                      <div>{g.label}</div>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider block mb-2 font-mono">
                  Carnation de Peau
                </label>
                <div className="flex flex-wrap gap-2">
                  {COLOR_PALETTES.skin.map((color) => (
                    <button
                      key={color}
                      onClick={() => {
                        playClickSound();
                        setAvatar(prev => ({ ...prev, skinTone: color }));
                      }}
                      className={`w-9 h-9 rounded-xl border-2 transition-transform ${
                        avatar.skinTone === color ? 'scale-110 border-white ring-2 ring-purple-500 shadow-md' : 'border-slate-700 hover:scale-105'
                      }`}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
