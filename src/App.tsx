import React, { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useApp } from './context/AppContext';
import { TopBar } from './components/TopBar';
import { BottomNav } from './components/BottomNav';
import { NavigationDrawer } from './components/NavigationDrawer';

// Screens
import { HomeScreen } from './screens/HomeScreen';
import { BookingsScreen } from './screens/BookingsScreen';
import { SearchScreen } from './screens/SearchScreen';
import { MessagesScreen } from './screens/MessagesScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { LiveTrackingScreen } from './screens/LiveTrackingScreen';

// Dialogs
import { VehicleDetailDialog } from './dialogs/VehicleDetailDialog';
import { BookingFlowDialog } from './dialogs/BookingFlowDialog';
import { BookingSuccessDialog } from './dialogs/BookingSuccessDialog';
import { PakistaniPaymentDialog } from './dialogs/PakistaniPaymentDialog';
import { CnicVerificationDialog } from './dialogs/CnicVerificationDialog';
import { AdminPanelDialog } from './dialogs/AdminPanelDialog';
import { DriverPartnerDialog } from './dialogs/DriverPartnerDialog';
import { NotificationsDialog } from './dialogs/NotificationsDialog';
import { CitySelectorModal } from './dialogs/CitySelectorModal';
import { BuildLogAnalyzerDialog } from './dialogs/BuildLogAnalyzerDialog';
import { AuthDialog } from './dialogs/AuthDialog';
import { PrivacyPolicyDialog } from './dialogs/PrivacyPolicyDialog';
import { AboutAppDialog } from './dialogs/AboutAppDialog';
import { FaqSupportDialog } from './dialogs/FaqSupportDialog';
import { DriverRatingModal } from './dialogs/DriverRatingModal';
import { PromoVouchersDialog } from './dialogs/PromoVouchersDialog';
import { RoleEntryGateModal } from './dialogs/RoleEntryGateModal';

import { MessageCircle, Maximize2, Minimize2 } from 'lucide-react';
import { AppSplashScreen } from './components/AppSplashScreen';
import { MobileStatusBar } from './components/MobileStatusBar';

