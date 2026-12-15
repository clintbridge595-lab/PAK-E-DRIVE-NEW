import React, { useState, useEffect } from 'react';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, firestore } from '../lib/firebase';
import {
  clampString,
  sanitizeFirestoreId,
  handleFirestoreError,
  OperationType,
  formatGoogleAuthError
} from '../firebase';
import { useApp } from '../context/AppContext';
import { Car, Booking } from '../types';
import {
  X,
  CheckCircle,
  AlertCircle,
  WifiOff,
  Loader2,
  ShieldCheck,
  Tag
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

function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

function isValidCnic(val: string): boolean {
  return val.replace(/\D/g, '').length === 13;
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

  const tripTypes = [
    "Local City (10 Hours)",
    "Intercity Highway Tour",
    "Airport Transfer",
    "Wedding Decorated"
  ];
  const dateOptions = ["Today", "Tomorrow", "In 2 Days", "This Weekend"];
  const timeOptions = ["08:00 AM", "10:00 AM", "02:00 PM", "06:00 PM", "09:00 PM"];

  const [selectedTripType, setSelectedTripType] = useState("Local City (10 Hours)");
  const [pickupCity, setPickupCity] = useState(userProfile.city || "Karachi");
  const [pickupAddress, setPickupAddress] = useState(userProfile.address || "Clifton Block 4, Karachi");
  const [dropCity, setDropCity] = useState(selectedTripType.includes("Intercity") ? "Hyderabad" : pickupCity);
  const [dropAddress, setDropAddress] = useState(
    selectedTripType.includes("Intercity")
      ? "Auto Bahn Road, Hyderabad"
      : "Jinnah International Airport, Karachi"
  );

  const [selectedDate, setSelectedDate] = useState("Tomorrow");
  const [selectedTime, setSelectedTime] = useState("10:00 AM");
  const [durationDays, setDurationDays] = useState(1);

  const [customerName, setCustomerName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member'
      ? userProfile.name
      : firebaseUser?.displayName || "Mehdi Raza"
  );
  const [customerPhone, setCustomerPhone] = useState(userProfile.phone || "+92 315 2292493");
  const [customerCnic, setCustomerCnic] = useState(() =>
    userProfile.cnic ? formatCnicInput(userProfile.cnic) : ""
  );
  const [cnicGateCleared, setCnicGateCleared] = useState(() =>
    isValidCnic(userProfile.cnic || "")
  );

  const [cnicError, setCnicError] = useState("");
  const [promoInput, setPromoInput] = useState("");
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

  // Rate & Seasonal Holiday Promo calculation
  const baseRate = selectedTripType.includes("10 Hours")
    ? (car.tenHourRate || car.dailyRate)
    : car.dailyRate;
  const subtotalPrice = baseRate * durationDays;
  const activePromoEval = appliedPromo ? evaluatePromoCode(appliedPromo.code, subtotalPrice) : null;
  const discountAmount = activePromoEval?.valid ? activePromoEval.discountAmount : 0;
  const totalEstimatedPrice = Math.max(0, subtotalPrice - discountAmount);

  const handleApplyPromo = (overrideCode?: string) => {
    const candidate = (overrideCode ?? promoInput).trim().toUpperCase();
    const res = evaluatePromoCode(candidate, subtotalPrice);
    if (!res.valid || !res.promo) {
      setAppliedPromo(null);
      setPromoError(res.error || "Invalid promo code.");
      return;
    }
    setPromoInput(res.promo.code);
    setAppliedPromo(res.promo);
    setPromoError(null);
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoError(null);
  };

  const handleTripTypeChange = (type: string) => {
    setSelectedTripType(type);
    if (type.includes("Intercity")) {
      if (pickupCity === "Karachi") setDropCity("Hyderabad");
      else if (pickupCity === "Lahore") setDropCity("Islamabad");
      else setDropCity("Lahore");
      setDropAddress("Highway Motorway Interchange");
    } else {
      setDropCity(pickupCity);
      setDropAddress("Local City Destination / Airport");
    }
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
      setCnicError("Please enter a valid 13-digit CNIC / NIC number (e.g. 42101-1234567-1)");
      return;
    }
    setCnicError("");
    setCustomerCnic(formattedCnic);
    updateProfile({ cnic: formattedCnic });
    setCnicGateCleared(true);
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // CNIC check (Pakistani 13 digits format)
    const formattedCnic = formatCnicInput(customerCnic);
    if (!isValidCnic(formattedCnic)) {
      setCnicError("Please enter a valid 13-digit CNIC / NIC number (e.g. 42101-1234567-1)");
      return;
    }
    setCnicError("");
    setCustomerCnic(formattedCnic);
    if (formattedCnic !== userProfile.cnic) {
      updateProfile({ cnic: formattedCnic });
    }

    if (!navigator.onLine) {
      setIsOnline(false);
      setSubmitError(
        "You are currently offline. Please reconnect to the internet so your booking can be saved to our live reservation database."
      );
      return;
    }

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setSubmitError("Please sign in with Google below to save and confirm your booking in Cloud Firestore.");
      return;
    }

    setIsSubmitting(true);
    const createdAtMs = Date.now();
    const bookingId = sanitizeFirestoreId(`BK-${Math.floor(10000 + Math.random() * 90000)}-${createdAtMs.toString().slice(-4)}`, 'BK');

    const newBooking: Booking = {
      id: bookingId,
      carId: car.id,
      carName: `${car.name} ${car.variant}`,
      carCategory: car.category,
      carImageUrl: car.imageUrl,
      tripType: selectedTripType,
      pickupCity,
      pickupAddress,
      dropCity,
      dropAddress,
      dateText: selectedDate,
      timeText: selectedTime,
      rentalDurationText: `${durationDays} Day${durationDays > 1 ? 's' : ''} (Chauffeur Included)`,
      withDriver: true,
      totalEstimatedPrice,
      customerName,
      customerPhone,
      customerCnic: formattedCnic,
      status: "Confirmed",
      driverName: car.partnerDriverName || "Muhammad Aslam",
      driverPhone: car.partnerPhone || "+92 315 2292493",
      vehiclePlateNumber: "PED-786",
      createdAt: createdAtMs,
      advancePaid: Math.round(totalEstimatedPrice * 0.25),
      paymentGateway: appliedPromo && discountAmount > 0
        ? `Cash / Escrow (${appliedPromo.code})`
        : "Cash / Escrow",
      promoCode: appliedPromo && discountAmount > 0 ? appliedPromo.code : undefined,
      discountAmount: appliedPromo && discountAmount > 0 ? discountAmount : undefined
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
        totalEstimatedPrice: Math.max(0, Number(newBooking.totalEstimatedPrice || 0)),
        customerName: clampString(newBooking.customerName, 100, userProfile.name || 'Customer'),
        customerPhone: clampString(newBooking.customerPhone, 30, '+92 315 2292493'),
        customerCnic: clampString(formattedCnic, 25),
        status: 'Confirmed',
        driverName: clampString(newBooking.driverName, 100, 'Muhammad Aslam'),
        driverPhone: clampString(newBooking.driverPhone, 30, '+92 315 2292493'),
        vehiclePlateNumber: clampString(newBooking.vehiclePlateNumber, 30, 'PED-786'),
        advancePaid: Math.max(0, Number(newBooking.advancePaid || 0)),
        paymentGateway: clampString(newBooking.paymentGateway || 'Cash / Escrow', 60),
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
          "Could not reach Firestore while offline or on an unstable network. Please verify your internet connection and tap Confirm again."
        );
      } else if (errCode === 'permission-denied') {
        try {
          handleFirestoreError(error, OperationType.CREATE, bookingPath);
        } catch (wrapped) {
          setSubmitError(
            wrapped instanceof Error
              ? "Permission denied while saving booking. Please ensure your Google account email is verified."
              : "Permission denied while saving booking."
          );
        }
      } else {
        setSubmitError(`Failed to save booking: ${errMsg}`);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 flex flex-col">
        {/* Header matching Android BookingFlowDialog Navy Primary */}
        <div className="p-4 bg-[#132238] text-white flex items-center justify-between rounded-t-3xl">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold leading-tight">
                {car.name} {car.variant}
              </h3>
              <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">
                Rs. {baseRate.toLocaleString()} {car.rateType || "/ 10h"}
              </span>
            </div>
            <p className="text-[11px] text-gray-300 mt-0.5">
              {car.seats} Seats • {car.fuelType} • Chauffeur Included
            </p>
          </div>
          <button
            onClick={onDismiss}
            className="w-7 h-7 rounded-full bg-white/20 hover:bg-white/30 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Passenger CNIC Gate Before Booking Form */}
        {!cnicGateCleared ? (
          <form onSubmit={handleContinueAfterCnic} className="p-5 space-y-4">
            <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200">
              <ShieldCheck className="w-5 h-5 text-[#5038ED] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-gray-900">
                  Passenger NIC / CNIC Required
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed">
                  Before booking any ride on PAK E DRIVE, please enter your 13-digit CNIC / NIC number for passenger verification.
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
                value={customerCnic ?? ''}
                onChange={(e) => {
                  setCustomerCnic(formatCnicInput(e.target.value));
                  if (cnicError) setCnicError("");
                }}
                placeholder="42101-1234567-1"
                required
                autoFocus
                className="w-full p-3 bg-gray-50 border border-gray-300 rounded-xl text-sm font-mono focus:outline-none focus:border-[#132238]"
              />
              {cnicError && (
                <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{cnicError}</span>
                </p>
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs sm:text-sm font-bold transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <CheckCircle className="w-4 h-4 text-emerald-300" />
              <span>Save NIC &amp; Continue to Booking</span>
            </button>
          </form>
        ) : (
        /* Form Body */
        <form onSubmit={handleConfirm} className="p-4 sm:p-5 space-y-4 flex-1">
          {!isOnline && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
              <WifiOff className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">You are currently offline</p>
                <p className="text-[11px] text-amber-800">
                  Booking confirmation requires an active internet connection to save your reservation to Firestore.
                </p>
              </div>
            </div>
          )}

          {!auth.currentUser && (
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-indigo-900 font-bold">
                <ShieldCheck className="w-4 h-4 text-[#5038ED]" />
                <span>Sign in to sync your booking to the cloud</span>
              </div>
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={isAuthLoading}
                className="w-full py-2 px-3 rounded-lg bg-[#5038ED] hover:bg-[#3B20D0] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
              >
                {isAuthLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{isAuthLoading ? 'Signing in...' : 'Continue with Google'}</span>
              </button>
            </div>
          )}

          {/* Trip Type Selector */}
          <div>
            <label className="text-xs font-bold text-gray-900 uppercase tracking-wider block mb-1.5">
              Select Trip Type
            </label>
            <div className="grid grid-cols-2 gap-1.5 text-xs">
              {tripTypes.map(type => (
                <button
                  key={type}
                  type="button"
                  onClick={() => handleTripTypeChange(type)}
                  className={`p-2.5 rounded-xl text-left font-semibold transition-all ${
                    selectedTripType === type
                      ? 'bg-[#132238] text-white shadow-xs'
                      : 'bg-gray-100 hover:bg-gray-200 text-gray-800'
                  }`}
                >
                  <span className="truncate block">{type}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Pickup & Drop Details */}
          <div className="bg-[#F8F9FA] rounded-2xl p-3.5 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-gray-700">Pickup Location</label>
                <select
                  value={pickupCity ?? 'Karachi'}
                  onChange={(e) => setPickupCity(e.target.value)}
                  className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-0.5 font-semibold text-gray-800"
                >
                  {cities.filter(c => c !== "All Cities").map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={pickupAddress ?? ''}
                onChange={(e) => setPickupAddress(e.target.value)}
                placeholder="Doorstep Pickup Address..."
                required
                className="w-full text-xs p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-gray-700">Drop-off Destination</label>
                <select
                  value={dropCity ?? 'Karachi'}
                  onChange={(e) => setDropCity(e.target.value)}
                  className="text-xs bg-white border border-gray-200 rounded-lg px-2 py-0.5 font-semibold text-gray-800"
                >
                  {cities.filter(c => c !== "All Cities").map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <input
                type="text"
                value={dropAddress ?? ''}
                onChange={(e) => setDropAddress(e.target.value)}
                placeholder="Drop-off Address or Airport..."
                required
                className="w-full text-xs p-2.5 bg-white border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
            </div>
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">Pickup Date</label>
              <select
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold"
              >
                {dateOptions.map(d => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-700 block mb-1">Pickup Time</label>
              <select
                value={selectedTime}
                onChange={(e) => setSelectedTime(e.target.value)}
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold"
              >
                {timeOptions.map(t => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Duration in Days Counter */}
          <div className="flex items-center justify-between p-3 bg-gray-50 rounded-xl text-xs">
            <div>
              <span className="font-bold text-gray-900 block">Duration of Rental</span>
              <span className="text-[11px] text-gray-500">Includes driver daily allowance</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDurationDays(Math.max(1, durationDays - 1))}
                className="w-7 h-7 rounded-lg bg-white border border-gray-200 font-bold text-gray-700 flex items-center justify-center hover:bg-gray-100"
              >
                -
              </button>
              <span className="font-bold text-gray-900 min-w-[30px] text-center">
                {durationDays} Day{durationDays > 1 ? 's' : ''}
              </span>
              <button
                type="button"
                onClick={() => setDurationDays(durationDays + 1)}
                className="w-7 h-7 rounded-lg bg-white border border-gray-200 font-bold text-gray-700 flex items-center justify-center hover:bg-gray-100"
              >
                +
              </button>
            </div>
          </div>

          {/* Customer Credentials */}
          <div className="space-y-2 text-xs">
            <h4 className="font-bold text-gray-900 uppercase tracking-wider">
              Passenger Verification (Mandatory)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={customerName ?? ''}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name as on CNIC"
                required
                className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />

              <input
                type="text"
                value={customerPhone ?? ''}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Mobile (+92 3XX-XXXXXXX)"
                required
                className="p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
            </div>

            <div>
              <input
                type="text"
                inputMode="numeric"
                maxLength={15}
                value={customerCnic ?? ''}
                onChange={(e) => {
                  setCustomerCnic(formatCnicInput(e.target.value));
                  if (cnicError) setCnicError("");
                }}
                placeholder="CNIC (e.g. 42101-1234567-1)"
                required
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl font-mono focus:outline-none focus:border-[#132238]"
              />
              {cnicError && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {cnicError}
                </p>
              )}
            </div>
          </div>

          {/* Seasonal Pakistani Holiday Promo Code */}
          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-2xl p-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <label className="font-bold text-indigo-950 uppercase tracking-wider flex items-center gap-1.5">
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
                placeholder="Enter code (e.g. EID20, PAKDAY14, RAMZAN15)"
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

            {/* Quick-apply seasonal holiday tags */}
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
                  {appliedPromo.title} applied — saving PKR {discountAmount.toLocaleString()}!
                </span>
              </p>
            )}
          </div>

          {/* Estimated Total Price Summary */}
          <div className="bg-emerald-50 rounded-2xl p-3 flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                Total Estimated Fare
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                {discountAmount > 0 && (
                  <span className="text-xs font-bold text-gray-500 line-through">
                    PKR {subtotalPrice.toLocaleString()}
                  </span>
                )}
                <span className="text-lg font-black text-emerald-900">
                  PKR {totalEstimatedPrice.toLocaleString()}
                </span>
              </div>
              {discountAmount > 0 && appliedPromo && (
                <span className="text-[10px] font-bold text-emerald-700 block">
                  {appliedPromo.code} Discount: -PKR {discountAmount.toLocaleString()}
                </span>
              )}
            </div>
            <span className="text-[11px] text-emerald-800 font-semibold bg-emerald-100 px-2 py-1 rounded-lg shrink-0">
              {discountAmount > 0 ? 'Promo Applied' : 'No Hidden Charges'}
            </span>
          </div>

          {submitError && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{submitError}</span>
            </div>
          )}

          {/* Submit CTA */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-[#7167d7] hover:bg-[#5f54c9] text-white text-xs sm:text-sm font-bold transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <CheckCircle className="w-4 h-4" />
            )}
            <span>
              {isSubmitting ? 'Saving Booking to Firestore...' : 'Confirm & Reserve Chauffeur Ride'}
            </span>
          </button>
        </form>
        )}
      </div>
    </div>
  );
};
