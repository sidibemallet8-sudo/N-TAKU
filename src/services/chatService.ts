import {
  collection,
  doc,
  setDoc,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { UserProfile } from '../types/player';
import { DistrictId } from '../types/world';

export interface PublicMessage {
  id: string;
  regionId: string;
  districtId: string;
  senderId: string;
  senderName: string;
  senderRank: string;
  content: string;
  createdAt: string;
}

export async function sendPublicMessage(
  districtId: DistrictId,
  regionId: string,
  profile: UserProfile,
  content: string
) {
  const trimmed = content.trim();
  if (!trimmed || trimmed.length > 300) return;

  const messagesCol = collection(db, 'public_messages');
  const messageDoc = doc(messagesCol);
  const messageId = messageDoc.id;

  const newMsg: PublicMessage = {
    id: messageId,
    regionId,
    districtId,
    senderId: profile.userId,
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
