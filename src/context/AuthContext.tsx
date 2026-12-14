import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, signInWithGoogle, logoutUser, handleFirestoreError, OperationType } from '../services/firebase';
import { UserProfile } from '../types/player';
import { AvatarConfig, DEFAULT_AVATAR } from '../types/avatar';
import { DistrictId } from '../types/world';
import { Point2D, clampGridPosition } from '../game/isometric';

import {
  VALID_DISTRICT_IDS,
  INITIAL_PROFILE_DEFAULTS,
  MutableProfileFields,
  sanitizeInitialCitizenName,
  pickMutableProfileFields,
} from '../security/securityHelpers';

export {
  VALID_DISTRICT_IDS,
  INITIAL_PROFILE_DEFAULTS,
  sanitizeInitialCitizenName,
  pickMutableProfileFields,
};
export type { MutableProfileFields };

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  profileLoading: boolean;
  authLoading: boolean;
  authError: string | null;
  clearAuthError: () => void;
  updateProfile: (data: Partial<MutableProfileFields>) => Promise<void>;
  updateAvatar: (avatar: AvatarConfig) => Promise<void>;
  changeDistrict: (districtId: DistrictId, spawnPos?: Point2D) => Promise<void>;
  updatePosition: (position: Point2D) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const fetchOrCreateProfile = async (currentUser: User) => {
    setProfileLoading(true);
    const profileRef = doc(db, 'player_profiles', currentUser.uid);
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        const now = new Date().toISOString();
        const initialProfile: UserProfile = {
          userId: currentUser.uid,
          name: sanitizeInitialCitizenName(currentUser.displayName),
          tag: `#TC-${Math.floor(1000 + Math.random() * 9000)}`,
          rank: INITIAL_PROFILE_DEFAULTS.rank,
          xp: INITIAL_PROFILE_DEFAULTS.xp,
          tacoCoins: INITIAL_PROFILE_DEFAULTS.tacoCoins,
          regionId: INITIAL_PROFILE_DEFAULTS.regionId,
          currentDistrictId: INITIAL_PROFILE_DEFAULTS.currentDistrictId,
          status: 'En exploration',
          title: INITIAL_PROFILE_DEFAULTS.title,
          clan: INITIAL_PROFILE_DEFAULTS.clan,
          bio: 'Nouveau résident éveillé dans les artères énergétiques de Neo-Taco Prime.',
          avatar: DEFAULT_AVATAR,
          position: { x: 7, y: 7 },
          createdAt: now,
          updatedAt: now,
        };
        await setDoc(profileRef, initialProfile);
        setProfile(initialProfile);
      }
    } catch (err) {
      console.error('Error fetching or creating profile:', err);
      handleFirestoreError(err, OperationType.GET, `player_profiles/${currentUser.uid}`);
    } finally {
      setProfileLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setAuthError(null);
        await fetchOrCreateProfile(currentUser);
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const refreshProfile = async () => {
    if (!user) return;
    await fetchOrCreateProfile(user);
  };

  const updateProfile = async (data: Partial<MutableProfileFields>) => {
    if (!user || !profile) return;
    const sanitized = pickMutableProfileFields(data);
    if (Object.keys(sanitized).length === 0) return;

    const profileRef = doc(db, 'player_profiles', user.uid);
    try {
      const updatedFields = {
        ...sanitized,
        updatedAt: new Date().toISOString(),
      };
      await updateDoc(profileRef, updatedFields);
      setProfile(prev => (prev ? { ...prev, ...updatedFields } : null));
    } catch (err) {
      console.error('Error updating profile:', err);
      handleFirestoreError(err, OperationType.UPDATE, `player_profiles/${user.uid}`);
    }
  };

  const updateAvatar = async (avatar: AvatarConfig) => {
    if (!user || !profile) return;
    await updateProfile({ avatar });
  };

  const changeDistrict = async (districtId: DistrictId, spawnPos: Point2D = { x: 7, y: 7 }) => {
    if (!user || !profile) return;
    const safePos = clampGridPosition(spawnPos, 0, 13, 0, 13);
    await updateProfile({ currentDistrictId: districtId, position: safePos });
  };

  const updatePosition = async (position: Point2D) => {
    if (!user || !profile) return;
    const safePos = clampGridPosition(position, 0, 13, 0, 13);
    // Optimistic local update
    setProfile(prev => (prev ? { ...prev, position: safePos } : null));
    const profileRef = doc(db, 'player_profiles', user.uid);
    try {
      await updateDoc(profileRef, { position: safePos, updatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('Error updating position:', err);
      // Non-blocking for high-frequency position updates
    }
  };

  const clearAuthError = () => {
    setAuthError(null);
  };

  const handleLogin = async () => {
    if (authLoading) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const result = await signInWithGoogle();
      if (result.errorMessage) {
        setAuthError(result.errorMessage);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleLogout = async () => {
    setAuthError(null);
    await logoutUser();
    setProfile(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        profileLoading,
        authLoading,
        authError,
        clearAuthError,
        updateProfile,
        updateAvatar,
        changeDistrict,
        updatePosition,
        loginWithGoogle: handleLogin,
        logout: handleLogout,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
