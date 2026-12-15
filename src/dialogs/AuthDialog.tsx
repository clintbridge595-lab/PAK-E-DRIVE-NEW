import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { formatGoogleAuthError } from '../firebase';
import { X, ShieldCheck, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

interface AuthDialogProps {
  onDismiss: () => void;
}

function formatCnicInput(raw: string): string {
  const digits = raw.replace(/\D/g, '').slice(0, 13);
  if (digits.length <= 5) return digits;
  if (digits.length <= 12) return `${digits.slice(0, 5)}-${digits.slice(5)}`;
  return `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

export const AuthDialog: React.FC<AuthDialogProps> = ({ onDismiss }) => {
  const {
    registerClient,
    loginUser,
    signInWithGoogle,
    firebaseUser,
    isFirebaseSynced,
    userProfile
  } = useApp();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState(
    userProfile.name && userProfile.name !== 'Guest Member'
      ? userProfile.name
      : firebaseUser?.displayName || 'Mehdi Raza'
  );
  const [phone, setPhone] = useState(userProfile.phone || '+92 315 2292493');
  const [email, setEmail] = useState(
    firebaseUser?.email || userProfile.email || 'mehdi.raza@pakedrive.pk'
  );
  const [cnic, setCnic] = useState(
    userProfile.cnic ? formatCnicInput(userProfile.cnic) : ''
  );
  const [googleLoading, setGoogleLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      const user = await signInWithGoogle();
      if (user) {
        if (user.displayName) setName(user.displayName);
        if (user.email) setEmail(user.email);
        onDismiss();
      }
    } catch (err) {
      setAuthError(formatGoogleAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedCnic = formatCnicInput(cnic);
    if (formattedCnic.replace(/\D/g, '').length !== 13) {
      setAuthError('Please enter a valid 13-digit CNIC / NIC number (e.g. 42101-1234567-1).');
      return;
    }
    setAuthError(null);
    if (isRegister) {
      registerClient(name, phone, email, formattedCnic);
    } else {
      loginUser(name, phone, email, formattedCnic);
    }
    onDismiss();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white rounded-3xl max-w-md w-full p-5 space-y-4 shadow-2xl border border-gray-200">
        <div className="flex items-start justify-between">
          <div>
            <h3 className="text-base font-bold text-gray-900 leading-tight">
              {isRegister ? 'Client Account Registration' : 'Sign In to PAK E DRIVE'}
            </h3>
            <p className="text-xs text-gray-500">
              Sync bookings, chauffeur tracking & verified profile in the cloud
            </p>
          </div>
          <button onClick={onDismiss} className="p-1 rounded-full text-gray-400 hover:text-gray-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Google Sign-In Section */}
        <div className="space-y-2">
          {isFirebaseSynced && firebaseUser ? (
            <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <div className="min-w-0">
                  <p className="font-bold text-emerald-900 truncate">
                    Connected: {firebaseUser.email || firebaseUser.displayName}
                  </p>
                  <p className="text-[11px] text-emerald-700">
                    Cloud database & bookings synced
                  </p>
                </div>
              </div>
              <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
            </div>
          ) : (
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={googleLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-gray-50 text-gray-800 border border-gray-300 font-bold text-xs transition-colors shadow-xs flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[#5038ED]" />
              ) : (
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                  />
                </svg>
              )}
              <span>{googleLoading ? 'Connecting Google Account...' : 'Continue with Google'}</span>
            </button>
          )}

          {authError && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}
        </div>

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-gray-200" />
          <span className="shrink mx-3 text-[10px] font-bold uppercase text-gray-400">
            Client Contact & CNIC Details
          </span>
          <div className="flex-grow border-t border-gray-200" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-gray-700 font-bold block mb-1">Full Name</label>
            <input
              type="text"
              value={name ?? ''}
              onChange={(e) => setName(e.target.value)}
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
            />
          </div>

          <div>
            <label className="text-gray-700 font-bold block mb-1">Mobile Number (+92)</label>
            <input
              type="text"
              value={phone ?? ''}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
            />
          </div>

          <div>
            <label className="text-gray-700 font-bold block mb-1">CNIC (13 Digits)</label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={15}
              value={cnic ?? ''}
              onChange={(e) => {
                setCnic(formatCnicInput(e.target.value));
                if (authError) setAuthError(null);
              }}
              placeholder="42101-1234567-1"
              required
              className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238] font-mono"
            />
          </div>

          {isRegister && (
            <div>
              <label className="text-gray-700 font-bold block mb-1">Email Address</label>
              <input
                type="email"
                value={email ?? ''}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full p-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#111827] hover:bg-black text-white font-bold text-xs transition-colors shadow-md mt-2 cursor-pointer"
          >
            {isRegister ? 'Save & Register Client Profile' : 'Save & Continue'}
          </button>

          <div className="text-center pt-1">
            <button
              type="button"
              onClick={() => setIsRegister(!isRegister)}
              className="text-xs font-semibold text-[#132238] hover:underline"
            >
              {isRegister
                ? 'Already have an account? Sign In'
                : "Don't have an account? Register as Client"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
