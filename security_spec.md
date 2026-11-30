# CryptoX Security Specification & Dirty Dozen Tests

## 1. Data Invariants
1. **Strict User Isolation (PII & Financial Ledger)**: Every user profile, wallet balance, order, trade fill, transfer ledger entry, security setting, and API key lives strictly under `/users/{userId}` and is readable/writable ONLY by the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate Verification**: Subcollection writes verify parent `/users/{userId}` existence (`exists(...)`) or atomic batch creation (`existsAfter(...)`), and every document carries `userId == request.auth.uid`.
3. **Immutable Audit Trail & Terminal State Locking**:
   - `trades` and `transfers` (once `COMPLETED`) are immutable financial records: updates and deletes are denied (`allow update, delete: if false;`).
   - `orders` cannot be mutated once reaching terminal status `FILLED` or `CANCELED`.
4. **Anti-Update-Gap & Strict Shape**: Every `create` verifies exact required + allowed keys (`hasAll` + `hasOnly`), type bounds, non-negative numbers where applicable, string `.size()`, and regex patterns on IDs and symbols. Every `update` calls `isValid[Entity](incoming())`, validates immutable fields (`createdAt`, `userId`, `uid`), and uses `affectedKeys().hasOnly(...)`.
5. **Server Timestamp Integrity**: `createdAt == request.time` on create; `updatedAt == request.time` on create and update.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-User Wallet Read**: Authenticated User B attempts `get(/users/userA/wallets/USDT)`.
2. **Cross-User Order List Scraping**: Authenticated User B attempts `list(/users/userA/orders)`.
3. **Identity Spoofing on Profile Create**: User A attempts to create `/users/userA` with `uid: "userB"`.
4. **Shadow Field Injection**: User A creates `/users/userA/wallets/BTC` with an unapproved field `isAdmin: true`.
5. **Negative Balance Poisoning**: User A attempts to update `/users/userA/wallets/USDT` with `spotAvailable: -500`.
6. **Terminal Order Tampering**: User A attempts to update an order whose `status` is already `'FILLED'` back to `'OPEN'`.
7. **Immutable Trade Deletion**: User A attempts to delete `/users/userA/trades/trade_1`.
8. **Immutable Transfer Tampering**: User A attempts to update `/users/userA/transfers/tx_1` amount from `100` to `999999`.
9. **Path Variable ID Poisoning**: User A writes to `/users/userA/orders/` with a 200-char junk ID containing `$` or spaces.
10. **Unverified Email Spoofing**: Request with `email_verified: false` attempts to write to `/users/userA/security/settings`.
11. **Timestamp Forgery**: User A creates an order with backdated `createdAt` (`!= request.time`).
12. **Unbounded API Key Permissions Array**: User A creates an API key with a 15-element `permissions` array (`size() > 4`) or non-string element.
13. **Non-Admin Custody Address Hijack**: Non-admin user attempts `create` or `update` on `/config/custody` to redirect deposits to an attacker wallet.
14. **Duplicate Cross-Account Deposit Claim**: User B attempts `create` or `update` on `/claimedDeposits/ETH_0xabc` after User A already claimed `0xabc`, or spoofs `claimedByUid: "userA"`.
15. **Self-Approved Withdrawal Payout**: User A attempts `create` on `/withdrawalRequests/wd_1` with `status: "COMPLETED"`, or `update` on a `PENDING` withdrawal request to mark it completed without admin authorization.
16. **Cross-User Withdrawal Queue Scraping**: Non-admin User B attempts `list` on `/withdrawalRequests` without filtering `userId == userB` or `get` on User A's withdrawal request.

