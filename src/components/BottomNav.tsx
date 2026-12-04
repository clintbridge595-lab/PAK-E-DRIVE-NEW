import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, MessageSquare, Compass, User, Plus, Ticket } from 'lucide-react';

interface BottomNavProps {
  isEmbedded?: boolean;
}

export const BottomNav: React.FC<BottomNavProps> = ({ isEmbedded = false }) => {
  const { activeTab, setActiveTab, setBookingCar, fleet, bookings } = useApp();

  const activeBookingsCount = bookings.filter(
    b => b.status !== 'Completed' && b.status !== 'Cancelled'
  ).length;

  const handleCenterAction = () => {
    // Open quick booking for the featured car or navigate to fleet
    if (fleet[0]) {
      setBookingCar(fleet[0]);
    } else {
      setActiveTab(2);
    }
  };

  return (
    <nav className={`${isEmbedded ? 'sticky bottom-0 left-0 right-0' : 'fixed bottom-0 left-0 right-0 md:max-w-md md:left-1/2 md:-translate-x-1/2'} z-30 bg-white/95 backdrop-blur-md border-t border-gray-100 shadow-[0_-8px_30px_rgba(80,56,237,0.08)] shrink-0 px-2 pb-[env(safe-area-inset-bottom)]`}>
      <div className="grid grid-cols-5 h-16 items-center max-w-lg mx-auto">
        {/* 1. Home */}
        <button
          onClick={() => setActiveTab(0)}
          className={`flex flex-col items-center justify-center relative py-1 transition-all ${
            activeTab === 0 ? 'text-[#5038ED]' : 'text-gray-400 hover:text-gray-700'
          }`}
        >
          <Home className={`w-5 h-5 ${activeTab === 0 ? 'stroke-[2.5px]' : 'stroke-2'}`} />
          <span className={`text-[10px] mt-1 ${activeTab === 0 ? 'font-bold text-[#5038ED]' : 'font-medium'}`}>
            Home
          </span>
          {activeTab === 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#5038ED] mt-0.5" />
          )}
        </button>

        {/* 2. Chat / AI Support */}
        <button
          onClick={() => setActiveTab(3)}
          className={`flex flex-col items-center justify-center relative py-1 transition-all ${
            activeTab === 3 ? 'text-[#5038ED]' : 'text-gray-400 hover:text-gray-700'
          }`}
        >
          <div className="relative">
            <MessageSquare className={`w-5 h-5 ${activeTab === 3 ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            <span className="absolute -top-0.5 -right-1 w-2 h-2 bg-emerald-500 rounded-full ring-2 ring-white" />
          </div>
          <span className={`text-[10px] mt-1 ${activeTab === 3 ? 'font-bold text-[#5038ED]' : 'font-medium'}`}>
            Chat
          </span>
          {activeTab === 3 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#5038ED] mt-0.5" />
          )}
        </button>

        {/* 3. Center Elevated (+) Action Button matching reference */}
        <div className="flex justify-center -mt-5">
          <button
            onClick={handleCenterAction}
            className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-[#4323DF] to-[#6347FD] text-white flex items-center justify-center shadow-[0_10px_25px_rgba(80,56,237,0.45)] hover:shadow-[0_14px_30px_rgba(80,56,237,0.6)] active:scale-95 transition-all cursor-pointer border-4 border-white"
            title="Book a Ride Now"
            aria-label="Book a Ride Now"
          >
            <Plus className="w-6 h-6 stroke-[3]" />
          </button>
        </div>

        {/* 4. Explore / Fleet */}
        <button
          onClick={() => setActiveTab(2)}
          className={`flex flex-col items-center justify-center relative py-1 transition-all ${
            activeTab === 2 ? 'text-[#5038ED]' : 'text-gray-400 hover:text-gray-700'
          }`}
        >
          <div className="relative">
            <Compass className={`w-5 h-5 ${activeTab === 2 ? 'stroke-[2.5px]' : 'stroke-2'}`} />
            {activeBookingsCount > 0 && (
              <span className="absolute -top-1 -right-2 bg-rose-500 text-white text-[8px] font-bold px-1 rounded-full">
                {activeBookingsCount}
              </span>
            )}
          </div>
          <span className={`text-[10px] mt-1 ${activeTab === 2 ? 'font-bold text-[#5038ED]' : 'font-medium'}`}>
            Explore
          </span>
          {activeTab === 2 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#5038ED] mt-0.5" />
          )}
        </button>

        {/* 5. Profile */}
        <button
          onClick={() => setActiveTab(4)}
          className={`flex flex-col items-center justify-center relative py-1 transition-all ${
            activeTab === 4 ? 'text-[#5038ED]' : 'text-gray-400 hover:text-gray-700'
          }`}
        >
          <User className={`w-5 h-5 ${activeTab === 4 ? 'stroke-[2.5px]' : 'stroke-2'}`} />
          <span className={`text-[10px] mt-1 ${activeTab === 4 ? 'font-bold text-[#5038ED]' : 'font-medium'}`}>
            Profile
          </span>
          {activeTab === 4 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#5038ED] mt-0.5" />
          )}
        </button>
      </div>
    </nav>
  );
};
