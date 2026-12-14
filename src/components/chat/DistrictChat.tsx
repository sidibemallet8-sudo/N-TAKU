import React, { useEffect, useRef, useState } from 'react';
import { UserProfile } from '../../types/player';
import { DistrictId } from '../../types/world';
import { PublicMessage, sendPublicMessage, subscribeToDistrictChat } from '../../services/chatService';
import { auth } from '../../services/firebase';
import { playClickSound, playStepSound } from '../../utils/audio';

interface DistrictChatProps {
  districtId: DistrictId;
  districtName: string;
  userProfile: UserProfile;
}

export const DistrictChat: React.FC<DistrictChatProps> = ({
  districtId,
  districtName,
  userProfile,
}) => {
  const [messages, setMessages] = useState<PublicMessage[]>([]);
  const [inputVal, setInputVal] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Subscribe to live Firestore public messages
  useEffect(() => {
    setChatError(null);
    if (!auth.currentUser) {
      setMessages([
        {
          id: 'welcome-msg',
          regionId: 'region_neo_taco_prime',
          districtId,
          senderId: 'system-ai',
          senderName: 'Police-IA Arbitre',
          senderRank: 'S',
          content: `Bienvenue dans le canal public de ${districtName}. Connectez-vous avec Google pour dialoguer en temps réel avec les autres citoyens.`,
          createdAt: new Date().toISOString(),
        },
      ]);
      return;
    }

    const unsubscribe = subscribeToDistrictChat(districtId, (msgs) => {
      setMessages(msgs);
    });

    return () => unsubscribe();
  }, [districtId, districtName]);

  // Scroll to bottom on new messages
  useEffect(() => {
    if (isExpanded) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isExpanded]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = inputVal.trim();
    if (!content || isSending) return;

    setChatError(null);
    setIsSending(true);
    playStepSound();
    if (!auth.currentUser) {
      setMessages(prev => [
        ...prev,
        {
          id: `demo-${Date.now()}`,
          regionId: 'region_neo_taco_prime',
          districtId,
          senderId: userProfile.userId,
          senderName: userProfile.name,
          senderRank: userProfile.rank,
          content,
          createdAt: new Date().toISOString(),
        },
      ]);
      setInputVal('');
      setIsSending(false);
      return;
    }

    try {
      await sendPublicMessage(districtId, userProfile.regionId, userProfile, content);
      setInputVal('');
    } catch (err) {
      console.error('Failed to post public message:', err);
      setChatError(
        err instanceof Error
          ? err.message
          : 'Impossible de publier le message pour le moment.'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className={`fixed bottom-16 right-3 z-30 transition-all duration-300 flex flex-col ${
        isExpanded
          ? 'w-[calc(100vw-24px)] sm:w-96 h-96 bg-slate-900/95 border-2 border-cyan-500/60 shadow-2xl shadow-cyan-950/80 rounded-2xl'
          : 'w-auto h-auto'
      }`}
    >
      {/* Minimized Bubble Button */}
      {!isExpanded && (
        <button
          onClick={() => {
            playClickSound();
            setIsExpanded(true);
          }}
          aria-label="Ouvrir le chat public de quartier"
          className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-slate-900/90 hover:bg-slate-800 text-white border border-cyan-500/50 shadow-xl backdrop-blur-md transition-all group"
        >
          <span className="text-base group-hover:scale-110 transition-transform">💬</span>
          <div className="text-left">
            <div className="text-xs font-bold text-cyan-300 flex items-center gap-1">
              <span>Chat de Quartier</span>
              {messages.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
              )}
            </div>
            <div className="text-[10px] text-slate-400 truncate max-w-[120px]">
              {messages.length > 0
                ? messages[messages.length - 1].content
                : 'Aucun message'}
            </div>
          </div>
        </button>
      )}

      {/* Expanded Chat Drawer */}
      {isExpanded && (
        <div className="w-full h-full flex flex-col overflow-hidden text-slate-100 backdrop-blur-md">
          {/* Header */}
          <div className="p-3 border-b border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">📢</span>
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  Chat Public • {districtName}
                </h4>
                <span className="text-[10px] text-cyan-400 font-mono">
                  {messages.length} message{messages.length > 1 ? 's' : ''} enregistrés
                </span>
              </div>
            </div>

            <button
              onClick={() => {
                playClickSound();
                setIsExpanded(false);
              }}
              aria-label="Réduire le chat"
              className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors text-xs"
            >
              ✕
            </button>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 p-3 space-y-2.5 overflow-y-auto text-xs">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 p-4">
                <span className="text-3xl mb-2">🏮</span>
                <p className="font-semibold text-slate-400">Le canal de quartier est silencieux.</p>
                <p className="text-[11px] mt-1 text-slate-500">
                  Soyez le premier citoyen à adresser un message aux explorateurs présents !
                </p>
              </div>
            ) : (
              messages.map((msg) => {
                const isMine = msg.senderId === userProfile.userId;
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-1.5 mb-0.5">
                      <span className="text-[10px] font-mono px-1 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-800">
                        [{msg.senderRank}]
                      </span>
                      <span className="text-[11px] font-bold text-slate-300">
                        {msg.senderName}
                      </span>
                      <span className="text-[9px] text-slate-500 font-mono">
                        {new Date(msg.createdAt).toLocaleTimeString('fr-FR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>

                    <div
                      className={`p-2.5 rounded-xl max-w-[85%] leading-relaxed ${
                        isMine
                          ? 'bg-cyan-600 text-slate-950 font-medium rounded-tr-none'
                          : 'bg-slate-800 text-slate-200 border border-slate-700/60 rounded-tl-none'
                      }`}
                    >
                      {msg.content}
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Rate-limit / validation error feedback */}
          {chatError && (
            <div
              role="alert"
              className="px-3 py-1.5 bg-red-950/80 border-t border-red-500/40 text-[11px] text-red-200 flex items-center justify-between gap-2"
            >
              <span>{chatError}</span>
              <button
                type="button"
                onClick={() => setChatError(null)}
                aria-label="Fermer le message d'erreur"
                className="text-red-300 hover:text-white font-bold"
              >
                ✕
              </button>
            </div>
          )}

          {/* Message Input Box */}
          <form
            onSubmit={handleSend}
            className="p-2 border-t border-slate-800 bg-slate-950/80 flex items-center gap-2"
          >
            <input
              type="text"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="Diffuser un message dans le quartier..."
              maxLength={300}
              className="flex-1 bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
            />
            <button
              type="submit"
              disabled={!inputVal.trim() || isSending}
              aria-label="Diffuser le message public"
              className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs transition-colors flex items-center gap-1 shadow"
            >
              <span>{isSending ? '...' : 'Envoyer'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
