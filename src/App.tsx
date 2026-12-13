import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { TopBar } from './components/navigation/TopBar';
import { BottomNavigation, NavTab } from './components/navigation/BottomNavigation';
import { IsometricWorldMap } from './components/map/IsometricWorldMap';
import { ProMailView } from './components/mail/ProMailView';
import { HomeArsenalView } from './components/home/HomeArsenalView';
import { LifeHistoryView } from './components/profile/LifeHistoryView';
import { PrivateMessagesView } from './components/messages/PrivateMessagesView';
import { ProfileModal } from './components/profile/ProfileModal';
import { DistrictChat } from './components/chat/DistrictChat';
import { AuthLanding } from './components/auth/AuthLanding';
import { DISTRICTS } from './data/worldData';
import { DistrictId } from './types/world';
import { UserProfile } from './types/player';
import { DEFAULT_AVATAR } from './types/avatar';
import { Point2D } from './game/isometric';

function MainApp() {
  const {
    user,
    profile,
    loading,
    profileLoading,
    updateAvatar,
    changeDistrict,
    updatePosition,
    loginWithGoogle,
    logout,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<NavTab>('map');
  const [currentDistrictId, setCurrentDistrictId] = useState<DistrictId>('district_admin');
  const [isSelfProfileOpen, setIsSelfProfileOpen] = useState(false);

  // Auto-start or guest demo mode check for Ultra-mode verification & preview
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [demoProfile, setDemoProfile] = useState<UserProfile>({
    userId: 'demo-pioneer-user',
    name: 'Kaito Shinobi',
    tag: '#TC-7701',
    rank: 'E',
    xp: 65,
    tacoCoins: 500,
    regionId: 'region_neo_taco_prime',
    currentDistrictId: 'district_admin',
    status: 'En exploration',
    title: 'Citoyen Éveillé',
    clan: 'Indépendant',
    bio: 'Pionnier fondateur explorant les 8 districts de Neo-Taco Prime.',
    avatar: DEFAULT_AVATAR,
    position: { x: 7, y: 7 },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1' || params.get('demo') === '1') {
        setIsDemoMode(true);
      }
    }
  }, []);

  // Sync current district from profile if updated
  useEffect(() => {
    if (profile?.currentDistrictId) {
      setCurrentDistrictId(profile.currentDistrictId as DistrictId);
    }
  }, [profile?.currentDistrictId]);

  // Determine active profile (logged in or demo)
  const activeProfile = profile || (isDemoMode ? demoProfile : null);

  const handleUpdateAvatar = async (newAvatar: typeof DEFAULT_AVATAR) => {
    if (profile) {
      await updateAvatar(newAvatar);
    } else if (isDemoMode) {
      setDemoProfile(prev => ({ ...prev, avatar: newAvatar }));
    }
  };

  const handleChangeDistrict = (newDistId: DistrictId) => {
    setCurrentDistrictId(newDistId);
    if (profile) {
      changeDistrict(newDistId);
    } else if (isDemoMode) {
      setDemoProfile(prev => ({ ...prev, currentDistrictId: newDistId }));
    }
  };

  const handleUpdatePosition = (pos: Point2D) => {
    if (profile) {
      updatePosition(pos);
    } else if (isDemoMode) {
      setDemoProfile(prev => ({ ...prev, position: pos }));
    }
  };

  if (loading || profileLoading) {
    return (
      <div className="min-h-screen w-full bg-slate-950 flex flex-col items-center justify-center p-6 text-slate-100 selection:bg-cyan-500">
        <div className="relative p-6 rounded-3xl bg-slate-900 border border-cyan-500/40 shadow-2xl shadow-cyan-950 flex flex-col items-center">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 flex items-center justify-center text-3xl animate-bounce shadow-lg">
            🌮
          </div>
          <h2 className="mt-4 text-base font-black tracking-wider text-white">
            WORLD TACO
          </h2>
          <p className="mt-1 text-xs text-cyan-400 font-mono animate-pulse">
            Harmonisation des flux quantiques de Neo-Taco Prime...
          </p>
        </div>
      </div>
    );
  }

  // Not logged in and not in autostart demo
  if (!user && !isDemoMode) {
    return (
      <AuthLanding
        onLoginWithGoogle={loginWithGoogle}
        loading={loading}
      />
    );
  }

  if (!activeProfile) {
    return null;
  }

  const currentDistrictData =
    DISTRICTS.find(d => d.id === currentDistrictId) || DISTRICTS[0];

  return (
    <div className="relative w-full h-screen bg-slate-950 text-slate-100 flex flex-col overflow-hidden">
      {/* Top Bar */}
      <TopBar
        userProfile={activeProfile}
        onOpenProfile={() => setIsSelfProfileOpen(true)}
        onLogin={loginWithGoogle}
        onLogout={() => {
          if (isDemoMode) setIsDemoMode(false);
          logout();
        }}
      />

      {/* Main Viewport Content based on active navigation tab */}
      <main className="relative flex-1 w-full overflow-hidden pb-16">
        {activeTab === 'map' && (
          <>
            <IsometricWorldMap
              district={currentDistrictData}
              userProfile={activeProfile}
              onChangeDistrict={handleChangeDistrict}
              onUpdatePosition={handleUpdatePosition}
              onOpenDressing={() => setActiveTab('home')}
            />

            {/* Live District Public Chat floating drawer */}
            <DistrictChat
              districtId={currentDistrictId}
              districtName={currentDistrictData.name}
              userProfile={activeProfile}
            />
          </>
        )}

        {activeTab === 'mail' && (
          <ProMailView userProfile={activeProfile} />
        )}

        {activeTab === 'home' && (
          <HomeArsenalView
            userProfile={activeProfile}
            onUpdateAvatar={handleUpdateAvatar}
          />
        )}

        {activeTab === 'history' && (
          <LifeHistoryView userProfile={activeProfile} />
        )}

        {activeTab === 'messages' && (
          <PrivateMessagesView userProfile={activeProfile} />
        )}
      </main>

      {/* 5-Destination Bottom Navigation */}
      <BottomNavigation
        activeTab={activeTab}
        onSelectTab={setActiveTab}
      />

      {/* Self Profile Modal */}
      {isSelfProfileOpen && (
        <ProfileModal
          player={activeProfile}
          isSelf={true}
          onClose={() => setIsSelfProfileOpen(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
}
