import React from 'react';
import { UserProfile } from '../../types/player';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { formatTacoCoins } from '../../game/isometric';

interface LifeHistoryViewProps {
  userProfile: UserProfile;
}

export const LifeHistoryView: React.FC<LifeHistoryViewProps> = ({ userProfile }) => {
  const joinDateFormatted = new Date(userProfile.createdAt).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const timelineEvents = [
    {
      id: 'evt-1',
      date: joinDateFormatted,
      title: 'Éveil du Citoyen & Recensement Officiel',
      district: 'Centre Administratif',
      icon: '🏛️',
      badge: 'Fondation',
      desc: `Enregistrement biométrique au Bureau des Citoyens sous l'identifiant ${userProfile.tag}. Affectation au territoire pionnier de Neo-Taco Prime.`,
    },
    {
      id: 'evt-2',
      date: joinDateFormatted,
      title: 'Octroi de la Dotation Inaugurale',
      district: 'Marché Central',
      icon: '🪙',
      badge: 'Économie',
      desc: `Versement de la somme inaugurale de ${formatTacoCoins(userProfile.tacoCoins)} sur le registre personnel pour financer les premiers équipements.`,
    },
    {
      id: 'evt-3',
      date: joinDateFormatted,
      title: 'Homologation Civique au Rang E',
      district: 'District Politique',
      icon: '🎖️',
      badge: 'Rang',
      desc: `Validation de la charte métropolitaine. Attribution du titre honorifique initial « ${userProfile.title} ».`,
    },
    {
      id: 'evt-4',
      date: 'En cours',
      title: 'Phase d’Exploration des 8 Quartiers',
      district: 'Neo-Taco Prime (Global)',
      icon: '🗺️',
      badge: 'Aventure',
      desc: 'Découverte des édifices majeurs, prise de contact avec les sentinelles et participation aux échanges de quartier.',
    },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto h-full flex flex-col p-4 md:p-6 text-slate-100 overflow-y-auto">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4 border-b border-slate-800">
        <span className="text-3xl p-2.5 bg-amber-950/60 rounded-2xl border border-amber-500/40">
          📜
        </span>
        <div>
          <h2 className="text-xl font-extrabold text-white tracking-wide">
            Historique de Vie & Registre Civique
          </h2>
          <p className="text-xs text-slate-400">
            Chronologie officielle des hauts faits, distinctions et étapes d'intégration de votre citoyen.
          </p>
        </div>
      </div>

      {/* Citizen Registry Card */}
      <div className="mt-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/30 border border-amber-500/30 shadow-xl flex flex-col sm:flex-row items-center gap-5">
        <div className="p-2 bg-slate-950 rounded-2xl border border-amber-500/40 shrink-0">
          <MangaAvatarCanvas avatar={userProfile.avatar} size={84} showAura={true} />
        </div>

        <div className="flex-1 text-center sm:text-left">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1">
            <h3 className="text-lg font-bold text-white">{userProfile.name}</h3>
            <span className="text-xs px-2 py-0.5 rounded bg-amber-950 text-amber-300 border border-amber-800 font-mono">
              Matricule {userProfile.tag}
            </span>
            <span className="text-xs px-2 py-0.5 rounded bg-purple-950 text-purple-300 border border-purple-800 font-mono">
              Rang {userProfile.rank}
            </span>
          </div>

          <p className="text-xs text-slate-300">
            Affiliation : <span className="text-cyan-400 font-semibold">{userProfile.clan}</span> • Statut : <span className="text-emerald-400 font-semibold">{userProfile.status}</span>
          </p>

          <p className="text-[11px] text-slate-400 font-mono mt-1">
            Inscrit depuis le {joinDateFormatted} au sein de la Mégapole Neo-Taco Prime
          </p>
        </div>
      </div>

      {/* Timeline Section */}
      <div className="mt-6">
        <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-400 mb-4 flex items-center gap-2">
          <span>⏳ Chronologie des Événements Civiques</span>
        </h4>

        <div className="relative pl-6 space-y-6 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
          {timelineEvents.map((evt) => (
            <div key={evt.id} className="relative group">
              {/* Timeline marker */}
              <div className="absolute -left-6 top-1.5 w-5 h-5 rounded-full bg-slate-900 border-2 border-amber-400 flex items-center justify-center text-[10px]">
                •
              </div>

              <div className="p-4 rounded-xl bg-slate-900/70 border border-slate-800 hover:border-slate-700 transition-colors">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{evt.icon}</span>
                    <h5 className="text-sm font-bold text-white">{evt.title}</h5>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                    {evt.badge}
                  </span>
                </div>

                <div className="text-[11px] text-amber-400 font-mono mb-2">
                  {evt.date} • Lieu : {evt.district}
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">
                  {evt.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Future modules notice */}
      <div className="mt-6 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
        <span className="text-cyan-400 font-bold block mb-0.5">
          ℹ️ Registre d'Évolution Permanente
        </span>
        Au fur et à mesure de l'expansion de World Taco, vos participations aux guerres de clans, duels d'arène remportés, votes législatifs et quêtes majeures viendront s'inscrire automatiquement dans ce livre d'or.
      </div>
    </div>
  );
};
