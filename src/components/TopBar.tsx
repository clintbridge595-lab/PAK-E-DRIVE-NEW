import React from 'react';
import { useApp } from '../context/AppContext';
import { Bell, ChevronDown, Menu, MessageSquare, PhoneCall, ShieldCheck, MapPin } from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface TopBarProps {
  onToggleDrawer: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onToggleDrawer }) => {
  const {
    activeTab,
    selectedCity,
    userProfile,
    unreadCount,
    setShowNotifications,
    setShowCitySelector,
    setShowLiveTracking
  } = useApp();

  const firstName = userProfile.name.split(' ')[0] || 'Mehdi';

  const tabTitles: { [key: number]: string } = {
    0: 'PAK E DRIVE',
    1: 'My Bookings & Trips',
    2: 'Fleet Catalog & Rates',
    3: 'PAK E DRIVE AI Assistant',
    4: 'My Profile & Security'
  };

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-[#5038ED] via-[#462EE3] to-[#3B22CF] text-white px-4 pt-[max(0.625rem,env(safe-area-inset-top))] pb-2.5 select-none transition-colors shadow-md">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Left: Location pill (on Home) or Drawer + Tab title (on other tabs) */}
        <div className="flex items-center gap-2">
          <button
            onClick={onToggleDrawer}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white backdrop-blur-md transition-colors cursor-pointer border border-white/10"
            title="Open Menu"
            aria-label="Open Menu"
          >
            <Menu className="w-4 h-4 stroke-[2.5]" />
          </button>

          {activeTab === 0 ? (
            /* Reference App Location Pill: Location pin inside circle + "Your location" + City ▾ */
            <button
              onClick={() => setShowCitySelector(true)}
              className="flex items-center gap-2 px-2.5 py-1.5 rounded-2xl bg-white/12 hover:bg-white/20 border border-white/15 backdrop-blur-md text-left transition-all cursor-pointer group"
            >
              <div className="w-7 h-7 rounded-xl bg-white/20 flex items-center justify-center text-white shrink-0 group-hover:scale-105 transition-transform">
                <MapPin className="w-4 h-4 text-emerald-300 stroke-[2.5]" />
              </div>
              <div className="leading-tight">
                <span className="text-[10px] text-white/70 block font-medium">
                  Your location
                </span>
                <div className="flex items-center gap-1">
                  <span className="text-xs font-bold text-white truncate max-w-[120px]">
                    {selectedCity}
                  </span>
                  <ChevronDown className="w-3 h-3 text-white/80 group-hover:translate-y-0.5 transition-transform" />
                </div>
              </div>
            </button>
          ) : (
            <h1 className="text-sm font-bold text-white ml-1 tracking-tight">
              {tabTitles[activeTab] || 'PAK E DRIVE'}
            </h1>
          )}
        </div>

        {/* Right side: Live GPS, PWA Install, Helpline, and User Avatar */}
        <div className="flex items-center gap-2">
          {activeTab === 0 && (
            <button
              onClick={() => setShowLiveTracking(true)}
              className="hidden xs:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 text-[11px] font-bold hover:bg-emerald-500/30 transition-colors"
              title="Live GPS Fleet Tracking"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Live GPS</span>
            </button>
          )}

          <PWAInstallButton variant="topbar" />

          {/* User Profile Avatar with notification indicator */}
          <button
            onClick={() => setShowNotifications(true)}
            className="relative p-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white transition-colors cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 text-white text-[8px] font-black rounded-full flex items-center justify-center ring-2 ring-[#5038ED]">
                {unreadCount}
              </span>
            )}
          </button>

          {/* Avatar circle matching reference */}
          <button
            onClick={() => onToggleDrawer()}
            className="w-8 h-8 rounded-full border-2 border-white/40 overflow-hidden shadow-xs hover:border-white transition-all cursor-pointer relative"
            title={userProfile.name}
          >
            <img
              src="/pwa-192x192.png"
              alt={userProfile.name}
              className="w-full h-full object-cover bg-black"
            />
            <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-400 ring-1 ring-white" />
          </button>
        </div>
      </div>
    </header>
  );
};
