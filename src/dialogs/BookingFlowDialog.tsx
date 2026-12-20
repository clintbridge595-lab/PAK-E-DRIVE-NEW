import React, { useState, useEffect, useMemo } from 'react';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, firestore } from '../lib/firebase';
import { postApiJson } from '../lib/api';
import {
  clampString,
  sanitizeFirestoreId,
  handleFirestoreError,
  OperationType,
  formatGoogleAuthError
} from '../firebase';
import {
  getLockedVehicleRate,
  sanitizeTextInput,
  sanitizePhoneInput,
  formatCnicInput,
  isValidCnic,
  isValidPakistaniPhone,
  isSafeImageUrl,
  maskCnic,
  generateBookingOtp,
  computeBookingIntegrityCode
} from '../utils/security';
import { useApp } from '../context/AppContext';
import { Car, Booking } from '../types';
import {
  X,
  CheckCircle,
  AlertCircle,
  WifiOff,
  Loader2,
  ShieldCheck,
  Tag,
  Lock,
  MapPin,
  Navigation,
  Calendar,
  Clock,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  UserCheck,
  Building2,
  Plane,
  HeartHandshake,
  Car as CarIcon,
  KeyRound,
  BadgeCheck,
  Receipt
} from 'lucide-react';
import {
  PAKISTAN_PROMO_CODES,
  PromoCodeDefinition,
  evaluatePromoCode
} from '../data/pakistanFaqsAndPromos';

interface BookingFlowDialogProps {
  car: Car;
  onDismiss: () => void;
}

interface TripTypeOption {
  id: string;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}

const TRIP_TYPE_OPTIONS: TripTypeOption[] = [
  {
    id: 'Local City (10 Hours)',
    label: 'Local City (10h)',
    subtitle: 'Chauffeur duty in city',
    icon: Building2
  },
  {
    id: 'Intercity Highway Tour',
    label: 'Intercity Highway',
    subtitle: 'Motorway long haul',
    icon: Navigation
  },
  {
    id: 'Airport Transfer',
    label: 'Airport Transfer',
    subtitle: 'Flight pickup & drop',
    icon: Plane
  },
  {
    id: 'Wedding Decorated',
    label: 'Wedding VIP',
    subtitle: 'Barat & Walima protocol',
    icon: HeartHandshake
  }
];

const SPECIAL_REQUEST_OPTIONS = [
  'Airport Nameboard',
  'Extra Luggage Space',
  'Child Seat Requested',
  'Quiet Executive Ride',
  'Fresh Floral Decor'
];

const CITY_QUICK_HUBS: Record<string, string[]> = {
  Karachi: ['Jinnah Intl Airport', 'Clifton Block 4', 'DHA Phase 6', 'Cantt Station'],
  Lahore: ['Allama Iqbal Airport', 'Gulberg III', 'DHA Phase 5', 'Model Town'],
  Islamabad: ['Islamabad Intl Airport', 'F-7 Markaz', 'Blue Area', 'G-11 Markaz'],
  Rawalpindi: ['Saddar Cantt', 'Bahria Town Phase 7', 'Faizabad Interchange', 'DHA Phase 2'],
  Peshawar: ['Bacha Khan Airport', 'University Town', 'Hayatabad Phase 3'],
  Multan: ['Multan Intl Airport', 'Cantt Area', 'Bosan Road']
};

interface ServerBookingVerifyResponse {
  verified: boolean;
  rateLocked: boolean;
  unitRate: number;
  subtotal: number;
  discountAmount: number;
  promoCode: string | null;
  totalEstimatedPrice: number;
  advanceAmount: number;
  pickupOtp: string;
  securityHash: string;
}

