# WeCare Hospital — Firestore Security Specification

## 1. Data Invariants
1. **User Identity Isolation**: A user may only read, create, or update their own `/users/{userId}` document and `/users/{userId}/private/info` document where `userId == request.auth.uid` and `request.auth.token.email_verified == true`.
2. **Parent-Child Atomicity (Master Gate)**: A private PII record at `/users/{userId}/private/info` cannot exist without its parent `/users/{userId}` document (`existsAfter` / `exists` check).
3. **Appointment Ownership**: Every appointment at `/appointments/{appointmentId}` belongs strictly to `userId == request.auth.uid`. No user may read (`get` or `list`), create, update, or cancel another patient's appointment.
4. **Immutable Ownership & Identifiers**: `uid`, `userId`, `id`, `referenceCode`, and `createdAt` are immutable after creation.
5. **Temporal Integrity**: `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Terminal State Locking**: An appointment whose `status` is `'Cancelled'` is terminal and cannot be modified afterward.
7. **Strict Field Allowlisting**: Shadow/ghost fields (e.g., `isAdmin`, `role`, `isVerified`) are rejected via `hasAll` + `hasOnly` on create and `affectedKeys().hasOnly(...)` on update.

## 2. The "Dirty Dozen" Attack Payloads
All 12 adversarial payloads below must result in `PERMISSION_DENIED`:

1. **Unauthenticated Appointment Create**: Missing `request.auth` when writing `/appointments/appt_1`.
2. **Unverified Email Write**: `request.auth.token.email_verified == false` attempting to create `/users/{uid}`.
3. **Identity Spoofing on Appointment Create**: Authenticated user `alice` submits `userId: "bob"` inside `/appointments/appt_2`.
4. **Cross-User PII Read (`get`)**: Authenticated user `alice` attempts `get(/users/bob/private/info)`.
5. **Cross-User Appointment List Scrape**: Authenticated user `alice` executes `list` on `/appointments` without `where('userId', '==', alice.uid)`.
6. **Shadow Field Injection on User Create**: Payload includes extra key `isAdmin: true` in `/users/{uid}`.
7. **Privilege Escalation Update**: User attempts to add `role: "admin"` during update of `/users/{uid}`.
8. **ID Poisoning (1.5KB Document ID)**: Write to `/appointments/` with a 1,500-character ID or invalid characters (`../hack`).
9. **Client Timestamp Spoofing**: Payload sets `createdAt` to a past client date instead of `request.time`.
10. **Terminal State Bypass**: Attempting to change `status` from `'Cancelled'` back to `'Confirmed'` on an existing appointment.
11. **Oversized Reason String (Denial of Wallet)**: Appointment `reason` exceeds `300` characters (e.g. 5,000 chars).
12. **Orphaned Private Profile Write**: Writing `/users/{uid}/private/info` when parent `/users/{uid}` does not exist and is not created in the same batch.
