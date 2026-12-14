import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  writeBatch,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { UserProfile } from '../types/player';
import { PrivateConversation, PrivateMessage } from '../types/chat';

import { buildConversationId } from '../security/securityHelpers';

export { buildConversationId };

const ID_PATTERN = /^[a-zA-Z0-9_-]{1,128}$/;

/**
 * Lists real registered citizens in the region from `player_profiles` so an
 * authenticated player can start a genuine Firestore private conversation.
 */
export async function listAvailableCitizens(currentUserId: string): Promise<UserProfile[]> {
  if (!auth.currentUser || auth.currentUser.uid !== currentUserId) {
    return [];
  }

  const path = 'player_profiles';
  try {
    const q = query(
      collection(db, path),
      where('regionId', '==', 'region_neo_taco_prime'),
      limit(30)
    );
    const snap = await getDocs(q);
    const citizens: UserProfile[] = [];
    snap.forEach((docSnap) => {
      const data = docSnap.data() as UserProfile;
      if (data.userId !== currentUserId) {
        citizens.push(data);
      }
    });
    return citizens;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/**
 * Opens an existing 1-to-1 Firestore conversation or creates it securely with
 * exactly two distinct participants.
 */
export async function getOrCreateConversation(
  currentProfile: UserProfile,
  targetUserId: string,
  targetNameFallback?: string
): Promise<PrivateConversation> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== currentProfile.userId) {
    throw new Error('Authentification requise pour démarrer une conversation privée.');
  }

  const conversationId = buildConversationId(currentUser.uid, targetUserId);
  const convRef = doc(db, 'private_conversations', conversationId);
  const convPath = `private_conversations/${conversationId}`;

  try {
    const existingSnap = await getDoc(convRef);
    if (existingSnap.exists()) {
      return existingSnap.data() as PrivateConversation;
    }

    // Verify target profile exists in Firestore and get authoritative name
    const targetSnap = await getDoc(doc(db, 'player_profiles', targetUserId));
    if (!targetSnap.exists()) {
      throw new Error('Le profil du destinataire est introuvable dans le registre.');
    }
    const targetProfile = targetSnap.data() as UserProfile;
    const targetName = (targetProfile.name || targetNameFallback || 'Citoyen').trim().slice(0, 32);
    const selfName = currentProfile.name.trim().slice(0, 32);

    const participantIds = [currentUser.uid, targetUserId].sort() as [string, string];
    const now = new Date().toISOString();

    const newConversation: PrivateConversation = {
      id: conversationId,
      participantIds,
      participantNames: {
        [currentUser.uid]: selfName,
        [targetUserId]: targetName,
      },
      createdBy: currentUser.uid,
      lastMessage: '',
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(convRef, newConversation);
    return newConversation;
  } catch (error) {
    if (error instanceof Error && error.message.includes('introuvable')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, convPath);
  }
}

/**
 * Subscribes in real time to all private conversations where `userId` is a participant.
 */
export function subscribeToUserConversations(
  userId: string,
  onUpdate: (conversations: PrivateConversation[]) => void,
  onError?: (message: string) => void
) {
  if (!auth.currentUser || auth.currentUser.uid !== userId) {
    onUpdate([]);
    return () => {};
  }

  const path = 'private_conversations';
  const q = query(
    collection(db, path),
    where('participantIds', 'array-contains', userId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: PrivateConversation[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as PrivateConversation);
      });
      list.sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      onUpdate(list);
    },
    (error) => {
      console.error('Private conversations subscription error:', error);
      if (onError) {
        onError('Impossible de charger vos conversations privées.');
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Subscribes in real time to the messages subcollection of a private conversation.
 */
export function subscribeToConversationMessages(
  conversationId: string,
  onUpdate: (messages: PrivateMessage[]) => void,
  onError?: (message: string) => void
) {
  if (!auth.currentUser || !ID_PATTERN.test(conversationId)) {
    onUpdate([]);
    return () => {};
  }

  const path = `private_conversations/${conversationId}/messages`;
  const q = query(collection(db, 'private_conversations', conversationId, 'messages'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: PrivateMessage[] = [];
      snapshot.forEach((docSnap) => {
        msgs.push(docSnap.data() as PrivateMessage);
      });
      msgs.sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      );
      onUpdate(msgs);
    },
    (error) => {
      console.error('Private messages subscription error:', error);
      if (onError) {
        onError('Accès refusé ou erreur lors du chargement des messages.');
      }
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

/**
 * Atomically persists a private message and updates conversation preview metadata
 * (`lastMessage` and `updatedAt` only).
 */
export async function sendPrivateMessage(
  conversation: PrivateConversation,
  senderProfile: UserProfile,
  content: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== senderProfile.userId) {
    throw new Error('Authentification requise pour envoyer un message privé.');
  }

  if (!conversation.participantIds.includes(currentUser.uid)) {
    throw new Error('Vous ne faites pas partie de cette conversation.');
  }

  const receiverId = conversation.participantIds.find((uid) => uid !== currentUser.uid);
  if (!receiverId || receiverId === currentUser.uid) {
    throw new Error('Destinataire invalide pour cette conversation.');
  }

  const trimmed = content.trim();
  if (trimmed.length < 1) {
    throw new Error('Le message ne peut pas être vide.');
  }
  if (trimmed.length > 500) {
    throw new Error('Le message privé ne doit pas dépasser 500 caractères.');
  }

  const messagesCol = collection(db, 'private_conversations', conversation.id, 'messages');
  const messageRef = doc(messagesCol);
  const convRef = doc(db, 'private_conversations', conversation.id);
  const now = new Date().toISOString();

  const newMessage: PrivateMessage = {
    id: messageRef.id,
    conversationId: conversation.id,
    senderId: currentUser.uid,
    receiverId,
    content: trimmed,
    createdAt: now,
  };

  const batch = writeBatch(db);
  batch.set(messageRef, newMessage);
  batch.update(convRef, {
    lastMessage: trimmed.slice(0, 300),
    updatedAt: now,
  });

  try {
    await batch.commit();
  } catch (error) {
    console.error('Failed to send private message:', error);
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `private_conversations/${conversation.id}/messages/${messageRef.id}`
    );
  }
}
