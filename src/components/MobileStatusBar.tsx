import React, { useState, useEffect } from 'react';
import { Wifi, BatteryMedium, Signal } from 'lucide-react';

export const MobileStatusBar: React.FC = () => {
  const [timeStr, setTimeStr] = useState('');

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      let hours = now.getHours();
      const minutes = now.getMinutes().toString().padStart(2, '0');
      hours = hours % 12 || 12;
      setTimeStr(`${hours}:${minutes}`);
    };

    updateTime();
    const interval = setInterval(updateTime, 10000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="h-8 px-4 bg-gradient-to-r from-[#5038ED] via-[#462EE3] to-[#3B22CF] text-white flex items-center justify-between text-[11px] font-bold select-none shrink-0 z-40 transition-colors">
      {/* Time */}
      <span className="tracking-tight font-extrabold text-white/95">{timeStr || '9:41'}</span>

      {/* Dynamic island / punch-hole camera dot for mobile frame */}
      <div className="w-4 h-4 rounded-full bg-black/70 border border-white/10 shadow-inner" />

      {/* Mobile network icons */}
      <div className="flex items-center gap-1.5 text-white/90">
        <span className="text-[10px] font-black tracking-tighter text-emerald-300">5G</span>
        <Signal className="w-3 h-3 stroke-[2.5]" />
        <Wifi className="w-3 h-3 stroke-[2.5]" />
        <div className="flex items-center gap-0.5">
          <span className="text-[9px] font-bold text-white/80">98%</span>
          <div className="w-5 h-2.5 rounded-sm border border-white/70 p-0.5 flex items-center">
            <div className="w-3.5 h-1.5 bg-white rounded-2xs" />
          </div>
        </div>
      </div>
    </div>
  );
};
