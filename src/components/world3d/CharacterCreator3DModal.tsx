import React, { useState } from 'react';
import {
  CHARACTER_3D_CATALOG,
  CatalogCategory,
  Character3DConfig,
  EYE_COLORS_3D,
  FABRIC_COLORS_3D,
  HAIR_COLORS_3D,
  SKIN_TONES_3D,
} from '../../world3d/catalog3d';
import { playClickSound, playFanfareSound } from '../../utils/audio';

interface CharacterCreator3DModalProps {
  config: Character3DConfig;
  onChange: (next: Character3DConfig) => void;
  onSave: (finalConfig: Character3DConfig) => void;
  onClose: () => void;
}

const CATEGORY_TABS: Array<{ id: CatalogCategory; label: string }> = [
  { id: 'face', label: 'Visage' },
  { id: 'hair', label: 'Cheveux' },
  { id: 'clothing', label: 'Vêtements' },
  { id: 'shoes', label: 'Chaussures' },
  { id: 'accessory', label: 'Accessoires' },
  { id: 'equipment', label: 'Équipements' },
];

const RARITY_LABELS: Record<string, string> = {
  commun: 'Commun',
  rare: 'Rare',
  epique: 'Épique',
  legendaire: 'Légendaire',
};

export const CharacterCreator3DModal: React.FC<CharacterCreator3DModalProps> = ({
  config,
  onChange,
  onSave,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<CatalogCategory>('hair');
  const [savedNotice, setSavedNotice] = useState(false);

  const patch = (partial: Partial<Character3DConfig>) => {
    playClickSound();
    onChange({ ...config, ...partial });
  };

  const handleSave = () => {
    playFanfareSound();
    onSave(config);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  };

  const categoryItems = CHARACTER_3D_CATALOG.filter(i => i.category === activeTab);

  return (
    <aside
      role="dialog"
      aria-label="Créateur de personnage 3D"
      className="fixed inset-x-2 bottom-17 top-[44%] md:inset-x-auto md:right-4 md:top-16 md:bottom-18 md:w-[410px] z-30 flex flex-col rounded-2xl border border-amber-200/25 bg-stone-950/94 text-stone-100 shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-stone-800">
        <div>
          <h2 className="text-sm font-bold text-amber-100 leading-tight">
            Créateur de Personnage 3D
          </h2>
          <p className="text-xs text-stone-400">
            Catalogue évolutif · {CHARACTER_3D_CATALOG.length} articles modulaires
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            playClickSound();
            onClose();
          }}
          aria-label="Fermer le créateur de personnage 3D"
          className="px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold whitespace-nowrap shrink-0"
        >
          Fermer
        </button>
      </div>

      {/* Category Tabs */}
      <div
        role="tablist"
        aria-label="Catégories de personnalisation 3D"
        className="grid grid-cols-3 gap-1.5 px-3 py-2 border-b border-stone-800"
      >
        {CATEGORY_TABS.map(tab => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                playClickSound();
                setActiveTab(tab.id);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-amber-500 text-stone-950'
                  : 'bg-stone-900 text-stone-300 hover:bg-stone-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Body Controls */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-4">
        {/* VISAGE */}
        {activeTab === 'face' && (
          <>
            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Carnation de peau
              </span>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONES_3D.map(tone => (
                  <button
                    key={tone.hex}
                    type="button"
                    aria-label={`Peau ${tone.label}`}
                    onClick={() => patch({ skinTone: tone.hex })}
                    style={{ backgroundColor: tone.hex }}
                    className={`w-8 h-8 rounded-lg border-2 transition-transform ${
                      config.skinTone === tone.hex
                        ? 'border-amber-300 scale-110'
                        : 'border-stone-700 hover:scale-105'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Forme du visage & Morphologie
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'oval', label: 'Ovale' },
                    { id: 'angular', label: 'Anguleux' },
                    { id: 'round', label: 'Rond' },
                  ] as const
                ).map(shape => (
                  <button
                    key={shape.id}
                    type="button"
                    onClick={() => patch({ faceShape: shape.id })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-medium ${
                      config.faceShape === shape.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-800 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    {shape.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Yeux & Couleur des iris
              </span>
              <div className="grid grid-cols-2 gap-2 mb-2.5">
                {(
                  [
                    { id: 'manga_bright', label: 'Éclat Manga' },
                    { id: 'sharp_hero', label: 'Regard Vif' },
                    { id: 'warm_calm', label: 'Doux & Serein' },
                    { id: 'star_spark', label: 'Reflet Étoile' },
                  ] as const
                ).map(eye => (
                  <button
                    key={eye.id}
                    type="button"
                    onClick={() => patch({ eyeStyle: eye.id })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-medium ${
                      config.eyeStyle === eye.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-800 text-stone-300 hover:bg-stone-800'
                    }`}
                  >
                    {eye.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {EYE_COLORS_3D.map(c => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Couleur des yeux ${c}`}
                    onClick={() => patch({ eyeColor: c })}
                    style={{ backgroundColor: c }}
                    className={`w-7 h-7 rounded-lg border-2 ${
                      config.eyeColor === c ? 'border-amber-300 scale-110' : 'border-stone-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Expression
                </span>
                <div className="space-y-1.5">
                  {(
                    [
                      { id: 'joyeux', label: 'Joyeux' },
                      { id: 'determine', label: 'Déterminé' },
                      { id: 'serein', label: 'Serein' },
                      { id: 'energique', label: 'Énergique' },
                    ] as const
                  ).map(expr => (
                    <button
                      key={expr.id}
                      type="button"
                      onClick={() => patch({ expression: expr.id })}
                      className={`w-full py-1.5 px-2.5 rounded-lg border text-left text-xs ${
                        config.expression === expr.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-stone-900 border-stone-800 text-stone-300'
                      }`}
                    >
                      {expr.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Détails du visage
                </span>
                <div className="space-y-1.5">
                  {(
                    [
                      { id: 'none', label: 'Naturel' },
                      { id: 'cheek_marks', label: 'Peintures Solaires' },
                      { id: 'hero_bandage', label: 'Pansement Héros' },
                      { id: 'beauty_mark', label: 'Grain de Beauté' },
                    ] as const
                  ).map(det => (
                    <button
                      key={det.id}
                      type="button"
                      onClick={() => patch({ faceDetail: det.id })}
                      className={`w-full py-1.5 px-2.5 rounded-lg border text-left text-xs ${
                        config.faceDetail === det.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-stone-900 border-stone-800 text-stone-300'
                      }`}
                    >
                      {det.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* CHEVEUX */}
        {activeTab === 'hair' && (
          <>
            <div className="space-y-2">
              {categoryItems.map(item => {
                const selected = config.hairStyle === item.modelKey;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      patch({ hairStyle: item.modelKey as Character3DConfig['hairStyle'] })
                    }
                    className={`w-full p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-amber-500/18 border-amber-400 text-white'
                        : 'bg-stone-900 border-stone-800 text-stone-200 hover:bg-stone-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{item.name}</span>
                      <span className="text-[11px] text-amber-300/90 tabular-nums">
                        {item.price === 0 ? 'Inclus' : `${item.price} TC`}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-0.5">{item.description}</p>
                    <div className="mt-1 text-[10px] text-stone-500">
                      {item.collection} · {RARITY_LABELS[item.rarity]}
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Couleur des cheveux
              </span>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLORS_3D.map(c => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Couleur cheveux ${c}`}
                    onClick={() => patch({ hairColor: c })}
                    style={{ backgroundColor: c }}
                    className={`w-8 h-8 rounded-lg border-2 ${
                      config.hairColor === c ? 'border-amber-300 scale-110' : 'border-stone-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Accessoire capillaire
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'none', label: 'Aucun' },
                    { id: 'wax_headband', label: 'Bandeau Wax' },
                    { id: 'gold_cuffs', label: 'Perles Dorées' },
                    { id: 'sport_band', label: 'Bandeau Sport' },
                  ] as const
                ).map(acc => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => patch({ hairAccessory: acc.id })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-medium ${
                      config.hairAccessory === acc.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-800 text-stone-300'
                    }`}
                  >
                    {acc.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* VÊTEMENTS */}
        {activeTab === 'clothing' && (
          <>
            <div className="space-y-2">
              {categoryItems.map(item => {
                const selected = config.outfitStyle === item.modelKey;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      patch({ outfitStyle: item.modelKey as Character3DConfig['outfitStyle'] })
                    }
                    className={`w-full p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-amber-500/18 border-amber-400 text-white'
                        : 'bg-stone-900 border-stone-800 text-stone-200 hover:bg-stone-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{item.name}</span>
                      <span className="text-[11px] text-amber-300/90 tabular-nums">
                        {item.price === 0 ? 'Inclus' : `${item.price} TC`}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-0.5">{item.description}</p>
                    <div className="mt-1 text-[10px] text-stone-500">
                      {item.collection} · {RARITY_LABELS[item.rarity]}
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Couleur principale du haut
              </span>
              <div className="flex flex-wrap gap-2">
                {FABRIC_COLORS_3D.map(c => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Couleur tenue ${c}`}
                    onClick={() => patch({ topColor: c })}
                    style={{ backgroundColor: c }}
                    className={`w-8 h-8 rounded-lg border-2 ${
                      config.topColor === c ? 'border-amber-300 scale-110' : 'border-stone-700'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Bas & Pantalon
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'cargo_pants', label: 'Cargo Urbain' },
                    { id: 'urban_joggers', label: 'Jogger Fluide' },
                    { id: 'athletic_shorts', label: 'Short Sport' },
                    { id: 'tailored_trousers', label: 'Pantalon Droit' },
                  ] as const
                ).map(b => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => patch({ bottomStyle: b.id })}
                    className={`py-2 px-2.5 rounded-lg border text-xs font-medium ${
                      config.bottomStyle === b.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-800 text-stone-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* CHAUSSURES */}
        {activeTab === 'shoes' && (
          <>
            <div className="space-y-2">
              {categoryItems.map(item => {
                const selected = config.shoeStyle === item.modelKey;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() =>
                      patch({ shoeStyle: item.modelKey as Character3DConfig['shoeStyle'] })
                    }
                    className={`w-full p-3 rounded-xl border text-left transition-colors ${
                      selected
                        ? 'bg-amber-500/18 border-amber-400 text-white'
                        : 'bg-stone-900 border-stone-800 text-stone-200 hover:bg-stone-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold">{item.name}</span>
                      <span className="text-[11px] text-amber-300/90 tabular-nums">
                        {item.price === 0 ? 'Inclus' : `${item.price} TC`}
                      </span>
                    </div>
                    <p className="text-[11px] text-stone-400 mt-0.5">{item.description}</p>
                    <div className="mt-1 text-[10px] text-stone-500">
                      {item.collection} · {RARITY_LABELS[item.rarity]}
                    </div>
                  </button>
                );
              })}
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-2">
                Couleur des chaussures
              </span>
              <div className="flex flex-wrap gap-2">
                {FABRIC_COLORS_3D.map(c => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Couleur chaussures ${c}`}
                    onClick={() => patch({ shoeColor: c })}
                    style={{ backgroundColor: c }}
                    className={`w-8 h-8 rounded-lg border-2 ${
                      config.shoeColor === c ? 'border-amber-300 scale-110' : 'border-stone-700'
                    }`}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {/* ACCESSOIRES */}
        {activeTab === 'accessory' && (
          <div className="space-y-4">
            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-1.5">Lunettes</span>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'none', label: 'Aucune' },
                    { id: 'sun_shades', label: 'Solaires Dakar' },
                    { id: 'round_vintage', label: 'Rondes Vintage' },
                    { id: 'ar_visor', label: 'Visière AR' },
                  ] as const
                ).map(g => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => patch({ glasses: g.id })}
                    className={`py-2 px-2.5 rounded-lg border text-xs ${
                      config.glasses === g.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-800 text-stone-300'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-stone-300 mb-1.5">
                Sacs (visibles de dos)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'none', label: 'Aucun' },
                    { id: 'urban_backpack', label: 'Sac à dos' },
                    { id: 'crossbody_pouch', label: 'Bandoulière' },
                  ] as const
                ).map(b => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => patch({ bag: b.id })}
                    className={`py-2 px-2 rounded-lg border text-xs ${
                      config.bag === b.id
                        ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                        : 'bg-stone-900 border-stone-800 text-stone-300'
                    }`}
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Colliers & Bijoux
                </span>
                <div className="space-y-1.5">
                  {(
                    [
                      { id: 'none', label: 'Aucun' },
                      { id: 'beaded_sun', label: 'Perles Soleil' },
                      { id: 'gold_chain', label: 'Chaîne Or' },
                    ] as const
                  ).map(n => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => patch({ necklace: n.id })}
                      className={`w-full py-1.5 px-2.5 rounded-lg border text-left text-xs ${
                        config.necklace === n.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-stone-900 border-stone-800 text-stone-300'
                      }`}
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-semibold text-stone-300 mb-1.5">
                  Couvre-chef
                </span>
                <div className="space-y-1.5">
                  {(
                    [
                      { id: 'none', label: 'Aucun' },
                      { id: 'street_cap', label: 'Casquette' },
                      { id: 'artisan_beret', label: 'Béret Artisan' },
                    ] as const
                  ).map(h => (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => patch({ headwear: h.id })}
                      className={`w-full py-1.5 px-2.5 rounded-lg border text-left text-xs ${
                        config.headwear === h.id
                          ? 'bg-amber-500/20 border-amber-400 text-amber-100'
                          : 'bg-stone-900 border-stone-800 text-stone-300'
                      }`}
                    >
                      {h.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ÉQUIPEMENTS */}
        {activeTab === 'equipment' && (
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => patch({ equipment: 'none' })}
              className={`w-full p-2.5 rounded-xl border text-left text-xs font-semibold ${
                config.equipment === 'none'
                  ? 'bg-amber-500/20 border-amber-400 text-white'
                  : 'bg-stone-900 border-stone-800 text-stone-300'
              }`}
            >
              Aucun équipement actif
            </button>
            {categoryItems.map(item => {
              const selected = config.equipment === item.modelKey;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    patch({ equipment: item.modelKey as Character3DConfig['equipment'] })
                  }
                  className={`w-full p-3 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'bg-amber-500/18 border-amber-400 text-white'
                      : 'bg-stone-900 border-stone-800 text-stone-200 hover:bg-stone-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{item.name}</span>
                    <span className="text-[11px] text-amber-300/90 tabular-nums">
                      {item.price === 0 ? 'Inclus' : `${item.price} TC`}
                    </span>
                  </div>
                  <p className="text-[11px] text-stone-400 mt-0.5">{item.description}</p>
                  <div className="mt-1 text-[10px] text-stone-500">
                    {item.collection} · {RARITY_LABELS[item.rarity]} · {item.unlockCondition}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Save Action */}
      <div className="px-4 py-3 border-t border-stone-800 bg-stone-950 flex items-center justify-between gap-3">
        {savedNotice ? (
          <span className="text-xs font-semibold text-emerald-400">
            Personnage 3D enregistré
          </span>
        ) : (
          <span className="text-[11px] text-stone-400">
            Aperçu 3D temps réel actif
          </span>
        )}
        <button
          type="button"
          onClick={handleSave}
          className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold text-xs whitespace-nowrap shrink-0 transition-colors"
        >
          Enregistrer
        </button>
      </div>
    </aside>
  );
};
