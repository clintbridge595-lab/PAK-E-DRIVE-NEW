import React, { useEffect, useState, useMemo } from 'react';
import { Booking } from '../types';
import {
  maskCnic,
  generateBookingOtp,
  OFFICIAL_EMAIL,
  OFFICIAL_PHONE_DISPLAY,
  OFFICIAL_TEL_URL,
  buildWhatsAppUrl,
  buildMailtoUrl
} from '../utils/security';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Calendar,
  Clock,
  Phone,
  ShieldCheck,
  KeyRound,
  Copy,
  Check,
  MessageCircle,
  Lock,
  Navigation,
  Mail,
  X
} from 'lucide-react';

interface BookingSuccessDialogProps {
  booking: Booking;
  onDismiss: () => void;
  onGoToBookings: () => void;
}

function buildBarcodeBars(seed: string): number[] {
  const bars: number[] = [];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = 0; i < 36; i += 1) {
    h = Math.imul(h ^ (i * 31 + 7), 16777619);
    const val = Math.abs(h >>> 0) % 4;
    bars.push(val === 0 ? 1 : val === 1 ? 2 : val === 2 ? 1.5 : 3);
  }
  return bars;
}

export const BookingSuccessDialog: React.FC<BookingSuccessDialogProps> = ({
  booking,
  onDismiss,
  onGoToBookings
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      confetti({
        particleCount: 85,
        spread: 68,
        origin: { y: 0.58 }
      });
    } catch {}
  }, []);

  const pickupOtp = useMemo(
    () => booking.pickupOtp || generateBookingOtp(booking.id, booking.createdAt || Date.now()),
    [booking.pickupOtp, booking.id, booking.createdAt]
  );

  const securityTag = booking.securityHash || `PED-${booking.id.replace(/[^A-Z0-9]/gi, '').slice(-8).toUpperCase()}`;
  const maskedCnic = maskCnic(booking.customerCnic);
  const barcodeBars = useMemo(
    () => buildBarcodeBars(`${booking.id}|${pickupOtp}|${securityTag}`),
    [booking.id, pickupOtp, securityTag]
  );

  const receiptText = [
    'PAK E DRIVE — Verified Booking Pass',
    `Ref: ${booking.id}`,
    `Security Hash: ${securityTag}`,
    `Pickup PIN: ${pickupOtp} (share with driver at pickup)`,
    `Vehicle: ${booking.carName}`,
    `Service Type: ${booking.tripType}`,
    `Route: ${booking.pickupCity} → ${booking.dropCity}`,
    `Pickup Address: ${booking.pickupAddress}`,
    `Drop Address: ${booking.dropAddress}`,
    `Schedule: ${booking.dateText} at ${booking.timeText}`,
    `Duration: ${booking.rentalDurationText}`,
    `Locked Total Fare: Rs. ${booking.totalEstimatedPrice.toLocaleString()}`,
    booking.promoCode && booking.discountAmount
      ? `Promo Applied: ${booking.promoCode} (-Rs. ${booking.discountAmount.toLocaleString()})`
      : null,
    `Passenger Name: ${booking.customerName}`,
    `Passenger Phone: ${booking.customerPhone}`,
    `Passenger CNIC: ${maskedCnic}`,
    booking.specialNote ? `Special Notes: ${booking.specialNote}` : null,
    `Assigned Chauffeur: ${booking.driverName} (${booking.vehiclePlateNumber})`
  ]
    .filter(Boolean)
    .join('\n');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(receiptText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const whatsappUrl = buildWhatsAppUrl(
    `Assalam-o-Alaikum PAK E DRIVE!\nPlease confirm dispatch for my new booking:\n\n${receiptText}`
  );
  const mailtoUrl = buildMailtoUrl(
    `PAK E DRIVE Booking ${booking.id} — ${booking.carName}`,
    `Assalam-o-Alaikum PAK E DRIVE,\n\nPlease confirm dispatch for my booking:\n\n${receiptText}`
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-md w-full max-h-[93vh] overflow-y-auto shadow-2xl border border-gray-200 relative">
        {/* Top Celebration Banner */}
        <div className="bg-gradient-to-br from-[#0F1B2E] via-[#132238] to-[#273d66] text-white p-5 rounded-t-3xl text-center relative">
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close booking pass"
            className="absolute right-3.5 top-3.5 w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-14 h-14 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 flex items-center justify-center mx-auto shadow-lg">
            <CheckCircle2 className="w-8 h-8 stroke-[2.5]" />
          </div>
          <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-emerald-300 mt-3">
            Verified Digital Boarding Pass
          </p>
          <h2 className="text-lg sm:text-xl font-black mt-1 leading-tight">
            Shukriya! Your Ride is Locked
          </h2>
          <p className="text-[11px] text-slate-300 mt-1 font-mono">
            Ref: <span className="font-bold text-white">{booking.id}</span>
          </p>
        </div>

        {/* 4-Digit Chauffeur Pickup Security PIN */}
        <div className="px-5 pt-4">
          <div className="bg-gradient-to-r from-indigo-950 via-[#1E2B58] to-indigo-900 rounded-2xl p-3.5 text-white flex items-center justify-between gap-3 shadow-md">
            <div className="text-left min-w-0">
              <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                <KeyRound className="w-3.5 h-3.5" />
                <span>Chauffeur Pickup PIN</span>
              </div>
              <p className="text-[10px] text-slate-300 mt-0.5 leading-snug">
                Share this OTP only when your driver arrives
              </p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {pickupOtp.split('').map((digit, idx) => (
                <span
                  key={`${digit}-${idx}`}
                  className="w-8 h-9 rounded-lg bg-white text-[#132238] font-black font-mono text-base flex items-center justify-center shadow-sm"
                >
                  {digit}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Itinerary Ticket Body */}
        <div className="px-5 py-4 space-y-3">
          <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200 text-left space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-slate-900 truncate">{booking.carName}</span>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded-full shrink-0">
                {booking.status}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-200">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase text-slate-400">From</p>
                <p className="font-bold text-slate-900 truncate">{booking.pickupCity}</p>
              </div>
              <div className="flex items-center gap-1 text-slate-400 shrink-0 px-1">
                <span className="w-6 border-t border-dashed border-slate-300" />
                <Navigation className="w-3.5 h-3.5 rotate-90 text-[#5038ED]" />
                <span className="w-6 border-t border-dashed border-slate-300" />
              </div>
              <div className="min-w-0 text-right">
                <p className="text-[10px] font-bold uppercase text-slate-400">To</p>
                <p className="font-bold text-slate-900 truncate">{booking.dropCity}</p>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-200">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {booking.dateText}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                {booking.timeText}
              </span>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-200">
              <span className="text-[11px] text-slate-500">Locked Total Fare</span>
              <span className="text-sm font-black text-emerald-800">
                Rs. {booking.totalEstimatedPrice.toLocaleString()}
              </span>
            </div>

            {booking.promoCode && booking.discountAmount ? (
              <div className="flex items-center justify-between text-[11px] text-emerald-700 font-bold">
                <span>Holiday Promo ({booking.promoCode})</span>
                <span>−Rs. {booking.discountAmount.toLocaleString()}</span>
              </div>
            ) : null}

            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1">
              <span>Passenger CNIC (Masked)</span>
              <span className="font-mono font-bold text-slate-700">{maskedCnic}</span>
            </div>
          </div>

          {/* Perforated Ticket Divider */}
          <div className="relative flex items-center py-1">
            <div className="w-4 h-8 rounded-r-full bg-slate-950/75 -ml-5 shrink-0" />
            <div className="flex-1 border-t-2 border-dashed border-gray-200 mx-1" />
            <div className="w-4 h-8 rounded-l-full bg-slate-950/75 -mr-5 shrink-0" />
          </div>

          {/* Chauffeur Dispatch Card */}
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-3 text-left text-xs text-blue-950 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="font-extrabold truncate">{booking.driverName}</p>
              <p className="text-[10px] text-blue-700">
                Verified Chauffeur • Plate <span className="font-mono font-bold">{booking.vehiclePlateNumber}</span>
              </p>
            </div>
            <a
              href={`tel:${booking.driverPhone}`}
              className="px-3 py-2 rounded-xl bg-white text-blue-800 border border-blue-200 shadow-2xs font-bold flex items-center gap-1 shrink-0 hover:bg-blue-100 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
          </div>

          {/* Tamper-Evident Security Hash Barcode */}
          <div className="bg-gray-50 border border-gray-200 rounded-2xl p-3 text-center space-y-1.5">
            <div className="flex items-center justify-center gap-1.5 text-[10px] font-bold text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Security Verified •</span>
              <span className="font-mono">{securityTag}</span>
              <Lock className="w-3 h-3 text-emerald-600" />
            </div>
            <div className="flex items-end justify-center gap-[2px] h-8 px-4 overflow-hidden">
              {barcodeBars.map((width, idx) => (
                <div
                  key={idx}
                  style={{ width: `${width * 2}px` }}
                  className={idx % 2 === 0 ? 'h-full bg-slate-900 rounded-[1px]' : 'h-4/5 bg-slate-400 rounded-[1px]'}
                />
              ))}
            </div>
          </div>

          {/* Primary WhatsApp Dispatch Action */}
          <div className="space-y-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black flex items-center justify-center gap-2 transition-colors shadow-lg"
            >
              <MessageCircle className="w-4 h-4 shrink-0" />
              <span>Send Booking on WhatsApp ({OFFICIAL_PHONE_DISPLAY})</span>
            </a>

            <div className="grid grid-cols-2 gap-2">
              <a
                href={mailtoUrl}
                className="py-2.5 px-3 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-900 text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#5038ED] shrink-0" />
                <span className="truncate">Email Booking</span>
              </a>
              <button
                type="button"
                onClick={handleCopy}
                className="py-2.5 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Pass Copied' : 'Copy Pass'}</span>
              </button>
            </div>

            <div className="text-center text-[10px] text-gray-500 pt-0.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
              <a href={OFFICIAL_TEL_URL} className="font-semibold text-gray-700 hover:underline">
                Call {OFFICIAL_PHONE_DISPLAY}
              </a>
              <span>•</span>
              <a href={`mailto:${OFFICIAL_EMAIL}`} className="font-semibold text-[#5038ED] hover:underline">
                {OFFICIAL_EMAIL}
              </a>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={onGoToBookings}
              className="w-full py-3 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs font-bold transition-colors shadow-md cursor-pointer"
            >
              View in My Bookings
            </button>
            <button
              type="button"
              onClick={onDismiss}
              className="w-full py-2 rounded-xl text-gray-500 hover:bg-gray-100 text-xs font-semibold cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
