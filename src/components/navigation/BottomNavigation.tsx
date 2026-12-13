import React from 'react';
import { playClickSound } from '../../utils/audio';

export type NavTab = 'mail' | 'home' | 'map' | 'history' | 'messages';

interface BottomNavigationProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
}

export const BottomNavigation: React.FC<BottomNavigationProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const handleNav = (tab: NavTab) => {
    playClickSound();
    onSelectTab(tab);
  };

  return (
    <nav
      aria-label="Navigation principale de World Taco"
      className="fixed bottom-0 left-0 right-0 h-16 bg-slate-950/95 backdrop-blur-lg border-t border-slate-800/80 z-40 px-2 sm:px-6 flex items-center justify-around select-none"
    >
      {/* 1. Boîte Mail Pro */}
      <button
        onClick={() => handleNav('mail')}
        aria-label="Boîte Mail Pro"
        className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors ${
          activeTab === 'mail' ? 'text-blue-400 font-bold' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <span className="text-xl">📬</span>
        <span className="text-[10px] mt-0.5 tracking-tight">Mail Pro</span>
      </button>

      {/* 2. Maison, dressing, arsenal et auras */}
      <button
        onClick={() => handleNav('home')}
        aria-label="Maison, dressing, arsenal et auras"
        className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors ${
          activeTab === 'home' ? 'text-purple-400 font-bold' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <span className="text-xl">🏯</span>
        <span className="text-[10px] mt-0.5 tracking-tight">Maison & Auras</span>
      </button>

      {/* 3. World Map (Elevated central button) */}
      <div className="flex-1 flex justify-center -mt-6">
        <button
          onClick={() => handleNav('map')}
          aria-label="World Map"
          className={`w-14 h-14 rounded-full flex flex-col items-center justify-center transition-all duration-300 border-2 shadow-2xl ${
            activeTab === 'map'
              ? 'bg-gradient-to-tr from-cyan-600 via-blue-500 to-amber-400 border-white text-slate-950 scale-110 shadow-cyan-500/50 ring-4 ring-cyan-500/30'
              : 'bg-slate-900 border-cyan-500/60 text-cyan-400 hover:scale-105 shadow-cyan-950/60'
          }`}
        >
          <span className="text-2xl leading-none">🗺️</span>
          <span className="text-[9px] font-black uppercase tracking-wider mt-0.5">
            Map
          </span>
        </button>
      </div>

      {/* 4. Historique de vie */}
      <button
        onClick={() => handleNav('history')}
        aria-label="Historique de vie"
        className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors ${
          activeTab === 'history' ? 'text-amber-400 font-bold' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <span className="text-xl">📜</span>
        <span className="text-[10px] mt-0.5 tracking-tight">Historique</span>
      </button>

      {/* 5. Messagerie privée */}
      <button
        onClick={() => handleNav('messages')}
        aria-label="Messagerie privée"
        className={`flex-1 flex flex-col items-center justify-center py-1 transition-colors ${
          activeTab === 'messages' ? 'text-indigo-400 font-bold' : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        <span className="text-xl">💬</span>
        <span className="text-[10px] mt-0.5 tracking-tight">Messages</span>
      </button>
    </nav>
  );
};
