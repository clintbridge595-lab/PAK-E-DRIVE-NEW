import React, { useState } from 'react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { Download, Smartphone, Share, PlusSquare, X, CheckCircle2 } from 'lucide-react';

interface PWAInstallButtonProps {
  variant?: 'topbar' | 'drawer' | 'banner';
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ variant = 'topbar' }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // If already installed and running as standalone app, don't show prompt
  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowGuide(true);
    }
  };

  return (
    <>
      {variant === 'topbar' && (
        <button
          onClick={handleInstallClick}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold shadow-xs transition-all active:scale-95 cursor-pointer"
          title="Install PAK E DRIVE App on your phone"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>
      )}

      {variant === 'drawer' && (
        <button
          onClick={handleInstallClick}
          className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl transition-all shadow-xs cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span>Install PAK E DRIVE App</span>
        </button>
      )}

      {variant === 'banner' && (
        <div className="bg-[#132238] text-white p-3 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-2.5">
            <img
              src="/pwa-192x192.png"
              alt="App Logo"
              className="w-10 h-10 rounded-xl object-cover bg-black border border-white/10"
            />
            <div>
              <p className="text-xs font-bold leading-tight">Install PAK E DRIVE App</p>
              <p className="text-[10px] text-gray-300">Run like a native Android/iOS mobile app</p>
            </div>
          </div>
          <button
            onClick={handleInstallClick}
            className="px-3 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-xs rounded-xl transition-all shadow-xs"
          >
            Install
          </button>
        </div>
      )}

      {/* Guide Dialog for iOS and browsers without automated prompt */}
      {showGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="w-full max-w-sm rounded-3xl bg-white p-5 shadow-2xl border border-gray-200 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <img
                  src="/pwa-192x192.png"
                  alt="App Icon"
                  className="w-9 h-9 rounded-xl object-cover bg-black border border-gray-200"
                />
                <h3 className="text-sm font-bold text-gray-900">Install PAK E DRIVE App</h3>
              </div>
              <button
                onClick={() => setShowGuide(false)}
                className="p-1 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-3 text-xs text-gray-700">
              <p className="font-semibold text-gray-900">
                To install and run PAK E DRIVE directly from your phone's home screen without browser bars:
              </p>

              {isIOS ? (
                <div className="space-y-2 bg-gray-50 p-3 rounded-2xl border border-gray-200/80">
                  <div className="flex items-center gap-2 font-medium">
                    <Share className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>1. Tap the <strong>Share</strong> button in Safari's bottom toolbar.</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <PlusSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>2. Scroll down and tap <strong>Add to Home Screen</strong>.</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>3. Tap <strong>Add</strong> at the top right to install.</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2 bg-gray-50 p-3 rounded-2xl border border-gray-200/80">
                  <div className="flex items-center gap-2 font-medium">
                    <Smartphone className="w-4 h-4 text-[#132238] shrink-0" />
                    <span>1. Tap the <strong>three dots menu (⋮)</strong> in Chrome browser.</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <Download className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>2. Select <strong>Install app</strong> or <strong>Add to Home Screen</strong>.</span>
                  </div>
                  <div className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>3. Enjoy the full-screen PAK E DRIVE mobile app experience!</span>
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[#111827] text-white text-xs font-bold hover:bg-black transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};
