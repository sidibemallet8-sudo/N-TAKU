import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { UserProfile } from '../types/player';
import { DistrictId } from '../types/world';
import { PublicMessage } from '../types/chat';

export type { PublicMessage };

import {
  VALID_DISTRICT_IDS as VALID_DISTRICTS,
  VALID_REGION_IDS as VALID_REGIONS,
  checkPublicChatRateLimit,
  resetPublicChatRateLimit,
  RateLimitCheckResult,
} from '../security/securityHelpers';

export { checkPublicChatRateLimit, resetPublicChatRateLimit };
export type { RateLimitCheckResult };

export async function sendPublicMessage(
  districtId: DistrictId,
  regionId: string,
  profile: UserProfile,
  content: string
): Promise<void> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== profile.userId) {
    throw new Error('Authentification requise pour publier dans le chat de quartier.');
  }

  if (!VALID_DISTRICTS.includes(districtId)) {
    throw new Error('Quartier invalide.');
  }

  if (!VALID_REGIONS.includes(regionId)) {
    throw new Error('Région invalide.');
  }

  const trimmed = content.trim();
  if (trimmed.length < 1) {
    throw new Error('Le message ne peut pas être vide.');
  }
  if (trimmed.length > 300) {
    throw new Error('Le message ne doit pas dépasser 300 caractères.');
  }

  const rateCheck = checkPublicChatRateLimit(currentUser.uid, trimmed);
  if (!rateCheck.allowed) {
    throw new Error(rateCheck.reason || 'Envoi temporairement limité.');
  }

  const messagesCol = collection(db, 'public_messages');
  const messageDoc = doc(messagesCol);
  const messageId = messageDoc.id;

  const newMsg: PublicMessage = {
    id: messageId,
    regionId,
    districtId,
    senderId: currentUser.uid,
    senderName: profile.name,
    senderRank: profile.rank,
    content: trimmed,
    createdAt: new Date().toISOString(),
  };

  try {
    await setDoc(messageDoc, newMsg);
  } catch (err) {
    console.error('Error sending public message:', err);
    handleFirestoreError(err, OperationType.CREATE, `public_messages/${messageId}`);
  }
}

export function subscribeToDistrictChat(
  districtId: DistrictId,
  onMessages: (messages: PublicMessage[]) => void
) {
  if (!auth.currentUser || !VALID_DISTRICTS.includes(districtId)) {
    onMessages([]);
    return () => {};
  }

  const messagesCol = collection(db, 'public_messages');
  const q = query(
    messagesCol,
    where('districtId', '==', districtId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const msgs: PublicMessage[] = [];
      snapshot.forEach((docSnap) => {
        msgs.push(docSnap.data() as PublicMessage);
      });

      // Sort client-side by creation timestamp ascending
      msgs.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      onMessages(msgs);
    },
    (err) => {
      console.error('District chat error:', err);
      handleFirestoreError(err, OperationType.LIST, 'public_messages');
    }
  );
}
