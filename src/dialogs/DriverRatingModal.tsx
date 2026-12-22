import React, { useState } from 'react';
import { Booking, Review } from '../types';
import { useApp } from '../context/AppContext';
import {
  sanitizeTextInput,
  OFFICIAL_PHONE_DISPLAY,
  buildWhatsAppUrl
} from '../utils/security';
import confetti from 'canvas-confetti';
import {
  X,
  Star,
  Car,
  UserCheck,
  CheckCircle2,
  MessageCircle,
  Send
} from 'lucide-react';

interface DriverRatingModalProps {
  booking: Booking;
  onDismiss: () => void;
}

const COMPLIMENT_TAGS = [
  'On Time',
  'Polite Chauffeur',
  'Smooth Driving',
  'Cold AC',
  'Spotless Car',
  'Safe Motorway Speed'
];

const RATING_LABELS: Record<number, string> = {
  1: 'Needs Improvement',
  2: 'Below Average',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent!'
};

export const DriverRatingModal: React.FC<DriverRatingModalProps> = ({
  booking,
  onDismiss
}) => {
  const { submitBookingReview, userProfile } = useApp();

  const [driverRating, setDriverRating] = useState<number>(booking.driverRatingGiven || 5);
  const [carConditionRating, setCarConditionRating] = useState<number>(
    booking.carConditionRatingGiven || 5
  );
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [comment, setComment] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const overallRating = Number(((driverRating + carConditionRating) / 2).toFixed(1));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanComment = sanitizeTextInput(comment, 450);
    const combinedComment =
      cleanComment ||
      (selectedTags.length > 0
        ? `Rated ${overallRating}/5 — ${selectedTags.join(', ')}.`
        : `Smooth trip with ${booking.driverName} in ${booking.carName}.`);

    const review: Review = {
      id: `rev_${booking.id}_${Date.now()}`,
      carId: booking.carId,
      bookingId: booking.id,
      driverName: booking.driverName,
      customerName: booking.customerName || userProfile.name || 'Verified Passenger',
      rating: overallRating,
      driverRating,
      carConditionRating,
      tags: selectedTags,
      comment: combinedComment,
      dateText: 'Just now',
      verifiedTrip: true
    };

    submitBookingReview(booking.id, review);
    setSubmitted(true);
    try {
      confetti({
        particleCount: 55,
        spread: 60,
        origin: { y: 0.6 }
      });
    } catch {}
  };

  const feedbackWhatsAppUrl = buildWhatsAppUrl(
    [
      'Assalam-o-Alaikum PAK E DRIVE!',
      `Trip Review for Booking ${booking.id}`,
      `Vehicle: ${booking.carName}`,
      `Chauffeur: ${booking.driverName}`,
      `Driver Rating: ${driverRating}/5`,
      `Car Condition: ${carConditionRating}/5`,
      selectedTags.length > 0 ? `Highlights: ${selectedTags.join(', ')}` : null,
      comment.trim() ? `Feedback: ${comment.trim()}` : null
    ]
      .filter(Boolean)
      .join('\n')
  );

  const renderStars = (
    value: number,
    onChange: (val: number) => void,
    labelPrefix: string
  ) => (
    <div className="flex items-center gap-1.5">
      {[1, 2, 3, 4, 5].map((star) => {
        const active = star <= value;
        return (
          <button
            key={star}
            type="button"
            aria-label={`${labelPrefix} ${star} stars`}
            onClick={() => onChange(star)}
            className="p-1 transition-transform active:scale-90 cursor-pointer"
          >
            <Star
              className={`w-7 h-7 transition-colors ${
                active
                  ? 'fill-amber-400 text-amber-400'
                  : 'text-gray-300 hover:text-amber-300'
              }`}
            />
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#132238] via-[#1E2B58] to-[#5038ED] text-white p-5 rounded-t-3xl relative">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close rating modal"
            className="absolute right-3.5 top-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
          <p className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
            Trip Completed • {booking.id}
          </p>
          <h3 className="text-lg font-black mt-0.5 leading-tight">
            {submitted ? 'Shukriya for Your Rating!' : 'Rate Chauffeur & Car Condition'}
          </h3>
          <p className="text-xs text-slate-200 mt-0.5">
            {booking.pickupCity} → {booking.dropCity} • {booking.carName}
          </p>
        </div>

        {submitted ? (
          <div className="p-6 text-center space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-black text-gray-900">
                Overall Rating: {overallRating} / 5.0 ★
              </p>
              <p className="text-xs text-gray-600">
                Chauffeur: <span className="font-bold">{driverRating}★</span> • Car Condition:{' '}
                <span className="font-bold">{carConditionRating}★</span>
              </p>
              <p className="text-xs text-gray-500 pt-1">
                Your verified review is now saved and visible on {booking.carName}.
              </p>
            </div>

            <div className="space-y-2 pt-1">
              <a
                href={feedbackWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Share Feedback on WhatsApp ({OFFICIAL_PHONE_DISPLAY})</span>
              </a>
              <button
                type="button"
                onClick={onDismiss}
                className="w-full py-2.5 rounded-xl bg-[#132238] hover:bg-black text-white text-xs font-bold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 space-y-4">
            {/* Chauffeur & Vehicle Preview */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 border border-gray-200">
              <div className="w-12 h-12 rounded-xl bg-white border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
                <img
                  src={booking.carImageUrl}
                  alt={booking.carName}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/car_corolla_altis.jpg';
                  }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-gray-900 truncate">
                  {booking.driverName}
                </p>
                <p className="text-[11px] text-gray-500 truncate">
                  Verified Chauffeur • Plate{' '}
                  <span className="font-mono font-bold text-gray-700">
                    {booking.vehiclePlateNumber}
                  </span>
                </p>
              </div>
              <span className="text-xs font-black px-2.5 py-1 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                {overallRating} ★
              </span>
            </div>

            {/* 1. Chauffeur Rating */}
            <div className="p-3.5 rounded-2xl border border-indigo-100 bg-indigo-50/50 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-indigo-950 flex items-center gap-1.5">
                  <UserCheck className="w-4 h-4 text-[#5038ED]" />
                  Chauffeur Service
                </span>
                <span className="text-[11px] font-bold text-[#5038ED]">
                  {RATING_LABELS[driverRating]}
                </span>
              </div>
              <div className="flex justify-center">
                {renderStars(driverRating, setDriverRating, 'Rate chauffeur')}
              </div>
            </div>

            {/* 2. Car Condition Rating */}
            <div className="p-3.5 rounded-2xl border border-emerald-100 bg-emerald-50/50 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-emerald-950 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-emerald-600" />
                  Car Condition &amp; AC
                </span>
                <span className="text-[11px] font-bold text-emerald-700">
                  {RATING_LABELS[carConditionRating]}
                </span>
              </div>
              <div className="flex justify-center">
                {renderStars(carConditionRating, setCarConditionRating, 'Rate car condition')}
              </div>
            </div>

            {/* Quick Compliment Tags */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold text-gray-700">What went well?</p>
              <div className="flex flex-wrap gap-1.5">
                {COMPLIMENT_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#5038ED] text-white border-[#5038ED]'
                          : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Written Review */}
            <div>
              <label className="text-[11px] font-bold text-gray-700 block mb-1">
                Write a Review <span className="font-normal text-gray-400">(Optional)</span>
              </label>
              <textarea
                rows={3}
                maxLength={450}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience with the chauffeur, AC cooling, punctuality, and cleanliness..."
                className="w-full p-2.5 rounded-xl bg-gray-50 border border-gray-200 text-xs focus:outline-none focus:border-[#5038ED] resize-none"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#5038ED] hover:bg-[#3f27d4] text-white text-xs font-black flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
            >
              <Send className="w-4 h-4" />
              <span>Submit Verified Review</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