export const App: React.FC = () => {
  const {
    activeTab,
    setActiveTab,
    detailCar,
    setDetailCar,
    bookingCar,
    setBookingCar,
    confirmedBooking,
    setConfirmedBooking,
    paymentCar,
    setPaymentCar,
    showAuthDialog,
    setShowAuthDialog,
    showDriverPartnerDialog,
    setShowDriverPartnerDialog,
    showVerificationDialog,
    setShowVerificationDialog,
    showAdminPanel,
    setShowAdminPanel,
    showLiveTracking,
    setShowLiveTracking,
    showNotifications,
    setShowNotifications,
    showFaqSupport,
    setShowFaqSupport,
    showBuildLogAnalyzer,
    setShowBuildLogAnalyzer,
    showPrivacyPolicy,
    setShowPrivacyPolicy,
    showAboutApp,
    setShowAboutApp,
    showCitySelector,
    setShowCitySelector,
    reviewingBooking,
    setReviewingBooking,
    showPromoVouchers,
    setShowPromoVouchers,
    showRoleGate,
    setShowRoleGate
  } = useApp();

  const isNativePlatform = Capacitor.isNativePlatform();
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isPhoneFrame, setIsPhoneFrame] = useState(!isNativePlatform);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  useEffect(() => {
    if (!isNativePlatform) return;

    StatusBar.setStyle({ style: Style.Dark }).catch(() => {});
    StatusBar.setBackgroundColor({ color: '#5038ED' }).catch(() => {});
  }, [isNativePlatform]);

  useEffect(() => {
    if (!isNativePlatform) return;

    const listenerPromise = CapApp.addListener('backButton', () => {
      if (isDrawerOpen) {
        setIsDrawerOpen(false);
      } else if (showRoleGate) {
        setShowRoleGate(false);
      } else if (showLiveTracking) {
        setShowLiveTracking(false);
      } else if (detailCar) {
        setDetailCar(null);
      } else if (bookingCar) {
        setBookingCar(null);
      } else if (confirmedBooking) {
        setConfirmedBooking(null);
      } else if (paymentCar) {
        setPaymentCar(null);
      } else if (showAuthDialog) {
        setShowAuthDialog(false);
      } else if (showDriverPartnerDialog) {
        setShowDriverPartnerDialog(false);
      } else if (showVerificationDialog) {
        setShowVerificationDialog(false);
      } else if (showAdminPanel) {
        setShowAdminPanel(false);
      } else if (showNotifications) {
        setShowNotifications(false);
      } else if (showFaqSupport) {
        setShowFaqSupport(false);
      } else if (showCitySelector) {
        setShowCitySelector(false);
      } else if (showBuildLogAnalyzer) {
        setShowBuildLogAnalyzer(false);
      } else if (showPrivacyPolicy) {
        setShowPrivacyPolicy(false);
      } else if (showAboutApp) {
        setShowAboutApp(false);
      } else if (activeTab !== 0) {
        setActiveTab(0);
      } else {
        CapApp.exitApp();
      }
    });

    return () => {
      listenerPromise.then((handle) => handle.remove()).catch(() => {});
    };
  }, [
    isNativePlatform,
    isDrawerOpen,
    showLiveTracking,
    detailCar,
    bookingCar,
    confirmedBooking,
    paymentCar,
    showAuthDialog,
    showDriverPartnerDialog,
    showVerificationDialog,
    showAdminPanel,
    showNotifications,
    showFaqSupport,
    showCitySelector,
    showBuildLogAnalyzer,
    showPrivacyPolicy,
    showAboutApp,
    showRoleGate,
    activeTab,
    setActiveTab,
    setShowRoleGate,
    setShowLiveTracking,
    setDetailCar,
    setBookingCar,
    setConfirmedBooking,
    setPaymentCar,
    setShowAuthDialog,
    setShowDriverPartnerDialog,
    setShowVerificationDialog,
    setShowAdminPanel,
    setShowNotifications,
    setShowFaqSupport,
    setShowCitySelector,
    setShowBuildLogAnalyzer,
    setShowPrivacyPolicy,
    setShowAboutApp
  ]);

  return (
    <>
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      {/* 1. Official Splash Screen */}
      <AppSplashScreen />

      {/* 2. Desktop Mode Controller / App Shell */}
      <div className={`min-h-screen text-gray-900 antialiased ${
        !isNativePlatform && isPhoneFrame
          ? 'sm:bg-[#0E0C24] sm:flex sm:flex-col sm:items-center sm:justify-center sm:py-6 sm:px-4'
          : 'bg-[#F4F5F9]'
      }`}>
        {/* Desktop View Switcher Pill (hidden inside native Android app) */}
        {!isNativePlatform && (
          <div className="hidden sm:flex items-center gap-3 mb-3 bg-[#1C1744]/90 border border-purple-900/60 px-4 py-1.5 rounded-full text-xs font-semibold text-white shadow-2xl z-30 select-none backdrop-blur-md">
            <span className="flex items-center gap-2 text-purple-300 font-bold">
              <img src="/pwa-192x192.png" alt="PAK E DRIVE" className="w-5 h-5 rounded-md object-cover border border-purple-400/30" />
              PAK E DRIVE Official Mobile App
            </span>
            <span className="text-purple-800">|</span>
            <button
              onClick={() => setIsPhoneFrame(!isPhoneFrame)}
              className="text-purple-200 hover:text-white flex items-center gap-1 cursor-pointer transition-colors"
              title={isPhoneFrame ? "Switch to Expanded View" : "Switch to Mobile Phone View"}
            >
              {isPhoneFrame ? (
                <>
                  <Maximize2 className="w-3 h-3 text-[#A78BFA]" />
                  <span>Expand View</span>
                </>
              ) : (
                <>
                  <Minimize2 className="w-3 h-3 text-[#A78BFA]" />
                  <span>Mobile Phone View</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* 3. The Native Mobile Application Container */}
        <div className={`${
          !isNativePlatform && isPhoneFrame
            ? 'w-full sm:max-w-[430px] sm:h-[880px] sm:max-h-[96vh] sm:rounded-[48px] sm:shadow-[0_25px_70px_-15px_rgba(0,0,0,0.9),0_0_0_12px_#181438,0_0_0_14px_#342875] sm:border sm:border-purple-900/40'
            : 'w-full max-w-7xl mx-auto'
        } bg-[#F4F5F9] flex flex-col relative overflow-hidden min-h-screen sm:min-h-0`}>
          
          {/* Simulated Mobile Status Bar (browser preview only, native Android uses system bar) */}
          {!isNativePlatform && <MobileStatusBar />}

          {/* Top Header */}
          <TopBar onToggleDrawer={() => setIsDrawerOpen(true)} />

          {/* Navigation Drawer Menu */}
          <NavigationDrawer
            isOpen={isDrawerOpen}
            onClose={() => setIsDrawerOpen(false)}
          />

          {/* Main Screen Content */}
          <main className="flex-1 overflow-y-auto no-scrollbar relative w-full">
            {activeTab === 0 && <HomeScreen />}
            {activeTab === 1 && <BookingsScreen />}
            {activeTab === 2 && <SearchScreen />}
            {activeTab === 3 && <MessagesScreen />}
            {activeTab === 4 && <ProfileScreen />}
          </main>

          {/* Floating Action Button for WhatsApp Helpline */}
          <a
            href="https://wa.me/923152292493?text=Assalam-o-Alaikum%20PAK%20E%20DRIVE!%20I%20want%20to%20inquire%20about%20car%20rental."
            target="_blank"
            rel="noopener noreferrer"
            data-testid="fab_whatsapp_support"
            className={`${!isNativePlatform && isPhoneFrame ? 'absolute' : 'fixed'} bottom-20 right-4 z-30 bg-[#25D366] hover:bg-[#20ba5a] text-white p-3 rounded-full shadow-lg flex items-center justify-center transition-all transform hover:scale-105 active:scale-95`}
            title="WhatsApp 24/7 Helpline"
          >
            <MessageCircle className="w-5 h-5 fill-white stroke-[#25D366]" />
          </a>

          {/* Bottom Navigation */}
          <BottomNav isEmbedded={!isNativePlatform && isPhoneFrame} />
        </div>
      </div>

      {/* Modals & Dialogs */}
      {detailCar && (
        <VehicleDetailDialog
          car={detailCar}
          onDismiss={() => setDetailCar(null)}
          onBookNow={(c) => {
            setDetailCar(null);
            setBookingCar(c);
          }}
        />
      )}

      {bookingCar && (
        <BookingFlowDialog
          car={bookingCar}
          onDismiss={() => setBookingCar(null)}
        />
      )}

      {confirmedBooking && (
        <BookingSuccessDialog
          booking={confirmedBooking}
          onDismiss={() => setConfirmedBooking(null)}
          onGoToBookings={() => {
            setConfirmedBooking(null);
            setActiveTab(1);
          }}
        />
      )}

      {paymentCar && (
        <PakistaniPaymentDialog
          car={paymentCar}
          onDismiss={() => setPaymentCar(null)}
        />
      )}

      {showVerificationDialog && (
        <CnicVerificationDialog
          onDismiss={() => setShowVerificationDialog(false)}
        />
      )}

      {showAdminPanel && (
        <AdminPanelDialog
          onDismiss={() => setShowAdminPanel(false)}
        />
      )}

      {showDriverPartnerDialog && (
        <DriverPartnerDialog
          onDismiss={() => setShowDriverPartnerDialog(false)}
        />
      )}

      {showNotifications && (
        <NotificationsDialog
          onDismiss={() => setShowNotifications(false)}
        />
      )}

      {showCitySelector && (
        <CitySelectorModal
          onDismiss={() => setShowCitySelector(false)}
        />
      )}

      {showBuildLogAnalyzer && (
        <BuildLogAnalyzerDialog
          onDismiss={() => setShowBuildLogAnalyzer(false)}
        />
      )}

      {showAuthDialog && (
        <AuthDialog
          onDismiss={() => setShowAuthDialog(false)}
        />
      )}

      {showLiveTracking && (
        <LiveTrackingScreen
          onBack={() => setShowLiveTracking(false)}
        />
      )}

      {showPrivacyPolicy && (
        <PrivacyPolicyDialog
          onDismiss={() => setShowPrivacyPolicy(false)}
        />
      )}

      {showAboutApp && (
        <AboutAppDialog
          onDismiss={() => setShowAboutApp(false)}
        />
      )}

      {showFaqSupport && (
        <FaqSupportDialog
          onDismiss={() => setShowFaqSupport(false)}
        />
      )}

      {reviewingBooking && (
        <DriverRatingModal
          booking={reviewingBooking}
          onDismiss={() => setReviewingBooking(null)}
        />
      )}

      {showPromoVouchers && (
        <PromoVouchersDialog
          onDismiss={() => setShowPromoVouchers(false)}
        />
      )}

      {showRoleGate && (
        <RoleEntryGateModal
          onDismiss={() => setShowRoleGate(false)}
        />
      )}
    </>
  );
};
