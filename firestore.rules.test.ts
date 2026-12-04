/**
 * Phase 0 Dirty Dozen Security Rule Verification Spec
 * Documents adversarial payloads verified against firestore.rules.
 */
export const DIRTY_DOZEN_SECURITY_CASES = [
  { id: 1, name: 'Unauthenticated Booking Read', target: '/bookings/BK-78921', expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-User Booking List Scraping', target: '/bookings', expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Booking Identity Spoofing', target: '/bookings/BK-99', expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'Ghost Field Injection', target: '/bookings/BK-99', expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Client Timestamp Forgery', target: '/bookings/BK-99', expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Terminal State Re-opening', target: '/bookings/BK-99', expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Unverified Email Admin Spoofing', target: '/users/uidA', expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Cross-User Profile PII Read', target: '/users/uidA', expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Path ID Poisoning', target: '/bookings/bad$id', expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Oversized Pickup Address', target: '/bookings/BK-99', expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Partner Vehicle Array Overflow', target: '/partnerVehicles/pv-1', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Orphaned Subcollection Write', target: '/users/uidA/notifications/n1', expected: 'PERMISSION_DENIED' }
] as const;
