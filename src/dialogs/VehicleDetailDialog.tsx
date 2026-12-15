import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { Car, Review } from '../types';
import {
  X,
  Star,
  Users,
  Fuel,
  Gauge,
  CheckCircle,
  MessageCircle,
  ShieldCheck,
  Send
} from 'lucide-react';

interface VehicleDetailDialogProps {
  car: Car;
  onDismiss: () => void;
  onBookNow: (car: Car) => void;
}

export const VehicleDetailDialog: React.FC<VehicleDetailDialogProps> = ({
  car,
  onDismiss,
  onBookNow
}) => {
  const { reviews, addReview, userProfile } = useApp();
  const carReviews = reviews.filter(r => r.carId === car.id);

  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = reviewComment.trim();
    if (!cleaned) return;
    const newRev: Review = {
      id: `rev_${Date.now()}`,
      carId: car.id,
      customerName: userProfile.name && userProfile.name !== 'Guest Member' ? userProfile.name : 'Verified Passenger',
      rating: reviewRating,
      driverRating: reviewRating,
      comment: cleaned,
      dateText: 'Today',
      verifiedTrip: Boolean(userProfile.isLoggedIn)
    };
    addReview(newRev);
    setReviewComment('');
    setShowReviewForm(false);
    setReviewSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 flex flex-col">
        {/* Header / Car Image banner */}
        <div className="relative w-full h-56 sm:h-64 bg-[#F8F9FA] flex items-center justify-center p-4">
          <img
            src={car.imageUrl}
            alt={car.name}
            className="w-full h-full object-contain"
            onError={(e) => {
              (e.target as HTMLImageElement).src = '/images/car_corolla_altis.jpg';
            }}
          />

          {/* Close button */}
          <button
            onClick={onDismiss}
            className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 backdrop-blur-xs border border-gray-200 text-gray-700 flex items-center justify-center hover:bg-white shadow-xs"
          >
            <X className="w-4 h-4" />
          </button>

          {/* Badges */}
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {car.isPartnerCar ? (
              <span className="bg-emerald-800 text-white text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-xs">
                <ShieldCheck className="w-3 h-3" />
                Verified Partner Vehicle
              </span>
            ) : car.isFeatured ? (
              <span className="bg-[#132238] text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                Featured Fleet
              </span>
            ) : null}

            {car.category === 'Bullet Proof B6+' && (
              <span className="bg-rose-700 text-white text-[10px] font-bold px-2.5 py-1 rounded-full shadow-xs">
                🛡️ CEN B6+ Armored Certified
              </span>
            )}
          </div>
        </div>

        {/* Content Details */}
        <div className="p-4 sm:p-6 space-y-4 flex-1 font-['Plus_Jakarta_Sans'] not-italic">
          {/* Title and Rating */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-gray-900 leading-tight">
                {car.name}
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                {car.variant} • {car.make}
              </p>
            </div>
            <div className="text-right">
              <span className="text-lg font-black text-gray-900 block leading-tight">
                {car.tenHourRate > 0 ? `Rs. ${car.tenHourRate.toLocaleString()}` : car.priceDisplay}
              </span>
              <span className="text-[11px] text-gray-500 font-semibold">
                {car.rateType || "/ 10 Hours"}
              </span>
            </div>
          </div>

          {/* Specifications Pills */}
          <div className="grid grid-cols-4 gap-2 text-center text-xs">
            <div className="bg-gray-50 rounded-xl p-2.5">
              <Users className="w-4 h-4 text-gray-600 mx-auto mb-1" />
              <span className="text-[10px] text-gray-400 font-bold block uppercase">Seats</span>
              <span className="font-bold text-gray-800 block leading-tight">
                {Math.max(1, car.seats - 1)} Person
              </span>
              <span className="text-[10px] text-gray-500 font-semibold block leading-tight mt-0.5">
                with Driver {car.seats} person
              </span>
            </div>

            <div className="bg-gray-50 rounded-xl p-2.5">
              <Gauge className="w-4 h-4 text-gray-600 mx-auto mb-1" />
              <span className="text-[10px] text-gray-400 font-bold block uppercase">Engine</span>
              <span className="font-bold text-gray-800 truncate block">{car.engineSpec}</span>
            </div>

            <div className="bg-gray-50 rounded-xl p-2.5">
              <Fuel className="w-4 h-4 text-gray-600 mx-auto mb-1" />
              <span className="text-[10px] text-gray-400 font-bold block uppercase">Fuel</span>
              <span className="font-bold text-gray-800">{car.fuelType}</span>
            </div>

            <div className="bg-gray-50 rounded-xl p-2.5">
              <ShieldCheck className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
              <span className="text-[10px] text-gray-400 font-bold block uppercase">Service</span>
              <span className="font-bold text-emerald-700 text-[11px] truncate block">Chauffeur</span>
            </div>
          </div>

          {/* Description */}
          <div>
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-1">
              Vehicle Overview
            </h4>
            <p className="text-xs text-gray-600 leading-relaxed">
              {car.description || "Executive chauffeur-driven vehicle for corporate protocol, family tours, airport transfers, and intercity motorway travel across Pakistan."}
            </p>
          </div>

          {/* Features Checklist */}
          <div>
            <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider mb-2">
              Included Features
            </h4>
            <div className="grid grid-cols-2 gap-2 text-xs">
              {car.features.map((feature, idx) => (
                <div key={idx} className="flex items-center gap-2 text-gray-700">
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">{feature}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Reviews & Write Review */}
          <div className="pt-2 space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-gray-900 uppercase tracking-wider flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                Verified Passenger Feedback ({carReviews.length})
              </h4>
              <button
                type="button"
                onClick={() => {
                  setShowReviewForm(!showReviewForm);
                  setReviewSubmitted(false);
                }}
                className="text-[11px] font-bold text-[#5038ED] hover:underline cursor-pointer"
              >
                {showReviewForm ? 'Cancel' : '+ Write Review'}
              </button>
            </div>

            {reviewSubmitted && (
              <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl p-2 text-[11px] font-semibold">
                Thank you! Your review has been published.
              </div>
            )}

            {showReviewForm && (
              <form onSubmit={handleReviewSubmit} className="bg-gray-50 border border-gray-200 rounded-xl p-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-gray-700">Your Rating:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5 cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= reviewRating
                              ? 'fill-amber-400 text-amber-500'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your chauffeur & vehicle experience..."
                  rows={2}
                  required
                  maxLength={500}
                  className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs focus:outline-none focus:border-[#132238]"
                />
                <button
                  type="submit"
                  className="w-full py-2 rounded-lg bg-[#132238] text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Post Review</span>
                </button>
              </form>
            )}

            {carReviews.length > 0 && (
              <div className="space-y-2">
                {carReviews.slice(0, 3).map(rev => (
                  <div key={rev.id} className="bg-gray-50 p-2.5 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-gray-800">{rev.customerName}</span>
                      <span className="text-[10px] text-gray-400">{rev.dateText}</span>
                    </div>
                    <p className="text-gray-600 italic">"{rev.comment}"</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-gray-50 flex items-center gap-2">
          <a
            href={`https://wa.me/923152292493?text=Salam%20PAK%20E%20DRIVE!%20I%20am%20interested%20in%20${encodeURIComponent(car.name)}%20(${encodeURIComponent(car.priceDisplay)}).`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-3 px-3 rounded-xl border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-2xs"
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" />
            <span>WhatsApp Inquiry</span>
          </a>

          <button
            onClick={() => {
              onDismiss();
              onBookNow(car);
            }}
            className="flex-1 py-3 px-3 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs cursor-pointer"
          >
            <span>Book This Vehicle</span>
          </button>
        </div>
      </div>
    </div>
  );
};
