import React, { useEffect, useRef, useState } from 'react';
import { UserProfile } from '../../types/player';
import { PrivateConversation, PrivateMessage } from '../../types/chat';
import { MangaAvatarCanvas } from '../avatar/MangaAvatarCanvas';
import { DEFAULT_AVATAR } from '../../types/avatar';
import { auth } from '../../services/firebase';
import {
  listAvailableCitizens,
  getOrCreateConversation,
  subscribeToUserConversations,
  subscribeToConversationMessages,
  sendPrivateMessage,
} from '../../services/privateMessageService';
import { playClickSound, playStepSound } from '../../utils/audio';

interface PrivateMessagesViewProps {
  userProfile: UserProfile;
  initialTargetUser?: { userId: string; name: string } | null;
  onClearInitialTarget?: () => void;
  onRequestLogin?: () => void;
}

export const PrivateMessagesView: React.FC<PrivateMessagesViewProps> = ({
  userProfile,
  initialTargetUser,
  onClearInitialTarget,
  onRequestLogin,
}) => {
  const isAuthenticated = Boolean(auth.currentUser && auth.currentUser.uid === userProfile.userId);

  const [conversations, setConversations] = useState<PrivateConversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<PrivateMessage[]>([]);
  const [availableCitizens, setAvailableCitizens] = useState<UserProfile[]>([]);
  const [showNewChatPicker, setShowNewChatPicker] = useState(false);

  const [loadingConversations, setLoadingConversations] = useState(isAuthenticated);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingCitizens, setLoadingCitizens] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [inputVal, setInputVal] = useState('');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // 1. Subscribe in real time to user's private conversations
  useEffect(() => {
    if (!isAuthenticated) {
      setConversations([]);
      setLoadingConversations(false);
      return;
    }

    setLoadingConversations(true);
    setErrorMessage(null);

    const unsubscribe = subscribeToUserConversations(
      userProfile.userId,
      (list) => {
        setConversations(list);
        setLoadingConversations(false);
        setActiveConversationId((prev) => {
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list.length > 0 ? list[0].id : null;
        });
      },
      (errText) => {
        setErrorMessage(errText);
        setLoadingConversations(false);
      }
    );

    return () => unsubscribe();
  }, [isAuthenticated, userProfile.userId]);

  // 2. Open/create conversation if user clicked "Message Privé" on another player on the map
  useEffect(() => {
    if (!isAuthenticated || !initialTargetUser) return;
    if (initialTargetUser.userId === userProfile.userId) {
      onClearInitialTarget?.();
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setErrorMessage(null);
        const conv = await getOrCreateConversation(
          userProfile,
          initialTargetUser.userId,
          initialTargetUser.name
        );
        if (!cancelled) {
          setActiveConversationId(conv.id);
        }
      } catch (err) {
        if (!cancelled) {
          setErrorMessage(
            err instanceof Error
              ? err.message
              : 'Impossible d’ouvrir cette conversation privée.'
          );
        }
      } finally {
        if (!cancelled) {
          onClearInitialTarget?.();
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, initialTargetUser, userProfile, onClearInitialTarget]);

  // 3. Subscribe in real time to messages of the active conversation
  useEffect(() => {
    if (!isAuthenticated || !activeConversationId) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    setLoadingMessages(true);
    const unsubscribe = subscribeToConversationMessages(
      activeConversationId,
      (msgs) => {
        setMessages(msgs);
        setLoadingMessages(false);
      },
      (errText) => {
        setErrorMessage(errText);
        setLoadingMessages(false);
      }
    );

    return () => unsubscribe();
  }, [isAuthenticated, activeConversationId]);

  // Auto-scroll on incoming messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || null;

  const getOtherParticipantInfo = (conv: PrivateConversation) => {
    const otherId =
      conv.participantIds.find((uid) => uid !== userProfile.userId) || conv.participantIds[0];
    const otherName = conv.participantNames?.[otherId] || 'Citoyen';
    return { otherId, otherName };
  };

  const handleOpenCitizenPicker = async () => {
    playClickSound();
    const nextOpen = !showNewChatPicker;
    setShowNewChatPicker(nextOpen);
    if (nextOpen && isAuthenticated) {
      setLoadingCitizens(true);
      setErrorMessage(null);
      try {
        const list = await listAvailableCitizens(userProfile.userId);
        setAvailableCitizens(list);
      } catch (err) {
        setErrorMessage(
          err instanceof Error
            ? err.message
            : 'Impossible de charger la liste des citoyens enregistrés.'
        );
      } finally {
        setLoadingCitizens(false);
      }
    }
  };

  const handleStartConversation = async (citizen: UserProfile) => {
    playClickSound();
    setErrorMessage(null);
    try {
      const conv = await getOrCreateConversation(userProfile, citizen.userId, citizen.name);
      setActiveConversationId(conv.id);
      setShowNewChatPicker(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Impossible de créer la conversation privée.'
      );
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !isAuthenticated || isSending) return;
    const text = inputVal.trim();
    if (!text) return;

    setIsSending(true);
    setErrorMessage(null);
    playStepSound();
    try {
      await sendPrivateMessage(activeConversation, userProfile, text);
      setInputVal('');
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Erreur lors de l’envoi du message privé.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="w-full max-w-5xl mx-auto h-full flex flex-col p-4 md:p-6 text-slate-100">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="text-3xl p-2.5 bg-indigo-950/60 rounded-2xl border border-indigo-500/40">
            💬
          </span>
          <div>
            <h2 className="text-xl font-extrabold text-white tracking-wide">
              Messagerie Privée
            </h2>
            <p className="text-xs text-slate-400">
              Conversations bilatérales persistantes dans Firestore entre citoyens authentifiés.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-xs font-mono px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-indigo-300">
            Accès restreint aux 2 participants (Firestore)
          </div>
          {isAuthenticated && (
            <button
              onClick={handleOpenCitizenPicker}
              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold transition-colors shadow"
            >
              {showNewChatPicker ? 'Fermer' : '+ Nouveau message'}
            </button>
          )}
        </div>
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div
          role="alert"
          className="mt-3 px-4 py-2.5 rounded-xl bg-red-950/60 border border-red-500/50 text-red-200 text-xs flex items-center justify-between gap-2"
        >
          <span>{errorMessage}</span>
          <button
            onClick={() => setErrorMessage(null)}
            aria-label="Fermer l'alerte"
            className="text-red-300 hover:text-white font-bold px-1"
          >
            ✕
          </button>
        </div>
      )}

      {/* Unauthenticated preview gate (no fake contacts or simulated replies) */}
      {!isAuthenticated ? (
        <div className="flex-1 mt-4 bg-slate-900/80 rounded-2xl border border-slate-800 p-8 flex flex-col items-center justify-center text-center space-y-4">
          <span className="text-4xl">🔐</span>
          <h3 className="text-base font-bold text-white">
            Connexion Firebase requise pour la messagerie privée
          </h3>
          <p className="text-xs text-slate-400 max-w-md leading-relaxed">
            La messagerie privée est persistée en temps réel dans Cloud Firestore et strictement réservée aux utilisateurs authentifiés. Aucune conversation simulée n’est affichée en mode aperçu.
          </p>
          {onRequestLogin && (
            <button
              onClick={() => {
                playClickSound();
                onRequestLogin();
              }}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition-colors shadow-lg shadow-indigo-950"
            >
              Se connecter avec Google
            </button>
          )}
        </div>
      ) : (
        <div className="flex-1 mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 min-h-0 overflow-hidden">
          {/* Left: Conversations List or Citizen Picker */}
          <div className="md:col-span-1 bg-slate-900/80 rounded-2xl border border-slate-800 overflow-y-auto divide-y divide-slate-800/80">
            {showNewChatPicker ? (
              <div>
                <div className="p-3 text-[11px] font-mono uppercase tracking-wider text-indigo-300 border-b border-slate-800">
                  Citoyens enregistrés (Neo-Taco Prime)
                </div>
                {loadingCitizens ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Chargement du registre des citoyens...
                  </div>
                ) : availableCitizens.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Aucun autre citoyen enregistré dans cette région pour le moment.
                  </div>
                ) : (
                  availableCitizens.map((citizen) => (
                    <button
                      key={citizen.userId}
                      onClick={() => handleStartConversation(citizen)}
                      className="w-full p-3.5 text-left hover:bg-indigo-950/40 transition-colors flex items-center gap-3 border-b border-slate-800/60"
                    >
                      <MangaAvatarCanvas avatar={citizen.avatar} size={40} showAura={false} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">
                          {citizen.name}
                        </div>
                        <div className="text-[10px] text-purple-300 font-mono">
                          Rang {citizen.rank} • {citizen.tag}
                        </div>
                      </div>
                      <span className="text-[11px] text-indigo-400 font-semibold">Écrire</span>
                    </button>
                  ))
                )}
              </div>
            ) : (
              <>
                <div className="p-3 text-[11px] font-mono uppercase tracking-wider text-slate-400 border-b border-slate-800">
                  Conversations ({conversations.length})
                </div>

                {loadingConversations ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Synchronisation Firestore...
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400 space-y-2">
                    <p>Aucune conversation privée enregistrée.</p>
                    <p className="text-[11px] text-slate-500">
                      Cliquez sur « + Nouveau message » pour écrire à un citoyen connecté.
                    </p>
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const isSelected = activeConversationId === conv.id;
                    const { otherName } = getOtherParticipantInfo(conv);
                    return (
                      <button
                        key={conv.id}
                        onClick={() => {
                          playClickSound();
                          setActiveConversationId(conv.id);
                        }}
                        className={`w-full p-3.5 text-left transition-colors flex items-center gap-3 ${
                          isSelected
                            ? 'bg-indigo-950/40 border-l-4 border-l-indigo-400'
                            : 'hover:bg-slate-800/50'
                        }`}
                      >
                        <div className="shrink-0">
                          <MangaAvatarCanvas avatar={DEFAULT_AVATAR} size={42} showAura={false} />
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white truncate">
                              {otherName}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">
                              {formatTime(conv.updatedAt)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 truncate mt-0.5">
                            {conv.lastMessage || 'Nouvelle conversation'}
                          </p>
                        </div>
                      </button>
                    );
                  })
                )}
              </>
            )}
          </div>

          {/* Right: Active Chat Conversation */}
          <div className="md:col-span-2 bg-slate-900/90 rounded-2xl border border-slate-800 flex flex-col justify-between overflow-hidden">
            {!activeConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-400 space-y-2">
                <span className="text-3xl">📨</span>
                <p className="text-sm font-semibold text-slate-200">
                  Sélectionnez ou démarrez une conversation
                </p>
                <p className="text-xs text-slate-500 max-w-sm">
                  Vos échanges sont stockés dans Firestore et accessibles uniquement aux deux participants de la conversation.
                </p>
              </div>
            ) : (
              <>
                {/* Conversation Header */}
                <div className="p-4 border-b border-slate-800 bg-slate-950/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <MangaAvatarCanvas avatar={DEFAULT_AVATAR} size={40} showAura={false} />
                    <div>
                      <h3 className="text-sm font-bold text-white">
                        {getOtherParticipantInfo(activeConversation).otherName}
                      </h3>
                      <span className="text-[11px] text-slate-400 font-mono">
                        Canal bilatéral Firestore • Temps réel
                      </span>
                    </div>
                  </div>
                </div>

                {/* Messages List */}
                <div className="flex-1 p-4 space-y-3 overflow-y-auto">
                  {loadingMessages ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      Chargement des messages...
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-xs text-slate-500 text-center">
                      Aucun message dans ce canal. Envoyez le premier message ci-dessous.
                    </div>
                  ) : (
                    messages.map((msg) => {
                      const isMine = msg.senderId === userProfile.userId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed break-words ${
                              isMine
                                ? 'bg-indigo-600 text-white rounded-br-none shadow-md shadow-indigo-950'
                                : 'bg-slate-800 text-slate-200 rounded-bl-none border border-slate-700/60'
                            }`}
                          >
                            {msg.content}
                          </div>
                          <span className="text-[9px] text-slate-400 font-mono mt-1 px-1">
                            {formatTime(msg.createdAt)}
                          </span>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Message Input */}
                <form
                  onSubmit={handleSendMessage}
                  className="p-3 border-t border-slate-800 bg-slate-950/80 flex items-center gap-2"
                >
                  <input
                    type="text"
                    value={inputVal}
                    onChange={(e) => setInputVal(e.target.value)}
                    placeholder={`Écrire à ${getOtherParticipantInfo(activeConversation).otherName}...`}
                    maxLength={500}
                    className="flex-1 bg-slate-900 border border-slate-700 focus:border-indigo-500 rounded-xl px-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!inputVal.trim() || isSending}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-semibold transition-colors flex items-center gap-1 shadow-md shadow-indigo-950"
                  >
                    <span>{isSending ? '...' : 'Envoyer'}</span>
                    <span>➤</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
