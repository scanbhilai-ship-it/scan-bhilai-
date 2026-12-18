# Security Specification — Smart QR Business Network

## 1. Data Invariants
1. **Immutable Permanent QR ID**: A `Business` document ID (`businessId`) is a permanent URL slug (`^[a-zA-Z0-9_\-]+$`, max 128 chars) that matches `data.id` and cannot be changed on update.
2. **Master QR Isolation**: Public visitors may only read/list `businesses` where `isActive == true`. Pending or deactivated businesses are hidden from public queries and visible only to Admins or the business's `ownerId`.
3. **Privilege & Badge Integrity**: Regular authenticated users registering a business cannot self-verify (`isVerified: true`), self-feature (`isFeatured: true`), self-activate (`isActive: true`), or assign `premium`/`vip` plans. Only verified Admins (`scanbhilai@gmail.com` or `admins/{uid}`) can change status, verification, featured flags, or plans.
4. **Ownership & Immutability**: `ownerId` and `createdAt` on a `Business` or `UserProfile` are immutable after creation; `createdAt` and `updatedAt` must equal server `request.time`.
5. **PII Isolation**: User account emails and profiles in `users/{userId}` are readable only by `isOwner(userId)` or `isAdmin()`.
6. **Master Settings Control**: `networkSettings/master` is publicly readable (`get` only) for Master QR headline/initialization state, and writable only by Admin.

## 2. Dirty Dozen Adversarial Payloads
1. **Unauthenticated Create**: Anonymous client attempts to create `businesses/fake-shop` -> `PERMISSION_DENIED`.
2. **Shadow Field Injection**: Authenticated user includes `"ghostField": true` in `businesses` create/update -> `PERMISSION_DENIED` (`hasOnly` rejects).
3. **ID Poisoning**: Client attempts `businesses/` document with ID containing spaces, slashes, or >128 chars -> `PERMISSION_DENIED` (`isValidId` rejects).
4. **Self-Verification Escalation**: Non-admin user creates a business with `isVerified: true`, `isFeatured: true`, `isActive: true`, or `plan: 'vip'` -> `PERMISSION_DENIED`.
5. **Owner Spoofing**: User A creates a business setting `ownerId: "user-B"` -> `PERMISSION_DENIED`.
6. **Unauthorized Business Update**: User A attempts to update User B's business phone/offer -> `PERMISSION_DENIED`.
7. **Locked Field Tampering on Update**: Business owner tries to update `isVerified: true` or `plan: 'vip'` on their own business -> `PERMISSION_DENIED` (`affectedKeys().hasOnly(...)` rejects).
8. **ID / CreatedAt Mutation**: Owner or Admin attempts to alter `id` or `createdAt` during an update -> `PERMISSION_DENIED`.
9. **Client Timestamp Spoofing**: Client sends a past/future `createdAt` or `updatedAt` instead of `request.time` -> `PERMISSION_DENIED`.
10. **Email Spoofing (Unverified Email)**: Attacker authenticates with matching email claim but `email_verified: false` -> `PERMISSION_DENIED`.
11. **PII Blanket Read / Scrape**: User A attempts `get` or `list` on `users` collection for User B -> `PERMISSION_DENIED`.
12. **Resource Exhaustion (1MB String)**: Authenticated user sends a 10,000-char `description` or `name` -> `PERMISSION_DENIED` (`.size()` checks reject).
