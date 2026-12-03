# Authentication foundation — not yet wired to endpoints

This is a security-oriented starting point for a new, isolated Rajan Social database. It does not yet provide a working login screen, email delivery, access-token issuance, refresh-token rotation, or production authentication.

## Database

`migrations/0001_auth_foundation.sql` creates:
- `auth_users`: normalized unique email and account status.
- `auth_login_challenges`: short-lived one-time code digests and bounded attempt counts.
- `auth_sessions`: hashed opaque refresh tokens, session-family IDs, expiry and revocation state.

Apply only to a newly provisioned Rajan Social database after review. Never apply it to the shared Supabase project.

## Cryptographic helpers

`src/auth-crypto.ts` provides:
- Email normalization.
- Cryptographically random six-digit codes.
- HMAC-SHA256 code digests bound to normalized email.
- Constant-time digest comparison.
- Cryptographically random opaque refresh tokens and SHA-256 token digests.

Only digests belong in the database. Never log or return one-time codes or refresh tokens in server logs. Code verification must enforce expiry, one-time use, attempt limits, request rate limits, and generic responses that do not reveal whether an account exists.

## Required before enabling login

1. Choose and configure an email delivery provider or self-hosted mail transport. No provider is configured here.
2. Store `AUTH_CODE_SECRET` in deployment secrets (at least 32 characters); never commit it.
3. Implement transactional code issuance/verification, one-time consumption, throttling and cleanup.
4. Implement short-lived signed access tokens and refresh-token rotation with reuse detection.
5. Add verified-email, suspended/deleted-account, logout-all-sessions, and account deletion flows.
6. Add tests for expired/replayed codes, brute-force limits, token theft/reuse, cross-account access and session revocation.
7. Test on a private staging database before the mobile app is switched over.

Until these gates pass, the existing Supabase authentication remains active and the new auth foundation must not be used by the mobile app.
