import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { postApiJson } from '../lib/api';
import {
  formatCnicInput,
  isValidCnic,
  sanitizePhoneInput,
  sanitizeTextInput
} from '../utils/security';
import { recordLocalCustomer } from '../utils/adminLocalStore';
import { DriverOwnerRegistrationForm } from '../components/DriverOwnerRegistrationForm';
import {
  AlertCircle,
  ArrowRight,
  Car,
  ChevronLeft,
  IdCard,
  Loader2,
  ShieldCheck,
  UserCheck,
  X
} from 'lucide-react';

interface RoleEntryGateModalProps {
  onDismiss: () => void;
}

type GateMode = 'choose' | 'customer' | 'driver';

export const RoleEntryGateModal: React.FC<RoleEntryGateModalProps> = ({ onDismiss }) => {
  const { cities, userProfile, loginUser, updateProfile } = useApp();

  const [mode, setMode] = useState<GateMode>('choose');
  const [cnic, setCnic] = useState(userProfile.cnic ? formatCnicInput(userProfile.cnic) : '');
  const [name, setName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member' ? userProfile.name : ''
  );
  const [phone, setPhone] = useState(
    userProfile.phone && userProfile.phone !== '+92 315 2292493' ? userProfile.phone : ''
  );
  const [city, setCity] = useState(userProfile.city || 'Karachi');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const availableCities = cities.filter((c) => c !== 'All Cities');

  const markOnboarded = () => {
    try {
      localStorage.setItem('pakedrive_role_onboarded_v2', '1');
    } catch {}
  };

  const handleSkip = () => {
    markOnboarded();
    onDismiss();
  };

  const handleCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const formattedCnic = formatCnicInput(cnic);
    if (!isValidCnic(formattedCnic)) {
      setError('Please enter your valid 13-digit Pakistani CNIC number (e.g. 42101-1234567-1).');
      return;
    }

    const cleanName = sanitizeTextInput(name, 100) || 'Valued Customer';
    const cleanPhone = sanitizePhoneInput(phone);

    setSubmitting(true);
    try {
      loginUser(cleanName, cleanPhone || userProfile.phone, userProfile.email, formattedCnic);
      updateProfile({
        accountType: 'CLIENT',
        city,
        cnic: formattedCnic
      });

      recordLocalCustomer({
        name: cleanName,
        phone: cleanPhone,
        cnic: formattedCnic,
        city
      });

      await postApiJson('/api/registrations/customer', {
        name: cleanName,
        phone: cleanPhone,
        cnic: formattedCnic,
        city
      }).catch(() => {
        // Keep customer profile active even if offline
      });

      markOnboarded();
      onDismiss();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#0E0C24]/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-white rounded-3xl w-full max-w-lg max-h-[94vh] flex flex-col shadow-2xl border border-purple-200/60 overflow-hidden">
        {/* Top Brand Header */}
        <div className="bg-gradient-to-br from-[#5038ED] via-[#462EE3] to-[#132238] text-white px-5 py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/pwa-192x192.png"
              alt="PAK E DRIVE"
              className="w-11 h-11 rounded-2xl object-cover border border-white/25 bg-black shrink-0"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  '/images/pakedrive_clean_logo_1789361880089.jpg';
              }}
            />
            <div className="min-w-0">
              <h2 className="text-base font-extrabold tracking-tight leading-tight truncate">
                Welcome to PAK E DRIVE
              </h2>
              <p className="text-[11px] text-purple-100 leading-tight mt-0.5">
                {mode === 'choose'
                  ? 'Please select how you want to continue'
                  : mode === 'customer'
                  ? 'Quick Customer Entry — CNIC Only'
                  : 'Join Driver & Car Owner Portal'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="p-1.5 rounded-full text-white/75 hover:text-white hover:bg-white/15 cursor-pointer shrink-0"
            aria-label="Skip and browse cars"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {mode === 'choose' && (
            <>
              <div className="text-center space-y-1">
                <p className="text-sm font-extrabold text-gray-900">
                  How would you like to use PAK E DRIVE?
                </p>
                <p className="text-xs text-gray-500">
                  آپ ڈرائیور / کار اونر ہیں یا کسٹمر؟ اپنا آپشن منتخب کریں
                </p>
              </div>

              <div className="space-y-3">
                {/* Option 1: Driver / Car Owner */}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('driver');
                  }}
                  className="w-full text-left p-4 rounded-2xl border-2 border-[#5038ED] bg-indigo-50/60 hover:bg-indigo-50 transition-all shadow-sm flex items-center gap-3.5 cursor-pointer group active:scale-[0.99]"
                >
                  <div className="w-12 h-12 rounded-2xl bg-[#5038ED] text-white flex items-center justify-center shrink-0 shadow-md">
                    <Car className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-sm font-extrabold text-gray-900">
                        Join Driver / Car Owner Portal
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-[#5038ED] mt-0.5">
                      ڈرائیور یا کار اونر بنیں — اپنی گاڑی رجسٹر کریں
                    </p>
                    <p className="text-[10px] text-gray-600 mt-0.5">
                      Upload CNIC, Driving License, Selfie &amp; Car Photo to list your vehicle
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-[#5038ED] shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>

                {/* Option 2: Customer — Book a Car */}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('customer');
                  }}
                  className="w-full text-left p-4 rounded-2xl border-2 border-emerald-600 bg-emerald-50/60 hover:bg-emerald-50 transition-all shadow-sm flex items-center gap-3.5 cursor-pointer group active:scale-[0.99]"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-extrabold text-gray-900 block">
                      Customer — Book a Car
                    </span>
                    <p className="text-[11px] font-semibold text-emerald-700 mt-0.5">
                      کسٹمر — گاڑی بک کریں (صرف CNIC نمبر درکار ہے)
                    </p>
                    <p className="text-[10px] text-gray-600 mt-0.5">
                      Fast 10-second entry with your 13-digit CNIC number — no Google login
                    </p>
                  </div>
                  <ArrowRight className="w-5 h-5 text-emerald-700 shrink-0 group-hover:translate-x-0.5 transition-transform" />
                </button>
              </div>

              <div className="flex items-center justify-center gap-1.5 text-[10px] text-gray-500 pt-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>Verified chauffeurs &amp; secure booking records across Pakistan</span>
              </div>

              <button
                type="button"
                onClick={handleSkip}
                className="w-full py-2 text-xs font-semibold text-gray-500 hover:text-gray-800 underline underline-offset-2 cursor-pointer"
              >
                Skip &amp; Browse Cars First
              </button>
            </>
          )}

          {mode === 'customer' && (
            <form onSubmit={handleCustomerSubmit} className="space-y-3.5 text-xs">
              <div className="flex items-center gap-2 bg-emerald-50 border border-emerald-200 rounded-2xl p-3">
                <IdCard className="w-5 h-5 text-emerald-700 shrink-0" />
                <div>
                  <p className="font-extrabold text-emerald-950">Simple Customer Registration</p>
                  <p className="text-[11px] text-emerald-800">
                    Enter your 13-digit CNIC number to continue to car booking.
                  </p>
                </div>
              </div>

              <div>
                <label className="text-gray-700 font-bold block mb-1">
                  Pakistani CNIC (13 Digits) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={15}
                  value={cnic}
                  onChange={(e) => {
                    setCnic(formatCnicInput(e.target.value));
                    if (error) setError(null);
                  }}
                  placeholder="42101-1234567-1"
                  required
                  className="w-full p-3 bg-gray-50 border-2 border-gray-200 focus:border-emerald-600 focus:bg-white rounded-xl text-sm font-mono font-bold focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="text-gray-600 font-semibold block mb-1">
                    Full Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-emerald-600"
                  />
                </div>
                <div>
                  <label className="text-gray-600 font-semibold block mb-1">
                    Mobile / WhatsApp (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(sanitizePhoneInput(e.target.value))}
                    placeholder="0300 1234567"
                    className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-600 font-semibold block mb-1">City</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold focus:outline-none focus:border-emerald-600"
                >
                  {availableCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {error && (
                <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px] font-semibold flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setMode('choose');
                  }}
                  className="px-4 py-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center gap-1 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Back</span>
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4" />
                  )}
                  <span>{submitting ? 'Saving...' : 'Continue to Book a Car'}</span>
                </button>
              </div>
            </form>
          )}

          {mode === 'driver' && (
            <DriverOwnerRegistrationForm
              onBack={() => setMode('choose')}
              onSuccess={onDismiss}
              onDoneLabel="Done — View My Car in Fleet"
            />
          )}
        </div>
      </div>
    </div>
  );
};
