# MKOutfit Security Specification & Threat Model

## 1. Data Invariants
1. **Admin Authority Invariant**: Only verified Google accounts whose email is the bootstrapped admin (`figmashan@gmail.com`) or exists in `/admins/{sanitizedEmail}` can create, update, or delete categories, products, admin grants, or catalog settings.
2. **Email Verification Invariant**: No write operation is allowed if `request.auth.token.email_verified != true`.
3. **Referential Integrity Invariant**: A product in `/products/{productId}` cannot be created or reassigned to a category that does not exist in `/categories/{categoryId}`.
4. **Public Catalog Privacy & Visibility Invariant**: Unauthenticated storefront visitors can only read (`get` / `list`) active categories (`isActive == true`) and active products (`isActive == true`). Non-admins can never read hidden products or list the `/admins` collection.
5. **Immutable Audit Invariant**: `createdAt` and `createdBy` (and `addedBy` on `/admins`) cannot be altered after document creation, and all timestamps must strictly equal `request.time`.
6. **Strict Schema & Bounds Invariant**: All document writes must pass strict `hasAll` / `hasOnly` key checks, bounded string lengths, bounded numeric ranges, and bounded list sizes (`<= 10` elements).

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Product Create**: Anonymous visitor sends `POST /products/p1` -> `PERMISSION_DENIED`.
2. **Unverified Email Admin Spoof**: User with `email: "figmashan@gmail.com"` and `email_verified: false` tries to create a product -> `PERMISSION_DENIED`.
3. **Non-Admin Privilege Escalation**: Regular signed-in user tries to write their own email into `/admins/attacker_gmail_com` -> `PERMISSION_DENIED`.
4. **Shadow / Ghost Field Injection**: Admin sends a valid product payload with an extra field `isFeaturedHack: true` -> `PERMISSION_DENIED`.
5. **Orphaned Product Category**: Admin creates a product with `category: "non_existent_category"` -> `PERMISSION_DENIED`.
6. **ID Poisoning Attack**: Admin attempts to create `/products/invalid$id!@#` or a 200-char document ID -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Admin submits `createdAt` set to a past client date instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: Admin attempts to overwrite `createdBy` or `createdAt` during a product update -> `PERMISSION_DENIED`.
9. **Array Flood / Denial of Wallet**: Admin sends `sizes` or `colors` array with 50 items -> `PERMISSION_DENIED`.
10. **Negative / Zero Price Manipulation**: Admin or compromised payload attempts to set `basePrice: -100` or `gsm: 5` -> `PERMISSION_DENIED`.
11. **Hidden Product Leak**: Unauthenticated user queries `/products` with `isActive == false` -> `PERMISSION_DENIED`.
12. **Admin Email List Scraping**: Unauthenticated or non-admin user tries to `list` `/admins` -> `PERMISSION_DENIED`.
