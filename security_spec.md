# ARVISQUE Custom Bulk Apparel Platform — Security Specification

## 1. Data Invariants
1. **Default Deny**: All unmatched Firestore paths are strictly denied (`allow read, write: if false;`).
2. **Verified Admin Governance**: Only verified Google accounts matching bootstrapped owner/admin emails (`baasankhuu.ma@gmail.com`, `baasankhuu1470@gmail.com`), UID records in `/admins/{uid}`, or normalized email records in `/adminEmails/{emailDocId}` may mutate `/products`, `/pastWorks`, `/storeConfig/main`, `/admins`, `/adminEmails`, or update/delete `/bulkOrders` and `/orders`.
3. **Bulk Order PII Isolation**: `/bulkOrders/{orderId}` contains organization contacts, emails, phone numbers, and delivery addresses. `get` and `list` are strictly restricted to the verified owner (`existing().userId == request.auth.uid`) or verified admins (`isAdmin()`). Guest users may submit new bulk quote/order requests only with `userId == ''`, `status == 'quote_requested'`, and `adminNote == ''`.
4. **Immutable Bulk Order Financial & Spec Snapshots**: Once a bulk order is created, only admins may update it, and updates are restricted exclusively to `['status', 'adminNote', 'updatedAt']`. Core identity, organization, items, piece counts, and financial fields remain immutable.
5. **PII-Free Public Tracking Index (`/orderStatusIndex/{orderNumber}` & `/phoneOrders/{phoneDigits}/entries/{orderId}`)**: Uses the Split Collection pattern — contains zero contact email, street address, or bank sender PII. `/orderStatusIndex/{orderNumber}` denies `list` (`allow list: if false;`) and allows exact-ID `get`. `/phoneOrders/{phoneDigits}/entries/{orderId}` partitions entries under an exact 8-digit phone parent wildcard (`^[0-9]{8}$`), enforces `existing().phoneKey == phoneDigits` on `list` so cross-phone scraping is impossible, requires `existsAfter(.../bulkOrders/$(orderId))` on guest `create` with forced `status == 'quote_requested'` and `adminNote == ''`, and restricts `update`/`delete` to admins.
6. **Public Portfolio Showcase (`/pastWorks/{workId}`)**: Publicly readable portfolio items showcasing completed bulk production runs with zero customer PII. Only verified admins may create, update, or delete records, with strict schema validation, image size bounds, and temporal integrity.
7. **Strict Bounds & Temporal Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (1–128 chars). Every string enforces `.size()` limits, arrays enforce bounded `.size()` + element type checks (including `products.priceTiers` <= 10 items, `pastWorks.galleryImages` <= 4 items), and timestamps strictly require `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Guest Status Escalation on BulkOrder Create**: Creating `/bulkOrders/blk-1` with `status: "in_production"` instead of `"quote_requested"`.
2. **Identity Spoofing on BulkOrder Create**: Unauthenticated client creating `/bulkOrders/blk-2` with `userId: "victim-uid-123"`.
3. **Shadow Field Injection on BulkOrder or Tracking Index Create**: Creating `/bulkOrders/blk-3` or `/orderStatusIndex/ARV-1` with extra ghost key `isPaid: true` or `contactPhone: "88114090"`.
4. **Admin Note Injection on BulkOrder or Tracking Index Create**: Creating `/bulkOrders/blk-4` or `/orderStatusIndex/ARV-2` with non-empty `adminNote: "Approved free"`.
5. **PII Blanket Read Attack on BulkOrders & List Scraping on Tracking Index**: Non-owner attempting `get`/`list` on `/bulkOrders` OR any client attempting `list` on `/orderStatusIndex`.
6. **Email Spoofing Attack**: Signed-in user with `email: "baasankhuu.ma@gmail.com"` but `email_verified: false` attempting to read `/bulkOrders` or write `/products` or `/pastWorks`.
7. **Orphaned Tracking Index Injection**: Creating `/orderStatusIndex/ARV-FAKE` without atomically creating its backing `/bulkOrders/{orderId}` document in the same batch (`existsAfter` fails).
8. **Resource Poisoning / Oversized Document ID**: Writing `/bulkOrders/`, `/orderStatusIndex/`, or `/pastWorks/` with a 200-character or invalid-character ID (`bad/../../id`).
9. **Client Timestamp Forgery**: Creating `/bulkOrders/blk-9` or `/pastWorks/pw-9` with a client-supplied past timestamp instead of `request.time`.
10. **Unauthorized Catalog / Portfolio Mutation**: Non-admin authenticated user creating `/products/hack-1` or `/pastWorks/hack-pw-1`.
11. **Invalid Occasion / Payment Mode Enum**: Creating `/bulkOrders/blk-11` or `/pastWorks/pw-11` with `occasion: "invalid_type"` or `paymentMode: "cash"`.
12. **Self-Assigned Admin Escalation**: Non-admin user creating `/admins/{selfUid}` or `/adminEmails/{selfEmail}` to grant themselves admin role.
