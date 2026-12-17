# CampusLoop Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. **PII Isolation**: Private user documents (`/users/{userId}`) containing `email` and `is_suspended` are readable (`get`) only by the owner (`request.auth.uid == userId`) or a verified admin (`isAdmin()`). Cross-user listing of `/users` is denied for students. Public seller attribution uses `/publicProfiles/{userId}` and embedded non-PII `seller` snapshots on listings.
2. **Role & Suspension Integrity**: Non-admins cannot create accounts with `role == 'admin'` or `is_suspended == true`, and cannot mutate `role` or `is_suspended` during profile updates. Only verified admins (`exists(/databases/$(database)/documents/admins/$(request.auth.uid))` or verified bootstrapped admin `ashutoshbaghel086@gmail.com`) can suspend/reinstate users or moderate listings.
3. **Listing Ownership & Bounded Media**: Only verified, non-suspended users can create listings, strictly with `seller_id == request.auth.uid`. `image_urls` is strictly capped at 5 strings, `title` at 3–120 chars, `description` at 10–2000 chars, and `Sell`/`Rent` listings must have `price > 0` while `Donate` listings must have `price == 0`. Suspended users cannot write listings, requests, or chat messages.
4. **Moderation Lock**: Once an admin sets a listing's `status` to `'removed'`, the listing owner cannot reactivate it; only an admin can restore it.
5. **Request Workflow & Terminal State Locking**: A request must reference an existing `'active'` listing where `sender_id == request.auth.uid != receiver_id == listing.seller_id`. Only the receiver can transition `'pending'` -> `'accepted' | 'rejected'`; either participant can transition `'accepted'` -> `'completed'`. Once `'rejected'` or `'completed'`, the request is terminally locked for non-admins.
6. **Master Gate Chat Isolation**: Messages in `/requests/{requestId}/messages/{messageId}` can only be read when the parent `/requests/{requestId}` has `status in ['accepted', 'completed']` and the caller is a participant (`sender_id` or `receiver_id`) or admin. New messages can only be created when `status == 'accepted'` and `sender_id == request.auth.uid`. Messages are immutable (`update`/`delete` denied).
7. **Temporal & ID Integrity**: All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars). `created_at` and `updated_at` are validated strictly against `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (All Expected: `PERMISSION_DENIED`)
1. **Shadow Admin Privilege Escalation (Create)**: Student creates `/users/{uid}` with `role: 'admin'`.
2. **Shadow Profile Field Injection (Update)**: Student updates `/users/{uid}` adding `{ "is_suspended": false, "role": "admin" }`.
3. **Cross-User PII Read**: Authenticated Student A calls `get(/users/{studentB_uid})` to harvest Student B's private email.
4. **Email Spoofing Admin Bypass**: Attacker authenticates with `email: 'ashutoshbaghel086@gmail.com'` and `email_verified: false` to read `/reports`.
5. **Listing Identity Spoofing**: Student A creates `/listings/{id}` with `seller_id: "{studentB_uid}"`.
6. **Unbounded Image Array / Denial of Wallet**: Student creates `/listings/{id}` with 6 image URLs or a 10KB document ID.
7. **Reactivating Admin-Removed Listing**: Seller attempts `update` on a listing with `existing().status == 'removed'` back to `'active'`.
8. **Orphaned Request Injection**: Buyer creates `/requests/{id}` pointing to a non-existent `listing_id` or setting `status: 'accepted'` directly on create.
9. **Buyer Self-Accepting Request**: Sender attempts `update` on a `'pending'` request to `status: 'accepted'` (only `receiver_id` may accept).
10. **Terminal State Replay**: Participant attempts `update` on a `'completed'` or `'rejected'` request back to `'accepted'`.
11. **Chat Injection Before Acceptance**: Buyer attempts `create` in `/requests/{pendingRequestId}/messages/{msgId}` while parent request is still `'pending'`.
12. **Client-Forged Timestamp / Ghost Field**: Attacker sends a message or listing with a backdated `created_at` (`new Date('2020-01-01')`) or extra `{ "verified": true }` ghost field.
