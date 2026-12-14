import React from 'react';
import { DISTRICTS, CURRENT_REGION } from '../../data/worldData';
import { playClickSound, playFanfareSound } from '../../utils/audio';

interface AuthLandingProps {
  onLoginWithGoogle: () => void;
  onEnter3DPrototype?: () => void;
  loading: boolean;
  authError?: string | null;
  onClearAuthError?: () => void;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  onLoginWithGoogle,
  onEnter3DPrototype,
  loading,
  authError,
  onClearAuthError,
}) => {
  return (
    <div className="relative min-h-screen w-full bg-slate-950 text-slate-100 flex flex-col justify-between overflow-x-hidden selection:bg-cyan-500 selection:text-slate-950">
      {/* Background Cyber Ambient Lights */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-cyan-600/15 blur-3xl" />
        <div className="absolute top-1/3 -right-40 w-96 h-96 rounded-full bg-purple-600/15 blur-3xl" />
        <div className="absolute -bottom-20 left-1/3 w-96 h-96 rounded-full bg-amber-600/15 blur-3xl" />
        <div
          className="absolute inset-0 opacity-15"
          style={{
            backgroundImage: `radial-gradient(#38bdf8 1px, transparent 1px)`,
            backgroundSize: '32px 32px',
          }}
        />
      </div>

      {/* Header */}
      <header className="relative z-10 w-full px-6 py-5 flex items-center justify-between border-b border-slate-900/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-500 via-orange-500 to-red-500 flex items-center justify-center font-black text-slate-950 text-xl shadow-lg shadow-orange-950/60">
            🌮
          </div>
          <div>
            <h1 className="text-lg font-black tracking-wider text-white leading-tight">
              WORLD TACO
            </h1>
            <span className="text-[10px] font-mono tracking-widest text-cyan-400 font-bold uppercase">
              Version Fondatrice • MMO Manga
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-slate-400 font-mono hidden sm:inline-block">
            Mégapole NTP-01
          </span>
          <button
            onClick={() => {
              onLoginWithGoogle();
              playClickSound();
            }}
            disabled={loading}
            className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-cyan-500/50 text-cyan-300 font-semibold text-xs transition-colors shadow-sm"
          >
            Connexion Citoyenne
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 max-w-5xl mx-auto px-6 py-12 flex flex-col items-center text-center">
        {/* Release Pill Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-950/70 border border-cyan-500/40 text-xs font-mono text-cyan-300 shadow-lg shadow-cyan-950/40 mb-6">
          <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
          <span>Première Région Ouverte : {CURRENT_REGION.name} ({CURRENT_REGION.code})</span>
        </div>

        {/* Main Headline */}
        <h2 className="text-4xl sm:text-6xl font-black tracking-tight text-white max-w-3xl leading-none">
          L’Univers Manga Hybride Persistant & Multijoueur
        </h2>

        <p className="mt-5 text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
          Incarnez votre citoyen, personnalisez votre personnage en 3D, explorez le nouveau quartier urbain africain à la troisième personne ainsi que les 8 quartiers de Neo-Taco Prime.
        </p>

        {/* Big Start Action CTA */}
        <div className="mt-8 flex flex-col sm:flex-row items-center gap-4">
          <button
            onClick={() => {
              onLoginWithGoogle();
              playFanfareSound();
            }}
            disabled={loading}
            className="px-8 py-4 rounded-2xl bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600 hover:from-cyan-400 hover:to-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-extrabold text-sm uppercase tracking-wider transition-all shadow-xl shadow-cyan-950/80 hover:scale-105 active:scale-95 flex items-center gap-2"
          >
            <span>✨</span>
            <span>{loading ? 'Connexion en cours...' : 'Entrer dans Neo-Taco Prime'}</span>
            <span>➔</span>
          </button>

          {onEnter3DPrototype && (
            <button
              type="button"
              data-start="true"
              onClick={() => {
                playClickSound();
                onEnter3DPrototype();
              }}
              className="px-6 py-4 rounded-2xl bg-amber-500 hover:bg-amber-400 text-stone-950 font-extrabold text-sm tracking-wide transition-colors shadow-xl whitespace-nowrap"
            >
              Explorer le Prototype 3D
            </button>
          )}
        </div>

        {authError && (
          <div
            role="alert"
            className="mt-5 max-w-xl w-full px-4 py-3 rounded-xl bg-amber-950/80 border border-amber-500/50 text-amber-200 text-xs text-left flex items-start justify-between gap-3 shadow-lg"
          >
            <div className="space-y-1">
              <p className="font-bold text-amber-100">Connexion Google interrompue</p>
              <p className="leading-relaxed text-amber-200/90">{authError}</p>
            </div>
            {onClearAuthError && (
              <button
                type="button"
                onClick={onClearAuthError}
                aria-label="Fermer l’alerte de connexion"
                className="shrink-0 px-2 py-1 rounded-lg bg-amber-900/70 hover:bg-amber-800/80 text-amber-100 font-bold text-[11px] transition-colors"
              >
                Fermer
              </button>
            )}
          </div>
        )}

        {/* Security & Tech Integrity pill */}
        <div className="mt-4 flex flex-wrap justify-center items-center gap-4 text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1">
            <span className="text-emerald-400">✓</span> Firebase Auth Google Officiel
          </span>
          <span className="flex items-center gap-1">
            <span className="text-emerald-400">✓</span> Cloud Firestore Persistant
          </span>
          <span className="flex items-center gap-1">
            <span className="text-emerald-400">✓</span> Présence Multijoueur en Direct
          </span>
          <span className="flex items-center gap-1">
            <span className="text-emerald-400">✓</span> Web App Responsive & PWA
          </span>
        </div>

        {/* 8 Districts Teaser Grid */}
        <div className="mt-14 w-full">
          <div className="text-left mb-4">
            <span className="text-[10px] font-mono uppercase tracking-widest text-cyan-400 font-bold">
              Territoire de l'Expérience Fondatrice
            </span>
            <h3 className="text-lg font-bold text-white">Les 8 Quartiers Autonomes de Taco Prime</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-left">
            {DISTRICTS.map((dist, idx) => (
              <div
                key={dist.id}
                className="p-3.5 rounded-xl bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 transition-colors flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-mono text-slate-500">#{idx + 1}</span>
                    <span
                      className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded"
                      style={{
                        backgroundColor: `${dist.color}20`,
                        color: dist.accent,
                      }}
                    >
                      {dist.badge}
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white mb-1 flex items-center gap-1">
                    <span style={{ color: dist.accent }}>●</span> {dist.name}
                  </h4>
                  <p className="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                    {dist.description}
                  </p>
                </div>
                <div className="mt-3 pt-2 border-t border-slate-800/60 text-[10px] font-mono text-slate-500">
                  {dist.buildings.length} édifices interactifs
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full px-6 py-6 border-t border-slate-900 text-center text-xs text-slate-400">
        World Taco © 2026 • Plateforme Fondatrice MMORPG Manga • Conforme RGPD et Zero-Trust Security
      </footer>
    </div>
  );
};
