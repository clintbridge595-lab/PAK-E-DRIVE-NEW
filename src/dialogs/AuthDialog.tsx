import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  formatCnicInput,
  isValidCnic,
  isValidPakistaniPhone,
  sanitizePhoneInput,
  sanitizeTextInput,
  OFFICIAL_EMAIL,
  OFFICIAL_PHONE_DISPLAY,
  buildWhatsAppUrl
} from '../utils/security';
import {
  X,
  UserCheck,
  AlertCircle,
  Phone,
  Mail,
  MessageCircle,
  ShieldCheck
} from 'lucide-react';

interface AuthDialogProps {
  onDismiss: () => void;
}

export const AuthDialog: React.FC<AuthDialogProps> = ({ onDismiss }) => {
  const { registerClient, loginUser, userProfile } = useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member'
      ? userProfile.name
      : ''
  );
  const [phone, setPhone] = useState(
    userProfile.phone && userProfile.phone !== OFFICIAL_PHONE_DISPLAY
      ? userProfile.phone
      : ''
  );
  const [email, setEmail] = useState(
    userProfile.email &&
      userProfile.email !== 'member@pakedrive.pk' &&
      userProfile.email !== 'mehdi.raza@pakedrive.pk'
      ? userProfile.email
      : ''
  );
  const [cnic, setCnic] = useState(
    userProfile.cnic ? formatCnicInput(userProfile.cnic) : ''
  );
  const [authError, setAuthError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeTextInput(name, 100);
    const cleanPhone = sanitizePhoneInput(phone);
    const cleanEmail = sanitizeTextInput(email, 160);
    const formattedCnic = formatCnicInput(cnic);

    if (cleanName.length < 2) {
      setAuthError('Please enter your full name.');
      return;
    }
    if (!isValidPakistaniPhone(cleanPhone)) {
      setAuthError('Please enter a valid Pakistani mobile number (e.g. 0300-1234567 or +92 315 2292493).');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setAuthError('Please enter a valid email address or leave it blank.');
      return;
    }
    if (!isValidCnic(formattedCnic)) {
      setAuthError('Please enter a valid 13-digit CNIC / NIC number (e.g. 42101-1234567-1).');
      return;
    }

    setAuthError(null);
    if (isRegister) {
      registerClient(cleanName, cleanPhone, cleanEmail, formattedCnic);
    } else {
      loginUser(cleanName, cleanPhone, cleanEmail, formattedCnic);
    }
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-gray-200 max-h-[92vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#5038ED]/10 text-[#5038ED] flex items-center justify-center shrink-0 mt-0.5">
              <UserCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900 leading-tight">
                {isRegister ? 'Create Customer Profile' : 'Simple Customer Login'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Quick sign-in with your name, mobile number &amp; CNIC — no Google account needed
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close login dialog"
            className="p-1 rounded-full text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>
            Your bookings save instantly and send directly to our WhatsApp ({OFFICIAL_PHONE_DISPLAY}).
          </span>
        </div>

        {authError && (
          <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-gray-700 font-bold block mb-1">Full Name *</label>
            <input
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (authError) setAuthError(null);
              }}
              placeholder="e.g. Muhammad Ali"
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5038ED]"
            />
          </div>

          <div>
            <label className="text-gray-700 font-bold block mb-1">Mobile / WhatsApp Number *</label>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => {
                setPhone(sanitizePhoneInput(e.target.value));
                if (authError) setAuthError(null);
              }}
              placeholder="e.g. 0300-1234567"
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5038ED]"
            />
          </div>

          <div>
            <label className="text-gray-700 font-bold block mb-1">CNIC (13 Digits) *</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={15}
              value={cnic}
              onChange={(e) => {
                setCnic(formatCnicInput(e.target.value));
                if (authError) setAuthError(null);
              }}
              placeholder="42101-1234567-1"
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5038ED] font-mono"
            />
          </div>

          <div>
            <label className="text-gray-700 font-bold block mb-1">
              Email Address <span className="text-gray-400 font-normal">(Optional)</span>
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (authError) setAuthError(null);
              }}
              placeholder="you@example.com"
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#5038ED]"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#5038ED] hover:bg-[#3f27d4] text-white font-bold text-xs transition-colors shadow-md mt-2 cursor-pointer"
          >
            {isRegister ? 'Create Profile & Continue' : 'Login & Continue'}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-xs font-semibold text-[#132238] hover:underline cursor-pointer"
            >
              {isRegister
                ? 'Already have a profile? Simple Login'
                : 'New customer? Register Profile'}
            </button>
          </div>
        </form>

        <div className="pt-3 border-t border-gray-100 text-[11px] text-gray-500 space-y-1.5">
          <p className="font-bold text-gray-700 text-center">Official PAK E DRIVE Helpline</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <a
              href={buildWhatsAppUrl('Assalam-o-Alaikum PAK E DRIVE! I need help with login/booking.')}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>{OFFICIAL_PHONE_DISPLAY}</span>
            </a>
            <a
              href={`mailto:${OFFICIAL_EMAIL}`}
              className="inline-flex items-center gap-1 font-semibold text-[#5038ED] hover:underline"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{OFFICIAL_EMAIL}</span>
            </a>
          </div>
          <p className="text-[10px] text-gray-400 text-center flex items-center justify-center gap-1">
            <Phone className="w-3 h-3" />
            <span>24/7 Dispatch &amp; Customer Support</span>
          </p>
        </div>
      </div>
    </div>
  );
};
