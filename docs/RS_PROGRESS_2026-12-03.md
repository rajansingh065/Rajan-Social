# Rajan Social — verified progress (3 December 2026)

This file records checks actually run in the Ronda project session. A successful bundle export is not an APK/IPA and is not proof that live backend services work on a physical device.

## Changes committed in the current project branch

- Phone OTP flow now keeps the pending E.164 phone number separate from the editable phone field and includes signup profile metadata in the OTP request.
- Data Saver reduces story image upload quality and prevents story video autoplay while enabled.
- Admin moderation now checks the signed-in admin role and loads reports automatically for authorized admins, with visible auth-check errors.
- Shared Devanagari-aware Text and TextInput wrappers load the Noto Sans Devanagari font for Hindi UI text.
- People search and DM recipient search discard stale asynchronous responses so an older, slower query cannot replace newer results.
- People and DM search terms strip PostgREST OR-filter control characters before interpolation.
- Email/phone OTP provider setup and production checks are documented in `EMAIL_OTP_SETUP.md`.

## Automated checks last run

| Check | Result | What it proves |
|---|---|---|
| `typecheck` | Passed | TypeScript has no reported type errors |
| `doctor` | Passed, 20/20 | Expo project/dependency diagnostics passed |
| `export:android` | Passed | Android JavaScript bundle exported; not an APK |
| `export:ios` | Passed | iOS JavaScript bundle exported; not an IPA |
| `prepreview:web` | Passed | Web bundle exported; web push handling remains unsupported by Expo Notifications |

## Release blockers — not yet verified as working

1. **Android APK:** EAS build attempt stopped because the build environment is not logged in to an Expo account. An authorized adult must arrange the account login in the build environment; no password or token should be shared in chat.
2. **Email OTP:** Prior SMTP test returned `535 Authentication failed`. The authorized project administrator must correct the SMTP credentials/provider configuration and test real delivery.
3. **SMS/WhatsApp OTP:** Supabase Phone Provider was disabled at last inspection. The authorized adult/project administrator must enable a supported provider and complete any applicable India sender/DLT requirements.
4. **Push notifications:** Real Android FCM credentials, a release build and physical-device delivery tests are still required.
5. **Device acceptance:** Login, posts, stories, follows, DMs/media, permissions, notifications and all visible buttons still require end-to-end testing on a real Android device. A browser screenshot or bundle export is not that test.
6. **Backend security and production:** Re-review current Supabase advisories/RLS policies and test all access rules with separate user accounts before production. Do not disable RLS or broadly grant access to silence warnings.
7. **Platform scope:** iOS archive/signing and store submission are not done. Live video, calls, payments/creator payouts and full production monetization are not verified features.

## Branch safety

Changes are committed in the existing Ronda working branch. They have not been merged or pushed to the repository's main branch. No production deployment has been performed.
