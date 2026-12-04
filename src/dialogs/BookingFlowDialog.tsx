import React, { useState, useEffect } from 'react';
import { doc, setDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, firestore } from '../lib/firebase';
import {
  clampString,
  sanitizeFirestoreId,
  handleFirestoreError,
  OperationType
} from '../firebase';
import { useApp } from '../context/AppContext';
import { Car, Booking } from '../types';
import {
  X,
  CheckCircle,
  AlertCircle,
  WifiOff,
  Loader2,
  ShieldCheck
} from 'lucide-react';

interface BookingFlowDialogProps {
  car: Car;
  onDismiss: () => void;
}

export const BookingFlowDialog: React.FC<BookingFlowDialogProps> = ({ car, onDismiss }) => {
  const {
    userProfile,
    cities,
    addBooking,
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
  const [customerCnic, setCustomerCnic] = useState(userProfile.cnic || "42101-9876543-1");

  const [cnicError, setCnicError] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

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

  // Rate calculation
  const baseRate = selectedTripType.includes("10 Hours")
    ? (car.tenHourRate || car.dailyRate)
    : car.dailyRate;
  const totalEstimatedPrice = baseRate * durationDays;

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
      const msg = err instanceof Error ? err.message : 'Google Sign-In failed.';
      setSubmitError(msg);
    } finally {
      setIsAuthLoading(false);
    }
  };

  const handleConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    // CNIC check (Pakistani 13 digits format)
    const cleanedCnic = customerCnic.replace(/\D/g, "");
    if (cleanedCnic.length < 13) {
      setCnicError("Please enter a valid 13-digit CNIC number (e.g. 42101-1234567-1)");
      return;
    }
    setCnicError("");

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
      customerCnic,
      status: "Confirmed",
      driverName: car.partnerDriverName || "Muhammad Aslam",
      driverPhone: car.partnerPhone || "+92 315 2292493",
      vehiclePlateNumber: "PED-786",
      createdAt: createdAtMs,
      advancePaid: Math.round(totalEstimatedPrice * 0.25),
      paymentGateway: "Cash / Escrow"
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
        customerCnic: clampString(newBooking.customerCnic, 25, '42101-0000000-0'),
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

        {/* Form Body */}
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
                  {cities.filter(c => c !== "All Cities").slice(0, 15).map(c => (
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
                  {cities.filter(c => c !== "All Cities").slice(0, 15).map(c => (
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
                value={customerCnic ?? ''}
                onChange={(e) => setCustomerCnic(e.target.value)}
                placeholder="CNIC (e.g. 42101-1234567-1)"
                required
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
              {cnicError && (
                <p className="text-[11px] text-rose-600 font-semibold mt-1 flex items-center gap-1">
                  <AlertCircle className="w-3 h-3" />
                  {cnicError}
                </p>
              )}
            </div>
          </div>

          {/* Estimated Total Price Summary */}
          <div className="bg-emerald-50 rounded-2xl p-3 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-emerald-800 uppercase block">
                Total Estimated Fare
              </span>
              <span className="text-lg font-black text-emerald-900">
                PKR {totalEstimatedPrice.toLocaleString()}
              </span>
            </div>
            <span className="text-[11px] text-emerald-800 font-semibold bg-emerald-100 px-2 py-1 rounded-lg">
              No Hidden Charges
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
            className="w-full py-3 rounded-xl bg-[#111827] hover:bg-black text-white text-xs sm:text-sm font-bold transition-colors shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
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
      </div>
    </div>
  );
};