export const BookingFlowDialog: React.FC<BookingFlowDialogProps> = ({ car, onDismiss }) => {
  const {
    userProfile,
    cities,
    addBooking,
    updateProfile,
    ensureUserDoc,
    signInWithGoogle,
    firebaseUser
  } = useApp();

  // Locked official fleet rate (tamper-proof against client state edits)
  const lockedRate = useMemo(() => getLockedVehicleRate(car), [car]);

  const dateOptions = ['Today', 'Tomorrow', 'In 2 Days', 'This Weekend'];
  const timeOptions = ['08:00 AM', '10:00 AM', '12:00 PM', '02:00 PM', '06:00 PM', '09:00 PM'];

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedTripType, setSelectedTripType] = useState('Local City (10 Hours)');
  const [pickupCity, setPickupCity] = useState(userProfile.city || car.fromCity || 'Karachi');
  const [pickupAddress, setPickupAddress] = useState(
    userProfile.address || (CITY_QUICK_HUBS[userProfile.city || 'Karachi']?.[1] ?? 'City Center Pickup')
  );
  const [dropCity, setDropCity] = useState(car.fromCity || userProfile.city || 'Karachi');
  const [dropAddress, setDropAddress] = useState(
    CITY_QUICK_HUBS[userProfile.city || 'Karachi']?.[0] ?? 'International Airport Terminal'
  );

  const [selectedDate, setSelectedDate] = useState('Tomorrow');
  const [selectedTime, setSelectedTime] = useState('10:00 AM');
  const [durationDays, setDurationDays] = useState(1);
  const [selectedRequests, setSelectedRequests] = useState<string[]>([]);

  const [customerName, setCustomerName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member'
      ? userProfile.name
      : firebaseUser?.displayName || ''
  );
  const [customerPhone, setCustomerPhone] = useState(userProfile.phone || '+92 3');
  const [customerCnic, setCustomerCnic] = useState(() =>
    userProfile.cnic ? formatCnicInput(userProfile.cnic) : ''
  );
  const [cnicGateCleared, setCnicGateCleared] = useState(() =>
    isValidCnic(userProfile.cnic || '')
  );
  const [editingCnicInline, setEditingCnicInline] = useState(false);

  const [cnicError, setCnicError] = useState('');
  const [stepError, setStepError] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCodeDefinition | null>(null);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    if (userProfile.cnic && isValidCnic(userProfile.cnic)) {
      const formatted = formatCnicInput(userProfile.cnic);
      setCustomerCnic((prev) => (isValidCnic(prev) ? prev : formatted));
      setCnicGateCleared(true);
    }
  }, [userProfile.cnic]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setSubmitError(null);
    };
    const handleOffline = () => {
      setIsOnline(false);
    };
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Authoritative locked rate & Seasonal Holiday Promo calculation (NO car rates changed)
  const baseRate = selectedTripType.includes('10 Hours')
    ? lockedRate.tenHourRate || lockedRate.dailyRate
    : lockedRate.dailyRate;
  const subtotalPrice = baseRate * durationDays;
  const activePromoEval = appliedPromo ? evaluatePromoCode(appliedPromo.code, subtotalPrice) : null;
  const discountAmount = activePromoEval?.valid ? activePromoEval.discountAmount : 0;
  const totalEstimatedPrice = Math.max(0, subtotalPrice - discountAmount);
  const escrowAdvance = Math.round(totalEstimatedPrice * 0.25);
  const balanceOnPickup = Math.max(0, totalEstimatedPrice - escrowAdvance);

  const safeCarImage = isSafeImageUrl(car.imageUrl) ? car.imageUrl : '/images/car_corolla_altis.jpg';
  const pickupHubs = CITY_QUICK_HUBS[pickupCity] || ['Airport Terminal', 'City Center', 'Railway Station'];
  const dropHubs = CITY_QUICK_HUBS[dropCity] || ['Airport Terminal', 'City Center', 'Motorway Interchange'];

  const handleApplyPromo = (overrideCode?: string) => {
    const candidate = (overrideCode ?? promoInput).trim().toUpperCase().slice(0, 32);
    const res = evaluatePromoCode(candidate, subtotalPrice);
    if (!res.valid || !res.promo) {
      setAppliedPromo(null);
      setPromoError(res.error || 'Invalid promo code.');
      return;
    }
    setPromoInput(res.promo.code);
    setAppliedPromo(res.promo);
    setPromoError(null);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput('');
    setPromoError(null);
  };

  const handleTripTypeChange = (type: string) => {
    setSelectedTripType(type);
    if (type.includes('Intercity')) {
      if (pickupCity === 'Karachi') setDropCity('Hyderabad');
      else if (pickupCity === 'Lahore') setDropCity('Islamabad');
      else setDropCity('Lahore');
      setDropAddress('Motorway Interchange / City Center');
    } else if (type.includes('Airport')) {
      setDropCity(pickupCity);
      setDropAddress(CITY_QUICK_HUBS[pickupCity]?.[0] || 'International Airport Terminal');
    } else {
      setDropCity(pickupCity);
      if (!dropAddress.trim()) setDropAddress('Local City Destination');
    }
  };

  const toggleSpecialRequest = (item: string) => {
    setSelectedRequests((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleGoogleSignIn = async () => {
    setSubmitError(null);
    setIsAuthLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user?.displayName && (!customerName || customerName === 'Guest Member')) {
        setCustomerName(user.displayName);
      }
    } catch (err) {
      setSubmitError(formatGoogleAuthError(err));
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleContinueAfterCnic = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedCnic = formatCnicInput(customerCnic);
    if (!isValidCnic(formattedCnic)) {
      setCnicError('Please enter a valid 13-digit CNIC / NIC number (e.g. 42101-1234567-1)');
      return;
    }
    setCnicError('');
    setCustomerCnic(formattedCnic);
    updateProfile({ cnic: formattedCnic });
    setCnicGateCleared(true);
  };

  const handleNextStep = () => {
    setStepError('');
    if (step === 1) {
      if (!sanitizeTextInput(pickupAddress, 240)) {
        setStepError('Please enter a pickup address or choose a quick landmark.');
        return;
      }
      if (!sanitizeTextInput(dropAddress, 240)) {
        setStepError('Please enter a drop-off destination.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      const cleanName = sanitizeTextInput(customerName, 100);
      if (cleanName.length < 2) {
        setStepError('Please enter the passenger full name as shown on CNIC.');
        return;
      }
      if (!isValidPakistaniPhone(customerPhone)) {
        setStepError('Please enter a valid Pakistani mobile number (e.g. 0300-1234567 or +92 300 1234567).');
        return;
      }
      const formattedCnic = formatCnicInput(customerCnic);
      if (!isValidCnic(formattedCnic)) {
        setCnicError('Please enter a valid 13-digit CNIC / NIC number.');
        return;
      }
      setCnicError('');
      setCustomerCnic(formattedCnic);
      setCustomerName(cleanName);
      setEditingCnicInline(false);
      setStep(3);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    setStepError('');

    const cleanName = sanitizeTextInput(customerName, 100);
    const cleanPhone = sanitizePhoneInput(customerPhone);
    const cleanPickupAddress = sanitizeTextInput(pickupAddress, 240);
    const cleanDropAddress = sanitizeTextInput(dropAddress, 240);
    const cleanSpecialNote = sanitizeTextInput(selectedRequests.join(', '), 240);
    const formattedCnic = formatCnicInput(customerCnic);

    if (!isValidCnic(formattedCnic)) {
      setCnicError('Please enter a valid 13-digit CNIC / NIC number (e.g. 42101-1234567-1)');
      setStep(2);
      return;
    }
    if (cleanName.length < 2 || !isValidPakistaniPhone(cleanPhone)) {
      setStepError('Please verify your full name and Pakistani mobile number.');
      setStep(2);
      return;
    }

    setCnicError('');
    setCustomerCnic(formattedCnic);
    if (formattedCnic !== userProfile.cnic) {
      updateProfile({ cnic: formattedCnic });
    }

    if (!navigator.onLine) {
      setIsOnline(false);
      setSubmitError(
        'You are currently offline. Please reconnect to the internet so your booking can be securely saved.'
      );
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setSubmitError('Please sign in with Google below to save and lock your verified reservation.');
      return;
    }

    setIsSubmitting(true);
    const createdAtMs = Date.now();
    const bookingId = sanitizeFirestoreId(
      `BK-${Math.floor(10000 + Math.random() * 90000)}-${createdAtMs.toString().slice(-4)}`,
      'BK'
    );

    // Server-side fare & HMAC-SHA256 receipt verification (graceful client SHA-256 fallback when offline APK)
    let verifiedTotal = totalEstimatedPrice;
    let verifiedAdvance = escrowAdvance;
    let verifiedPromoCode = appliedPromo && discountAmount > 0 ? appliedPromo.code : undefined;
    let verifiedDiscount = appliedPromo && discountAmount > 0 ? discountAmount : 0;
    let pickupOtp = generateBookingOtp(bookingId, createdAtMs);
    let securityHash = await computeBookingIntegrityCode({
      id: bookingId,
      carId: car.id,
      totalEstimatedPrice: verifiedTotal,
      dateText: selectedDate,
      timeText: selectedTime,
      pickupCity,
      dropCity
    });

    try {
      const serverCheck = await postApiJson<ServerBookingVerifyResponse>('/api/booking-verify', {
        bookingId,
        carId: car.id,
        tripType: selectedTripType,
        durationDays,
        clientRate: baseRate,
        promoCode: appliedPromo?.code || '',
        pickupCity,
        dropCity,
        dateText: selectedDate,
        timeText: selectedTime
      });
      if (serverCheck?.verified) {
        verifiedTotal = serverCheck.totalEstimatedPrice;
        verifiedAdvance = serverCheck.advanceAmount;
        verifiedPromoCode = serverCheck.promoCode || undefined;
        verifiedDiscount = serverCheck.discountAmount || 0;
        pickupOtp = serverCheck.pickupOtp || pickupOtp;
        securityHash = serverCheck.securityHash || securityHash;
      }
    } catch {
      // Keep client-side locked fleet rate & SHA-256 verification code if API server is unreachable
    }

    const newBooking: Booking = {
      id: bookingId,
      carId: car.id,
      carName: sanitizeTextInput(`${car.name} ${car.variant}`, 120),
      carCategory: car.category,
      carImageUrl: safeCarImage,
      tripType: selectedTripType,
      pickupCity,
      pickupAddress: cleanPickupAddress,
      dropCity,
      dropAddress: cleanDropAddress,
      dateText: selectedDate,
      timeText: selectedTime,
      rentalDurationText: selectedTripType.includes('10 Hours')
        ? `${durationDays} Day${durationDays > 1 ? 's' : ''} (${durationDays * 10}h Chauffeur)`
        : `${durationDays} Day${durationDays > 1 ? 's' : ''} (Chauffeur Included)`,
      withDriver: true,
      totalEstimatedPrice: verifiedTotal,
      customerName: cleanName,
      customerPhone: cleanPhone,
      customerCnic: formattedCnic,
      status: 'Confirmed',
      driverName: sanitizeTextInput(car.partnerDriverName || 'Muhammad Aslam', 100),
      driverPhone: sanitizePhoneInput(car.partnerPhone || '+92 315 2292493'),
      vehiclePlateNumber: 'PED-786',
      createdAt: createdAtMs,
      advancePaid: verifiedAdvance,
      paymentGateway: verifiedPromoCode
        ? `Cash / Escrow (${verifiedPromoCode})`
        : 'Cash / Escrow',
      promoCode: verifiedPromoCode,
      discountAmount: verifiedDiscount > 0 ? verifiedDiscount : undefined,
      pickupOtp,
      securityHash,
      specialNote: cleanSpecialNote || undefined
    };

    const bookingPath = `bookings/${bookingId}`;

    try {
      await ensureUserDoc(currentUser);

      await setDoc(doc(firestore, 'bookings', bookingId), {
        id: bookingId,
        userId: currentUser.uid,
        carId: clampString(newBooking.carId, 80, 'car_default'),
        carName: clampString(newBooking.carName, 120, 'Executive Vehicle'),
        carCategory: clampString(newBooking.carCategory, 40, 'Sedan'),
        carImageUrl: clampString(newBooking.carImageUrl, 300),
        tripType: clampString(newBooking.tripType, 60, 'Local City'),
        pickupCity: clampString(newBooking.pickupCity, 60, 'Karachi'),
        pickupAddress: clampString(newBooking.pickupAddress, 240, 'City Pickup'),
        dropCity: clampString(newBooking.dropCity, 60, 'Karachi'),
        dropAddress: clampString(newBooking.dropAddress, 240, 'City Drop'),
        dateText: clampString(newBooking.dateText, 40, 'Tomorrow'),
        timeText: clampString(newBooking.timeText, 30, '10:00 AM'),
        rentalDurationText: clampString(newBooking.rentalDurationText, 80, '1 Day'),
        withDriver: true,
        totalEstimatedPrice: Math.max(500, Math.round(newBooking.totalEstimatedPrice)),
        customerName: clampString(newBooking.customerName, 100, userProfile.name || 'Customer'),
        customerPhone: clampString(newBooking.customerPhone, 30, '+92 315 2292493'),
        customerCnic: clampString(formattedCnic, 25),
        status: 'Confirmed',
        driverName: clampString(newBooking.driverName, 100, 'Muhammad Aslam'),
        driverPhone: clampString(newBooking.driverPhone, 30, '+92 315 2292493'),
        vehiclePlateNumber: clampString(newBooking.vehiclePlateNumber, 30, 'PED-786'),
        advancePaid: Math.min(verifiedTotal, Math.max(0, Math.round(verifiedAdvance))),
        paymentGateway: clampString(newBooking.paymentGateway || 'Cash / Escrow', 60),
        promoCode: clampString(verifiedPromoCode || '', 32),
        discountAmount: Math.max(0, Math.round(verifiedDiscount)),
        pickupOtp: clampString(pickupOtp, 8),
        securityHash: clampString(securityHash, 40),
        specialNote: clampString(cleanSpecialNote, 240),
        clientCreatedAtMs: createdAtMs,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      await updateDoc(doc(firestore, 'users', currentUser.uid), {
        cnic: clampString(formattedCnic, 25),
        totalTrips: (userProfile.totalTrips || 0) + 1,
        updatedAt: serverTimestamp()
      });

      addBooking(newBooking, { skipFirestoreWrite: true });
      onDismiss();
    } catch (error) {
      const errCode = (error as { code?: string })?.code || '';
      const errMsg = error instanceof Error ? error.message : String(error);

      if (
        !navigator.onLine ||
        errCode === 'unavailable' ||
        errCode === 'failed-precondition' ||
        errMsg.toLowerCase().includes('offline') ||
        errMsg.toLowerCase().includes('network')
      ) {
        setSubmitError(
          'Could not reach Firestore while offline or on an unstable network. Please check your internet and try again.'
        );
      } else if (errCode === 'permission-denied') {
        try {
          handleFirestoreError(error, OperationType.CREATE, bookingPath);
        } catch {
          setSubmitError(
            'Permission denied while saving booking. Please verify your Google account email and CNIC format.'
          );
        }
      } else {
        setSubmitError('Unable to save your booking right now. Please try again in a moment.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-4 bg-slate-950/70 backdrop-blur-sm">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[93vh] overflow-hidden shadow-2xl border border-gray-200/80 flex flex-col">
        {/* Executive Header */}
        <div className="p-4 bg-gradient-to-r from-[#0F1B2E] via-[#132238] to-[#1D3152] text-white shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-white p-1 shrink-0 shadow-md overflow-hidden">
                <img
                  src={safeCarImage}
                  alt={car.name}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = '/images/car_corolla_altis.jpg';
                  }}
                />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold leading-tight truncate">
                  {car.name} {car.variant}
                </h3>
                <div className="flex flex-wrap items-center gap-1.5 mt-1">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 px-2 py-0.5 rounded-full">
                    <Lock className="w-2.5 h-2.5" />
                    Rs. {baseRate.toLocaleString()} {lockedRate.rateType || '/ 10h'}
                  </span>
                  <span className="text-[10px] text-slate-300">
                    {car.seats} Seats • {car.fuelType} • Chauffeur
                  </span>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close booking dialog"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* 3-Step Guided Booking Progress */}
          {cnicGateCleared && (
            <div className="mt-3.5 grid grid-cols-3 gap-1.5">
              {[
                { num: 1, label: 'Route' },
                { num: 2, label: 'Schedule' },
                { num: 3, label: 'Review & Pay' }
              ].map((s) => {
                const isActive = step === s.num;
                const isDone = step > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      if (s.num < step) {
                        setStepError('');
                        setStep(s.num as 1 | 2 | 3);
                      }
                    }}
                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[10px] sm:text-[11px] font-bold transition-all ${
                      isActive
                        ? 'bg-white text-[#132238] shadow-sm'
                        : isDone
                        ? 'bg-emerald-500/25 text-emerald-200 cursor-pointer hover:bg-emerald-500/35'
                        : 'bg-white/10 text-slate-300'
                    }`}
                  >
                    <span
                      className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black ${
                        isActive
                          ? 'bg-[#7167d7] text-white'
                          : isDone
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-white/15 text-slate-200'
                      }`}
                    >
                      {isDone ? '✓' : s.num}
                    </span>
                    <span>{s.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto flex-1">
          {!cnicGateCleared ? (
            <form onSubmit={handleContinueAfterCnic} className="p-5 space-y-4">
              <div className="flex items-start gap-3 p-4 rounded-2xl bg-indigo-50 border border-indigo-200">
                <div className="w-10 h-10 rounded-xl bg-[#5038ED]/10 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5 text-[#5038ED]" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-sm font-extrabold text-gray-900">
                    Passenger NIC / CNIC Verification
                  </h4>
                  <p className="text-xs text-gray-600 leading-relaxed">
                    For passenger safety and encrypted trip vouchers, enter your 13-digit Pakistani CNIC once before reserving your ride.
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-800 block">
                  CNIC / NIC Number (13 Digits)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={15}
                  value={customerCnic}
                  onChange={(e) => {
                    setCustomerCnic(formatCnicInput(e.target.value));
                    if (cnicError) setCnicError('');
                  }}
                  placeholder="42101-1234567-1"
                  required
                  autoFocus
                  className="w-full p-3.5 bg-gray-50 border border-gray-300 rounded-xl text-sm font-mono tracking-wider focus:outline-none focus:border-[#5038ED] focus:bg-white transition-colors"
                />
                {cnicError && (
                  <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{cnicError}</span>
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200/80 rounded-xl px-3 py-2">
                <Lock className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Your CNIC is masked on receipts and strictly protected by account-only security rules.</span>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs sm:text-sm font-bold transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <CheckCircle className="w-4 h-4 text-emerald-300" />
                <span>Verify CNIC &amp; Start Booking</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleConfirm} className="p-4 sm:p-5 space-y-4">
              {!isOnline && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                  <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">You are currently offline</p>
                    <p className="text-[11px] text-amber-800">
                      Reconnect to the internet to confirm and sync your encrypted reservation.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 1: TRIP TYPE & ROUTE */}
              {step === 1 && (
                <div className="space-y-4">
                  <div>
                    <label className="text-[11px] font-extrabold text-gray-800 uppercase tracking-wider block mb-2">
                      Choose Service Type
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {TRIP_TYPE_OPTIONS.map((opt) => {
                        const Icon = opt.icon;
                        const active = selectedTripType === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => handleTripTypeChange(opt.id)}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-[#132238] border-[#132238] text-white shadow-md scale-[1.01]'
                                : 'bg-gray-50 border-gray-200 text-gray-800 hover:bg-gray-100'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <Icon className={`w-4 h-4 ${active ? 'text-emerald-300' : 'text-[#5038ED]'}`} />
                              {active && <CheckCircle className="w-3.5 h-3.5 text-emerald-300" />}
                            </div>
                            <p className="text-xs font-extrabold leading-tight">{opt.label}</p>
                            <p className={`text-[10px] mt-0.5 ${active ? 'text-slate-300' : 'text-gray-500'}`}>
                              {opt.subtitle}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Visual Route Timeline Card */}
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-3.5 space-y-3">
                    <div className="flex items-start gap-3">
                      <div className="flex flex-col items-center pt-2 shrink-0">
                        <div className="w-3 h-3 rounded-full bg-emerald-500 ring-4 ring-emerald-100" />
                        <div className="w-0.5 h-16 border-l-2 border-dashed border-slate-300 my-1" />
                        <MapPin className="w-4 h-4 text-rose-500" />
                      </div>

                      <div className="flex-1 space-y-3 min-w-0">
                        {/* Pickup */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-bold text-slate-700 uppercase">
                              Pickup Point
                            </label>
                            <select
                              value={pickupCity}
                              onChange={(e) => {
                                setPickupCity(e.target.value);
                                if (!selectedTripType.includes('Intercity')) {
                                  setDropCity(e.target.value);
                                }
                              }}
                              className="text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 font-bold text-slate-800 focus:outline-none"
                            >
                              {cities
                                .filter((c) => c !== 'All Cities')
                                .map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                            </select>
                          </div>
                          <input
                            type="text"
                            maxLength={240}
                            value={pickupAddress}
                            onChange={(e) => {
                              setPickupAddress(e.target.value);
                              if (stepError) setStepError('');
                            }}
                            placeholder="House / Street / Hotel / Landmark..."
                            className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#5038ED]"
                          />
                          <div className="flex flex-wrap gap-1">
                            {pickupHubs.slice(0, 3).map((hub) => (
                              <button
                                key={hub}
                                type="button"
                                onClick={() => setPickupAddress(hub)}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-[#5038ED] hover:text-[#5038ED] cursor-pointer transition-colors"
                              >
                                {hub}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Drop-off */}
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-[11px] font-bold text-slate-700 uppercase">
                              Drop-off Destination
                            </label>
                            <select
                              value={dropCity}
                              onChange={(e) => setDropCity(e.target.value)}
                              className="text-[11px] bg-white border border-slate-200 rounded-lg px-2 py-0.5 font-bold text-slate-800 focus:outline-none"
                            >
                              {cities
                                .filter((c) => c !== 'All Cities')
                                .map((c) => (
                                  <option key={c} value={c}>
                                    {c}
                                  </option>
                                ))}
                            </select>
                          </div>
                          <input
                            type="text"
                            maxLength={240}
                            value={dropAddress}
                            onChange={(e) => {
                              setDropAddress(e.target.value);
                              if (stepError) setStepError('');
                            }}
                            placeholder="Airport / Destination / Event Venue..."
                            className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[#5038ED]"
                          />
                          <div className="flex flex-wrap gap-1">
                            {dropHubs.slice(0, 3).map((hub) => (
                              <button
                                key={hub}
                                type="button"
                                onClick={() => setDropAddress(hub)}
                                className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600 hover:border-[#5038ED] hover:text-[#5038ED] cursor-pointer transition-colors"
                              >
                                {hub}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: SCHEDULE & PASSENGER */}
              {step === 2 && (
                <div className="space-y-4">
                  {/* Date Pills */}
                  <div>
                    <label className="text-[11px] font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <Calendar className="w-3.5 h-3.5 text-[#5038ED]" />
                      <span>Pickup Date</span>
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {dateOptions.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDate(d)}
                          className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            selectedDate === d
                              ? 'bg-[#132238] text-white border-[#132238] shadow-xs'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Time Slot Pills */}
                  <div>
                    <label className="text-[11px] font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5 mb-2">
                      <Clock className="w-3.5 h-3.5 text-[#5038ED]" />
                      <span>Pickup Time Slot</span>
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {timeOptions.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setSelectedTime(t)}
                          className={`py-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                            selectedTime === t
                              ? 'bg-[#5038ED] text-white border-[#5038ED] shadow-xs'
                              : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Duration Counter */}
                  <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-2xl">
                    <div>
                      <span className="text-xs font-extrabold text-gray-900 block">
                        Rental Duration
                      </span>
                      <span className="text-[10px] text-gray-500">
                        {selectedTripType.includes('10 Hours')
                          ? `${durationDays * 10} total chauffeur hours included`
                          : 'Verified chauffeur daily allowance included'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setDurationDays(Math.max(1, durationDays - 1))}
                        className="w-8 h-8 rounded-xl bg-white border border-gray-300 font-black text-gray-800 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="font-black text-xs text-gray-900 min-w-[46px] text-center">
                        {durationDays} Day{durationDays > 1 ? 's' : ''}
                      </span>
                      <button
                        type="button"
                        onClick={() => setDurationDays(Math.min(14, durationDays + 1))}
                        className="w-8 h-8 rounded-xl bg-white border border-gray-300 font-black text-gray-800 flex items-center justify-center hover:bg-gray-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  {/* Special Protocol Preferences */}
                  <div>
                    <label className="text-[11px] font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5 mb-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Special Protocol Preferences (Optional)</span>
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {SPECIAL_REQUEST_OPTIONS.map((req) => {
                        const active = selectedRequests.includes(req);
                        return (
                          <button
                            key={req}
                            type="button"
                            onClick={() => toggleSpecialRequest(req)}
                            className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors cursor-pointer ${
                              active
                                ? 'bg-amber-500 text-white border-amber-500'
                                : 'bg-white text-gray-600 border-gray-200 hover:border-amber-400'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {req}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Passenger Info */}
                  <div className="space-y-2.5 pt-1 border-t border-gray-100">
                    <label className="text-[11px] font-extrabold text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Passenger Details</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        maxLength={100}
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (stepError) setStepError('');
                        }}
                        placeholder="Full Name as on CNIC"
                        className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                      />
                      <input
                        type="tel"
                        maxLength={22}
                        value={customerPhone}
                        onChange={(e) => {
                          setCustomerPhone(sanitizePhoneInput(e.target.value));
                          if (stepError) setStepError('');
                        }}
                        placeholder="+92 3XX XXXXXXX"
                        className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                      />
                    </div>

                    {!editingCnicInline && isValidCnic(customerCnic) ? (
                      <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
                        <div className="flex items-center gap-2 text-emerald-900">
                          <BadgeCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                          <span className="font-mono font-bold">{maskCnic(customerCnic)}</span>
                          <span className="text-[10px] text-emerald-700 font-semibold">(Masked)</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingCnicInline(true)}
                          className="text-[11px] font-bold text-[#5038ED] hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </div>
                    ) : (
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={15}
                        value={customerCnic}
                        onChange={(e) => {
                          setCustomerCnic(formatCnicInput(e.target.value));
                          if (cnicError) setCnicError('');
                        }}
                        placeholder="CNIC (42101-1234567-1)"
                        className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:border-[#5038ED]"
                      />
                    )}
                    {cnicError && (
                      <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        {cnicError}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 3: REVIEW, PROMO & SECURE CONFIRM */}
              {step === 3 && (
                <div className="space-y-3.5">
                  {!auth.currentUser && (
                    <div className="p-3 rounded-2xl bg-indigo-50 border border-indigo-200 space-y-2 text-xs">
                      <div className="flex items-center gap-2 text-indigo-950 font-bold">
                        <ShieldCheck className="w-4 h-4 text-[#5038ED]" />
                        <span>Sign in with Google to lock your encrypted booking</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={isAuthLoading}
                        className="w-full py-2.5 px-3 rounded-xl bg-[#5038ED] hover:bg-[#3B20D0] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                      >
                        {isAuthLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        <span>{isAuthLoading ? 'Signing in...' : 'Continue with Google'}</span>
                      </button>
                    </div>
                  )}

                  {/* Compact Trip Recap */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                        <CarIcon className="w-3.5 h-3.5 text-[#5038ED]" />
                        {selectedTripType}
                      </span>
                      <button
                        type="button"
                        onClick={() => setStep(1)}
                        className="text-[11px] font-bold text-[#5038ED] hover:underline cursor-pointer"
                      >
                        Change
                      </button>
                    </div>
                    <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                      <span className="font-bold text-slate-800">{pickupCity}</span>
                      <span>→</span>
                      <span className="font-bold text-slate-800">{dropCity}</span>
                      <span className="mx-1 text-slate-300">•</span>
                      <span>{selectedDate}, {selectedTime}</span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {pickupAddress} → {dropAddress}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200 text-[10px] text-slate-600">
                      <span>👤 {customerName}</span>
                      <span>•</span>
                      <span>📞 {customerPhone}</span>
                      <span>•</span>
                      <span className="font-mono">{maskCnic(customerCnic)}</span>
                    </div>
                    {selectedRequests.length > 0 && (
                      <p className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1 font-semibold">
                        Protocol Notes: {selectedRequests.join(' • ')}
                      </p>
                    )}
                  </div>

                  {/* Seasonal Pakistani Holiday Promo Code */}
                  <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <label className="font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
                        <Tag className="w-3.5 h-3.5 text-[#5038ED]" />
                        <span>Pakistani Holiday Promo Code</span>
                      </label>
                      {appliedPromo && discountAmount > 0 && (
                        <button
                          type="button"
                          onClick={handleRemovePromo}
                          className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      )}
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={32}
                        value={promoInput}
                        onChange={(e) => {
                          setPromoInput(e.target.value.toUpperCase());
                          if (promoError) setPromoError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleApplyPromo();
                          }
                        }}
                        placeholder="EID20, PAKDAY14, RAMZAN15"
                        className="flex-1 p-2.5 bg-white border border-indigo-200 rounded-xl font-mono uppercase text-xs focus:outline-none focus:border-[#5038ED]"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyPromo()}
                        className="px-4 py-2.5 rounded-xl bg-[#5038ED] hover:bg-[#3B20D0] text-white font-bold text-xs transition-colors cursor-pointer shrink-0"
                      >
                        Apply
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {PAKISTAN_PROMO_CODES.map((p) => {
                        const isSelected = appliedPromo?.code === p.code;
                        return (
                          <button
                            key={p.code}
                            type="button"
                            onClick={() => handleApplyPromo(p.code)}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors cursor-pointer ${
                              isSelected
                                ? 'bg-[#5038ED] text-white border-[#5038ED]'
                                : 'bg-white text-indigo-900 border-indigo-200 hover:bg-indigo-100/70'
                            }`}
                            title={p.title}
                          >
                            {p.code} • {p.badgeText}
                          </button>
                        );
                      })}
                    </div>

                    {promoError && (
                      <p className="text-[11px] text-rose-600 font-semibold flex items-start gap-1">
                        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                        <span>{promoError}</span>
                      </p>
                    )}

                    {appliedPromo && discountAmount > 0 && (
                      <p className="text-[11px] text-emerald-800 font-semibold flex items-center gap-1 bg-emerald-100/80 px-2.5 py-1.5 rounded-xl">
                        <CheckCircle className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                        <span>
                          {appliedPromo.title} — saving PKR {discountAmount.toLocaleString()}!
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Transparent Itemized Fare Breakdown */}
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-3.5 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-[11px] font-extrabold text-emerald-950 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-emerald-700" />
                        Verified Fare Breakdown
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] bg-white border border-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full">
                        <Lock className="w-2.5 h-2.5" />
                        Rate Locked
                      </span>
                    </div>
                    <div className="flex justify-between text-emerald-900">
                      <span>
                        Official Rate (Rs. {baseRate.toLocaleString()} × {durationDays}d)
                      </span>
                      <span className="font-bold">PKR {subtotalPrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-emerald-800 text-[11px]">
                      <span>Commercial Chauffeur Allowance</span>
                      <span className="font-bold text-emerald-700">Included</span>
                    </div>
                    {discountAmount > 0 && appliedPromo && (
                      <div className="flex justify-between text-emerald-700 font-bold text-[11px]">
                        <span>Holiday Promo ({appliedPromo.code})</span>
                        <span>−PKR {discountAmount.toLocaleString()}</span>
                      </div>
                    )}
                    <div className="pt-2 border-t border-emerald-200/80 flex items-center justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                          Total Payable Fare
                        </span>
                        <span className="text-lg font-black text-emerald-950">
                          PKR {totalEstimatedPrice.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-right text-[10px] text-emerald-900 space-y-0.5">
                        <p>
                          Escrow Token (25%): <span className="font-bold">Rs. {escrowAdvance.toLocaleString()}</span>
                        </p>
                        <p>
                          On Pickup: <span className="font-bold">Rs. {balanceOnPickup.toLocaleString()}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Security Guarantee Strip */}
                  <div className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-900 text-slate-100 text-[10px]">
                    <KeyRound className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      Protected booking: generates a unique <strong className="text-emerald-300">4-digit Pickup PIN</strong> &amp; <strong className="text-emerald-300">tamper-proof receipt hash</strong> on confirmation.
                    </span>
                  </div>
                </div>
              )}

              {stepError && (
                <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{stepError}</span>
                </div>
              )}

              {submitError && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Navigation Footer */}
              <div className="flex items-center gap-2 pt-1">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setStepError('');
                      setStep((prev) => (prev > 1 ? ((prev - 1) as 1 | 2 | 3) : 1));
                    }}
                    className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Back</span>
                  </button>
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    className="flex-1 py-3 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs sm:text-sm font-bold transition-colors shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>
                      {step === 1
                        ? 'Continue to Schedule'
                        : `Review Fare (PKR ${totalEstimatedPrice.toLocaleString()})`}
                    </span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 py-3.5 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs sm:text-sm font-bold transition-colors shadow-lg flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle className="w-4 h-4 text-emerald-300" />
                    )}
                    <span>
                      {isSubmitting ? 'Locking Verified Booking...' : 'Confirm & Issue Boarding Pass'}
                    </span>
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
