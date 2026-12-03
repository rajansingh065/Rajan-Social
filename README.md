# Rajan Social

Rajan Social is an Expo / React Native social app under active development, backed by Supabase.

## Implemented in the current codebase

- Email OTP sign-in and persistent sessions
- Profile name, username, bio, and avatar editing
- Text, image, and video posts, likes, and comments
- Image and video stories with expiry and owner-only deletion
- Public/private profiles, follow requests, and follower-aware feed access
- User search, blocking, and reporting
- Text direct messages with read receipts and polling refresh
- In-app notifications with Realtime updates and polling fallback
- Account privacy and notification preferences
- Push-token registration, plus an authenticated Supabase Edge Function that dispatches event notifications through Expo Push Service

## Not yet verified or not yet implemented

- Push delivery on a physical device (requires Android FCM credentials, a release build, and a real device test)
- Reels, live streaming, voice/video calls, and full media messaging
- End-to-end device testing, production performance testing, and store submission
- iOS push credentials (requires an Apple Developer account)

Do not treat the feature list above as a claim that the app is production-ready. CI checks verify Expo configuration and TypeScript, not the full app experience on a phone.

## Email OTP configuration

See [the Supabase email OTP setup guide](docs/EMAIL_OTP_SETUP.md) for the required Magic Link template, custom SMTP configuration, and end-to-end verification steps. CI does not verify real email delivery.

## Local development

1. Install Node.js 22 or later.
2. Install dependencies with `npm install`.
3. Run `npx expo start`.
4. Sign in with an email address configured in the connected Supabase Auth project.

The Supabase client uses a publishable key. Never put a Supabase service-role or secret key in the mobile app.

## Build profiles

- `development`: internal development client
- `preview`: internal Android APK
- `production`: Android App Bundle for store release

### First-time EAS setup (Android)

1. This repository is already linked to an EAS project (`0dc9e2a5-dd5f-4be9-a03a-b764afabf566`); do not run `eas:init` again unless the project owner intentionally relinks it.
2. Sign in to the Expo account that owns the linked project: `npx eas-cli@latest login`.
3. Check the signed-in account: `npm run eas:whoami`.
4. In the Expo dashboard, configure Android Firebase Cloud Messaging (FCM) V1 credentials for push delivery. Keep the Firebase service-account JSON private; never commit it to GitHub or paste it into chat.
5. Build an installable Android APK with `npm run build:android:preview`.

A cloud build can run with the existing EAS project link. Push delivery still requires FCM V1 credentials and a physical-device test.
