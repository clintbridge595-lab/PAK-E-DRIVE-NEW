import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  orderBy,
  serverTimestamp,
  writeBatch
} from 'firebase/firestore';
import {
  auth,
  db,
  OperationType,
  handleFirestoreError,
  isFirestoreOfflineError,
  sanitizeFirestoreId,
  clampString,
  signInWithGooglePopup,
  completeGoogleRedirectLogin,
  completeCustomTabTokenSignIn,
  signOutFirebase
} from '../firebase';
import { getApiJson, postApiJson } from '../lib/api';
import { recordLocalBooking } from '../utils/adminLocalStore';
import { PAKISTAN_PROMO_CODES } from '../data/pakistanFaqsAndPromos';
import {
  Car,
  PakistanRoute,
  Booking,
  UserProfile,
  Review,
  NotificationItem,
  ChatMessage,
  DriverVerificationSubmission
} from '../types';
import {
  INITIAL_FLEET,
  PAKISTAN_ROUTES,
  PAKISTANI_CITIES,
  INITIAL_REVIEWS,
  INITIAL_NOTIFICATIONS,
  INITIAL_CHAT_MESSAGES
} from '../data/mockData';

const ADMIN_EMAIL = 'clintbridge595@gmail.com';

interface AppContextType {
  fleet: Car[];
  routes: PakistanRoute[];
  cities: string[];
  bookings: Booking[];
  reviews: Review[];
  notifications: NotificationItem[];
  chatMessages: ChatMessage[];
  driverVerifications: DriverVerificationSubmission[];
  myVerification: DriverVerificationSubmission | null;
  userProfile: UserProfile;
  firebaseUser: User | null;
  isAdmin: boolean;
  authReady: boolean;
  isFirebaseSynced: boolean;
  selectedCity: string;
  selectedCategory: string;
  searchQuery: string;
  activeTab: number;
  language: 'en' | 'ur';
  unreadCount: number;

  // Active dialog states
  detailCar: Car | null;
  bookingCar: Car | null;
  confirmedBooking: Booking | null;
  paymentCar: Car | null;
  showAuthDialog: boolean;
  showDriverPartnerDialog: boolean;
  showVerificationDialog: boolean;
  showAdminPanel: boolean;
  showLiveTracking: boolean;
  showNotifications: boolean;
  showFaqSupport: boolean;
  showBuildLogAnalyzer: boolean;
  showPrivacyPolicy: boolean;
  showAboutApp: boolean;
  showCitySelector: boolean;
  reviewingBooking: Booking | null;
  showPromoVouchers: boolean;
  showRoleGate: boolean;
  activePromoCode: string | null;

  // Setters & Actions
  setSelectedCity: (city: string) => void;
  setSelectedCategory: (cat: string) => void;
  setSearchQuery: (query: string) => void;
  setActiveTab: (tab: number) => void;
  setLanguage: (lang: 'en' | 'ur') => void;
  setDetailCar: (car: Car | null) => void;
  setBookingCar: (car: Car | null) => void;
  setConfirmedBooking: (booking: Booking | null) => void;
  setPaymentCar: (car: Car | null) => void;
  setShowAuthDialog: (show: boolean) => void;
  setShowDriverPartnerDialog: (show: boolean) => void;
  setShowVerificationDialog: (show: boolean) => void;
  setShowAdminPanel: (show: boolean) => void;
  setShowLiveTracking: (show: boolean) => void;
  setShowNotifications: (show: boolean) => void;
  setShowFaqSupport: (show: boolean) => void;
  setShowBuildLogAnalyzer: (show: boolean) => void;
  setShowPrivacyPolicy: (show: boolean) => void;
  setShowAboutApp: (show: boolean) => void;
  setShowCitySelector: (show: boolean) => void;
  setReviewingBooking: (booking: Booking | null) => void;
  setShowPromoVouchers: (show: boolean) => void;
  setShowRoleGate: (show: boolean) => void;
  setActivePromoCode: (code: string | null) => void;

  // Business & Firebase logic
  signInWithGoogle: () => Promise<User | null>;
  ensureUserDoc: (user: User, overrides?: Partial<UserProfile>) => Promise<void>;
  addBooking: (booking: Booking, options?: { skipFirestoreWrite?: boolean }) => void;
  cancelBooking: (id: string) => void;
  completeBooking: (id: string) => void;
  submitBookingReview: (bookingId: string, review: Review) => void;
  addPartnerCar: (car: Car) => void;
  deletePartnerCar: (carId: string) => void;
  addReview: (review: Review) => void;
  loginUser: (name: string, phone: string, email?: string, cnic?: string) => void;
  registerClient: (name: string, phone: string, email: string, cnic: string) => void;
  registerDriverPartner: (name: string, phone: string, email: string, cnic: string, licenseNumber: string) => void;
  updateProfile: (data: Partial<UserProfile>) => void;
  completeIdentityVerification: (
    cnic: string,
    license?: string,
    expiryDate?: string,
    fullName?: string,
    cnicExpiryDate?: string
  ) => void;
  approveDriverVerification: (submission: DriverVerificationSubmission) => Promise<void>;
  rejectDriverVerification: (submission: DriverVerificationSubmission, reason?: string) => Promise<void>;
  logout: () => void;
  deleteAccount: () => void;
  markAllNotificationsAsRead: () => void;
  clearNotifications: () => void;
  deleteNotification: (id: string) => void;
  recordPaymentNotification: (carName: string, amount: number, gateway: string, txnId: string) => void;
  sendChatMessage: (text: string) => Promise<void>;
}

const DEFAULT_PROFILE: UserProfile = {
  isLoggedIn: false,
  accountType: 'CLIENT',
  name: 'Guest Member',
  phone: '+92 315 2292493',
  email: '',
  cnic: '',
  cnicExpiryDate: '',
  isNadraVerified: false,
  nadraVerificationStatus: 'UNVERIFIED',
  verificationRejectionReason: '',
  city: 'Karachi',
  address: 'Block 4, Clifton, Karachi',
  totalTrips: 0,
  isDriverPartner: false,
  driverLicenseNumber: '',
  driverLicenseExpiry: '',
  isLicenseVerified: false,
  licenseIssuingAuthority: 'Regional Transport Licensing Authority'
};

