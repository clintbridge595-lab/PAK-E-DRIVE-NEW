export interface Car {
  id: string;
  name: string;
  variant: string;
  make: string;
  category: string; // Sedan, SUV, Hatchback, Van, Luxury Wedding, Bullet Proof B6+
  dailyRate: number;
  tenHourRate: number;
  priceDisplay: string;
  rateType: string;
  routeSnippet: string;
  fromCity: string;
  toCity: string;
  imageUrl: string;
  engineSpec: string;
  seats: number;
  transmission: string;
  fuelType: string;
  serviceType: string;
  isFeatured: boolean;
  rating: number;
  reviewCount: number;
  description: string;
  features: string[];
  isPartnerCar?: boolean;
  partnerDriverName?: string;
  partnerCnic?: string;
  partnerPhone?: string;
}

export interface PakistanRoute {
  id: string;
  fromCity: string;
  toCity: string;
  distanceKm: number;
  estimatedDuration: string;
  highwayName: string;
  startingRate: number;
  rateNote?: string;
  keyStops: string;
  isPopular: boolean;
  routeBadge: string;
}

export interface Booking {
  id: string;
  carId: string;
  carName: string;
  carCategory: string;
  carImageUrl: string;
  tripType: string;
  pickupCity: string;
  pickupAddress: string;
  dropCity: string;
  dropAddress: string;
  dateText: string;
  timeText: string;
  rentalDurationText: string;
  withDriver: boolean;
  totalEstimatedPrice: number;
  customerName: string;
  customerPhone: string;
  customerCnic: string;
  status: 'Requested' | 'Confirmed' | 'Driver Assigned' | 'On the Way' | 'Completed' | 'Cancelled';
  driverName: string;
  driverPhone: string;
  vehiclePlateNumber: string;
  createdAt: number;
  advancePaid?: number;
  paymentGateway?: string;
  promoCode?: string;
  discountAmount?: number;
  pickupOtp?: string;
  securityHash?: string;
  specialNote?: string;
  reviewedAt?: number;
  customerRating?: number;
  driverRatingGiven?: number;
  carConditionRatingGiven?: number;
}

export interface UserProfile {
  isLoggedIn: boolean;
  accountType: 'CLIENT' | 'DRIVER';
  name: string;
  phone: string;
  email: string;
  cnic: string;
  cnicExpiryDate?: string;
  isNadraVerified: boolean;
  nadraVerificationStatus:
    | 'UNVERIFIED'
    | 'VERIFYING'
    | 'PENDING_ADMIN_APPROVAL'
    | 'PENDING_ADMIN_VERIFICATION'
    | 'NADRA_VERIFIED'
    | 'VERIFIED'
    | 'FAILED';
  verificationRejectionReason?: string;
  city: string;
  address: string;
  totalTrips: number;
  isDriverPartner: boolean;
  driverLicenseNumber: string;
  driverLicenseExpiry?: string;
  isLicenseVerified: boolean;
  licenseIssuingAuthority: string;
}

export interface DriverVerificationResult {
  isClear: boolean;
  isValid: boolean;
  isNotExpired: boolean;
  detailsMatch: boolean;
  extractedCnic: string;
  extractedCnicExpiry: string;
  extractedLicenseNumber: string;
  extractedLicenseExpiry: string;
  faceMatchConfirmed: boolean;
  faceMatchNote: string;
  flags: string[];
  summary: string;
}

export interface DriverVerificationSubmission {
  id: string;
  userId: string;
  fullName: string;
  cnicNumber: string;
  cnicExpiryDate: string;
  licenseNumber: string;
  licenseExpiryDate: string;
  cnicFrontUrl: string;
  cnicBackUrl: string;
  licenseFrontUrl: string;
  licenseBackUrl: string;
  selfieUrl: string;
  aiIsClear: boolean;
  aiIsValid: boolean;
  aiIsNotExpired: boolean;
  aiDetailsMatch: boolean;
  aiExtractedCnic: string;
  aiExtractedCnicExpiry: string;
  aiExtractedLicenseNumber: string;
  aiExtractedLicenseExpiry: string;
  aiFaceMatchConfirmed: boolean;
  aiFaceMatchNote: string;
  aiFlags: string[];
  aiSummary: string;
  status: 'Pending Admin Approval' | 'Pending Admin Verification' | 'Approved' | 'Rejected';
  rejectionReason?: string;
  reviewedBy?: string;
  submittedAtMs: number;
}

export interface Review {
  id: string;
  carId: string;
  customerName: string;
  rating: number;
  driverRating: number;
  comment: string;
  dateText: string;
  verifiedTrip: boolean;
  bookingId?: string;
  driverName?: string;
  carConditionRating?: number;
  tags?: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  isRead: boolean;
  type: 'booking' | 'alert' | 'promo';
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'bot';
  text: string;
  timestamp: string;
}

export type BuildErrorSeverity = 'CRITICAL' | 'WARNING' | 'INFO';

export interface IdentifiedBuildError {
  errorType: string;
  severity: BuildErrorSeverity;
  sourceFile: string;
  lineNumber?: number | null;
  summary: string;
  rootCause: string;
  suggestedSolutions: string[];
  originalSnippet: string;
  proposedFixCode: string;
  fixExplanation: string;
}

export interface BuildAnalysisResult {
  isErrorIdentified: boolean;
  identifiedError: IdentifiedBuildError | null;
  rawSummary: string;
  isFixAvailable: boolean;
}
