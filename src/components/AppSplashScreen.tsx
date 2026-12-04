import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface AppSplashScreenProps {
  onFinish?: () => void;
}

export const AppSplashScreen: React.FC<AppSplashScreenProps> = ({ onFinish }) => {
  const [isVisible, setIsVisible] = useState(() => {
    // Show splash screen on first visit in the session
    return sessionStorage.getItem('pakedrive_splash_shown') !== 'true';
  });
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    if (!isVisible) {
      if (onFinish) onFinish();
      return;
    }

    const timer = setTimeout(() => {
      setIsFading(true);
      setTimeout(() => {
        setIsVisible(false);
        sessionStorage.setItem('pakedrive_splash_shown', 'true');
        if (onFinish) onFinish();
      }, 400); // 400ms fade transition
    }, 1800); // 1.8s splash display

    return () => clearTimeout(timer);
  }, [isVisible, onFinish]);

  if (!isVisible) return null;

  return (
    <div
      onClick={() => {
        setIsFading(true);
        setTimeout(() => {
          setIsVisible(false);
          sessionStorage.setItem('pakedrive_splash_shown', 'true');
          if (onFinish) onFinish();
        }, 300);
      }}
      className={`fixed inset-0 z-100 flex flex-col items-center justify-between p-8 bg-[#141032] text-white transition-opacity duration-400 select-none cursor-pointer ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundImage: 'radial-gradient(circle at 50% 35%, rgba(80, 56, 237, 0.45) 0%, rgba(18, 14, 46, 0.98) 75%)'
      }}
    >
      {/* Top Tagline */}
      <div className="pt-8 text-center">
        <span className="text-[11px] font-bold tracking-widest uppercase text-purple-200 bg-purple-900/60 border border-purple-400/30 px-3 py-1 rounded-full shadow-sm">
          Official Mobile App
        </span>
      </div>

      {/* Center Branding matching Android SplashScreen.kt */}
      <div className="flex flex-col items-center text-center space-y-4 animate-in fade-in zoom-in-95 duration-500">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl overflow-hidden shadow-2xl shadow-emerald-900/50 border border-white/10 flex items-center justify-center bg-black transform hover:scale-105 transition-transform">
          <img
            src="/pwa-512x512.png"
            alt="PAK E DRIVE Logo"
            className="w-full h-full object-cover rounded-3xl"
          />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
            PAK <span className="text-emerald-400">E</span> DRIVE
          </h1>
          <p className="text-xs text-gray-400 tracking-wider uppercase font-semibold mt-1">
            Rent A Car Pakistan
          </p>
        </div>

        {/* Animated Loading Bar */}
        <div className="w-44 h-1.5 bg-gray-800 rounded-full overflow-hidden mt-4">
          <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-300 rounded-full animate-[shimmer_1.4s_infinite_linear]"
               style={{ width: '100%', transformOrigin: '0% 50%' }} />
        </div>
        <p className="text-[11px] text-gray-400 font-medium">Connecting Verified Chauffeurs...</p>
      </div>

      {/* Bottom Footer Info */}
      <div className="pb-6 text-center space-y-2">
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>Verified Commercial Chauffeurs & Fleet</span>
        </div>
        <p className="text-[10px] text-gray-400">v1.0.2 • Karachi • Lahore • Islamabad • Nationwide</p>
      </div>
    </div>
  );
};
