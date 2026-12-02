# JARVIS — Android Voice Assistant

A separate Hindi-first Android assistant prototype with a blue futuristic interface.

## Included in this first build
- Text chat with language-aware built-in status replies for the currently listed languages.
- A manual language selector for Hindi, English, Bhojpuri, Maithili, Magahi, Angika, Bajjika (Hindi speech-recognition fallback), Surjapuri, Urdu, Nepali, Marathi, Bengali, Tamil, Telugu, Gujarati, and Punjabi. On Android 13 and below, the selected language is sent to the installed speech-recognition service, but recognition and speech output depend on that device's installed language packs. Bajjika currently uses Hindi as a fallback because a stable speech locale is not available in this prototype. Android 14+ can optionally detect and switch spoken languages when Google on-device speech service and the relevant downloaded language models are available.
- JARVIS is the chief (primary/default assistant and controller). SIMRAN is the vice-chief (second-in-command and co-controller). Both wake names are accepted at the start of a spoken phrase: “Hey Jarvis/जार्विस” or “Hey Simran/सिमरन”. Either persona can issue the same supported phone commands; only the speaking style differs (JARVIS lower pitch, SIMRAN higher pitch). Both remain subject to Android permissions and user confirmation for calls/SMS.
- Hands-free session: tap the microphone once while the app is visible, grant microphone permission and (Android 13+) notification permission, then speak “Hey Jarvis” or “Hey Simran” before each command. The Android native foreground service displays an ongoing microphone notification with a Stop action while recognition is enabled. The recognizer is stopped before command handling/TTS, then restarted after the reply.
- Text-to-speech uses a matching installed voice for the detected language where available, while retaining separate Jarvis/Simran pitch styles.
- Voice/text commands for opening launcher-visible apps installed on the phone by their displayed names, plus Hindi aliases for common apps. A refresh control/voice command reloads the app list. YouTube, WhatsApp, Google, and Google Maps also have dedicated intents; Maps commands can include a destination.
- Voice/text Google search handoff (for example, “Google पर मौसम खोजो”).
- Local device date and time replies.
- Call and SMS handoff through Android's own dialer/messaging apps; the user confirms and sends manually. JARVIS does not silently place calls or send messages.
- Update-status command explains whether the dedicated EAS update configuration is ready.

## Not complete yet
- General control of Android settings and internal system services is not supported. The app-launch feature is limited to enabled apps that Android exposes through a launcher activity; apps without a launcher icon, disabled apps, and protected system screens cannot be opened this way.
- Lock-screen listening is not yet verified. Native foreground-service and notification code is now in the source, but the app still needs a successful Android prebuild/build and real-device tests to confirm that speech recognition continues while the screen is locked. Android/OEM battery management can still interrupt it. Continuous listening can use extra battery. The app does not secretly listen in the background; listening is user-started and can be stopped from the ongoing notification or in-app button.
- A secure AI gateway client is now wired into general text/voice questions. It only sends questions to `POST /v1/jarvis/chat` when `EXPO_PUBLIC_JARVIS_GATEWAY_URL` is configured; no production gateway or provider credentials are currently configured, so general AI answers are still unavailable until that server is deployed and connected.
- The dedicated EAS project, expo-updates dependency/configuration, release channels, signed Android build, and in-app OTA update flow are not configured yet.
- Device testing, Android build signing, and a production APK are still pending.
- Automatic speech-language detection requires Android 14+, the `com.google.android.as` service, and downloaded language models. Android 11–13 use the manual language selector instead of automatic detection. The Android speech-service package visibility includes Google's recognition app for older Android versions; that app/service must still be installed and enabled on the phone. TTS requires a matching voice installed on the phone; if none is installed, Android may use its default voice.
- A real AI model/backend is still not connected. The selector, speech/TTS locale routing, and a few built-in localized status replies are in place; full free-form conversation in every language still requires a multilingual AI backend.
- Wake-name detection runs during the user-enabled hands-free session. The Android foreground-service notification and native Stop bridge have been added in source; device-specific lock-screen testing is still pending. The exact perceived male/female voice depends on the language-specific TTS voice installed on the phone; pitch is adjusted per persona.

## Privacy and safety
- No API keys are stored in the app.
- No call is placed and no SMS is sent silently.
- Android permissions and user confirmation are required for device actions.
- Add any future AI provider through a secure server, never by embedding a secret key in the mobile app.

## Connecting a real AI backend

The app-side client reads these Expo public settings (they are configuration, not secrets):

- `EXPO_PUBLIC_JARVIS_GATEWAY_URL` — your HTTPS gateway base URL.
- `EXPO_PUBLIC_JARVIS_PROVIDER_ID` — provider ID enabled by your gateway (defaults to `default`).
- `EXPO_PUBLIC_JARVIS_MODEL` — model name enabled by your gateway (defaults to `gpt-4.1-mini`).

The gateway must implement `POST /v1/jarvis/chat` and return `{ "text": "..." }`. It must authenticate/rate-limit app users and keep provider API keys on the server. A provider API key must never be added to `.env`, `EXPO_PUBLIC_*`, the app bundle, or this repository. A real gateway must be deployed and configured before free-form AI chat can work; API providers may charge for usage, so a parent/guardian should review and approve any account or billing first.

## Automated Android validation

GitHub Actions checks the Expo configuration, generates the native Android project, compiles a debug APK, and stores the APK as a short-lived workflow artifact when this branch is updated. The workflow result must pass before treating the native module as build-verified.

## Run
Install dependencies, then run the Expo development server. A development build may be required for the native speech-recognition module; Expo Go alone may not support it.

## Installed app voice launching

The Android native module now queries launcher-visible activities (MAIN + LAUNCHER) and returns app labels with package names. JARVIS can match a spoken app label and launch it with Android's package manager. Hindi aliases are included for common app names. The Android config plugin adds the matching package-visibility query; it does not request the broad `QUERY_ALL_PACKAGES` permission. App discovery and launching still require a successful native Android build and on-device verification.
