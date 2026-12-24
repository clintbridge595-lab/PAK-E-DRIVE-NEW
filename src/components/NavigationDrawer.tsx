import React from 'react';
import { useApp } from '../context/AppContext';
import {
  OFFICIAL_EMAIL,
  OFFICIAL_PHONE_DISPLAY,
  buildWhatsAppUrl
} from '../utils/security';
import {
  Car,
  Ticket,
  Search,
  MessageSquare,
  User,
  ShieldCheck,
  CreditCard,
  Navigation,
  FileText,
  Info,
  X,
  Phone,
  Mail,
  CheckCircle,
  LogIn,
  ClipboardCheck,
  HelpCircle
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({ isOpen, onClose }) => {
  const {
    userProfile,
    isAdmin,
    myVerification,
    driverVerifications,
    setActiveTab,
    setShowDriverPartnerDialog,
    setShowAuthDialog,
    setShowVerificationDialog,
    setShowAdminPanel,
    setShowLiveTracking,
    setShowPrivacyPolicy,
    setShowAboutApp,
    setShowFaqSupport,
    setShowRoleGate,
    setPaymentCar,
    fleet
  } = useApp();

  if (!isOpen) return null;

  const navigateTo = (tabIndex: number) => {
    setActiveTab(tabIndex);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={onClose}
      />

      {/* Drawer content */}
      <div className="relative w-80 max-w-[85%] bg-white h-full shadow-2xl flex flex-col z-10 overflow-y-auto">
        {/* Header with authentic brand and user status */}
        <div className="p-4 bg-gradient-to-br from-[#5038ED] via-[#462EE3] to-[#391EC9] text-white">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2.5">
              <img
                src="/pwa-192x192.png"
                alt="PAK E DRIVE Logo"
                className="w-10 h-10 object-cover rounded-xl shadow-xs border border-white/20 bg-black"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = '/images/pakedrive_clean_logo_1789361880089.jpg';
                }}
              />
              <div>
                <h2 className="text-sm font-extrabold text-white leading-tight">PAK E DRIVE</h2>
                <p className="text-[11px] text-purple-200">Rent A Car Pakistan</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-full text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="mt-2">
            <p className="text-sm font-bold text-white">{userProfile.name}</p>
            <p className="text-xs text-purple-200">{userProfile.phone || "+92 315 2292493"}</p>

            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-white text-[10px] font-bold backdrop-blur-xs">
              <ShieldCheck className="w-3 h-3 text-emerald-300" />
              <span>
                {myVerification?.status === 'Pending Admin Approval' ||
                myVerification?.status === 'Pending Admin Verification' ||
                userProfile.nadraVerificationStatus === 'PENDING_ADMIN_APPROVAL' ||
                userProfile.nadraVerificationStatus === 'PENDING_ADMIN_VERIFICATION'
                  ? 'Pending Admin Approval'
                  : myVerification?.status === 'Rejected' ||
                    userProfile.nadraVerificationStatus === 'FAILED'
                  ? 'Verification Rejected'
                  : myVerification?.status === 'Approved' || userProfile.isNadraVerified
                  ? 'Verified Account'
                  : userProfile.accountType === 'DRIVER' || userProfile.isDriverPartner
                  ? 'Driver Partner (ID & License)'
                  : 'Client Account'}
              </span>
            </div>
          </div>
        </div>

        {/* PWA App Install Banner in Drawer */}
        <div className="px-3 pt-3 pb-1">
          <PWAInstallButton variant="drawer" />
        </div>

        {/* Navigation list */}
        <div className="py-2 flex-1 space-y-0.5 px-2">
          <button
            onClick={() => navigateTo(0)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <Car className="w-4 h-4 text-[#132238]" />
            <span>Home / Wapsi Cars</span>
          </button>

          <button
            onClick={() => navigateTo(2)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <Search className="w-4 h-4 text-[#132238]" />
            <span>All Fleet Vehicles</span>
          </button>

          <button
            onClick={() => navigateTo(1)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <Ticket className="w-4 h-4 text-[#132238]" />
            <span>My Bookings</span>
          </button>

          <a
            href={buildWhatsAppUrl('Assalam-o-Alaikum PAK E DRIVE! I need assistance.')}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-emerald-700 hover:bg-emerald-50 rounded-xl text-left"
          >
            <Phone className="w-4 h-4 text-emerald-600" />
            <span>WhatsApp: {OFFICIAL_PHONE_DISPLAY}</span>
          </a>

          <a
            href={`mailto:${OFFICIAL_EMAIL}`}
            onClick={onClose}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-[#5038ED] hover:bg-indigo-50 rounded-xl text-left"
          >
            <Mail className="w-4 h-4 text-[#5038ED]" />
            <span className="truncate">{OFFICIAL_EMAIL}</span>
          </a>

          <button
            onClick={() => navigateTo(4)}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <User className="w-4 h-4 text-[#132238]" />
            <span>My Profile & Security</span>
          </button>

          <div className="my-2 border-t border-gray-200" />

          {/* Portals and Features */}
          <button
            onClick={() => {
              onClose();
              setShowRoleGate(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-bold text-[#5038ED] bg-indigo-50/70 hover:bg-indigo-100 rounded-xl text-left cursor-pointer"
          >
            <User className="w-4 h-4 text-[#5038ED]" />
            <span>Register / Switch Role (Customer / Driver)</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowDriverPartnerDialog(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold text-gray-900 hover:bg-gray-100 rounded-xl text-left"
          >
            <Car className="w-4 h-4 text-[#111827]" />
            <span>Driver Partner Portal (List Car)</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowAuthDialog(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <LogIn className="w-4 h-4 text-gray-600" />
            <span>Client Sign Up / Sign In</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowLiveTracking(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <Navigation className="w-4 h-4 text-blue-600" />
            <span>Live GPS Ride Tracking</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowVerificationDialog(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Driver Identity & License Verification</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowAdminPanel(true);
            }}
            className="w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <span className="flex items-center gap-3">
              <ClipboardCheck className="w-4 h-4 text-[#132238]" />
              <span>Admin cPanel (Password Login)</span>
            </span>
            {isAdmin &&
              driverVerifications.filter(
                (v) =>
                  v.status === 'Pending Admin Approval' ||
                  v.status === 'Pending Admin Verification'
              ).length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold">
                  {
                    driverVerifications.filter(
                      (v) =>
                        v.status === 'Pending Admin Approval' ||
                        v.status === 'Pending Admin Verification'
                    ).length
                  }
                </span>
              )}
          </button>

          <button
            onClick={() => {
              onClose();
              setPaymentCar(fleet[0] || null);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-800 hover:bg-gray-100 rounded-xl text-left"
          >
            <CreditCard className="w-4 h-4 text-amber-600" />
            <span>Advance Payment & Escrow</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowFaqSupport(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl text-left cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 text-[#5038ED]" />
            <span>FAQs: Terms, Fuel &amp; Tolls</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowPrivacyPolicy(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl text-left"
          >
            <FileText className="w-4 h-4 text-gray-500" />
            <span>Privacy Policy & Terms</span>
          </button>

          <button
            onClick={() => {
              onClose();
              setShowAboutApp(true);
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-xl text-left"
          >
            <Info className="w-4 h-4 text-gray-500" />
            <span>About PAK E DRIVE</span>
          </button>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 text-xs text-gray-500 space-y-0.5">
          <p className="font-bold text-gray-700">PAK E DRIVE - Rent A Car</p>
          <p>WhatsApp / Call: {OFFICIAL_PHONE_DISPLAY}</p>
          <p className="truncate">Email: {OFFICIAL_EMAIL}</p>
          <p className="text-[10px] text-gray-400 mt-1">Version 2.4.0 (Enterprise Fleet)</p>
        </div>
      </div>
    </div>
  );
};
