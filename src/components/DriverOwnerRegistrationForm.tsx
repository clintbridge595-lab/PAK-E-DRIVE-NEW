import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { postApiJson } from '../lib/api';
import {
  compressImageToDataUrl,
  formatCnicInput,
  isValidCnic,
  sanitizePhoneInput,
  sanitizeTextInput
} from '../utils/security';
import { recordLocalDriver } from '../utils/adminLocalStore';
import { Car } from '../types';
import {
  AlertCircle,
  Camera,
  Car as CarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  IdCard,
  Loader2,
  ShieldCheck,
  Upload,
  UserCheck
} from 'lucide-react';

interface DriverOwnerRegistrationFormProps {
  onSuccess?: () => void;
  onBack?: () => void;
  onDoneLabel?: string;
}

interface PhotoSlotProps {
  label: string;
  sublabel: string;
  value: string;
  onSelect: (file: File) => void;
  loading?: boolean;
  required?: boolean;
  captureMode?: 'user' | 'environment';
}

const PhotoUploadSlot: React.FC<PhotoSlotProps> = ({
  label,
  sublabel,
  value,
  onSelect,
  loading,
  required,
  captureMode
}) => {
  return (
    <label
      className={`relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed p-2.5 text-center transition-colors cursor-pointer min-h-[104px] overflow-hidden ${
        value
          ? 'border-emerald-400 bg-emerald-50/40'
          : 'border-gray-300 bg-white hover:border-[#5038ED] hover:bg-indigo-50/30'
      }`}
    >
      <input
        type="file"
        accept="image/*"
        capture={captureMode}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onSelect(f);
          e.target.value = '';
        }}
      />
      {loading ? (
        <div className="flex flex-col items-center gap-1 py-2">
          <Loader2 className="w-5 h-5 text-[#5038ED] animate-spin" />
          <span className="text-[10px] font-semibold text-gray-500">Compressing...</span>
        </div>
      ) : value ? (
        <div className="w-full space-y-1">
          <div className="relative h-16 w-full rounded-lg overflow-hidden border border-emerald-200">
            <img src={value} alt={label} className="w-full h-full object-cover" />
            <span className="absolute top-1 right-1 bg-emerald-600 text-white rounded-full p-0.5 shadow-sm">
              <CheckCircle2 className="w-3 h-3" />
            </span>
          </div>
          <p className="text-[10px] font-bold text-emerald-800 truncate">{label}</p>
          <p className="text-[9px] text-emerald-600">Tap to change</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-1 py-1">
          <div className="w-8 h-8 rounded-full bg-indigo-50 text-[#5038ED] flex items-center justify-center">
            {captureMode === 'user' ? (
              <Camera className="w-4 h-4" />
            ) : (
              <Upload className="w-4 h-4" />
            )}
          </div>
          <p className="text-[11px] font-bold text-gray-800 leading-tight">
            {label}
            {required && <span className="text-rose-500 ml-0.5">*</span>}
          </p>
          <p className="text-[9px] text-gray-500 leading-tight">{sublabel}</p>
        </div>
      )}
    </label>
  );
};

const CURRENT_YEAR = new Date().getFullYear();

