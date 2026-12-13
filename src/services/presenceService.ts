import {
  collection,
  doc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { PlayerPresence, UserProfile } from '../types/player';
import { DistrictId } from '../types/world';
import { Point2D } from '../game/isometric';

export async function publishPresence(profile: UserProfile, districtId: DistrictId, position: Point2D) {
  if (!profile.userId) return;
  const presenceRef = doc(db, 'player_presence', profile.userId);
  const presenceData: PlayerPresence = {
    userId: profile.userId,
    name: profile.name,
    rank: profile.rank,
    regionId: profile.regionId,
    districtId,
    avatar: profile.avatar,
    position,
    status: profile.status || 'En exploration',
    lastPing: new Date().toISOString(),
  };

  try {
    await setDoc(presenceRef, presenceData, { merge: true });
  } catch (error) {
    console.error('Failed to publish presence:', error);
    handleFirestoreError(error, OperationType.WRITE, `player_presence/${profile.userId}`);
  }
}

export async function removePresence(userId: string) {
  if (!userId) return;
  const presenceRef = doc(db, 'player_presence', userId);
  try {
    await deleteDoc(presenceRef);
  } catch (error) {
    console.warn('Failed to clean up presence:', error);
  }
}

export function subscribeToDistrictPresence(
  districtId: DistrictId,
  currentUserId: string,
  onUpdate: (players: PlayerPresence[]) => void
) {
  const presenceCol = collection(db, 'player_presence');
  const q = query(
    presenceCol,
    where('districtId', '==', districtId),
    limit(50)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const now = Date.now();
      const activePlayers: PlayerPresence[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as PlayerPresence;
        // Keep players who pinged within the last 3 minutes
        const pingTime = new Date(data.lastPing).getTime();
        const isFresh = now - pingTime < 180000;

        if (isFresh && data.userId !== currentUserId) {
          activePlayers.push(data);
        }
      });

      onUpdate(activePlayers);
    },
    (error) => {
      console.error('Presence subscription error:', error);
      handleFirestoreError(error, OperationType.LIST, 'player_presence');
    }
  );
}
