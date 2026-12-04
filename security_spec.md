# PAK E DRIVE Firestore Security Specification (Phase 0 TDD)

## Data Invariants
1. **Owner Isolation (PII):** `users/{userId}` and `bookings/{bookingId}` contain PII (`email`, `phone`, `cnic`, `address`). Only the authenticated owner (`request.auth.uid == userId` / `resource.data.userId == request.auth.uid`) or a verified admin may `get` or `list` them.
2. **Subcollection Master Gate:** `users/{userId}/notifications/{notificationId}` and `users/{userId}/chatMessages/{messageId}` require `isOwner(userId)` AND validate the parent `/users/{userId}` exists (`exists(/databases/$(database)/documents/users/$(userId))`).
3. **Public Fleet & Reviews PII Stripping:** `partnerVehicles/{vehicleId}` and `reviews/{reviewId}` are publicly readable and NEVER store phone numbers, emails, or CNICs.
4. **Immutable Ownership & Timestamps:** `userId`, `ownerId`, and `createdAt` cannot be modified after creation, and `createdAt` / `updatedAt` must equal `request.time`.
5. **Booking Terminal State Lock:** Once a booking reaches `Cancelled` or `Completed`, non-admin clients cannot modify it further.
6. **Verified Auth Required for Writes:** All client writes require `request.auth != null && request.auth.token.email_verified == true`.

## The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated Booking Read:** Unauthenticated `get(/bookings/BK-1)` -> `PERMISSION_DENIED`.
2. **Cross-User Booking List Scraping:** User B runs `list(/bookings)` without `where('userId', '==', uidB)` -> `PERMISSION_DENIED`.
3. **Booking Identity Spoofing:** User A creates `/bookings/BK-99` with `userId: "uidB"` -> `PERMISSION_DENIED`.
4. **Ghost / Shadow Field Injection (Booking):** User A creates `/bookings/BK-99` with extra field `adminOverride: true` -> `PERMISSION_DENIED`.
5. **Client Timestamp Forgery:** User A creates `/bookings/BK-99` with `createdAt: "2020-01-01T00:00:00Z"` instead of `serverTimestamp()` -> `PERMISSION_DENIED`.
6. **Terminal State Re-opening:** User A updates `/bookings/BK-99` from `status: "Cancelled"` back to `status: "Confirmed"` -> `PERMISSION_DENIED`.
7. **Unverified Email Spoofing:** User with `email: "clintbridge595@gmail.com"` and `email_verified: false` tries to read/write another user's booking -> `PERMISSION_DENIED`.
8. **Cross-User Profile PII Access:** User B calls `get(/users/uidA)` -> `PERMISSION_DENIED`.
9. **Path ID Poisoning:** User A attempts `create(/bookings/invalid$id..)` or >128 char ID -> `PERMISSION_DENIED`.
10. **Oversized String / Denial of Wallet:** User A sets `pickupAddress` to 5,000 characters in `/bookings/BK-99` -> `PERMISSION_DENIED`.
11. **Partner Vehicle Array Overflow:** User A creates `/partnerVehicles/pv-1` with 25 `features` items (> 12 limit) -> `PERMISSION_DENIED`.
12. **Orphaned Notification Subcollection Write:** User A creates `/users/uidA/notifications/n1` when parent `/users/uidA` does not exist -> `PERMISSION_DENIED`.
