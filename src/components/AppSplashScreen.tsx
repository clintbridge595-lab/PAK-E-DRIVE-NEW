import React, { useEffect, useState } from 'react';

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
      className={`fixed inset-0 z-100 flex flex-col items-center justify-center p-8 bg-[#141032] text-white transition-opacity duration-400 select-none cursor-pointer ${
        isFading ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      style={{
        backgroundImage: 'radial-gradient(circle at 50% 35%, rgba(80, 56, 237, 0.45) 0%, rgba(18, 14, 46, 0.98) 75%)'
      }}
    >
      {/* Center Branding */}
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
      </div>
    </div>
  );
};
