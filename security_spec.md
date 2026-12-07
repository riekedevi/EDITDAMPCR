# Dampingcare Content Studio Security Specification (Phase 0)

## Data Invariants
1. Every studio resource (`/users/{userId}/projects`, `templates`, `settings`, `photos`, `planner`, `history`) belongs strictly to the authenticated, email-verified user matching `userId` and `ownerId == request.auth.uid`.
2. Parent `/users/{userId}` document must exist before sub-resources are accessed (Master Gate), or be created atomically on sign-in.
3. All document IDs (`userId`, `projectId`, `templateId`, `settingId`, `photoId`, `plannerId`, `historyId`) must match `^[a-zA-Z0-9_-]+$` and be <= 128 chars.
4. Immutable ownership & creation timestamps (`ownerId`, `createdAt`) cannot be modified after creation.
5. `createdAt` on create and `updatedAt` on create/update must equal `request.time` (serverTimestamp).
6. List queries explicitly enforce `resource.data.ownerId == request.auth.uid`.
7. Ghost fields are rejected via strict `keys().hasAll(...) && keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update.

## Dirty Dozen Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/{uid}/projects/{pid}`
2. Authenticated user reading another user's `/users/{otherUid}/projects/{pid}`
3. Unverified email (`email_verified: false`) attempting create/update
4. Oversized document ID (`> 128 chars`) or invalid characters (`../evil`)
5. Project creation with spoofed `ownerId` != `request.auth.uid`
6. Project creation with ghost field `{ isVerified: true }`
7. Project update attempting to change `ownerId` or `createdAt`
8. Project creation with forged client timestamp (`createdAt != request.time`)
9. Project creation with > 15 slides (`Denial of Wallet` array guard)
10. Photo metadata creation with invalid `source` enum or > 2048 char URL
11. Planner item creation with malformed `date` (`not-a-date`)
12. `list` query on `/users/{otherUid}/history` by a non-owner
