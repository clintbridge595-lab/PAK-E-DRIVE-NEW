import React from 'react';
import { Car } from '../types';
import { ShieldCheck, Star } from 'lucide-react';

interface CarCardProps {
  car: Car;
  onViewDetails: (car: Car) => void;
  onBookNow: (car: Car) => void;
}

export const CarCard: React.FC<CarCardProps> = ({ car, onViewDetails, onBookNow }) => {
  const rateDisplay = car.tenHourRate > 0
    ? `Rs. ${car.tenHourRate.toLocaleString()}`
    : car.priceDisplay || `Rs. ${car.dailyRate.toLocaleString()}/day`;

  const rateSubtext = car.tenHourRate > 0 ? '/ 10 hrs' : '/ day';

  return (
    <div
      onClick={() => onViewDetails(car)}
      className="group bg-white rounded-2xl border border-gray-100/90 overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.04)] hover:shadow-[0_12px_28px_rgba(80,56,237,0.12)] hover:border-[#5038ED]/30 transition-all duration-200 cursor-pointer flex flex-col justify-between"
    >
      <div>
        {/* Car Image with Badge */}
        <div className="relative w-full h-32 sm:h-36 bg-[#F8F9FD] flex items-center justify-center p-2 overflow-hidden">
          <img
            src={car.imageUrl}
            alt={car.name}
            className="w-full h-full object-contain transform group-hover:scale-105 transition-transform duration-300"
            loading="lazy"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/car_corolla_altis.jpg';
            }}
          />

          {/* Top-left Badge */}
          {car.isPartnerCar ? (
            <div className="absolute top-2 left-2 bg-emerald-600 text-white text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 shadow-xs">
              <ShieldCheck className="w-2.5 h-2.5" />
              <span>Verified Partner</span>
            </div>
          ) : car.isFeatured ? (
            <div className="absolute top-2 left-2 bg-[#5038ED] text-white text-[9px] font-bold px-2.5 py-0.5 rounded-full shadow-xs">
              Popular
            </div>
          ) : null}

          {/* Rating */}
          <div className="absolute bottom-1.5 right-2 bg-white/95 backdrop-blur-xs text-[10px] font-bold text-gray-800 px-2 py-0.5 rounded-full flex items-center gap-1 shadow-2xs border border-gray-100">
            <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-500" />
            <span>{car.rating.toFixed(1)}</span>
          </div>
        </div>

        {/* Content details */}
        <div className="p-3">
          {/* Line 1: Vehicle Name */}
          <h3 className="text-xs sm:text-sm font-bold text-gray-900 truncate leading-snug group-hover:text-[#5038ED] transition-colors">
            {car.name}
          </h3>

          {/* Line 2: Specs */}
          <p className="text-[11px] text-gray-400 font-medium mt-0.5 truncate">
            {car.make} • {car.transmission || 'Automatic'} • {car.seats} Seats
          </p>

          {/* Line 3: Pricing with highlighted rate */}
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-sm font-extrabold text-[#5038ED]">
              {rateDisplay}
            </span>
            <span className="text-[10px] font-semibold text-gray-400">
              {rateSubtext}
            </span>
          </div>

          {/* Line 4: Route info */}
          <p className="text-[10px] text-gray-500 truncate mt-1">
            {car.routeSnippet || `${car.fromCity} ➔ Local / Outstation`}
          </p>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="px-3 pb-3 pt-1 grid grid-cols-2 gap-1.5 border-t border-gray-50">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewDetails(car);
          }}
          className="w-full py-1.5 px-2 rounded-xl bg-gray-50 hover:bg-gray-100 text-gray-700 text-[11px] font-bold transition-colors text-center border border-gray-200/60"
        >
          Details
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBookNow(car);
          }}
          className="w-full py-1.5 px-2 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-[11px] font-bold transition-all text-center shadow-[0_4px_12px_rgba(113,103,215,0.35)] active:scale-95"
        >
          Book
        </button>
      </div>
    </div>
  );
};
