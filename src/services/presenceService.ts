import {
  collection,
  doc,
  getDoc,
  setDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { PlayerPresence, UserProfile } from '../types/player';
import { DistrictId } from '../types/world';
import { Point2D, clampGridPosition } from '../game/isometric';

const VALID_DISTRICTS: readonly DistrictId[] = [
  'district_admin',
  'district_politics',
  'district_commerce',
  'district_missions',
  'district_residential',
  'district_combat',
  'district_events',
  'district_security',
];

const OFFICIAL_PROFILE_CACHE_TTL_MS = 60_000;

interface CachedOfficialProfile {
  profile: UserProfile;
  fetchedAt: number;
}

const officialProfileCache = new Map<string, CachedOfficialProfile>();

/**
 * Fetches the authoritative player profile from `player_profiles/{userId}` with a short
 * in-memory cache so displayed identity (name, rank, avatar, region) is never derived
 * solely from unverified client presence payloads.
 */
async function getOfficialProfile(userId: string): Promise<UserProfile | null> {
  const cached = officialProfileCache.get(userId);
  if (cached && Date.now() - cached.fetchedAt < OFFICIAL_PROFILE_CACHE_TTL_MS) {
    return cached.profile;
  }

  try {
    const snap = await getDoc(doc(db, 'player_profiles', userId));
    if (!snap.exists()) {
      officialProfileCache.delete(userId);
      return null;
    }
    const profile = snap.data() as UserProfile;
    officialProfileCache.set(userId, { profile, fetchedAt: Date.now() });
    return profile;
  } catch (error) {
    console.warn(`Unable to hydrate official profile for ${userId}:`, error);
    return null;
  }
}

export function clearOfficialProfileCache() {
  officialProfileCache.clear();
}

export async function publishPresence(
  profile: UserProfile,
  districtId: DistrictId,
  position: Point2D
) {
  const currentUser = auth.currentUser;
  if (!currentUser || !profile.userId || currentUser.uid !== profile.userId) {
    return;
  }
  if (!VALID_DISTRICTS.includes(districtId)) {
    throw new Error(`Quartier invalide pour la présence : ${districtId}`);
  }

  const safePosition = clampGridPosition(position, 0, 13, 0, 13);
  const safeStatus = (profile.status || 'En exploration').trim().slice(0, 64) || 'En exploration';

  const exactName =
    typeof profile.name === 'string' &&
    profile.name.trim().length >= 2 &&
    profile.name.length <= 32
      ? profile.name
      : (profile.name || '').trim().slice(0, 32);

  const presenceRef = doc(db, 'player_presence', currentUser.uid);
  const presenceData: PlayerPresence = {
    userId: currentUser.uid,
    name: exactName,
    rank: profile.rank,
    regionId: profile.regionId,
    districtId,
    avatar: profile.avatar,
    position: safePosition,
    status: safeStatus,
    lastPing: new Date().toISOString(),
  };

  try {
    await setDoc(presenceRef, presenceData);
  } catch (error) {
    console.error('Failed to publish presence:', error);
    handleFirestoreError(error, OperationType.WRITE, `player_presence/${currentUser.uid}`);
  }
}

export async function removePresence(userId: string) {
  const currentUser = auth.currentUser;
  if (!currentUser || !userId || currentUser.uid !== userId) return;
  const presenceRef = doc(db, 'player_presence', currentUser.uid);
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
  if (!auth.currentUser || !VALID_DISTRICTS.includes(districtId)) {
    onUpdate([]);
    return () => {};
  }

  const presenceCol = collection(db, 'player_presence');
  const q = query(
    presenceCol,
    where('districtId', '==', districtId),
    limit(50)
  );

  let isActive = true;

  const unsubscribe = onSnapshot(
    q,
    async (snapshot) => {
      const now = Date.now();
      const rawCandidates: PlayerPresence[] = [];

      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as PlayerPresence;
        const pingTime = new Date(data.lastPing).getTime();
        const isFresh = Number.isFinite(pingTime) && now - pingTime < 180_000;

        if (isFresh && docSnap.id === data.userId && data.userId !== currentUserId) {
          rawCandidates.push(data);
        }
      });

      // Hydrate every player's displayed identity from their official `player_profiles` document
      const hydrated = await Promise.all(
        rawCandidates.map(async (presence) => {
          const official = await getOfficialProfile(presence.userId);
          if (!official) {
            return null;
          }
          return {
            ...presence,
            name: official.name,
            rank: official.rank,
            regionId: official.regionId,
            avatar: official.avatar,
            position: clampGridPosition(presence.position, 0, 13, 0, 13),
          } satisfies PlayerPresence;
        })
      );

      if (isActive) {
        onUpdate(hydrated.filter((p): p is PlayerPresence => p !== null));
      }
    },
    (error) => {
      console.error('Presence subscription error:', error);
      handleFirestoreError(error, OperationType.LIST, 'player_presence');
    }
  );

  return () => {
    isActive = false;
    unsubscribe();
  };
}
