import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { uploadStorageFile } from '../firebase';
import { Car } from '../types';
import { X, Car as CarIcon, ShieldCheck, CheckCircle2, Upload, Loader2, AlertCircle } from 'lucide-react';

interface DriverPartnerDialogProps {
  onDismiss: () => void;
}

function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export const DriverPartnerDialog: React.FC<DriverPartnerDialogProps> = ({ onDismiss }) => {
  const { cities, addPartnerCar, registerDriverPartner, firebaseUser, userProfile } = useApp();

  const [carName, setCarName] = useState('Corolla GLi');
  const [variant, setVariant] = useState('1.3 VVT-i Auto');
  const [make, setMake] = useState('Toyota');
  const [category, setCategory] = useState('Sedan');
  const [dailyRate, setDailyRate] = useState(6000);
  const [tenHourRate, setTenHourRate] = useState(6000);
  const [city, setCity] = useState('Karachi');
  const [seats, setSeats] = useState(5);
  const [driverName, setDriverName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member' ? userProfile.name : ''
  );
  const [phone, setPhone] = useState(userProfile.phone || '');
  const [cnic, setCnic] = useState(() =>
    userProfile.cnic ? formatCnicInput(userProfile.cnic) : ''
  );
  const [license, setLicense] = useState(userProfile.driverLicenseNumber || '');
  const [vehiclePhoto, setVehiclePhoto] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleCategoryChange = (nextCat: string) => {
    setCategory(nextCat);
    if (nextCat === 'Van') setSeats(14);
    else if (nextCat === 'SUV') setSeats(7);
    else if (nextCat === 'Hatchback') setSeats(4);
    else setSeats(5);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const formattedCnic = formatCnicInput(cnic);
    if (formattedCnic.replace(/\D/g, '').length !== 13) {
      setFormError('Please enter a valid 13-digit CNIC / NIC number before adding your vehicle.');
      return;
    }
    if (!license.trim()) {
      setFormError('Please enter your valid Driving License number.');
      return;
    }
    if (Number(tenHourRate) <= 0) {
      setFormError('Please enter a valid 10-hour rate in PKR.');
      return;
    }

    setCnic(formattedCnic);
    setIsUploading(true);

    let resolvedImageUrl =
      make === 'Toyota' ? '/images/car_corolla_altis.jpg' : '/images/car_changan_x7_black.jpg';

    if (vehiclePhoto && firebaseUser) {
      try {
        const uploadedUrl = await uploadStorageFile(
          `partner_vehicles/${firebaseUser.uid}/${Date.now()}_${vehiclePhoto.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`,
          vehiclePhoto
        );
        if (uploadedUrl && uploadedUrl.length <= 300) {
          resolvedImageUrl = uploadedUrl;
        }
      } catch {
        // Gracefully fall back to bundled fleet photo if Firebase Storage rules are not enabled yet
      }
    }

    const numericRate = Number(tenHourRate);
    const newCar: Car = {
      id: `partner_${Date.now()}`,
      name: carName,
      variant,
      make,
      category,
      dailyRate: numericRate || Number(dailyRate),
      tenHourRate: numericRate,
      priceDisplay: `Rs. ${numericRate.toLocaleString()} / 10h`,
      rateType: "/ 10h",
      routeSnippet: `${city} • Partner Fleet`,
      fromCity: city,
      toCity: "Intercity / Local",
      imageUrl: resolvedImageUrl,
      engineSpec: variant || "1.3L VVT-i",
      seats: Math.min(50, Math.max(1, Number(seats) || 5)),
      transmission: "Automatic",
      fuelType: "Petrol",
      serviceType: "Verified Partner Chauffeur",
      isFeatured: true,
      rating: 5.0,
      reviewCount: 1,
      description: "Verified Partner Vehicle with ID & driving license cleared commercial driver.",
      features: ["Chilled AC", "Clean Interior", "Punctual Chauffeur", "City & Intercity"],
      isPartnerCar: true,
      partnerDriverName: driverName,
      partnerCnic: formattedCnic,
      partnerPhone: phone
    };

    addPartnerCar(newCar);
    registerDriverPartner(driverName, phone, firebaseUser?.email || "", formattedCnic, license.trim());
    setIsUploading(false);
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-lg w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-200 p-5 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-full bg-[#132238] text-white flex items-center justify-center">
              <CarIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 leading-tight">
                Driver Partner & Car Listing Portal
              </h3>
              <p className="text-xs text-gray-500">
                List your car with chauffeur & earn daily income across Pakistan
              </p>
            </div>
          </div>
          <button onClick={onDismiss} className="p-1 rounded-full text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {submitted ? (
          <div className="text-center py-6 space-y-3">
            <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h4 className="text-base font-bold text-gray-900">
              Vehicle Listed Successfully!
            </h4>
            <p className="text-xs text-gray-600">
              Your <span className="font-bold">{carName} ({variant})</span> is now available on PAK E DRIVE with the <span className="text-emerald-700 font-bold">Partner Driver</span> badge.
            </p>
            <button
              onClick={onDismiss}
              className="w-full py-2.5 rounded-xl bg-[#111827] text-white text-xs font-bold"
            >
              Go to Fleet
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3 text-xs">
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-2">
              <span className="font-bold text-gray-900 uppercase block">Vehicle Information</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-600 block mb-0.5">Car Model Name</label>
                  <input
                    type="text"
                    value={carName ?? ''}
                    onChange={(e) => setCarName(e.target.value)}
                    placeholder="e.g. Corolla, Civic, Alto"
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-gray-600 block mb-0.5">Variant / Engine</label>
                  <input
                    type="text"
                    value={variant ?? ''}
                    onChange={(e) => setVariant(e.target.value)}
                    placeholder="e.g. Altis 1.6, VXR"
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <label className="text-gray-600 block mb-0.5">Make / Brand</label>
                  <select
                    value={make}
                    onChange={(e) => setMake(e.target.value)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold"
                  >
                    <option value="Toyota">Toyota</option>
                    <option value="Honda">Honda</option>
                    <option value="Suzuki">Suzuki</option>
                    <option value="Changan">Changan</option>
                    <option value="KIA">KIA</option>
                    <option value="Hyundai">Hyundai</option>
                    <option value="Audi">Audi</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div>
                  <label className="text-gray-600 block mb-0.5">Category</label>
                  <select
                    value={category ?? 'Sedan'}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold"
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
                  <label className="text-gray-600 block mb-0.5">Seats</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={Number.isFinite(seats) ? seats : 5}
                    onChange={(e) => setSeats(Math.min(50, Math.max(1, Number(e.target.value) || 5)))}
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold"
                  />
                </div>
                <div>
                  <label className="text-gray-600 block mb-0.5">10-Hour Rate (PKR)</label>
                  <input
                    type="number"
                    min={1000}
                    value={Number.isFinite(tenHourRate) ? tenHourRate : 0}
                    onChange={(e) => {
                      const val = Number(e.target.value) || 0;
                      setTenHourRate(val);
                      setDailyRate(val);
                    }}
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-bold"
                  />
                </div>
                <div className="col-span-2">
                  <label className="text-gray-600 block mb-0.5">Base City</label>
                  <select
                    value={city ?? 'Karachi'}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-semibold"
                  >
                    {cities.filter(c => c !== "All Cities").map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 p-3 rounded-xl border border-gray-200 space-y-2">
              <span className="font-bold text-gray-900 uppercase block">Chauffeur / Owner Verification</span>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-600 block mb-0.5">Driver Full Name</label>
                  <input
                    type="text"
                    value={driverName ?? ''}
                    onChange={(e) => setDriverName(e.target.value)}
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label className="text-gray-600 block mb-0.5">Mobile Number</label>
                  <input
                    type="text"
                    value={phone ?? ''}
                    onChange={(e) => setPhone(e.target.value)}
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-gray-600 block mb-0.5">Pakistani CNIC (13 Digits)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={15}
                    value={cnic ?? ''}
                    onChange={(e) => {
                      setCnic(formatCnicInput(e.target.value));
                      if (formError) setFormError(null);
                    }}
                    placeholder="42101-1234567-1"
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="text-gray-600 block mb-0.5">Driving License Number</label>
                  <input
                    type="text"
                    value={license ?? ''}
                    onChange={(e) => {
                      setLicense(e.target.value);
                      if (formError) setFormError(null);
                    }}
                    placeholder="e.g. DL-KHI-44391"
                    required
                    className="w-full p-2 bg-white border border-gray-200 rounded-lg text-xs font-mono"
                  />
                </div>
              </div>
              {formError && (
                <p className="text-[11px] text-rose-600 font-semibold flex items-center gap-1 pt-0.5">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{formError}</span>
                </p>
              )}
              <div>
                <label className="text-gray-600 block mb-0.5">Vehicle Photo (Optional Cloud Upload)</label>
                <label className="flex items-center justify-between p-2 bg-white border border-dashed border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
                  <span className="text-[11px] text-gray-600 truncate">
                    {vehiclePhoto ? vehiclePhoto.name : 'Choose vehicle photo (JPG/PNG)'}
                  </span>
                  <Upload className="w-3.5 h-3.5 text-gray-500 shrink-0" />
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setVehiclePhoto(e.target.files?.[0] || null)}
                    className="hidden"
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={isUploading}
              className="w-full py-3 rounded-xl bg-[#111827] hover:bg-black text-white font-bold transition-colors shadow-md flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
            >
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin text-emerald-400" />
              ) : (
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
              )}
              <span>{isUploading ? 'Uploading & Listing Vehicle...' : 'List Vehicle on PAK E DRIVE'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
