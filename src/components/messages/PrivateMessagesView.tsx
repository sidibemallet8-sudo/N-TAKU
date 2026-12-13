import React, { useState } from 'react';
import { UserProfile } from '../../types/player';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { DEFAULT_AVATAR } from '../../types/avatar';
import { playClickSound, playStepSound } from '../../utils/audio';

interface PrivateMessagesViewProps {
  userProfile: UserProfile;
}

interface ChatContact {
  id: string;
  name: string;
  tag: string;
  rank: string;
  avatar: any;
  lastMessage: string;
  lastTime: string;
  online: boolean;
}

interface DirectMessage {
  id: string;
  senderId: string;
  text: string;
  timestamp: string;
}

export const PrivateMessagesView: React.FC<PrivateMessagesViewProps> = ({ userProfile }) => {
  const [contacts, setContacts] = useState<ChatContact[]>([
    {
      id: 'contact-renji',
      name: 'Renji Takahashi',
      tag: '#TC-0001',
      rank: 'A',
      avatar: {
        ...DEFAULT_AVATAR,
        gender: 'shonen',
        hairStyle: 'samurai_ponytail',
        hairColor: '#0f172a',
        outfit: 'street_haori',
        outfitColor: '#1e3a8a',
      },
      lastMessage: 'N’oublie pas de visiter l’Académie avant la fin du cycle.',
      lastTime: '11:20',
      online: true,
    },
    {
      id: 'contact-akira',
      name: 'Akira L’Inflexible',
      tag: '#TC-0774',
      rank: 'S',
      avatar: {
        ...DEFAULT_AVATAR,
        hairStyle: 'spiky',
        hairColor: '#ef4444',
        outfit: 'champion_coat',
        outfitColor: '#7c2d12',
      },
      lastMessage: 'Ton style de combat promet. On se verra au Colisée !',
      lastTime: 'Hier',
      online: false,
    },
  ]);

  const [activeContact, setActiveContact] = useState<ChatContact>(contacts[0]);
  const [messages, setMessages] = useState<Record<string, DirectMessage[]>>({
    'contact-renji': [
      {
        id: 'm1',
        senderId: 'contact-renji',
        text: 'Salutations citoyen. Ton profil a bien été enregistré à la Mairie.',
        timestamp: '11:15',
      },
      {
        id: 'm2',
        senderId: userProfile.userId,
        text: 'Merci Magistrat ! J’explore actuellement les quartiers.',
        timestamp: '11:18',
      },
      {
        id: 'm3',
        senderId: 'contact-renji',
        text: 'N’oublie pas de visiter l’Académie avant la fin du cycle.',
        timestamp: '11:20',
      },
    ],
    'contact-akira': [
      {
        id: 'm4',
        senderId: 'contact-akira',
        text: 'Ton style de combat promet. On se verra au Colisée !',
        timestamp: 'Hier',
      },
    ],
  });

  const [inputVal, setInputVal] = useState('');

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputVal.trim();
    if (!text) return;

    playStepSound();
    const newMsg: DirectMessage = {
      id: `msg-${Date.now()}`,
      senderId: userProfile.userId,
      text,
      timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages(prev => ({
      ...prev,
      [activeContact.id]: [...(prev[activeContact.id] || []), newMsg],
    }));

    setInputVal('');

    // Optional friendly simulated echo from NPC contact
    if (activeContact.id === 'contact-renji') {
      setTimeout(() => {
        const replyMsg: DirectMessage = {
          id: `msg-${Date.now() + 1}`,
          senderId: activeContact.id,
          text: 'Bien reçu, citoyen. Que la concorde de Taco Prime guide tes pas.',
          timestamp: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        };
        setMessages(prev => ({
          ...prev,
          [activeContact.id]: [...(prev[activeContact.id] || []), replyMsg],
        }));
      }, 1200);
    }
  };

  const currentChatMessages = messages[activeContact.id] || [];

  return (
    <div className="w-full max-w-5xl mx-auto h-full flex flex-col p-4 md:p-6 text-slate-100">
      {/* Header */}
      <div className="flex items-center justify-between pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-3xl p-2.5 bg-indigo-950/60 rounded-2xl border border-indigo-500/40">
            💬
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-wide">
              Messagerie Privée
            </h2>
            <p className="text-xs text-slate-400">
              Canaux directs cryptés et conversations bilatérales avec les citoyens de World Taco.
            </p>
          </div>
        </div>

        <div className="text-xs font-mono px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-indigo-400">
          Chiffrement Point-à-Point Actif
        </div>
      </div>

      {/* Main Chat Layout */}
      <div className="flex-1 mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0 overflow-hidden">
        {/* Left: Contacts List */}
        <div className="md:col-span-1 bg-slate-900/80 rounded-2xl border border-slate-800 overflow-y-auto divide-y divide-slate-800/80">
          <div className="p-3 text-[11px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
            Conversations en Cours
          </div>

          {contacts.map((contact) => {
            const isSelected = activeContact.id === contact.id;
            return (
              <button
                key={contact.id}
                onClick={() => {
                  playClickSound();
                  setActiveContact(contact);
                }}
                className={`w-full p-3.5 text-left transition-colors flex items-center gap-3 ${
                  isSelected
                    ? 'bg-indigo-950/40 border-l-4 border-l-indigo-400'
                    : 'hover:bg-slate-800/50'
                }`}
              >
                <div className="relative shrink-0">
                  <MangaAvatarCanvas avatar={contact.avatar} size={44} showAura={false} />
                  {contact.online && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-900" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white truncate">
                      {contact.name}
                    </span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {contact.lastTime}
                    </span>
                  </div>

                  <div className="text-[10px] text-purple-300 font-mono">
                    Rang {contact.rank} • {contact.tag}
                  </div>

                  <p className="text-xs text-slate-400 truncate mt-0.5">
                    {contact.lastMessage}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Active Chat Conversation */}
        <div className="md:col-span-2 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-col justify-between overflow-hidden">
          {/* Contact Header */}
          <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <MangaAvatarCanvas avatar={activeContact.avatar} size={42} showAura={false} />
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  {activeContact.name}
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-purple-950 text-purple-300 border border-purple-800 font-mono">
                    Rang {activeContact.rank}
                  </span>
                </h3>
                <span className="text-[11px] text-emerald-400 font-mono">
                  {activeContact.online ? 'En ligne dans Neo-Taco Prime' : 'Dernièrement actif'}
                </span>
              </div>
            </div>
          </div>

          {/* Messages list */}
          <div className="flex-1 p-4 space-y-3 overflow-y-auto">
            {currentChatMessages.map((msg) => {
              const isMine = msg.senderId === userProfile.userId;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                      isMine
                        ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-950'
                        : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/60'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-slate-400 font-mono mt-1 px-1">
                    {msg.timestamp}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Message input */}
          <form
            onSubmit={handleSendMessage}
            className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder={`Écrire à ${activeContact.name}...`}
              maxLength={300}
              className="flex-1 bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputVal.trim()}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center gap-1 shadow-md shadow-indigo-950"
            >
              <span>Envoyer</span>
              <span>➤</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
