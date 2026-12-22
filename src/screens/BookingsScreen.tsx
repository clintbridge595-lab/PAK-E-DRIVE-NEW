import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Booking } from '../types';
import { maskCnic, generateBookingOtp } from '../utils/security';
import {
  Ticket,
  Calendar,
  Clock,
  Phone,
  MessageCircle,
  Navigation,
  CheckCircle,
  XCircle,
  Car,
  KeyRound,
  ShieldCheck,
  Star
} from 'lucide-react';

export const BookingsScreen: React.FC = () => {
  const {
    bookings,
    cancelBooking,
    completeBooking,
    setReviewingBooking,
    setActiveTab,
    setShowLiveTracking,
    setConfirmedBooking
  } = useApp();
  const [selectedSubTab, setSelectedSubTab] = useState<0 | 1>(0); // 0: Active, 1: Past/Cancelled
  const [confirmingCancelId, setConfirmingCancelId] = useState<string | null>(null);

  const activeBookings = bookings.filter(
    b => b.status !== 'Completed' && b.status !== 'Cancelled'
  );
  const historyBookings = bookings.filter(
    b => b.status === 'Completed' || b.status === 'Cancelled'
  );

  const displayList = selectedSubTab === 0 ? activeBookings : historyBookings;

  const getStatusBadge = (status: Booking['status']) => {
    switch (status) {
      case 'Confirmed':
      case 'Completed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle className="w-3 h-3 text-emerald-600" />
            {status}
          </span>
        );
      case 'Driver Assigned':
      case 'On the Way':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <Car className="w-3 h-3 text-blue-600" />
            {status}
          </span>
        );
      case 'Requested':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3 h-3 text-amber-600" />
            Requested
          </span>
        );
      case 'Cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-200">
            <XCircle className="w-3 h-3 text-rose-600" />
            Cancelled
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-gray-100 text-gray-800">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="pb-24 px-3 sm:px-4 max-w-4xl mx-auto space-y-4 pt-2">
      {/* Header and tab switch */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
        <div>
          <h2 className="text-lg font-bold text-gray-900 leading-tight">
            My Bookings & Trips
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Track your chauffeur, ride itinerary, and past invoices
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-2 gap-2 mt-4 bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setSelectedSubTab(0)}
            className={`py-2 text-xs font-bold rounded-lg transition-colors ${
              selectedSubTab === 0
                ? 'bg-[#132238] text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Active ({activeBookings.length})
          </button>
          <button
            onClick={() => setSelectedSubTab(1)}
            className={`py-2 text-xs font-bold rounded-lg transition-colors ${
              selectedSubTab === 1
                ? 'bg-[#132238] text-white shadow-xs'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Past & Cancelled ({historyBookings.length})
          </button>
        </div>
      </div>

      {/* Bookings List */}
      {displayList.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
            <Ticket className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-gray-800">
            {selectedSubTab === 0 ? "No active bookings" : "No past trip history"}
          </h3>
          <p className="text-xs text-gray-500 max-w-xs mx-auto">
            {selectedSubTab === 0
              ? "Book a luxury chauffeur car or economy ride across Pakistan anytime."
              : "Completed and cancelled trips will appear here."}
          </p>
          <button
            onClick={() => setActiveTab(2)}
            className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#132238] text-white text-xs font-bold hover:bg-black transition-colors"
          >
            Browse Fleet Vehicles
          </button>
        </div>
      ) : (
        <div className="space-y-3.5">
          {displayList.map(booking => (
            <div
              key={booking.id}
              className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs space-y-3"
            >
              {/* Header row: ID, Car Name, Status */}
              <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-3">
                  <div className="w-14 h-14 bg-gray-50 rounded-xl border border-gray-100 flex items-center justify-center p-1 overflow-hidden shrink-0">
                    <img
                      src={booking.carImageUrl}
                      alt={booking.carName}
                      className="w-full h-full object-contain"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = '/images/car_corolla_altis.jpg';
                      }}
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                      {booking.id}
                    </span>
                    <h4 className="text-sm font-bold text-gray-900 leading-tight">
                      {booking.carName}
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {booking.tripType} • {booking.rentalDurationText}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {getStatusBadge(booking.status)}
                  <p className="text-sm font-black text-gray-900 mt-1">
                    Rs. {booking.totalEstimatedPrice.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Itinerary route visualizer */}
              <div className="bg-[#F8F9FA] rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-start gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-emerald-600 mt-1 shrink-0" />
                  <div className="flex-1">
                    <span className="text-[10px] text-gray-500 font-bold block uppercase">
                      Pickup: {booking.pickupCity}
                    </span>
                    <p className="text-xs font-semibold text-gray-800 truncate">
                      {booking.pickupAddress}
                    </p>
                  </div>
                </div>

                <div className="border-l-2 border-dashed border-gray-300 ml-1.25 h-3" />

                <div className="flex items-start gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-rose-600 mt-1 shrink-0" />
                  <div className="flex-1">
                    <span className="text-[10px] text-gray-500 font-bold block uppercase">
                      Drop-off: {booking.dropCity}
                    </span>
                    <p className="text-xs font-semibold text-gray-800 truncate">
                      {booking.dropAddress}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-4 pt-1 text-[11px] text-gray-600 border-t border-gray-200 mt-1">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-gray-400" />
                    {booking.dateText}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-gray-400" />
                    {booking.timeText}
                  </span>
                </div>
              </div>

              {/* Driver & vehicle protocol card */}
              <div className="flex items-center justify-between p-2.5 bg-gray-50 rounded-xl text-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-[#132238] text-white font-bold flex items-center justify-center text-xs">
                    {booking.driverName.charAt(0)}
                  </div>
                  <div>
                    <p className="font-bold text-gray-900 leading-none">
                      {booking.driverName} (Chauffeur)
                    </p>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      Plate: <span className="font-bold text-gray-700">{booking.vehiclePlateNumber}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${booking.driverPhone}`}
                    className="p-1.5 rounded-lg bg-white border border-gray-200 text-gray-700 hover:bg-gray-100"
                    title="Call Chauffeur"
                  >
                    <Phone className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={`https://wa.me/923152292493?text=Assalam-o-Alaikum!%20Inquiring%20about%20Booking%20${booking.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg bg-emerald-500 text-white hover:bg-emerald-600"
                    title="WhatsApp"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Security PIN & Masked CNIC Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-indigo-50/80 border border-indigo-200/80 text-[11px]">
                <div className="flex items-center gap-1.5 text-indigo-950 font-bold">
                  <KeyRound className="w-3.5 h-3.5 text-[#5038ED]" />
                  <span>Pickup PIN:</span>
                  <span className="font-mono tracking-widest bg-white border border-indigo-200 px-1.5 py-0.5 rounded-md text-[#132238] font-black">
                    {booking.pickupOtp || generateBookingOtp(booking.id, booking.createdAt || Date.now())}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="font-mono text-[10px]">
                    {booking.securityHash || maskCnic(booking.customerCnic)}
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center justify-between gap-2 pt-1 text-xs flex-wrap">
                {booking.status !== 'Cancelled' && booking.status !== 'Completed' ? (
                  <>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setConfirmedBooking(booking)}
                        className="flex items-center gap-1 text-[#5038ED] font-bold hover:underline cursor-pointer"
                      >
                        <Ticket className="w-3.5 h-3.5" />
                        Boarding Pass
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowLiveTracking(true)}
                        className="flex items-center gap-1 text-blue-700 font-bold hover:underline cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Track Live
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          completeBooking(booking.id);
                          setSelectedSubTab(1);
                        }}
                        className="flex items-center gap-1 text-emerald-700 font-bold hover:underline cursor-pointer"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        Mark Completed
                      </button>
                    </div>

                    {confirmingCancelId === booking.id ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmingCancelId(null)}
                          className="px-2.5 py-1 rounded-lg bg-gray-100 text-gray-700 font-semibold cursor-pointer"
                        >
                          Keep
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            cancelBooking(booking.id);
                            setConfirmingCancelId(null);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          Confirm Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmingCancelId(booking.id)}
                        className="text-rose-600 font-semibold hover:underline cursor-pointer"
                      >
                        Cancel Ride
                      </button>
                    )}
                  </>
                ) : booking.status === 'Completed' ? (
                  <div className="w-full flex flex-wrap items-center justify-between gap-2 pt-1">
                    {booking.reviewedAt ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        Rated {booking.customerRating || 5}★
                        {booking.driverRatingGiven ? ` (Driver ${booking.driverRatingGiven}★` : ''}
                        {booking.carConditionRatingGiven ? ` • Car ${booking.carConditionRatingGiven}★)` : ''}
                      </span>
                    ) : (
                      <span className="text-gray-500 text-[11px]">
                        How was your trip with {booking.driverName}?
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setReviewingBooking(booking)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-bold transition-colors cursor-pointer ${
                        booking.reviewedAt
                          ? 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                          : 'bg-[#5038ED] hover:bg-[#3f27d4] text-white shadow-xs'
                      }`}
                    >
                      <Star className={`w-3.5 h-3.5 ${booking.reviewedAt ? 'text-amber-500' : 'fill-amber-300 text-amber-300'}`} />
                      <span>{booking.reviewedAt ? 'Edit Review' : 'Rate Driver & Car'}</span>
                    </button>
                  </div>
                ) : (
                  <span className="text-gray-400 text-[11px]">
                    Booking closed • 24/7 Helpline +92 315 2292493
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
