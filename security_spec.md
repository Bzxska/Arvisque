# Vesquex Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Public Catalog Read, Admin-Only Write**: `/products/{productId}` and `/storeConfig/main` are publicly readable so guests can browse without signing in, but only verified admins (bootstrapped owner email with `email_verified == true` or UID in `/admins/{uid}` with `email_verified == true`) can create, update, or delete them.
2. **Guest & Authenticated Order Creation Lock**: Anyone (guest with `request.auth == null` OR verified Google user) may create an order in `/orders/{orderId}`, strictly locked to `status == 'pending_verification'`, `stockDeducted == false`, `adminNote == ''`, valid 8-digit phone, non-empty line-item snapshot, and `createdAt == request.time && updatedAt == request.time`.
3. **Identity Integrity on Orders**: If authenticated, `order.userId` MUST equal `request.auth.uid`; if guest (`request.auth == null`), `order.userId` MUST be `""`.
4. **PII Isolation on Orders**: Orders contain PII (name, email, phone, address). Non-admin users can only `get` or `list` orders where `resource.data.userId == request.auth.uid` (and `request.auth.token.email_verified == true`). Guests cannot read or list `/orders`.
5. **Historical Sales Immutability**: Even during admin order updates, core historical fields (`orderNumber`, `userId`, `items`, `subtotal`, `shippingFee`, `discountAmount`, `totalAmount`, `createdAt`) cannot be mutated. Only `status`, `stockDeducted`, `adminNote`, and `updatedAt` may change.
6. **Admin RBAC Isolation**: `/admins/{adminUid}` can only be modified by existing verified admins. Regular users cannot self-promote or list other admins, though a signed-in user may `get` their own `/admins/$(request.auth.uid)` doc to check role status.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Forged Verified Order on Create**: Guest submits order with `status: "verified"` and `stockDeducted: true`.
2. **Identity Spoofing on Order Create**: Signed-in user `uid_A` creates an order with `userId: "uid_B"`.
3. **Guest Impersonating Auth User**: Unauthenticated guest creates order with `userId: "uid_victim"`.
4. **Shadow Ghost Field Injection**: Guest creates order with extra undocumented key `isPaid: true`.
5. **Client Timestamp Forgery**: Order creation sets `createdAt` to a past timestamp instead of `request.time`.
6. **PII Cross-User Read**: Authenticated user `uid_A` tries `get` on an order belonging to `uid_B`.
7. **Unscoped Orders List Scrape**: Authenticated user `uid_A` tries `list` on `/orders` without matching `userId == uid_A`.
8. **Non-Admin Product Tampering**: Authenticated non-admin tries to update product `price` to `0`.
9. **Non-Admin StoreConfig Hijack**: Authenticated non-admin tries to overwrite `bankAccountNumber` in `/storeConfig/main`.
10. **Self-Admin Privilege Escalation**: Non-admin user tries to create `/admins/{ownUid}` with `role: "owner"`.
11. **Unverified Admin Email Spoof**: User token has owner email string but `email_verified: false`.
12. **Resource Poisoning / Invalid Path ID**: Attacker tries to write `/orders/invalid$id..with..1500chars` or 50-char phone number.
