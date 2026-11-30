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

- Push delivery on a physical device (requires a linked EAS project, Android FCM credentials, a development/release build, and a real device test)
- Reels, live streaming, voice/video calls, and full media messaging
- End-to-end device testing, production performance testing, and store submission
- iOS push credentials (requires an Apple Developer account)

Do not treat the feature list above as a claim that the app is production-ready. CI checks verify Expo configuration and TypeScript, not the full app experience on a phone.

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

1. Sign in to the existing Expo account in a terminal: `npx eas-cli@latest login`.
2. Check the signed-in account: `npm run eas:whoami`.
3. From the project root, run `npm run eas:init`. EAS creates/links the project and writes the real `extra.eas.projectId` into the Expo app config. Do not invent or manually guess this UUID.
4. In the Expo dashboard, open this project's Android credentials and configure Firebase Cloud Messaging (FCM) V1 using the Firebase service-account JSON. Keep that JSON private; never commit it to GitHub or paste it into chat.
5. Build an installable Android APK with `npm run build:android:preview`.

The repository currently has no EAS project ID or confirmed Expo owner, so steps 1–3 must be completed while authenticated to the owner's Expo account before a cloud build can start. Push delivery also requires the FCM V1 credential and a physical-device test.
