import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { auth, db, signInWithGoogle, logoutUser, handleFirestoreError, OperationType } from '../services/firebase';
import { UserProfile } from '../types/player';
import { AvatarConfig, DEFAULT_AVATAR } from '../types/avatar';
import { DistrictId } from '../types/world';
import { Point2D } from '../game/isometric';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  profileLoading: boolean;
  updateProfile: (data: Partial<UserProfile>) => Promise<void>;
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

  const fetchOrCreateProfile = async (currentUser: User) => {
    setProfileLoading(true);
    const profileRef = doc(db, 'player_profiles', currentUser.uid);
    try {
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        setProfile(snap.data() as UserProfile);
      } else {
        // Create initial founding citizen profile
        const initialProfile: UserProfile = {
          userId: currentUser.uid,
          name: currentUser.displayName?.slice(0, 32) || 'Citoyen Manga',
          tag: `#TC-${Math.floor(1000 + Math.random() * 9000)}`,
          rank: 'E',
          xp: 50,
          tacoCoins: 500,
          regionId: 'region_neo_taco_prime',
          currentDistrictId: 'district_admin',
          status: 'En exploration',
          title: 'Citoyen Éveillé',
          clan: 'Indépendant',
          bio: 'Nouveau résident éveillé dans les artères énergétiques de Neo-Taco Prime.',
          avatar: DEFAULT_AVATAR,
          position: { x: 7, y: 7 },
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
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

  const updateProfile = async (data: Partial<UserProfile>) => {
    if (!user || !profile) return;
    const profileRef = doc(db, 'player_profiles', user.uid);
    try {
      const updatedFields = {
        ...data,
        updatedAt: new Date().toISOString(),
      };
      await updateDoc(profileRef, updatedFields);
      setProfile(prev => prev ? { ...prev, ...updatedFields } : null);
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
    await updateProfile({ currentDistrictId: districtId, position: spawnPos });
  };

  const updatePosition = async (position: Point2D) => {
    if (!user || !profile) return;
    // Optimistic local update
    setProfile(prev => prev ? { ...prev, position } : null);
    const profileRef = doc(db, 'player_profiles', user.uid);
    try {
      await updateDoc(profileRef, { position, updatedAt: new Date().toISOString() });
    } catch (err) {
      console.error('Error updating position:', err);
      // Non-blocking for high-frequency position
    }
  };

  const handleLogin = async () => {
    await signInWithGoogle();
  };

  const handleLogout = async () => {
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
