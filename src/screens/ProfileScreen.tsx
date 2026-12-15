import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatGoogleAuthError } from '../firebase';
import {
  ShieldCheck,
  CreditCard,
  Car,
  Globe,
  FileText,
  Info,
  LogOut,
  Edit3,
  Code2,
  Navigation,
  CloudCheck,
  Loader2,
  AlertCircle,
  ClipboardCheck,
  HelpCircle
} from 'lucide-react';

export const ProfileScreen: React.FC = () => {
  const {
    userProfile,
    firebaseUser,
    isAdmin,
    myVerification,
    driverVerifications,
    isFirebaseSynced,
    signInWithGoogle,
    language,
    setLanguage,
    setShowDriverPartnerDialog,
    setShowAuthDialog,
    setShowVerificationDialog,
    setShowAdminPanel,
    setShowLiveTracking,
    setShowBuildLogAnalyzer,
    setShowPrivacyPolicy,
    setShowAboutApp,
    setShowFaqSupport,
    setPaymentCar,
    fleet,
    logout,
    deleteAccount,
    updateProfile
  } = useApp();

  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(userProfile.name ?? '');
  const [editPhone, setEditPhone] = useState(userProfile.phone ?? '');
  const [editCity, setEditCity] = useState(userProfile.city ?? '');
  const [editAddress, setEditAddress] = useState(userProfile.address ?? '');

  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'logout' | 'delete' | null>(null);

  useEffect(() => {
    setEditName(userProfile.name ?? '');
    setEditPhone(userProfile.phone ?? '');
    setEditCity(userProfile.city ?? '');
    setEditAddress(userProfile.address ?? '');
  }, [userProfile]);

  const handleGoogleConnect = async () => {
    setGoogleError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setGoogleError(formatGoogleAuthError(err));
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: editName,
      phone: editPhone,
      city: editCity,
      address: editAddress
    });
    setIsEditing(false);
  };

  return (
    <div className="pb-24 px-3 sm:px-4 max-w-3xl mx-auto space-y-4 pt-2">
      {/* Cloud Sync / Google Auth Banner */}
      {!firebaseUser ? (
        <div className="bg-white rounded-2xl border border-indigo-200 p-4 shadow-xs space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-gray-900">
                Sign in for Cloud Backup & Real-Time Sync
              </h4>
              <p className="text-xs text-gray-500 mt-0.5">
                Link your Google account to save bookings, reviews, and driver verifications across devices.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleGoogleConnect}
            disabled={googleLoading}
            className="w-full py-2.5 px-4 rounded-xl bg-[#132238] hover:bg-black text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {googleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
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
            <span>{googleLoading ? 'Connecting...' : 'Sign in with Google'}</span>
          </button>
          {googleError && (
            <div className="flex items-start gap-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{googleError}</span>
            </div>
          )}
        </div>
      ) : null}

      {/* Profile Overview Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {firebaseUser?.photoURL ? (
              <img
                src={firebaseUser.photoURL}
                alt={userProfile.name || 'Profile'}
                className="w-14 h-14 rounded-full object-cover border border-gray-200"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-[#132238] text-white flex items-center justify-center font-bold text-xl">
                {userProfile.name ? userProfile.name.charAt(0).toUpperCase() : 'M'}
              </div>
            )}
            <div>
              <h3 className="text-base font-bold text-gray-900 leading-tight">
                {userProfile.name || 'Guest Member'}
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                {userProfile.phone || '+92 315 2292493'}
                {firebaseUser?.email ? ` • ${firebaseUser.email}` : ''}
              </p>
              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                {(() => {
                  const isPending =
                    myVerification?.status === 'Pending Admin Approval' ||
                    myVerification?.status === 'Pending Admin Verification' ||
                    userProfile.nadraVerificationStatus === 'PENDING_ADMIN_APPROVAL' ||
                    userProfile.nadraVerificationStatus === 'PENDING_ADMIN_VERIFICATION';
                  const isRejected =
                    myVerification?.status === 'Rejected' ||
                    userProfile.nadraVerificationStatus === 'FAILED';
                  const isApproved =
                    myVerification?.status === 'Approved' ||
                    userProfile.isNadraVerified;

                  if (isPending) {
                    return (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        <ShieldCheck className="w-3 h-3 text-amber-600" />
                        Pending Admin Approval
                      </span>
                    );
                  }
                  if (isRejected) {
                    return (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                        <AlertCircle className="w-3 h-3 text-rose-600" />
                        Verification Rejected
                      </span>
                    );
                  }
                  return (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      {userProfile.accountType === 'DRIVER' || userProfile.isDriverPartner
                        ? isApproved || userProfile.isLicenseVerified
                          ? 'Verified Driver Partner'
                          : 'Driver Partner (Verification Required)'
                        : isApproved
                        ? 'Verified Account'
                        : 'Client Account'}
                    </span>
                  );
                })()}
                {isFirebaseSynced && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    <CloudCheck className="w-3 h-3 text-indigo-600" />
                    Cloud Synced
                  </span>
                )}
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="p-2 rounded-xl text-gray-600 hover:bg-gray-100"
            title="Edit Profile"
          >
            <Edit3 className="w-4 h-4" />
          </button>
        </div>

        {/* Trips Stats & Info row */}
        <div className="grid grid-cols-3 gap-2 mt-4 pt-3 border-t border-gray-100 text-center">
          <div className="bg-gray-50 rounded-xl p-2.5">
            <span className="text-[10px] text-gray-400 font-bold block uppercase">
              Total Trips
            </span>
            <span className="text-base font-black text-[#132238]">
              {userProfile.totalTrips}
            </span>
          </div>
          <div className="bg-gray-50 rounded-xl p-2.5">
            <span className="text-[10px] text-gray-400 font-bold block uppercase">
              City
            </span>
            <span className="text-xs font-bold text-[#132238] truncate block">
              {userProfile.city || 'Karachi'}
            </span>
          </div>
          <div className="bg-gray-50 rounded-xl p-2.5">
            <span className="text-[10px] text-gray-400 font-bold block uppercase">
              CNIC
            </span>
            <span className="text-[11px] font-bold text-emerald-700 truncate block">
              {userProfile.cnic ? `${userProfile.cnic.slice(0, 5)}...` : 'Not Set'}
            </span>
          </div>
        </div>

        {/* Editing Form Drawer */}
        {isEditing && (
          <form onSubmit={handleSaveProfile} className="mt-4 pt-4 border-t border-gray-200 space-y-3">
            <h4 className="text-xs font-bold text-gray-700 uppercase">Update Details</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                value={editName ?? ''}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="Full Name"
                className="px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
              <input
                type="text"
                value={editPhone ?? ''}
                onChange={(e) => setEditPhone(e.target.value)}
                placeholder="Phone (+92)"
                className="px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
              <input
                type="text"
                value={editCity ?? ''}
                onChange={(e) => setEditCity(e.target.value)}
                placeholder="City"
                className="px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
              <input
                type="text"
                value={editAddress ?? ''}
                onChange={(e) => setEditAddress(e.target.value)}
                placeholder="Address"
                className="px-3 py-2 border border-gray-200 rounded-xl focus:outline-none focus:border-[#132238]"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-xl text-gray-600 bg-gray-100 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-xl bg-[#132238] text-white text-xs font-bold"
              >
                Save
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Language Switch Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-4 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Globe className="w-5 h-5 text-gray-600" />
          <div>
            <p className="text-sm font-bold text-gray-900">Application Language</p>
            <p className="text-xs text-gray-500">English / اردو (Pakistan)</p>
          </div>
        </div>
        <div className="flex items-center bg-gray-100 p-1 rounded-xl">
          <button
            onClick={() => setLanguage('en')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
              language === 'en' ? 'bg-[#132238] text-white' : 'text-gray-600'
            }`}
          >
            English
          </button>
          <button
            onClick={() => setLanguage('ur')}
            className={`px-3 py-1 text-xs font-bold rounded-lg transition-colors ${
              language === 'ur' ? 'bg-[#132238] text-white' : 'text-gray-600'
            }`}
          >
            اردو
          </button>
        </div>
      </div>

      {/* Security & Verification Management */}
      <div className="bg-white rounded-2xl border border-gray-200 p-2 shadow-xs space-y-1">
        <button
          onClick={() => setShowVerificationDialog(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-600" />
            <div>
              <p className="text-xs font-bold text-gray-900">Driver Identity & License Verification</p>
              <p className="text-[11px] text-gray-500">Upload CNIC, driving license, and live selfie</p>
            </div>
          </div>
          {(() => {
            const isPending =
              myVerification?.status === 'Pending Admin Approval' ||
              myVerification?.status === 'Pending Admin Verification' ||
              userProfile.nadraVerificationStatus === 'PENDING_ADMIN_APPROVAL' ||
              userProfile.nadraVerificationStatus === 'PENDING_ADMIN_VERIFICATION';
            const isRejected =
              myVerification?.status === 'Rejected' ||
              userProfile.nadraVerificationStatus === 'FAILED';
            const isApproved =
              myVerification?.status === 'Approved' ||
              userProfile.isNadraVerified;

            if (isPending) {
              return (
                <span className="text-[11px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  Pending Admin Approval
                </span>
              );
            }
            if (isRejected) {
              return (
                <span className="text-[11px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded">
                  Rejected
                </span>
              );
            }
            return (
              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                {isApproved ? 'Verified' : 'Verify'}
              </span>
            );
          })()}
        </button>

        {(myVerification?.status === 'Rejected' ||
          userProfile.nadraVerificationStatus === 'FAILED') &&
          (myVerification?.rejectionReason || userProfile.verificationRejectionReason) && (
            <div className="mx-3 mb-2 p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-[11px] text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold">Verification Rejected: </span>
                <span>
                  {myVerification?.rejectionReason ||
                    userProfile.verificationRejectionReason}
                </span>
              </div>
            </div>
          )}

        <button
          onClick={() => setShowAdminPanel(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <ClipboardCheck className="w-5 h-5 text-[#132238]" />
            <div>
              <p className="text-xs font-bold text-gray-900">
                Admin / cPanel — Driver Verifications
              </p>
              <p className="text-[11px] text-gray-500">
                Review pending driver documents, AI flags & approve/reject
              </p>
            </div>
          </div>
          {(() => {
            const pendingCount = driverVerifications.filter(
              (v) =>
                v.status === 'Pending Admin Approval' ||
                v.status === 'Pending Admin Verification'
            ).length;
            if (isAdmin && pendingCount > 0) {
              return (
                <span className="text-[11px] font-bold text-white bg-amber-600 px-2 py-0.5 rounded-full">
                  {pendingCount} Pending
                </span>
              );
            }
            return (
              <span className="text-xs font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                cPanel
              </span>
            );
          })()}
        </button>

        <button
          onClick={() => setShowDriverPartnerDialog(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <Car className="w-5 h-5 text-indigo-600" />
            <div>
              <p className="text-xs font-bold text-gray-900">Driver Partner & Fleet Registration</p>
              <p className="text-[11px] text-gray-500">List vehicle for intercity & wapsi car bookings</p>
            </div>
          </div>
          <span className="text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
            Portal
          </span>
        </button>

        <button
          onClick={() => setShowLiveTracking(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <Navigation className="w-5 h-5 text-blue-600" />
            <div>
              <p className="text-xs font-bold text-gray-900">Live GPS Ride Tracking</p>
              <p className="text-[11px] text-gray-500">Motorway speed visualizer & route fare calculator</p>
            </div>
          </div>
          <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded">
            Open Map
          </span>
        </button>

        <button
          onClick={() => setPaymentCar(fleet[0] || null)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <CreditCard className="w-5 h-5 text-amber-600" />
            <div>
              <p className="text-xs font-bold text-gray-900">Pakistani Payment & Escrow Security</p>
              <p className="text-[11px] text-gray-500">JazzCash, EasyPaisa, PayFast Card & 1Link</p>
            </div>
          </div>
          <span className="text-xs font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
            Gateways
          </span>
        </button>

        <button
          onClick={() => setShowBuildLogAnalyzer(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left"
        >
          <div className="flex items-center gap-3">
            <Code2 className="w-5 h-5 text-purple-600" />
            <div>
              <p className="text-xs font-bold text-gray-900">AI Build Log Diagnostics</p>
              <p className="text-[11px] text-gray-500">Root-cause and auto-fix analyzer</p>
            </div>
          </div>
          <span className="text-xs font-bold text-purple-700 bg-purple-50 px-2 py-0.5 rounded">
            Diagnostics
          </span>
        </button>
      </div>

      {/* Legal & App Details */}
      <div className="bg-white rounded-2xl border border-gray-200 p-2 shadow-xs space-y-1">
        <button
          onClick={() => setShowFaqSupport(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left text-xs text-gray-800 font-medium cursor-pointer"
        >
          <span className="flex items-center gap-3">
            <HelpCircle className="w-4 h-4 text-[#5038ED]" />
            <span>FAQs: Rental Terms, Fuel &amp; Toll Taxes</span>
          </span>
          <span className="text-[11px] font-bold text-[#5038ED] bg-indigo-50 px-2 py-0.5 rounded">
            Pakistan Guide
          </span>
        </button>

        <button
          onClick={() => setShowPrivacyPolicy(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left text-xs text-gray-800 font-medium"
        >
          <span className="flex items-center gap-3">
            <FileText className="w-4 h-4 text-gray-500" />
            Privacy Policy & Rental Terms
          </span>
        </button>

        <button
          onClick={() => setShowAboutApp(true)}
          className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors text-left text-xs text-gray-800 font-medium"
        >
          <span className="flex items-center gap-3">
            <Info className="w-4 h-4 text-gray-500" />
            About PAK E DRIVE
          </span>
        </button>
      </div>

      {/* Account Switch & Logout */}
      <div className="pt-2 flex flex-col gap-2">
        <button
          onClick={() => setShowAuthDialog(true)}
          className="w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold transition-colors"
        >
          Edit Account / Switch Google or CNIC
        </button>

        {confirmAction === 'logout' ? (
          <div className="p-3 rounded-xl bg-gray-100 border border-gray-200 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-gray-700">Sign out of your session?</span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1 rounded-lg bg-white border border-gray-200 font-bold text-gray-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  logout();
                  setConfirmAction(null);
                }}
                className="px-3 py-1 rounded-lg bg-[#132238] text-white font-bold"
              >
                Sign Out
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmAction('logout')}
            className="w-full py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            Logout
          </button>
        )}

        {confirmAction === 'delete' ? (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-rose-700">Delete account & cloud data permanently?</span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={() => setConfirmAction(null)}
                className="px-3 py-1 rounded-lg bg-white border border-rose-200 font-bold text-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  deleteAccount();
                  setConfirmAction(null);
                }}
                className="px-3 py-1 rounded-lg bg-rose-600 text-white font-bold"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        ) : (
          <button
            onClick={() => setConfirmAction('delete')}
            className="text-[11px] text-rose-500 hover:underline text-center pt-1"
          >
            Delete Account & Booking Data
          </button>
        )}
      </div>
    </div>
  );
};
