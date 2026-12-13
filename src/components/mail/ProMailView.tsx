import React, { useState } from 'react';
import { UserProfile } from '../../types/player';
import { playClickSound } from '../../utils/audio';

interface ProMailViewProps {
  userProfile: UserProfile;
}

interface MailItem {
  id: string;
  sender: string;
  senderTitle: string;
  subject: string;
  date: string;
  unread: boolean;
  content: string;
  badge: string;
  sealColor: string;
}

export const ProMailView: React.FC<ProMailViewProps> = ({ userProfile }) => {
  const [mails, setMails] = useState<MailItem[]>([
    {
      id: 'mail-01',
      sender: 'Mairie Centrale de Taco Prime',
      senderTitle: 'Magistrat Renji Takahashi',
      subject: 'Décret d’Éveil Civique et Octroi des 500 Taco Coins',
      date: 'Aujourd’hui à 10:14',
      unread: false,
      badge: 'Officiel',
      sealColor: '#3b82f6',
      content: `Bienvenue à Neo-Taco Prime, Citoyen ${userProfile.name} (${userProfile.tag}).\n\nVotre enregistrement au sein du District Administratif est officiellement validé avec le Rang E initial. Votre dotation de bienvenue s'élève à 500 Taco Coins crédités sur votre registre personnel.\n\nVous êtes invité à visiter l'Académie du Quartier des Missions et à tester l'Arène du Quartier de Combat dès que vous aurez harmonisé votre tenue.\n\n— La Mairie Métropolitaine`,
    },
    {
      id: 'mail-02',
      sender: 'Guilde Centrale des Quêtes',
      senderTitle: 'Capitaine Ryoma',
      subject: 'Avis de Mission Fondatrice : Inspection des 8 Districts',
      date: 'Hier à 18:30',
      unread: true,
      badge: 'Quêtes',
      sealColor: '#10b981',
      content: `Salut à toi, aventurier.\n\nLe Bureau des Quêtes recherche des explorateurs motivés pour cartographier les interactions des 8 quartiers majeurs. Déplace-toi sur la World Map, salue les sentinelles et découvre les marchands du Grand Bazar.\n\nDes primes d'expérience sont à pourvoir au fur et à mesure de tes explorations.`,
    },
    {
      id: 'mail-03',
      sender: 'Police-IA Métropolitaine',
      senderTitle: 'Inspecteur Cyber-09',
      subject: 'Protocole de Bienveillance et Fair-Play Civique',
      date: '12 Décembre',
      unread: false,
      badge: 'Sécurité',
      sealColor: '#0284c7',
      content: `Note d'information communautaire n°0042.\n\nLa Police-IA rappelle à tous les résidents que le chat public de quartier et les conversations privées font l'objet d'un filtrage automatique contre les injures et les comportements toxiques. Faisons de World Taco un univers de respect mutuel et d'émulation saine.`,
    },
  ]);

  const [selectedMail, setSelectedMail] = useState<MailItem>(mails[0]);

  const handleSelectMail = (mail: MailItem) => {
    playClickSound();
    setSelectedMail(mail);
    setMails(prev =>
      prev.map(m => (m.id === mail.id ? { ...m, unread: false } : m))
    );
  };

  return (
    <div className="w-full max-w-5xl mx-auto h-full flex flex-col p-4 md:p-6 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-3xl p-2.5 bg-blue-950/60 rounded-2xl border border-blue-500/40">
            📬
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-wide flex items-center gap-2">
              Boîte Mail Pro
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-900/60 text-blue-300 font-mono">
                Région NTP-01
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Correspondances officielles de la Mairie, notifications d'État et directives de guildes.
            </p>
          </div>
        </div>

        <div className="text-right text-xs font-mono text-slate-400">
          Destinataire : <span className="text-blue-300 font-bold">{userProfile.name}</span>
        </div>
      </div>

      {/* Main Mail Layout: Left List / Right Reading Pane */}
      <div className="flex-1 mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0 overflow-hidden">
        {/* Left: Message list */}
        <div className="md:col-span-1 bg-slate-900/80 rounded-2xl border border-slate-800 overflow-y-auto divide-y divide-slate-800/80">
          {mails.map((m) => {
            const isSelected = selectedMail.id === m.id;
            return (
              <button
                key={m.id}
                onClick={() => handleSelectMail(m)}
                className={`w-full p-4 text-left transition-colors flex flex-col gap-1.5 ${
                  isSelected
                    ? 'bg-blue-950/40 border-l-4 border-l-blue-400'
                    : 'hover:bg-slate-800/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className="text-[10px] font-mono font-bold px-2 py-0.5 rounded uppercase"
                    style={{
                      backgroundColor: `${m.sealColor}25`,
                      color: m.sealColor,
                    }}
                  >
                    {m.badge}
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">{m.date}</span>
                </div>

                <div className="text-xs font-bold text-white flex items-center gap-1.5 truncate">
                  {m.unread && <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping" />}
                  {m.sender}
                </div>

                <div className="text-xs text-slate-300 truncate font-medium">
                  {m.subject}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Message Reader */}
        <div className="md:col-span-2 bg-slate-900/90 rounded-2xl border border-slate-800 p-6 flex flex-col justify-between overflow-y-auto">
          <div>
            <div className="flex items-start justify-between pb-4 border-b border-slate-800 mb-4">
              <div>
                <span
                  className="text-xs font-mono uppercase tracking-wider font-bold"
                  style={{ color: selectedMail.sealColor }}
                >
                  Expéditeur certifié • {selectedMail.senderTitle}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">
                  {selectedMail.subject}
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  Reçu {selectedMail.date}
                </p>
              </div>

              <div className="w-10 h-10 rounded-full border-2 border-slate-700 flex items-center justify-center text-lg bg-slate-950">
                📜
              </div>
            </div>

            <div className="bg-slate-950/60 p-5 rounded-2xl border border-slate-800 text-sm leading-relaxed text-slate-200 whitespace-pre-wrap font-sans">
              {selectedMail.content}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs text-slate-400">
            <span>Sceau cryptographique d'État NTP-01 vérifié</span>
            <span className="font-mono text-cyan-400 font-semibold">Statut : Archivé</span>
          </div>
        </div>
      </div>
    </div>
  );
};
