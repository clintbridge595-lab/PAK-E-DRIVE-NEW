import React, { useEffect } from 'react';
import { Booking } from '../types';
import confetti from 'canvas-confetti';
import { CheckCircle2, Ticket, Calendar, Clock, MapPin, Phone, Car, X } from 'lucide-react';

interface BookingSuccessDialogProps {
  booking: Booking;
  onDismiss: () => void;
  onGoToBookings: () => void;
}

export const BookingSuccessDialog: React.FC<BookingSuccessDialogProps> = ({
  booking,
  onDismiss,
  onGoToBookings
}) => {
  useEffect(() => {
    try {
      confetti({
        particleCount: 70,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch {}
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-gray-200 text-center space-y-4 animate-in fade-in zoom-in-95 duration-200">
        {/* Success Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 className="w-9 h-9 stroke-[2.5]" />
        </div>

        <div>
          <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 uppercase">
            Booking Confirmed
          </span>
          <h2 className="text-xl font-black text-gray-900 mt-2">
            Shukriya! Your Ride is Booked
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Reference ID: <span className="font-bold text-gray-800">{booking.id}</span>
          </p>
        </div>

        {/* Vehicle and itinerary brief */}
        <div className="bg-[#F8F9FA] rounded-2xl p-3 border border-gray-200 text-left space-y-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-gray-900">
            <Car className="w-4 h-4 text-[#132238]" />
            <span>{booking.carName}</span>
          </div>

          <div className="flex items-center justify-between text-gray-600 pt-1 border-t border-gray-200">
            <span>{booking.pickupCity} ➔ {booking.dropCity}</span>
            <span className="font-bold text-gray-900">
              Rs. {booking.totalEstimatedPrice.toLocaleString()}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px] text-gray-500">
            <span>{booking.dateText} at {booking.timeText}</span>
            <span className="text-emerald-700 font-semibold">{booking.rentalDurationText}</span>
          </div>

          {booking.promoCode && booking.discountAmount ? (
            <div className="flex items-center justify-between text-[11px] text-emerald-700 font-bold pt-1 border-t border-gray-200">
              <span>Holiday Promo ({booking.promoCode})</span>
              <span>-Rs. {booking.discountAmount.toLocaleString()}</span>
            </div>
          ) : null}
        </div>

        {/* Chauffeur card */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-left text-xs text-blue-900 flex items-center justify-between">
          <div>
            <p className="font-bold">{booking.driverName} (Senior Chauffeur)</p>
            <p className="text-[11px] text-blue-700">Vehicle No: {booking.vehiclePlateNumber}</p>
          </div>
          <a
            href={`tel:${booking.driverPhone}`}
            className="p-2 rounded-lg bg-white text-blue-700 border border-blue-200 shadow-2xs font-bold flex items-center gap-1"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>Call</span>
          </a>
        </div>

        {/* Buttons */}
        <div className="space-y-2 pt-2">
          <button
            onClick={onGoToBookings}
            className="w-full py-2.5 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold transition-colors shadow-xs"
          >
            View in My Bookings
          </button>
          <button
            onClick={onDismiss}
            className="w-full py-2 rounded-xl text-gray-600 hover:bg-gray-100 text-xs font-semibold"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
