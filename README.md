# Rajan Social

Rajan Social is an Expo / React Native social app under active development, backed by Supabase.

## Implemented in the current codebase

- Email OTP sign-in and persistent sessions
- Profile name, username, bio, and avatar editing
- Text and image posts, likes, and comments
- Image stories with expiry and owner-only deletion
- Public/private profiles, follow requests, and follower-aware feed access
- User search, blocking, and reporting
- Text direct messages with read receipts and polling refresh
- In-app notifications with Realtime updates and polling fallback
- Account privacy and notification preferences
- Push-token registration, plus an authenticated Supabase Edge Function that dispatches event notifications through Expo Push Service

## Not yet verified or not yet implemented

- Push delivery on a physical device (requires a linked EAS project, Android FCM credentials, a development/release build, and a real device test)
- Video posts/stories, Reels, live streaming, voice/video calls, and full media messaging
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

Before building, link the Expo project with EAS and configure the required push credentials in Expo's credential manager.