function mapDriverVerificationDoc(
  id: string,
  data: Record<string, unknown>
): DriverVerificationSubmission {
  const statusRaw = String(data.status || 'Pending Admin Approval');
  const status: DriverVerificationSubmission['status'] =
    statusRaw === 'Approved' ||
    statusRaw === 'Rejected' ||
    statusRaw === 'Pending Admin Approval' ||
    statusRaw === 'Pending Admin Verification'
      ? statusRaw
      : 'Pending Admin Approval';

  return {
    id: String(data.id || id),
    userId: String(data.userId || ''),
    fullName: String(data.fullName || 'Driver Applicant'),
    cnicNumber: String(data.cnicNumber || ''),
    cnicExpiryDate: String(data.cnicExpiryDate || ''),
    licenseNumber: String(data.licenseNumber || ''),
    licenseExpiryDate: String(data.licenseExpiryDate || ''),
    cnicFrontUrl: String(data.cnicFrontUrl || ''),
    cnicBackUrl: String(data.cnicBackUrl || ''),
    licenseFrontUrl: String(data.licenseFrontUrl || ''),
    licenseBackUrl: String(data.licenseBackUrl || ''),
    selfieUrl: String(data.selfieUrl || ''),
    aiIsClear: Boolean(data.aiIsClear),
    aiIsValid: Boolean(data.aiIsValid),
    aiIsNotExpired: Boolean(data.aiIsNotExpired),
    aiDetailsMatch: data.aiDetailsMatch !== undefined ? Boolean(data.aiDetailsMatch) : true,
    aiExtractedCnic: String(data.aiExtractedCnic || ''),
    aiExtractedCnicExpiry: String(data.aiExtractedCnicExpiry || ''),
    aiExtractedLicenseNumber: String(data.aiExtractedLicenseNumber || ''),
    aiExtractedLicenseExpiry: String(
      data.aiExtractedLicenseExpiry || data.aiExtractedExpiryDate || ''
    ),
    aiFaceMatchConfirmed: Boolean(data.aiFaceMatchConfirmed),
    aiFaceMatchNote: String(data.aiFaceMatchNote || ''),
    aiFlags: Array.isArray(data.aiFlags) ? data.aiFlags.map(String) : [],
    aiSummary: String(data.aiSummary || ''),
    status,
    rejectionReason: data.rejectionReason ? String(data.rejectionReason) : undefined,
    reviewedBy: data.reviewedBy ? String(data.reviewedBy) : undefined,
    submittedAtMs: Number(data.submittedAtMs || Date.now())
  };
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const inFlightEnsureUserDoc = new Map<string, Promise<void>>();

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 0. Firebase Auth State
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(false);
  const [isAdminDoc, setIsAdminDoc] = useState<boolean>(false);
  const [myVerification, setMyVerification] = useState<DriverVerificationSubmission | null>(null);
  const [driverVerifications, setDriverVerifications] = useState<DriverVerificationSubmission[]>([]);

  // 1. Fleet State (INITIAL_FLEET + Firestore partnerVehicles + local fallback)
  const [partnerCars, setPartnerCars] = useState<Car[]>(() => {
    try {
      const savedCustom = localStorage.getItem('pakedrive_custom_cars');
      if (savedCustom) {
        const parsed = JSON.parse(savedCustom) as Car[];
        if (Array.isArray(parsed) && parsed.length > 0 && localStorage.getItem('pakedrive_partner_6000_v1') !== '1') {
          parsed[0] = {
            ...parsed[0],
            dailyRate: 6000,
            tenHourRate: 6000,
            priceDisplay: 'Rs. 6,000 / 10h'
          };
          localStorage.setItem('pakedrive_custom_cars', JSON.stringify(parsed));
        }
        return parsed;
      }
    } catch {}
    return [];
  });
  const [serverPartnerCars, setServerPartnerCars] = useState<Car[]>([]);
  const partnerRateMigratedRef = useRef<boolean>(false);
  const partnerCarsOwnerRef = useRef<Record<string, string>>({});
  const firestoreNotifIdsRef = useRef<Set<string>>(new Set());
  const mergedPartnerCars = Array.from(
    new Map([...partnerCars, ...serverPartnerCars].map((car) => [car.id, car])).values()
  );
  const fleet: Car[] = [...mergedPartnerCars, ...INITIAL_FLEET];

  // 2. Bookings State
  const [bookings, setBookings] = useState<Booking[]>(() => {
    try {
      const saved = localStorage.getItem('pakedrive_bookings');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  // 3. User Profile State
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved = localStorage.getItem('pakedrive_profile');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          return {
            ...DEFAULT_PROFILE,
            ...parsed,
            name: typeof parsed.name === 'string' ? parsed.name : DEFAULT_PROFILE.name,
            phone: typeof parsed.phone === 'string' ? parsed.phone : DEFAULT_PROFILE.phone,
            email: typeof parsed.email === 'string' ? parsed.email : DEFAULT_PROFILE.email,
            cnic: typeof parsed.cnic === 'string' ? parsed.cnic : DEFAULT_PROFILE.cnic,
            cnicExpiryDate:
              typeof parsed.cnicExpiryDate === 'string'
                ? parsed.cnicExpiryDate
                : DEFAULT_PROFILE.cnicExpiryDate,
            verificationRejectionReason:
              typeof parsed.verificationRejectionReason === 'string'
                ? parsed.verificationRejectionReason
                : DEFAULT_PROFILE.verificationRejectionReason,
            city: typeof parsed.city === 'string' ? parsed.city : DEFAULT_PROFILE.city,
            address: typeof parsed.address === 'string' ? parsed.address : DEFAULT_PROFILE.address,
            totalTrips: Number.isFinite(Number(parsed.totalTrips))
              ? Math.max(0, Number(parsed.totalTrips))
              : 0,
            driverLicenseNumber:
              typeof parsed.driverLicenseNumber === 'string'
                ? parsed.driverLicenseNumber
                : DEFAULT_PROFILE.driverLicenseNumber,
            driverLicenseExpiry:
              typeof parsed.driverLicenseExpiry === 'string'
                ? parsed.driverLicenseExpiry
                : DEFAULT_PROFILE.driverLicenseExpiry,
            licenseIssuingAuthority:
              typeof parsed.licenseIssuingAuthority === 'string'
                ? parsed.licenseIssuingAuthority
                : DEFAULT_PROFILE.licenseIssuingAuthority
          };
        }
      }
    } catch {}
    return DEFAULT_PROFILE;
  });

  // 4. Reviews State
  const [firestoreReviews, setFirestoreReviews] = useState<Review[]>([]);
  const [localReviews, setLocalReviews] = useState<Review[]>(() => {
    try {
      const saved = localStorage.getItem('pakedrive_reviews');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_REVIEWS;
  });
  const reviews: Review[] = [...firestoreReviews, ...localReviews];

  // 5. Notifications State
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    try {
      const saved = localStorage.getItem('pakedrive_notifications');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_NOTIFICATIONS;
  });

  // 6. Chat Messages
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = localStorage.getItem('pakedrive_chat');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_CHAT_MESSAGES;
  });

  // 7. Filters & Tab
  const [selectedCity, setSelectedCity] = useState<string>('All Cities');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<number>(0);
  const [language, setLanguage] = useState<'en' | 'ur'>('en');

  // 8. Modals
  const [detailCar, setDetailCar] = useState<Car | null>(null);
  const [bookingCar, setBookingCar] = useState<Car | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [paymentCar, setPaymentCar] = useState<Car | null>(null);
  const [showAuthDialog, setShowAuthDialog] = useState<boolean>(false);
  const [showDriverPartnerDialog, setShowDriverPartnerDialog] = useState<boolean>(false);
  const [showVerificationDialog, setShowVerificationDialog] = useState<boolean>(false);
  const [showAdminPanel, setShowAdminPanel] = useState<boolean>(false);
  const [showLiveTracking, setShowLiveTracking] = useState<boolean>(false);
  const [showNotifications, setShowNotifications] = useState<boolean>(false);
  const [showFaqSupport, setShowFaqSupport] = useState<boolean>(false);
  const [showBuildLogAnalyzer, setShowBuildLogAnalyzer] = useState<boolean>(false);
  const [showPrivacyPolicy, setShowPrivacyPolicy] = useState<boolean>(false);
  const [showAboutApp, setShowAboutApp] = useState<boolean>(false);
  const [showCitySelector, setShowCitySelector] = useState<boolean>(false);
  const [reviewingBooking, setReviewingBooking] = useState<Booking | null>(null);
  const [showPromoVouchers, setShowPromoVouchers] = useState<boolean>(false);
  const [showRoleGate, setShowRoleGate] = useState<boolean>(() => {
    try {
      return localStorage.getItem('pakedrive_role_onboarded_v2') !== '1';
    } catch {
      return true;
    }
  });
  const [activePromoCode, setActivePromoCodeState] = useState<string | null>(() => {
    try {
      return localStorage.getItem('pakedrive_active_promo') || null;
    } catch {
      return null;
    }
  });

  const setActivePromoCode = (code: string | null) => {
    const normalized = code ? code.trim().toUpperCase().slice(0, 32) : null;
    setActivePromoCodeState(normalized);
    try {
      if (normalized) {
        localStorage.setItem('pakedrive_active_promo', normalized);
      } else {
        localStorage.removeItem('pakedrive_active_promo');
      }
    } catch {}
  };

  // Sync local caches
  useEffect(() => {
    try {
      localStorage.setItem('pakedrive_bookings', JSON.stringify(bookings));
    } catch {}
  }, [bookings]);

  useEffect(() => {
    try {
      localStorage.setItem('pakedrive_profile', JSON.stringify(userProfile));
    } catch {}
  }, [userProfile]);

  useEffect(() => {
    try {
      localStorage.setItem('pakedrive_notifications', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  useEffect(() => {
    try {
      localStorage.setItem('pakedrive_chat', JSON.stringify(chatMessages));
    } catch {}
  }, [chatMessages]);

  const ensureUserDoc = useCallback(async (user: User, overrides?: Partial<UserProfile>): Promise<void> => {
    const existingPromise = inFlightEnsureUserDoc.get(user.uid);
    if (existingPromise) {
      return existingPromise;
    }

    const userPath = `users/${user.uid}`;
    const userRef = doc(db, 'users', user.uid);

    const task = (async () => {
      try {
        let snap;
        try {
          snap = await getDoc(userRef);
        } catch (readErr) {
          if (isFirestoreOfflineError(readErr)) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            try {
              snap = await getDoc(userRef);
            } catch (retryReadErr) {
              if (isFirestoreOfflineError(retryReadErr)) {
                return;
              }
              throw retryReadErr;
            }
          } else {
            throw readErr;
          }
        }

        if (!snap.exists()) {
          const newUserDoc = {
            uid: user.uid,
            accountType: overrides?.accountType || 'CLIENT',
            name: clampString(overrides?.name || user.displayName || 'PAK E DRIVE Member', 100, 'PAK E DRIVE Member'),
            phone: clampString(overrides?.phone || user.phoneNumber || '+92 315 2292493', 30),
            email: clampString(user.email || overrides?.email || 'pakedrive322@gmail.com', 160, 'pakedrive322@gmail.com'),
            photoUrl: clampString(user.photoURL || '', 500),
            cnic: clampString(overrides?.cnic || '', 25),
            cnicExpiryDate: clampString(overrides?.cnicExpiryDate || '', 30),
            isNadraVerified: overrides?.isNadraVerified ?? false,
            nadraVerificationStatus: overrides?.nadraVerificationStatus || 'UNVERIFIED',
            verificationRejectionReason: clampString(overrides?.verificationRejectionReason || '', 400),
            city: clampString(overrides?.city || 'Karachi', 60, 'Karachi'),
            address: clampString(overrides?.address || 'Block 4, Clifton, Karachi', 240),
            totalTrips: Number.isFinite(Number(overrides?.totalTrips))
              ? Math.max(0, Number(overrides?.totalTrips))
              : 0,
            isDriverPartner: overrides?.isDriverPartner ?? false,
            driverLicenseNumber: clampString(overrides?.driverLicenseNumber || '', 40),
            driverLicenseExpiry: clampString(overrides?.driverLicenseExpiry || '', 30),
            isLicenseVerified: overrides?.isLicenseVerified ?? false,
            licenseIssuingAuthority: clampString(overrides?.licenseIssuingAuthority || 'Regional Transport Licensing Authority', 100),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          };
          try {
            await setDoc(userRef, newUserDoc);
          } catch (writeErr) {
            if (isFirestoreOfflineError(writeErr)) {
              return;
            }
            // Handle concurrent multi-tab creation race where another client created the doc first
            try {
              const retrySnap = await getDoc(userRef);
              if (retrySnap.exists()) {
                return;
              }
            } catch {}
            handleFirestoreError(writeErr, OperationType.WRITE, userPath);
          }
        }
      } catch (error) {
        if (isFirestoreOfflineError(error)) {
          return;
        }
        if (error instanceof Error && error.message.startsWith('{')) {
          throw error;
        }
        handleFirestoreError(error, OperationType.WRITE, userPath);
      } finally {
        inFlightEnsureUserDoc.delete(user.uid);
      }
    })();

    inFlightEnsureUserDoc.set(user.uid, task);
    return task;
  }, []);

  // Auth listener + redirect/deep-link completion
  useEffect(() => {
    completeGoogleRedirectLogin()
      .then((res) => {
        if (res?.user) {
          return ensureUserDoc(res.user);
        }
      })
      .catch(() => {});

    let listenerHandle: { remove: () => Promise<void> } | null = null;
    if (Capacitor.isNativePlatform()) {
      CapacitorApp.addListener('appUrlOpen', async ({ url }) => {
        try {
          const cred = await completeCustomTabTokenSignIn(url);
          if (cred?.user) {
            await ensureUserDoc(cred.user);
          }
        } catch {}
      })
        .then((handle) => {
          listenerHandle = handle;
        })
        .catch(() => {});
    }

    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);

      if (user) {
        try {
          await ensureUserDoc(user);
          const adminSnap = await getDoc(doc(db, 'admins', user.uid));
          setIsAdminDoc(adminSnap.exists());
        } catch {
          setIsAdminDoc(false);
        }
      } else {
        setIsAdminDoc(false);
        setMyVerification(null);
        setDriverVerifications([]);
        firestoreNotifIdsRef.current.clear();
      }
    });
    return () => {
      unsub();
      if (listenerHandle) {
        listenerHandle.remove().catch(() => {});
      }
    };
  }, [ensureUserDoc]);

  // Retry user document sync automatically if device comes back online
  useEffect(() => {
    if (!firebaseUser) return;
    const handleOnline = async () => {
      try {
        await ensureUserDoc(firebaseUser);
        const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
        setIsAdminDoc(adminSnap.exists());
      } catch {}
    };
    window.addEventListener('online', handleOnline);
    return () => window.removeEventListener('online', handleOnline);
  }, [firebaseUser, ensureUserDoc]);

  // Load server-registered partner vehicles (non-Google driver/owner submissions)
  useEffect(() => {
    let active = true;
    getApiJson<{ count?: number; data?: Car[] }>('/api/partner-cars')
      .then((res) => {
        if (!active || !Array.isArray(res?.data)) return;
        setServerPartnerCars(res.data);
      })
      .catch(() => {
        // Offline or unavailable: keep local & Firestore fleet active
      });
    return () => {
      active = false;
    };
  }, []);

  // Public Firestore listeners (partnerVehicles & reviews — zero PII)
  useEffect(() => {
    if (!authReady) return;

    const vehiclesQuery = query(
      collection(db, 'partnerVehicles'),
      orderBy('createdAt', 'desc')
    );
    const unsubVehicles = onSnapshot(
      vehiclesQuery,
      (snapshot) => {
        const ownerMap: Record<string, string> = {};
        const loaded: Car[] = snapshot.docs.map((d) => {
          const data = d.data();
          const carId = String(data.id || d.id);
          if (data.ownerId) {
            ownerMap[carId] = String(data.ownerId);
          }
          return {
            id: carId,
            name: String(data.name || ''),
            variant: String(data.variant || ''),
            make: String(data.make || ''),
            category: String(data.category || 'Sedan'),
            dailyRate: Number(data.dailyRate || 0),
            tenHourRate: Number(data.tenHourRate || 0),
            priceDisplay: String(data.priceDisplay || ''),
            rateType: String(data.rateType || '/ 10h'),
            routeSnippet: String(data.routeSnippet || ''),
            fromCity: String(data.fromCity || 'Karachi'),
            toCity: String(data.toCity || 'Intercity / Local'),
            imageUrl: String(data.imageUrl || '/images/car_corolla_altis.jpg'),
            engineSpec: String(data.engineSpec || ''),
            seats: Number(data.seats || 5),
            transmission: String(data.transmission || 'Automatic'),
            fuelType: String(data.fuelType || 'Petrol'),
            serviceType: String(data.serviceType || 'Verified Partner Chauffeur'),
            isFeatured: Boolean(data.isFeatured),
            rating: Number(data.rating || 5),
            reviewCount: Number(data.reviewCount || 1),
            description: String(data.description || ''),
            features: Array.isArray(data.features) ? data.features.map(String) : ['Chilled AC'],
            isPartnerCar: Boolean(data.isPartnerCar ?? true),
            partnerDriverName: String(data.partnerDriverName || '')
          };
        });
        partnerCarsOwnerRef.current = ownerMap;
        if (loaded.length > 0) {
          try {
            if (localStorage.getItem('pakedrive_partner_6000_v1') !== '1') {
              loaded[0] = {
                ...loaded[0],
                dailyRate: 6000,
                tenHourRate: 6000,
                priceDisplay: 'Rs. 6,000 / 10h'
              };
            }
          } catch {}
        }
        setPartnerCars(loaded);
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'partnerVehicles');
        }
      }
    );

    const reviewsQuery = query(
      collection(db, 'reviews'),
      orderBy('createdAt', 'desc')
    );
    const unsubReviews = onSnapshot(
      reviewsQuery,
      (snapshot) => {
        const loaded: Review[] = snapshot.docs.map((d) => {
          const data = d.data();
          return {
            id: String(data.id || d.id),
            carId: String(data.carId || ''),
            customerName: String(data.customerName || 'Verified Passenger'),
            rating: Number(data.rating || 5),
            driverRating: Number(data.driverRating || 5),
            comment: String(data.comment || ''),
            dateText: String(data.dateText || 'Recently'),
            verifiedTrip: Boolean(data.verifiedTrip)
          };
        });
        setFirestoreReviews(loaded);
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'reviews');
        }
      }
    );

    return () => {
      unsubVehicles();
      unsubReviews();
    };
  }, [authReady]);

  // One-time Firestore sync to persist the Rs. 6,000 / 10h rate only when current user owns it or is Admin
  useEffect(() => {
    if (partnerRateMigratedRef.current || partnerCars.length === 0 || !firebaseUser) return;
    try {
      if (localStorage.getItem('pakedrive_partner_6000_v1') === '1') {
        partnerRateMigratedRef.current = true;
        return;
      }
    } catch {}

    const targetCar = partnerCars[0];
    if (targetCar.tenHourRate === 6000 && targetCar.dailyRate === 6000) {
      partnerRateMigratedRef.current = true;
      try {
        localStorage.setItem('pakedrive_partner_6000_v1', '1');
      } catch {}
      return;
    }

    const ownerId = partnerCarsOwnerRef.current[targetCar.id];
    const isAdminUser =
      isAdminDoc ||
      (firebaseUser.email?.toLowerCase() === ADMIN_EMAIL && firebaseUser.emailVerified);
    if (!isAdminUser && ownerId !== firebaseUser.uid) {
      return;
    }

    partnerRateMigratedRef.current = true;
    (async () => {
      try {
        await updateDoc(doc(db, 'partnerVehicles', targetCar.id), {
          dailyRate: 6000,
          tenHourRate: 6000,
          priceDisplay: 'Rs. 6,000 / 10h',
          updatedAt: serverTimestamp()
        });
        try {
          localStorage.setItem('pakedrive_partner_6000_v1', '1');
        } catch {}
      } catch {
        partnerRateMigratedRef.current = false;
      }
    })();
  }, [partnerCars, firebaseUser, isAdminDoc]);

  // Authenticated user Firestore listeners (profile, bookings, notifications, chatMessages)
  useEffect(() => {
    if (!authReady || !firebaseUser) return;

    const uid = firebaseUser.uid;
    const userPath = `users/${uid}`;

    const unsubUser = onSnapshot(
      doc(db, 'users', uid),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setUserProfile({
            isLoggedIn: true,
            accountType: data.accountType === 'DRIVER' ? 'DRIVER' : 'CLIENT',
            name: String(data.name || firebaseUser.displayName || 'PAK E DRIVE Member'),
            phone: String(data.phone || ''),
            email: String(data.email || firebaseUser.email || ''),
            cnic: String(data.cnic || ''),
            cnicExpiryDate: String(data.cnicExpiryDate || ''),
            isNadraVerified: Boolean(data.isNadraVerified),
            nadraVerificationStatus: data.nadraVerificationStatus || 'UNVERIFIED',
            verificationRejectionReason: String(data.verificationRejectionReason || ''),
            city: String(data.city || 'Karachi'),
            address: String(data.address || ''),
            totalTrips: Number(data.totalTrips || 0),
            isDriverPartner: Boolean(data.isDriverPartner),
            driverLicenseNumber: String(data.driverLicenseNumber || ''),
            driverLicenseExpiry: String(data.driverLicenseExpiry || ''),
            isLicenseVerified: Boolean(data.isLicenseVerified),
            licenseIssuingAuthority: String(data.licenseIssuingAuthority || '')
          });
        }
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.GET, userPath);
        }
      }
    );

    const bookingsQuery = query(
      collection(db, 'bookings'),
      where('userId', '==', uid)
    );
    const unsubBookings = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const loaded: Booking[] = snapshot.docs
          .map((d) => {
            const data = d.data();
            const totalEstimatedPrice = Number(data.totalEstimatedPrice || 0);
            const paymentGateway = data.paymentGateway ? String(data.paymentGateway) : undefined;
            let promoCode: string | undefined;
            let discountAmount: number | undefined;
            const promoMatch = paymentGateway?.match(/\(([A-Z0-9]+)\)$/);
            if (promoMatch?.[1]) {
              const promoDef = PAKISTAN_PROMO_CODES.find((p) => p.code === promoMatch[1]);
              if (promoDef) {
                promoCode = promoDef.code;
                if (promoDef.discountType === 'flat') {
                  discountAmount = promoDef.discountValue;
                } else {
                  const approxSubtotal = Math.round(
                    (totalEstimatedPrice * 100) / Math.max(1, 100 - promoDef.discountValue)
                  );
                  const rawDiscount = Math.max(0, approxSubtotal - totalEstimatedPrice);
                  discountAmount = promoDef.maxDiscount
                    ? Math.min(promoDef.maxDiscount, rawDiscount)
                    : rawDiscount;
                }
              }
            }
            return {
              id: String(data.id || d.id),
              carId: String(data.carId || ''),
              carName: String(data.carName || ''),
              carCategory: String(data.carCategory || ''),
              carImageUrl: String(data.carImageUrl || ''),
              tripType: String(data.tripType || ''),
              pickupCity: String(data.pickupCity || ''),
              pickupAddress: String(data.pickupAddress || ''),
              dropCity: String(data.dropCity || ''),
              dropAddress: String(data.dropAddress || ''),
              dateText: String(data.dateText || ''),
              timeText: String(data.timeText || ''),
              rentalDurationText: String(data.rentalDurationText || ''),
              withDriver: Boolean(data.withDriver),
              totalEstimatedPrice,
              customerName: String(data.customerName || ''),
              customerPhone: String(data.customerPhone || ''),
              customerCnic: String(data.customerCnic || ''),
              status: (data.status as Booking['status']) || 'Confirmed',
              driverName: String(data.driverName || 'Muhammad Aslam'),
              driverPhone: String(data.driverPhone || '+92 315 2292493'),
              vehiclePlateNumber: String(data.vehiclePlateNumber || 'PED-786'),
              createdAt: Number(data.clientCreatedAtMs || Date.now()),
              advancePaid: data.advancePaid !== undefined ? Number(data.advancePaid) : undefined,
              paymentGateway,
              promoCode: typeof data.promoCode === 'string' && data.promoCode ? data.promoCode : promoCode,
              discountAmount:
                data.discountAmount !== undefined && Number(data.discountAmount) > 0
                  ? Number(data.discountAmount)
                  : discountAmount,
              pickupOtp: typeof data.pickupOtp === 'string' && data.pickupOtp ? data.pickupOtp : undefined,
              securityHash: typeof data.securityHash === 'string' && data.securityHash ? data.securityHash : undefined,
              specialNote: typeof data.specialNote === 'string' && data.specialNote ? data.specialNote : undefined
            };
          })
          .sort((a, b) => b.createdAt - a.createdAt);
        setBookings(loaded);
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'bookings');
        }
      }
    );

    const notifsPath = `users/${uid}/notifications`;
    const notifsQuery = query(
      collection(db, 'users', uid, 'notifications'),
      orderBy('createdAt', 'desc')
    );
    const unsubNotifs = onSnapshot(
      notifsQuery,
      (snapshot) => {
        const remoteIds = new Set<string>();
        snapshot.docs.forEach((d) => remoteIds.add(String(d.data().id || d.id)));
        firestoreNotifIdsRef.current = remoteIds;
        if (!snapshot.empty) {
          const loaded: NotificationItem[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              title: String(data.title || ''),
              message: String(data.message || ''),
              timestamp: String(data.timestamp || 'Just now'),
              isRead: Boolean(data.isRead),
              type: (data.type as NotificationItem['type']) || 'booking'
            };
          });
          setNotifications(loaded);
        }
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, notifsPath);
        }
      }
    );

    const chatPath = `users/${uid}/chatMessages`;
    const chatQuery = query(
      collection(db, 'users', uid, 'chatMessages'),
      orderBy('createdAt', 'asc')
    );
    const unsubChat = onSnapshot(
      chatQuery,
      (snapshot) => {
        if (!snapshot.empty) {
          const loaded: ChatMessage[] = snapshot.docs.map((d) => {
            const data = d.data();
            return {
              id: String(data.id || d.id),
              sender: data.sender === 'user' ? 'user' : 'bot',
              text: String(data.text || ''),
              timestamp: String(data.timestamp || 'Just now')
            };
          });
          setChatMessages(loaded);
        }
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, chatPath);
        }
      }
    );

    const myVerifQuery = query(
      collection(db, 'driverVerifications'),
      where('userId', '==', uid)
    );
    const unsubMyVerif = onSnapshot(
      myVerifQuery,
      (snapshot) => {
        const list = snapshot.docs
          .map((d) => mapDriverVerificationDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.submittedAtMs - a.submittedAtMs);
        setMyVerification(list[0] || null);
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'driverVerifications');
        }
      }
    );

    return () => {
      unsubUser();
      unsubBookings();
      unsubNotifs();
      unsubChat();
      unsubMyVerif();
    };
  }, [authReady, firebaseUser]);

  const isAdmin = Boolean(
    firebaseUser &&
      (isAdminDoc ||
        (firebaseUser.email?.toLowerCase() === ADMIN_EMAIL && firebaseUser.emailVerified))
  );

  // Admin-only full driverVerifications queue listener
  useEffect(() => {
    if (!authReady || !firebaseUser || !isAdmin) {
      setDriverVerifications([]);
      return;
    }

    const verifsQuery = query(
      collection(db, 'driverVerifications'),
      orderBy('submittedAtMs', 'desc')
    );
    const unsubVerifs = onSnapshot(
      verifsQuery,
      (snapshot) => {
        const list = snapshot.docs.map((d) =>
          mapDriverVerificationDoc(d.id, d.data() as Record<string, unknown>)
        );
        setDriverVerifications(list);
      },
      (error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.LIST, 'driverVerifications');
        }
      }
    );

    return () => unsubVerifs();
  }, [authReady, firebaseUser, isAdmin]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const isFirebaseSynced = Boolean(authReady && firebaseUser);

  const signInWithGoogle = async (): Promise<User | null> => {
    const result = await signInWithGooglePopup();
    if (result?.user) {
      await ensureUserDoc(result.user);
      return result.user;
    }
    return null;
  };

  const addBooking = (newBooking: Booking, options?: { skipFirestoreWrite?: boolean }) => {
    const safeId = sanitizeFirestoreId(newBooking.id, 'BK');
    const normalizedBooking: Booking = { ...newBooking, id: safeId };

    setBookings((prev) => [normalizedBooking, ...prev.filter((b) => b.id !== safeId)]);
    setUserProfile((prev) => ({ ...prev, totalTrips: prev.totalTrips + 1 }));
    setConfirmedBooking(normalizedBooking);

    const notifId = sanitizeFirestoreId(`notif_${Date.now()}`, 'notif');
    const newNotif: NotificationItem = {
      id: notifId,
      title: 'Booking Confirmed!',
      message: clampString(
        `Your booking for ${normalizedBooking.carName} has been recorded. Driver ${normalizedBooking.driverName} is assigned.`,
        400
      ),
      timestamp: 'Just now',
      isRead: false,
      type: 'booking'
    };
    setNotifications((prev) => [newNotif, ...prev]);

    // Mirror booking to local & server registries so Admin cPanel shows all bookings & payments
    recordLocalBooking(normalizedBooking);
    postApiJson('/api/registrations/booking', normalizedBooking).catch(() => {});

    const currentUser = auth.currentUser;
    if (currentUser && options?.skipFirestoreWrite) {
      const notifPath = `users/${currentUser.uid}/notifications/${notifId}`;
      setDoc(doc(db, 'users', currentUser.uid, 'notifications', notifId), {
        id: notifId,
        title: newNotif.title,
        message: newNotif.message,
        timestamp: newNotif.timestamp,
        isRead: false,
        type: 'booking',
        createdAt: serverTimestamp()
      }).catch((error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.CREATE, notifPath);
        }
      });
      return;
    }

    if (currentUser) {
      const bookingPath = `bookings/${safeId}`;
      const notifPath = `users/${currentUser.uid}/notifications/${notifId}`;
      (async () => {
        try {
          await ensureUserDoc(currentUser);
          await setDoc(doc(db, 'bookings', safeId), {
            id: safeId,
            userId: currentUser.uid,
            carId: clampString(normalizedBooking.carId, 80, 'car_default'),
            carName: clampString(normalizedBooking.carName, 120, 'Executive Vehicle'),
            carCategory: clampString(normalizedBooking.carCategory, 40, 'Sedan'),
            carImageUrl: clampString(normalizedBooking.carImageUrl, 300),
            tripType: clampString(normalizedBooking.tripType, 60, 'Local City'),
            pickupCity: clampString(normalizedBooking.pickupCity, 60, 'Karachi'),
            pickupAddress: clampString(normalizedBooking.pickupAddress, 240, 'City Pickup'),
            dropCity: clampString(normalizedBooking.dropCity, 60, 'Karachi'),
            dropAddress: clampString(normalizedBooking.dropAddress, 240, 'City Drop'),
            dateText: clampString(normalizedBooking.dateText, 40, 'Tomorrow'),
            timeText: clampString(normalizedBooking.timeText, 30, '10:00 AM'),
            rentalDurationText: clampString(normalizedBooking.rentalDurationText, 80, '1 Day'),
            withDriver: Boolean(normalizedBooking.withDriver),
            totalEstimatedPrice: Math.max(0, Number(normalizedBooking.totalEstimatedPrice || 0)),
            customerName: clampString(normalizedBooking.customerName, 100, userProfile.name || 'Customer'),
            customerPhone: clampString(normalizedBooking.customerPhone, 30, '+92 315 2292493'),
            customerCnic: clampString(normalizedBooking.customerCnic, 25, '42101-0000000-0'),
            status: normalizedBooking.status === 'Requested' ? 'Requested' : 'Confirmed',
            driverName: clampString(normalizedBooking.driverName, 100, 'Muhammad Aslam'),
            driverPhone: clampString(normalizedBooking.driverPhone, 30, '+92 315 2292493'),
            vehiclePlateNumber: clampString(normalizedBooking.vehiclePlateNumber, 30, 'PED-786'),
            advancePaid: Math.max(0, Number(normalizedBooking.advancePaid || 0)),
            paymentGateway: clampString(normalizedBooking.paymentGateway || 'Cash / Escrow', 60),
            clientCreatedAtMs: Number(normalizedBooking.createdAt || Date.now()),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp()
          });

          await updateDoc(doc(db, 'users', currentUser.uid), {
            totalTrips: (userProfile.totalTrips || 0) + 1,
            updatedAt: serverTimestamp()
          });

          await setDoc(doc(db, 'users', currentUser.uid, 'notifications', notifId), {
            id: notifId,
            title: newNotif.title,
            message: newNotif.message,
            timestamp: newNotif.timestamp,
            isRead: false,
            type: 'booking',
            createdAt: serverTimestamp()
          });
        } catch (error) {
          if (!isFirestoreOfflineError(error)) {
            handleFirestoreError(error, OperationType.CREATE, bookingPath || notifPath);
          }
        }
      })();
    }
  };

  const cancelBooking = (id: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: 'Cancelled' as const } : b))
    );

    const currentUser = auth.currentUser;
    if (currentUser) {
      const safeId = sanitizeFirestoreId(id, 'BK');
      const path = `bookings/${safeId}`;
      updateDoc(doc(db, 'bookings', safeId), {
        status: 'Cancelled',
        updatedAt: serverTimestamp()
      }).catch((error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.UPDATE, path);
        }
      });
    }
  };

  const completeBooking = (id: string) => {
    let targetBooking: Booking | null = null;
    setBookings((prev) =>
      prev.map((b) => {
        if (b.id === id) {
          const updated: Booking = { ...b, status: 'Completed' };
          targetBooking = updated;
          return updated;
        }
        return b;
      })
    );

    if (targetBooking) {
      setReviewingBooking(targetBooking);
    } else {
      const found = bookings.find((b) => b.id === id);
      if (found) {
        setReviewingBooking({ ...found, status: 'Completed' });
      }
    }

    const currentUser = auth.currentUser;
    if (currentUser) {
      const safeId = sanitizeFirestoreId(id, 'BK');
      updateDoc(doc(db, 'bookings', safeId), {
        status: 'Completed',
        updatedAt: serverTimestamp()
      }).catch(() => {
        // Keep local completion active even if Firestore sync is unavailable
      });
    }
  };

  const submitBookingReview = (bookingId: string, review: Review) => {
    addReview(review);
    const reviewedAt = Date.now();
    setBookings((prev) =>
      prev.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              status: 'Completed' as const,
              reviewedAt,
              customerRating: review.rating,
              driverRatingGiven: review.driverRating,
              carConditionRatingGiven: review.carConditionRating ?? review.rating
            }
          : b
      )
    );
    setReviewingBooking((prev) =>
      prev && prev.id === bookingId
        ? {
            ...prev,
            status: 'Completed',
            reviewedAt,
            customerRating: review.rating,
            driverRatingGiven: review.driverRating,
            carConditionRatingGiven: review.carConditionRating ?? review.rating
          }
        : prev
    );
  };

  const addPartnerCar = (car: Car) => {
    const safeId = sanitizeFirestoreId(car.id, 'partner');
    const safeCar: Car = { ...car, id: safeId };

    try {
      const savedCustom = localStorage.getItem('pakedrive_custom_cars');
      const existing = savedCustom ? JSON.parse(savedCustom) : [];
      localStorage.setItem('pakedrive_custom_cars', JSON.stringify([safeCar, ...existing]));
    } catch {}
    setPartnerCars((prev) => [safeCar, ...prev]);

    const currentUser = auth.currentUser;
    if (currentUser) {
      const path = `partnerVehicles/${safeId}`;
      const boundedFeatures = (safeCar.features && safeCar.features.length > 0
        ? safeCar.features
        : ['Chilled AC']
      )
        .slice(0, 12)
        .map((f) => clampString(f, 80, 'Chilled AC'));

      setDoc(doc(db, 'partnerVehicles', safeId), {
        id: safeId,
        ownerId: currentUser.uid,
        name: clampString(safeCar.name, 100, 'Partner Car'),
        variant: clampString(safeCar.variant, 100, 'Standard'),
        make: clampString(safeCar.make, 50, 'Toyota'),
        category: clampString(safeCar.category, 40, 'Sedan'),
        dailyRate: Math.max(0, Number(safeCar.dailyRate || 0)),
        tenHourRate: Math.max(0, Number(safeCar.tenHourRate || 0)),
        priceDisplay: clampString(safeCar.priceDisplay, 60, 'Rs. 6,500 / 10h'),
        rateType: clampString(safeCar.rateType, 30, '/ 10h'),
        routeSnippet: clampString(safeCar.routeSnippet, 120, 'Karachi • Partner Fleet'),
        fromCity: clampString(safeCar.fromCity, 60, 'Karachi'),
        toCity: clampString(safeCar.toCity, 60, 'Intercity / Local'),
        imageUrl: clampString(safeCar.imageUrl, 300, '/images/car_corolla_altis.jpg'),
        engineSpec: clampString(safeCar.engineSpec, 80, '1.3L VVT-i'),
        seats: Math.min(50, Math.max(1, Number(safeCar.seats || 5))),
        transmission: clampString(safeCar.transmission, 40, 'Automatic'),
        fuelType: clampString(safeCar.fuelType, 40, 'Petrol'),
        serviceType: clampString(safeCar.serviceType, 60, 'Verified Partner Chauffeur'),
        isFeatured: Boolean(safeCar.isFeatured),
        rating: Math.min(5, Math.max(0, Number(safeCar.rating || 5))),
        reviewCount: Math.max(0, Number(safeCar.reviewCount || 1)),
        description: clampString(safeCar.description, 500, 'Verified Partner Vehicle'),
        features: boundedFeatures,
        isPartnerCar: true,
        partnerDriverName: clampString(safeCar.partnerDriverName, 100, 'Verified Chauffeur'),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }).catch((error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      });
    }
  };

  const deletePartnerCar = (carId: string) => {
    setPartnerCars((prev) => {
      const next = prev.filter((c) => c.id !== carId);
      try {
        localStorage.setItem('pakedrive_custom_cars', JSON.stringify(next));
      } catch {}
      return next;
    });
    setServerPartnerCars((prev) => prev.filter((c) => c.id !== carId));

    const currentUser = auth.currentUser;
    if (currentUser && partnerCarsOwnerRef.current[carId] === currentUser.uid) {
      deleteDoc(doc(db, 'partnerVehicles', carId)).catch(() => {});
    }
  };

  const addReview = (review: Review) => {
    const safeId = sanitizeFirestoreId(review.id, 'rev');
    const safeReview: Review = { ...review, id: safeId };
    setLocalReviews((prev) => [safeReview, ...prev]);

    const currentUser = auth.currentUser;
    if (currentUser) {
      const path = `reviews/${safeId}`;
      setDoc(doc(db, 'reviews', safeId), {
        id: safeId,
        userId: currentUser.uid,
        carId: clampString(safeReview.carId, 80, 'car_default'),
        customerName: clampString(safeReview.customerName, 100, 'Verified Passenger'),
        rating: Math.min(5, Math.max(1, Number(safeReview.rating || 5))),
        driverRating: Math.min(5, Math.max(1, Number(safeReview.driverRating || 5))),
        comment: clampString(safeReview.comment, 500, 'Great ride!'),
        dateText: clampString(safeReview.dateText, 40, 'Today'),
        verifiedTrip: Boolean(safeReview.verifiedTrip),
        createdAt: serverTimestamp()
      }).catch((error) => {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      });
    }
  };

  const syncProfilePatch = (patch: Partial<UserProfile>) => {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const userPath = `users/${currentUser.uid}`;
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp()
    };

    if (patch.accountType !== undefined) payload.accountType = patch.accountType;
    if (patch.name !== undefined) payload.name = clampString(patch.name, 100, 'Member');
    if (patch.phone !== undefined) payload.phone = clampString(patch.phone, 30);
    if (patch.cnic !== undefined) payload.cnic = clampString(patch.cnic, 25);
    if (patch.cnicExpiryDate !== undefined) payload.cnicExpiryDate = clampString(patch.cnicExpiryDate, 30);
    if (patch.isNadraVerified !== undefined) payload.isNadraVerified = Boolean(patch.isNadraVerified);
    if (patch.nadraVerificationStatus !== undefined) payload.nadraVerificationStatus = patch.nadraVerificationStatus;
    if (patch.verificationRejectionReason !== undefined) {
      payload.verificationRejectionReason = clampString(patch.verificationRejectionReason, 400);
    }
    if (patch.city !== undefined) payload.city = clampString(patch.city, 60, 'Karachi');
    if (patch.address !== undefined) payload.address = clampString(patch.address, 240);
    if (patch.totalTrips !== undefined) payload.totalTrips = Math.max(0, Number(patch.totalTrips));
    if (patch.isDriverPartner !== undefined) payload.isDriverPartner = Boolean(patch.isDriverPartner);
    if (patch.driverLicenseNumber !== undefined) payload.driverLicenseNumber = clampString(patch.driverLicenseNumber, 40);
    if (patch.driverLicenseExpiry !== undefined) payload.driverLicenseExpiry = clampString(patch.driverLicenseExpiry, 30);
    if (patch.isLicenseVerified !== undefined) payload.isLicenseVerified = Boolean(patch.isLicenseVerified);
    if (patch.licenseIssuingAuthority !== undefined) payload.licenseIssuingAuthority = clampString(patch.licenseIssuingAuthority, 100);

    (async () => {
      try {
        await ensureUserDoc(currentUser, patch);
        await updateDoc(doc(db, 'users', currentUser.uid), payload);
      } catch (error) {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.UPDATE, userPath);
        }
      }
    })();
  };

  const loginUser = (name: string, phone: string, email?: string, cnic?: string) => {
    const patch: Partial<UserProfile> = {
      isLoggedIn: true,
      name: name || 'Valued Member',
      phone: phone || userProfile.phone,
      email: email || userProfile.email,
      cnic: cnic || userProfile.cnic
    };
    setUserProfile((prev) => ({ ...prev, ...patch }));
    syncProfilePatch(patch);
  };

  const registerClient = (name: string, phone: string, email: string, cnic: string) => {
    const patch: Partial<UserProfile> = {
      isLoggedIn: true,
      accountType: 'CLIENT',
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      cnic: cnic.trim(),
      isDriverPartner: false
    };
    setUserProfile((prev) => ({ ...prev, ...patch }));
    syncProfilePatch(patch);
  };

  const registerDriverPartner = (
    name: string,
    phone: string,
    email: string,
    cnic: string,
    licenseNumber: string
  ) => {
    const patch: Partial<UserProfile> = {
      isLoggedIn: true,
      accountType: 'DRIVER',
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      cnic: cnic.trim(),
      isDriverPartner: true,
      driverLicenseNumber: licenseNumber.trim(),
      isLicenseVerified: false,
      isNadraVerified: false,
      nadraVerificationStatus: 'PENDING_ADMIN_VERIFICATION',
      licenseIssuingAuthority: 'Provincial Transport Licensing Authority'
    };
    setUserProfile((prev) => ({ ...prev, ...patch }));
    syncProfilePatch(patch);
  };

  const updateProfile = (data: Partial<UserProfile>) => {
    const cleanPatch = Object.fromEntries(
      Object.entries(data).filter(([, value]) => value !== undefined)
    ) as Partial<UserProfile>;
    setUserProfile((prev) => ({ ...prev, ...cleanPatch }));
    syncProfilePatch(cleanPatch);
  };

  const completeIdentityVerification = (
    cnic: string,
    license?: string,
    expiryDate?: string,
    fullName?: string,
    cnicExpiryDate?: string
  ) => {
    const patch: Partial<UserProfile> = {
      name: fullName || userProfile.name,
      cnic: cnic || userProfile.cnic,
      cnicExpiryDate: cnicExpiryDate || userProfile.cnicExpiryDate,
      isNadraVerified: false,
      nadraVerificationStatus: 'PENDING_ADMIN_APPROVAL',
      verificationRejectionReason: '',
      driverLicenseNumber: license || userProfile.driverLicenseNumber,
      driverLicenseExpiry: expiryDate || userProfile.driverLicenseExpiry,
      isLicenseVerified: false
    };
    setUserProfile((prev) => ({ ...prev, ...patch }));
    syncProfilePatch(patch);
  };

  const approveDriverVerification = async (submission: DriverVerificationSubmission) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isAdmin) {
      throw new Error('Admin sign-in is required to approve driver verifications.');
    }

    const reviewer = clampString(currentUser.email || currentUser.uid, 160, 'admin');
    await updateDoc(doc(db, 'driverVerifications', submission.id), {
      status: 'Approved',
      rejectionReason: '',
      reviewedBy: reviewer,
      updatedAt: serverTimestamp()
    });

    try {
      const targetUserRef = doc(db, 'users', submission.userId);
      const userSnap = await getDoc(targetUserRef);
      if (userSnap.exists()) {
        await updateDoc(targetUserRef, {
          name: clampString(submission.fullName, 100, 'Verified Driver'),
          cnic: clampString(submission.cnicNumber, 25),
          cnicExpiryDate: clampString(submission.cnicExpiryDate, 30),
          driverLicenseNumber: clampString(submission.licenseNumber, 40),
          driverLicenseExpiry: clampString(submission.licenseExpiryDate, 30),
          isNadraVerified: true,
          isLicenseVerified: true,
          nadraVerificationStatus: 'VERIFIED',
          verificationRejectionReason: '',
          updatedAt: serverTimestamp()
        });

        const notifId = sanitizeFirestoreId(`verif_app_${Date.now()}`, 'notif');
        await setDoc(doc(db, 'users', submission.userId, 'notifications', notifId), {
          id: notifId,
          title: 'Driver Verification Approved',
          message: clampString(
            'Your Driver Identity & License Verification has been approved by Admin. Your verified badge is now active.',
            400
          ),
          timestamp: 'Just now',
          isRead: false,
          type: 'booking',
          createdAt: serverTimestamp()
        });
      }
    } catch (err) {
      console.warn('Updated verification status, but user profile notification sync warned:', err);
    }

    if (submission.userId === currentUser.uid) {
      setUserProfile((prev) => ({
        ...prev,
        name: submission.fullName || prev.name,
        cnic: submission.cnicNumber || prev.cnic,
        cnicExpiryDate: submission.cnicExpiryDate || prev.cnicExpiryDate,
        driverLicenseNumber: submission.licenseNumber || prev.driverLicenseNumber,
        driverLicenseExpiry: submission.licenseExpiryDate || prev.driverLicenseExpiry,
        isNadraVerified: true,
        isLicenseVerified: true,
        nadraVerificationStatus: 'VERIFIED',
        verificationRejectionReason: ''
      }));
    }
  };

  const rejectDriverVerification = async (
    submission: DriverVerificationSubmission,
    reason?: string
  ) => {
    const currentUser = auth.currentUser;
    if (!currentUser || !isAdmin) {
      throw new Error('Admin sign-in is required to reject driver verifications.');
    }

    const cleanReason = clampString(
      (reason || '').trim(),
      400,
      'Uploaded documents did not meet verification requirements. Please re-submit clear, unexpired documents.'
    );
    const reviewer = clampString(currentUser.email || currentUser.uid, 160, 'admin');

    await updateDoc(doc(db, 'driverVerifications', submission.id), {
      status: 'Rejected',
      rejectionReason: cleanReason,
      reviewedBy: reviewer,
      updatedAt: serverTimestamp()
    });

    try {
      const targetUserRef = doc(db, 'users', submission.userId);
      const userSnap = await getDoc(targetUserRef);
      if (userSnap.exists()) {
        await updateDoc(targetUserRef, {
          isNadraVerified: false,
          isLicenseVerified: false,
          nadraVerificationStatus: 'FAILED',
          verificationRejectionReason: cleanReason,
          updatedAt: serverTimestamp()
        });

        const notifId = sanitizeFirestoreId(`verif_rej_${Date.now()}`, 'notif');
        await setDoc(doc(db, 'users', submission.userId, 'notifications', notifId), {
          id: notifId,
          title: 'Driver Verification Rejected',
          message: clampString(`Verification update: ${cleanReason}`, 400),
          timestamp: 'Just now',
          isRead: false,
          type: 'alert',
          createdAt: serverTimestamp()
        });
      }
    } catch (err) {
      console.warn('Updated rejection status, but user profile notification sync warned:', err);
    }

    if (submission.userId === currentUser.uid) {
      setUserProfile((prev) => ({
        ...prev,
        isNadraVerified: false,
        isLicenseVerified: false,
        nadraVerificationStatus: 'FAILED',
        verificationRejectionReason: cleanReason
      }));
    }
  };

  const logout = () => {
    signOutFirebase().catch(() => {});
    firestoreNotifIdsRef.current.clear();
    setBookings([]);
    setNotifications(INITIAL_NOTIFICATIONS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setMyVerification(null);
    setDriverVerifications([]);
    setUserProfile(DEFAULT_PROFILE);
    try {
      localStorage.removeItem('pakedrive_bookings');
      localStorage.removeItem('pakedrive_profile');
      localStorage.removeItem('pakedrive_notifications');
      localStorage.removeItem('pakedrive_chat');
    } catch {}
  };

  const deleteAccount = () => {
    const currentUser = auth.currentUser;
    if (currentUser) {
      const uid = currentUser.uid;
      (async () => {
        try {
          await deleteDoc(doc(db, 'users', uid));
          await signOutFirebase();
        } catch (error) {
          if (!isFirestoreOfflineError(error)) {
            handleFirestoreError(error, OperationType.DELETE, `users/${uid}`);
          }
        }
      })();
    }
    firestoreNotifIdsRef.current.clear();
    setBookings([]);
    setNotifications(INITIAL_NOTIFICATIONS);
    setChatMessages(INITIAL_CHAT_MESSAGES);
    setMyVerification(null);
    setDriverVerifications([]);
    setUserProfile(DEFAULT_PROFILE);
    try {
      localStorage.removeItem('pakedrive_bookings');
      localStorage.removeItem('pakedrive_profile');
      localStorage.removeItem('pakedrive_notifications');
      localStorage.removeItem('pakedrive_chat');
    } catch {}
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));

    const currentUser = auth.currentUser;
    if (currentUser) {
      const remoteUnread = notifications.filter(
        (n) => !n.isRead && firestoreNotifIdsRef.current.has(n.id)
      );
      if (remoteUnread.length > 0) {
        const batch = writeBatch(db);
        remoteUnread.forEach((n) => {
          const safeId = sanitizeFirestoreId(n.id, 'notif');
          batch.update(doc(db, 'users', currentUser.uid, 'notifications', safeId), {
            isRead: true
          });
        });
        batch.commit().catch((error) => {
          if (!isFirestoreOfflineError(error)) {
            console.warn('Unable to sync notification read status:', error);
          }
        });
      }
    }
  };

  const clearNotifications = () => {
    const currentUser = auth.currentUser;
    const toDelete = notifications.filter((n) => firestoreNotifIdsRef.current.has(n.id));
    setNotifications([]);
    firestoreNotifIdsRef.current.clear();

    if (currentUser && toDelete.length > 0) {
      const batch = writeBatch(db);
      toDelete.forEach((n) => {
        const safeId = sanitizeFirestoreId(n.id, 'notif');
        batch.delete(doc(db, 'users', currentUser.uid, 'notifications', safeId));
      });
      batch.commit().catch((error) => {
        if (!isFirestoreOfflineError(error)) {
          console.warn('Unable to clear remote notifications:', error);
        }
      });
    }
  };

  const deleteNotification = (id: string) => {
    const existedRemotely = firestoreNotifIdsRef.current.has(id);
    firestoreNotifIdsRef.current.delete(id);
    setNotifications((prev) => prev.filter((n) => n.id !== id));

    const currentUser = auth.currentUser;
    if (currentUser && existedRemotely) {
      const safeId = sanitizeFirestoreId(id, 'notif');
      deleteDoc(doc(db, 'users', currentUser.uid, 'notifications', safeId)).catch((error) => {
        if (!isFirestoreOfflineError(error)) {
          console.warn('Unable to delete remote notification:', error);
        }
      });
    }
  };

  const recordPaymentNotification = (
    carName: string,
    amount: number,
    gateway: string,
    txnId: string
  ) => {
    const notifId = sanitizeFirestoreId(`pay_${Date.now()}`, 'pay');
    const newNotif: NotificationItem = {
      id: notifId,
      title: clampString(`Escrow Payment Confirmed (${gateway})`, 120),
      message: clampString(
        `PKR ${amount.toLocaleString()} received for ${carName}. Txn ID: ${txnId}. Security deposit safely locked in escrow.`,
        400
      ),
      timestamp: 'Just now',
      isRead: false,
      type: 'booking'
    };
    setNotifications((prev) => [newNotif, ...prev]);

    const currentUser = auth.currentUser;
    if (currentUser) {
      const path = `users/${currentUser.uid}/notifications/${notifId}`;
      (async () => {
        try {
          await ensureUserDoc(currentUser);
          await setDoc(doc(db, 'users', currentUser.uid, 'notifications', notifId), {
            id: notifId,
            title: newNotif.title,
            message: newNotif.message,
            timestamp: newNotif.timestamp,
            isRead: false,
            type: 'booking',
            createdAt: serverTimestamp()
          });
        } catch (error) {
          if (!isFirestoreOfflineError(error)) {
            handleFirestoreError(error, OperationType.CREATE, path);
          }
        }
      })();
    }
  };

  const sendChatMessage = async (userText: string) => {
    const userMsgId = sanitizeFirestoreId(`usr_${Date.now()}`, 'usr');
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text: clampString(userText, 2000),
      timestamp: 'Just now'
    };
    setChatMessages((prev) => [...prev, userMsg]);

    const currentUser = auth.currentUser;
    if (currentUser) {
      try {
        await ensureUserDoc(currentUser);
        await setDoc(doc(db, 'users', currentUser.uid, 'chatMessages', userMsgId), {
          id: userMsgId,
          sender: 'user',
          text: userMsg.text,
          timestamp: userMsg.timestamp,
          createdAt: serverTimestamp()
        });
      } catch (error) {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.CREATE, `users/${currentUser.uid}/chatMessages/${userMsgId}`);
        }
      }
    }

    let botReplyText = '';
    try {
      const data = await postApiJson<{ reply?: string | null }>('/api/chat', { message: userText });
      if (data?.reply) {
        botReplyText = data.reply;
      }
    } catch {}

    if (!botReplyText) {
      const q = userText.toLowerCase();
      if (q.includes('rate') || q.includes('price') || q.includes('cost') || q.includes('kiraya')) {
        botReplyText =
          'Here are our verified 10-hour chauffeur rates:\n• Suzuki Alto VXR: Rs. 4,000 / 10h\n• Toyota Corolla Altis Grande / Karvaan Plus: Rs. 6,000 / 10h\n• Honda BR-V 7-Seater: Rs. 7,000 / 10h\n• Toyota Hilux Revo Dala: Rs. 10,000 / 10h\n• Honda Civic RS Turbo: Rs. 12,000 / 10h\n• Changan Oshan X7: Rs. 14,000 / 10h\n• Toyota Fortuner / HiAce 224: Rs. 16,000 / 10h\n• Toyota Prado TX: Rs. 18,000 / 10h\n• Land Cruiser V8 / Audi A6 Wedding VIP: Rs. 25,000 / 10h.';
      } else if (q.includes('chauffeur') || q.includes('driver') || q.includes('night') || q.includes('food')) {
        botReplyText =
          'Chauffeur Policy:\n• All rides come with verified, background-checked commercial drivers.\n• In-city driving: Chauffeur food is complimentary; no extra night charge up to 10 hours.\n• Intercity outstation overnight: Driver stay allowance is standard Rs. 2,500/night.';
      } else if (q.includes('bullet') || q.includes('b6') || q.includes('armored') || q.includes('security')) {
        botReplyText =
          'PAK E DRIVE Certified CEN B6+ Armored Fleet:\n• Bullet Proof Fortuner B6+ & Prado B6+: Rs. 50,000 / 10h\n• Bullet Proof Hilux Revo B6+: Rs. 60,000 / 10h\n• Bullet Proof Land Cruiser V8 B6+: Rs. 90,000 / 12h\nEquipped with NATO 7.62x51mm multi-hit glass, blast floor, and run-flat tires across Islamabad, Rawalpindi, Peshawar, Lahore, and Karachi.';
      } else if (q.includes('wedding') || q.includes('barat') || q.includes('audi') || q.includes('flower')) {
        botReplyText =
          'Barat & Walima Special Package:\nOur Audi A6 Wedding VIP Quattro (Rs. 25,000 / 10h) includes fresh red rose floral decorations, suited chauffeur, and doorstep Barat venue protocol.';
      } else if (q.includes('intercity') || q.includes('motorway') || q.includes('m-2') || q.includes('m-9')) {
        botReplyText =
          'Motorway Intercity Routes:\n• Karachi ➔ Hyderabad: Rs. 7,500 with toll & fuel (Only Drop)\n• Karachi ➔ Lahore: Rs. 50,000 with toll & fuel (Only Drop)\n• Karachi ➔ Islamabad: Rs. 70,000 with toll & fuel (Only Drop)\n• Karachi ➔ Multan: Rs. 40,000 with toll & fuel (Only Drop)';
      } else {
        botReplyText =
          'PAK E DRIVE guarantees clean, chilled AC vehicles with verified chauffeurs across Karachi, Lahore, Islamabad, and 47+ cities. You can book directly in the app or contact us on WhatsApp (+92 315 2292493) or email (pakedrive322@gmail.com) for 24/7 custom booking assistance!';
      }
    }

    const botMsgId = sanitizeFirestoreId(`bot_${Date.now()}`, 'bot');
    const botMsg: ChatMessage = {
      id: botMsgId,
      sender: 'bot',
      text: clampString(botReplyText, 2000),
      timestamp: 'Just now'
    };
    setChatMessages((prev) => [...prev, botMsg]);

    if (currentUser) {
      try {
        await setDoc(doc(db, 'users', currentUser.uid, 'chatMessages', botMsgId), {
          id: botMsgId,
          sender: 'bot',
          text: botMsg.text,
          timestamp: botMsg.timestamp,
          createdAt: serverTimestamp()
        });
      } catch (error) {
        if (!isFirestoreOfflineError(error)) {
          handleFirestoreError(error, OperationType.CREATE, `users/${currentUser.uid}/chatMessages/${botMsgId}`);
        }
      }
    }
  };

  return (
    <AppContext.Provider
      value={{
        fleet,
        routes: PAKISTAN_ROUTES,
        cities: PAKISTANI_CITIES,
        bookings,
        reviews,
        notifications,
        chatMessages,
        driverVerifications,
        myVerification,
        userProfile,
        firebaseUser,
        isAdmin,
        authReady,
        isFirebaseSynced,
        selectedCity,
        selectedCategory,
        searchQuery,
        activeTab,
        language,
        unreadCount,
        detailCar,
        bookingCar,
        confirmedBooking,
        paymentCar,
        showAuthDialog,
        showDriverPartnerDialog,
        showVerificationDialog,
        showAdminPanel,
        showLiveTracking,
        showNotifications,
        showFaqSupport,
        showBuildLogAnalyzer,
        showPrivacyPolicy,
        showAboutApp,
        showCitySelector,
        reviewingBooking,
        showPromoVouchers,
        showRoleGate,
        activePromoCode,
        setSelectedCity,
        setSelectedCategory,
        setSearchQuery,
        setActiveTab,
        setLanguage,
        setDetailCar,
        setBookingCar,
        setConfirmedBooking,
        setPaymentCar,
        setShowAuthDialog,
        setShowDriverPartnerDialog,
        setShowVerificationDialog,
        setShowAdminPanel,
        setShowLiveTracking,
        setShowNotifications,
        setShowFaqSupport,
        setShowBuildLogAnalyzer,
        setShowPrivacyPolicy,
        setShowAboutApp,
        setShowCitySelector,
        setReviewingBooking,
        setShowPromoVouchers,
        setShowRoleGate,
        setActivePromoCode,
        signInWithGoogle,
        ensureUserDoc,
        addBooking,
        cancelBooking,
        completeBooking,
        submitBookingReview,
        addPartnerCar,
        deletePartnerCar,
        addReview,
        loginUser,
        registerClient,
        registerDriverPartner,
        updateProfile,
        completeIdentityVerification,
        approveDriverVerification,
        rejectDriverVerification,
        logout,
        deleteAccount,
        markAllNotificationsAsRead,
        clearNotifications,
        deleteNotification,
        recordPaymentNotification,
        sendChatMessage
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