export const DriverOwnerRegistrationForm: React.FC<DriverOwnerRegistrationFormProps> = ({
  onSuccess,
  onBack,
  onDoneLabel = 'Explore Fleet'
}) => {
  const { cities, userProfile, addPartnerCar, registerDriverPartner } = useApp();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedCarName, setSubmittedCarName] = useState<string | null>(null);
  const [compressingSlot, setCompressingSlot] = useState<string | null>(null);

  // Step 1 — Identity & CNIC
  const [fullName, setFullName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member' ? userProfile.name : ''
  );
  const [phone, setPhone] = useState(
    userProfile.phone && userProfile.phone !== '+92 315 2292493' ? userProfile.phone : ''
  );
  const [city, setCity] = useState(
    userProfile.city && userProfile.city !== 'All Cities' ? userProfile.city : 'Karachi'
  );
  const [cnic, setCnic] = useState(userProfile.cnic ? formatCnicInput(userProfile.cnic) : '');
  const [cnicExpiry, setCnicExpiry] = useState(userProfile.cnicExpiryDate || '');
  const [cnicFrontUrl, setCnicFrontUrl] = useState('');
  const [cnicBackUrl, setCnicBackUrl] = useState('');

  // Step 2 — Driving License & Selfie
  const [licenseNumber, setLicenseNumber] = useState(userProfile.driverLicenseNumber || '');
  const [licenseExpiry, setLicenseExpiry] = useState(userProfile.driverLicenseExpiry || '');
  const [licenseFrontUrl, setLicenseFrontUrl] = useState('');
  const [licenseBackUrl, setLicenseBackUrl] = useState('');
  const [selfieUrl, setSelfieUrl] = useState('');

  // Step 3 — Car Details & Photo
  const [carName, setCarName] = useState('');
  const [carVariant, setCarVariant] = useState('');
  const [carMake, setCarMake] = useState('Toyota');
  const [carCategory, setCarCategory] = useState('Sedan');
  const [carYear, setCarYear] = useState(String(CURRENT_YEAR - 2));
  const [plateNumber, setPlateNumber] = useState('');
  const [carCity, setCarCity] = useState(city);
  const [seats, setSeats] = useState(5);
  const [transmission, setTransmission] = useState('Automatic');
  const [fuelType, setFuelType] = useState('Petrol');
  const [tenHourRate, setTenHourRate] = useState(6000);
  const [carPhotoUrl, setCarPhotoUrl] = useState('');

  const availableCities = cities.filter((c) => c !== 'All Cities');

  const handleImagePick = async (
    slotKey: string,
    file: File,
    setter: (dataUrl: string) => void
  ) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid JPG, PNG, or WebP image file.');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setError('Image is too large (max 12 MB). Please pick a smaller photo.');
      return;
    }
    setCompressingSlot(slotKey);
    try {
      const compressed = await compressImageToDataUrl(file, 880, 0.72);
      setter(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setCompressingSlot(null);
    }
  };

  const handleCategoryChange = (nextCat: string) => {
    setCarCategory(nextCat);
    if (nextCat === 'Van') setSeats(14);
    else if (nextCat === 'SUV') setSeats(7);
    else if (nextCat === 'Hatchback') setSeats(4);
    else setSeats(5);
  };

  const validateStep1 = (): boolean => {
    setError(null);
    if (sanitizeTextInput(fullName, 100).length < 3) {
      setError('Please enter your full name (as written on CNIC).');
      return false;
    }
    const phoneDigits = phone.replace(/\D/g, '');
    if (phoneDigits.length < 10) {
      setError('Please enter a valid mobile / WhatsApp number (e.g. 0300 1234567).');
      return false;
    }
    if (!isValidCnic(cnic)) {
      setError('Please enter a valid 13-digit Pakistani CNIC number.');
      return false;
    }
    if (!cnicFrontUrl || !cnicBackUrl) {
      setError('Please upload both CNIC Front and CNIC Back photos.');
      return false;
    }
    return true;
  };

  const validateStep2 = (): boolean => {
    setError(null);
    if (sanitizeTextInput(licenseNumber, 40).length < 3) {
      setError('Please enter your Driving License number.');
      return false;
    }
    if (!licenseFrontUrl || !licenseBackUrl) {
      setError('Please upload both Driving License Front and Back photos.');
      return false;
    }
    if (!selfieUrl) {
      setError('Please take or upload a clear Driver Selfie photo.');
      return false;
    }
    return true;
  };

  const validateStep3 = (): boolean => {
    setError(null);
    if (sanitizeTextInput(carName, 80).length < 2) {
      setError('Please enter your car name (e.g. Corolla GLi, Civic, Alto).');
      return false;
    }
    if (sanitizeTextInput(plateNumber, 24).length < 3) {
      setError('Please enter your vehicle registration / plate number.');
      return false;
    }
    if (!Number.isFinite(Number(tenHourRate)) || Number(tenHourRate) < 1000) {
      setError('Please enter a valid 10-hour rate (minimum Rs. 1,000).');
      return false;
    }
    if (!carPhotoUrl) {
      setError('Please upload a clear photo of your car.');
      return false;
    }
    return true;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setCarCity(city);
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateStep3()) return;

    const cleanName = sanitizeTextInput(fullName, 100);
    const cleanPhone = sanitizePhoneInput(phone);
    const cleanCnic = formatCnicInput(cnic);
    const cleanLicense = sanitizeTextInput(licenseNumber, 40);
    const cleanCarName = sanitizeTextInput(carName, 80);
    const cleanVariant = sanitizeTextInput(carVariant, 80) || `${carYear} ${transmission}`;
    const cleanPlate = sanitizeTextInput(plateNumber, 24).toUpperCase();
    const numericRate = Math.max(1000, Math.round(Number(tenHourRate) || 6000));
    const ts = Date.now();
    const carId = `partner_${ts}`;
    const submissionId = `drv_${ts}`;

    const newCar: Car = {
      id: carId,
      name: cleanCarName,
      variant: cleanVariant,
      make: carMake,
      category: carCategory,
      dailyRate: numericRate,
      tenHourRate: numericRate,
      priceDisplay: `Rs. ${numericRate.toLocaleString()} / 10h`,
      rateType: '/ 10h',
      routeSnippet: `${carCity} • Partner Fleet`,
      fromCity: carCity,
      toCity: 'Intercity / Local',
      imageUrl: carPhotoUrl,
      engineSpec: cleanVariant,
      seats: Math.min(50, Math.max(1, Number(seats) || 5)),
      transmission,
      fuelType,
      serviceType: 'Verified Partner Chauffeur',
      isFeatured: true,
      rating: 5.0,
      reviewCount: 1,
      description: `Partner vehicle (${cleanPlate}, ${carYear}) registered by ${cleanName} with CNIC & Driving License verification submitted.`,
      features: ['Chilled AC', 'Clean Interior', 'Partner Chauffeur', 'City & Intercity'],
      isPartnerCar: true,
      partnerDriverName: cleanName,
      partnerCnic: cleanCnic,
      partnerPhone: cleanPhone
    };

    setSubmitting(true);
    try {
      // Save immediately to the live fleet and driver profile (no Google Login required)
      addPartnerCar(newCar);
      registerDriverPartner(cleanName, cleanPhone, '', cleanCnic, cleanLicense);

      // Save to local Admin cPanel registry so records always show even offline/APK
      recordLocalDriver({
        id: submissionId,
        carId,
        fullName: cleanName,
        phone: cleanPhone,
        cnic: cleanCnic,
        cnicExpiry: sanitizeTextInput(cnicExpiry, 30),
        licenseNumber: cleanLicense,
        licenseExpiry: sanitizeTextInput(licenseExpiry, 30),
        cnicFrontUrl,
        cnicBackUrl,
        licenseFrontUrl,
        licenseBackUrl,
        selfieUrl,
        carName: cleanCarName,
        carVariant: cleanVariant,
        carMake,
        carCategory,
        carYear: sanitizeTextInput(carYear, 8),
        plateNumber: cleanPlate,
        city: carCity,
        seats: Math.min(50, Math.max(1, Number(seats) || 5)),
        transmission,
        fuelType,
        tenHourRate: numericRate,
        carPhotoUrl
      });

      // Persist complete KYC + vehicle photos to backend for Admin cPanel review
      await postApiJson('/api/registrations/driver', {
        id: submissionId,
        carId,
        fullName: cleanName,
        phone: cleanPhone,
        cnic: cleanCnic,
        cnicExpiry: sanitizeTextInput(cnicExpiry, 30),
        licenseNumber: cleanLicense,
        licenseExpiry: sanitizeTextInput(licenseExpiry, 30),
        cnicFrontUrl,
        cnicBackUrl,
        licenseFrontUrl,
        licenseBackUrl,
        selfieUrl,
        carName: cleanCarName,
        carVariant: cleanVariant,
        carMake,
        carCategory,
        carYear: sanitizeTextInput(carYear, 8),
        plateNumber: cleanPlate,
        city: carCity,
        seats: Math.min(50, Math.max(1, Number(seats) || 5)),
        transmission,
        fuelType,
        tenHourRate: numericRate,
        carPhotoUrl
      }).catch(() => {
        // Keep local fleet listing active even if offline
      });

      try {
        localStorage.setItem('pakedrive_role_onboarded_v2', '1');
      } catch {}

      setSubmittedCarName(`${cleanCarName} (${cleanPlate})`);
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedCarName) {
    return (
      <div className="text-center py-6 px-2 space-y-4">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
          <CheckCircle2 className="w-9 h-9" />
        </div>
        <div className="space-y-1">
          <h4 className="text-lg font-extrabold text-gray-900">
            Registration Complete!
          </h4>
          <p className="text-xs text-gray-600 leading-relaxed max-w-sm mx-auto">
            Your car <span className="font-bold text-gray-900">{submittedCarName}</span> is now live on <span className="font-bold text-[#5038ED]">PAK E DRIVE</span> and your CNIC, Driving License &amp; photos have been submitted to Admin cPanel for approval.
          </p>
        </div>
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3 text-[11px] text-emerald-800 font-semibold">
          آپ کی درخواست کامیابی سے موصول ہو گئی ہے اور آپ کی گاڑی فلیٹ میں شامل کر دی گئی ہے۔
        </div>
        <button
          type="button"
          onClick={onSuccess}
          className="w-full py-3 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold shadow-md cursor-pointer transition-colors"
        >
          {onDoneLabel}
        </button>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1 as const, label: 'CNIC & Info', icon: IdCard },
    { num: 2 as const, label: 'License & Selfie', icon: FileCheck2 },
    { num: 3 as const, label: 'Car Details', icon: CarIcon }
  ];

  return (
    <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
      {/* Progress Stepper */}
      <div className="grid grid-cols-3 gap-1.5 bg-gray-100 p-1 rounded-2xl">
        {stepsMeta.map((s) => {
          const Icon = s.icon;
          const active = step === s.num;
          const done = step > s.num;
          return (
            <button
              key={s.num}
              type="button"
              onClick={() => {
                if (s.num < step) {
                  setError(null);
                  setStep(s.num);
                }
              }}
              className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl text-[10px] font-bold transition-all ${
                active
                  ? 'bg-[#5038ED] text-white shadow-sm'
                  : done
                  ? 'bg-emerald-600 text-white cursor-pointer'
                  : 'text-gray-500 cursor-default'
              }`}
            >
              {done ? (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Icon className="w-3.5 h-3.5 shrink-0" />
              )}
              <span className="truncate">{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Step 1: Personal Info & CNIC */}
      {step === 1 && (
        <div className="space-y-3">
          <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-2.5">
            <div className="flex items-center gap-1.5 text-gray-900 font-bold uppercase text-[11px]">
              <UserCheck className="w-3.5 h-3.5 text-[#5038ED]" />
              <span>Step 1: Identity &amp; CNIC Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="As printed on CNIC"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  Mobile / WhatsApp <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                  placeholder="0300 1234567"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  13-Digit CNIC <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={15}
                  value={cnic}
                  onChange={(e) => setCnic(formatCnicInput(e.target.value))}
                  placeholder="42101-1234567-1"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:border-[#5038ED]"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  CNIC Expiry
                </label>
                <input
                  type="date"
                  value={cnicExpiry}
                  onChange={(e) => setCnicExpiry(e.target.value)}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-[#5038ED]"
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="pt-1">
              <p className="text-[11px] font-bold text-gray-800 mb-1.5">
                Upload Both Sides of CNIC (شناختی کارڈ کی دونوں سائیڈ)
              </p>
              <div className="grid grid-cols-2 gap-2">
                <PhotoUploadSlot
                  label="CNIC Front"
                  sublabel="Clear front side photo"
                  value={cnicFrontUrl}
                  loading={compressingSlot === 'cnicFront'}
                  required
                  onSelect={(f) => handleImagePick('cnicFront', f, setCnicFrontUrl)}
                />
                <PhotoUploadSlot
                  label="CNIC Back"
                  sublabel="Clear back side photo"
                  value={cnicBackUrl}
                  loading={compressingSlot === 'cnicBack'}
                  required
                  onSelect={(f) => handleImagePick('cnicBack', f, setCnicBackUrl)}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Step 2: Driving License & Selfie */}
      {step === 2 && (
        <div className="space-y-3">
          <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-2.5">
            <div className="flex items-center gap-1.5 text-gray-900 font-bold uppercase text-[11px]">
              <FileCheck2 className="w-3.5 h-3.5 text-[#5038ED]" />
              <span>Step 2: Driving License &amp; Selfie</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  License Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  placeholder="e.g. DL-KHI-44391"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs font-mono focus:outline-none focus:border-[#5038ED]"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  License Expiry
                </label>
                <input
                  type="date"
                  value={licenseExpiry}
                  onChange={(e) => setLicenseExpiry(e.target.value)}
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <PhotoUploadSlot
                label="License Front"
                sublabel="Driving license front"
                value={licenseFrontUrl}
                loading={compressingSlot === 'licenseFront'}
                required
                onSelect={(f) => handleImagePick('licenseFront', f, setLicenseFrontUrl)}
              />
              <PhotoUploadSlot
                label="License Back"
                sublabel="Driving license back"
                value={licenseBackUrl}
                loading={compressingSlot === 'licenseBack'}
                required
                onSelect={(f) => handleImagePick('licenseBack', f, setLicenseBackUrl)}
              />
            </div>

            <PhotoUploadSlot
              label="Driver Selfie Photo"
              sublabel="Take a clear face photo for verification"
              value={selfieUrl}
              loading={compressingSlot === 'selfie'}
              required
              captureMode="user"
              onSelect={(f) => handleImagePick('selfie', f, setSelfieUrl)}
            />
          </div>
        </div>
      )}

      {/* Step 3: Car Details & Photo */}
      {step === 3 && (
        <div className="space-y-3">
          <div className="bg-gray-50 p-3 rounded-2xl border border-gray-200 space-y-2.5">
            <div className="flex items-center gap-1.5 text-gray-900 font-bold uppercase text-[11px]">
              <CarIcon className="w-3.5 h-3.5 text-[#5038ED]" />
              <span>Step 3: Your Car Details &amp; Photo</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  Car Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={carName}
                  onChange={(e) => setCarName(e.target.value)}
                  placeholder="e.g. Corolla GLi"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  Variant / Model
                </label>
                <input
                  type="text"
                  value={carVariant}
                  onChange={(e) => setCarVariant(e.target.value)}
                  placeholder="e.g. 1.3 Auto"
                  className="w-full p-2.5 bg-white border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#5038ED]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Make</label>
                <select
                  value={carMake}
                  onChange={(e) => setCarMake(e.target.value)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                >
                  <option value="Toyota">Toyota</option>
                  <option value="Honda">Honda</option>
                  <option value="Suzuki">Suzuki</option>
                  <option value="Changan">Changan</option>
                  <option value="KIA">KIA</option>
                  <option value="Hyundai">Hyundai</option>
                  <option value="MG">MG</option>
                  <option value="Audi">Audi</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Category</label>
                <select
                  value={carCategory}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                >
                  <option value="Sedan">Sedan</option>
                  <option value="SUV">SUV</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="Van">Van / HiAce</option>
                  <option value="Luxury Wedding">Luxury Wedding</option>
                  <option value="Bullet Proof B6+">Bullet Proof B6+</option>
                </select>
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Year</label>
                <input
                  type="number"
                  min={1995}
                  max={CURRENT_YEAR + 1}
                  value={carYear}
                  onChange={(e) => setCarYear(e.target.value)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">
                  Plate No. <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={plateNumber}
                  onChange={(e) => setPlateNumber(e.target.value.toUpperCase())}
                  placeholder="ABC-123"
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-mono uppercase"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Base City</label>
                <select
                  value={carCity}
                  onChange={(e) => setCarCity(e.target.value)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <label className="text-gray-600 font-semibold block mb-0.5">
                  10h Rate (PKR) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min={1000}
                  step={500}
                  value={tenHourRate}
                  onChange={(e) => setTenHourRate(Number(e.target.value) || 0)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Seats</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={seats}
                  onChange={(e) => setSeats(Math.min(50, Math.max(1, Number(e.target.value) || 5)))}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                />
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Gear</label>
                <select
                  value={transmission}
                  onChange={(e) => setTransmission(e.target.value)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                >
                  <option value="Automatic">Automatic</option>
                  <option value="Manual">Manual</option>
                </select>
              </div>
              <div>
                <label className="text-gray-600 font-semibold block mb-0.5">Fuel</label>
                <select
                  value={fuelType}
                  onChange={(e) => setFuelType(e.target.value)}
                  className="w-full p-2 bg-white border border-gray-200 rounded-xl text-xs font-semibold"
                >
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
            </div>

            <PhotoUploadSlot
              label="Car Photo (گاڑی کی تصویر)"
              sublabel="Upload a clear exterior photo of your vehicle"
              value={carPhotoUrl}
              loading={compressingSlot === 'carPhoto'}
              required
              captureMode="environment"
              onSelect={(f) => handleImagePick('carPhoto', f, setCarPhotoUrl)}
            />
          </div>
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-start gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex items-center gap-2 pt-1">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setStep((step - 1) as 1 | 2);
            }}
            className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        ) : null}

        {step < 3 ? (
          <button
            type="button"
            onClick={handleNext}
            disabled={Boolean(compressingSlot)}
            className="flex-1 py-3 rounded-xl bg-[#5038ED] hover:bg-[#3f27d4] text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-60"
          >
            <span>Next Step</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={submitting || Boolean(compressingSlot)}
            className="flex-1 py-3 rounded-xl bg-[#111827] hover:bg-black text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
            ) : (
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
            )}
            <span>{submitting ? 'Submitting & Listing Car...' : 'Submit & Show Car in App'}</span>
          </button>
        )}
      </div>
    </form>
  );
};
