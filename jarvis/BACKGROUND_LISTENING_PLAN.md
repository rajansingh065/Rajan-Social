# Background Listening — Native Android Implementation Plan

## Goal
Make JARVIS/SIMRAN capable of optional, transparent wake-word listening while the screen is locked, on supported Android devices. Keep the app portable across Android phone brands; do not hard-code Oppo-specific behavior.

## Current verified state
- The React Native app has a user-enabled foreground speech-recognition loop.
- Added a local Android Expo module at `modules/jarvis-background` with a microphone-type foreground service, an ongoing notification, and a notification Stop action. The service is started only after the user presses Hands-free in the visible app and grants microphone permission; Android 13+ also requires notification permission.
- The app now starts/stops that service alongside the speech recognizer and listens for the notification Stop event. This keeps Android's foreground-service lifecycle explicit; it does not yet prove the speech recognizer survives lock screen on a real phone.
- Added `plugins/withJarvisMicService.js` to declare the service with `android:foregroundServiceType="microphone"` during Expo prebuild.
- `app.json` now declares `FOREGROUND_SERVICE`, `FOREGROUND_SERVICE_MICROPHONE`, and `POST_NOTIFICATIONS` in addition to `RECORD_AUDIO`. These are manifest permission declarations; the service component, notification channel/action, and Android 13+ runtime notification permission flow have now been added in source. The generated manifest and runtime behavior still require a native build and device verification.
- The Android 14+ automatic-language detection path explicitly selects `com.google.android.as`, as required by the `expo-speech-recognition` language-detection documentation. This is intentionally different from the config plugin's package-visibility entry `com.google.android.googlequicksearchbox`; those two package settings serve different purposes. This configuration is not device-tested yet.
- It stops recognition before processing a command and speaking a reply, then attempts to restart.
- This is not a background service and is not verified to survive screen lock, app backgrounding, process reclaim, or OEM battery management.
- No production APK or device test is claimed by this plan.

## Required implementation (do not mark complete until built and tested)
1. Add a native Android microphone foreground service with the `microphone` service type and the Android-version-appropriate foreground-service permissions.
2. Start it only from a clear user action while the app is visible and RECORD_AUDIO permission is granted. Respect Android 12+ background-start restrictions and Android 14+ while-in-use microphone rules.
3. Show a persistent notification such as “JARVIS microphone is active”, with an immediate Stop action. Also provide a visible in-app stop control.
4. Integrate the actual speech-recognition lifecycle with that service. A service that merely records audio is not a speech recognizer; do not add a second recorder that competes with the speech-recognition module for the microphone.
5. Keep wake-word detection local/on-device where possible. Do not stream or store ambient audio. Process only after the user opts in.
6. Handle service interruption, microphone denial, calls/audio focus, battery saver, reboot, and recognizer errors. Do not silently restart after the user stops it.
7. Add battery-use guidance and an optional session timer / auto-stop.
8. Keep platform-specific implementations separate. Android lock-screen behavior must not be advertised as available on iOS without a separate supported implementation.


## Implementation notes verified against current platform documentation
- The app currently depends on `expo-speech-recognition` `^3.1.0`. Its Android implementation uses the platform `SpeechRecognizer`; on Android 13+ its `continuous` option creates an audio source in the app process, while Android 12 and below use long silence thresholds. This package does not itself declare or manage a microphone foreground service.
- Do not add `expo-audio` background recording as a shortcut. Its microphone foreground service is for an audio recorder; running a second recorder alongside `expo-speech-recognition` risks competing for the same microphone and does not implement wake-word recognition.
- The native bridge must start the microphone service from the visible activity only after microphone permission is granted, then start the speech recognizer. It must stop recognition when the notification Stop action is pressed, and the service must emit a stop event to the JS layer so UI state cannot falsely remain active.
- Android 14+ requires the `microphone` foreground-service type and `FOREGROUND_SERVICE_MICROPHONE` manifest permission. The service also needs `FOREGROUND_SERVICE`; microphone permission is still subject to while-in-use restrictions. Android 12+ also restricts starting foreground services from the background.
- A foreground-service notification must clearly say that the microphone is active and provide a Stop action. Request notification permission where applicable; do not hide or suppress the system indicator.
- Keep the module Android-only and manufacturer-neutral. On iOS, do not expose a misleading background-listening switch.

## Source references
- Expo speech-recognition implementation: https://github.com/jamsch/expo-speech-recognition
- Expo local native modules: https://docs.expo.dev/modules/get-started/
- Android microphone foreground service requirements: https://developer.android.com/develop/background-work/services/fgs/service-types
- Android foreground-service background-start restrictions: https://developer.android.com/develop/background-work/services/fgs/restrictions-bg-start
- Expo audio background recording (not the speech-recognition solution): https://docs.expo.dev/versions/latest/sdk/audio/

## Cross-device compatibility
- Keep Android code independent of a specific phone manufacturer or model.
- Test on at least one Android 11/12 device and one Android 14+ device.
- Document OEM battery-management settings as device-specific troubleshooting only; never promise identical behavior on every phone.
- Rebuild and test the native app after changing native code or config plugins.

## Current implementation status (source only; not device-verified)
- Native module: `modules/jarvis-background/android/src/main/java/expo/modules/jarvisbackground/JarvisMicService.kt`.
- JS/native bridge: `modules/jarvis-background/android/src/main/java/expo/modules/jarvisbackground/JarvisBackgroundModule.kt` and `src/`.
- Manifest config plugin: `plugins/withJarvisMicService.js`, registered in `app.json`.
- The notification Stop action sends a native event to JS; JS stops the speech recognizer and clears the Hands-free UI state.
- No APK has been built from these latest native changes. No lock-screen test is claimed. OEM power management can still interrupt recognition.

## Device verification procedure

Run this only with the rebuilt native Android app installed (Expo Go cannot load this local native module):

1. Open JARVIS, grant microphone permission, and on Android 13+ grant notification permission.
2. Tap the microphone control while the app is visible. Confirm the ongoing “JARVIS microphone is active” notification appears with a Stop action.
3. Lock the screen and, without touching the phone, say “Hey Jarvis” followed by a harmless command such as “YouTube खोलो”. Confirm the recognizer responds and the requested app opens only after the wake phrase.
4. Repeat after leaving JARVIS in the background for several minutes. Record whether the OEM battery manager interrupts the session.
5. Tap Stop in the notification. Confirm the notification disappears, the in-app Hands-free state turns off, and further speech does not trigger commands.
6. Repeat using the in-app square Stop control. Confirm the same shutdown behavior.
7. While Hands-free is active, disable the speech-recognition service or revoke microphone permission in Android settings. Confirm the app reports the failure and removes the foreground-service notification.
8. Repeat on at least one Android 11/12 device and one Android 14+ device. Record model, Android version, recognition service, battery-optimization setting, and results; do not generalize one device's result to all Android phones.

Result record template:
- Device / Android version:
- Speech-recognition provider and downloaded language:
- Lock-screen recognition:
- Notification Stop:
- In-app Stop:
- Error cleanup:
- Battery optimization setting:
- Notes:

## Completion checklist
- [ ] Native foreground service implementation and generated manifest verified by a successful Android prebuild/build.
- [ ] Runtime permissions and visible notification verified on device.
- [ ] Speech recognizer demonstrably continues with screen locked.
- [ ] Notification Stop and in-app Stop both stop microphone use.
- [ ] No restart after explicit Stop.
- [ ] Battery use and failure cases checked.
- [ ] Release APK/AAB built and installed.
- [ ] Real-device tests recorded for supported Android versions.

## Safety and privacy requirements
Microphone use must be explicit, visible, and stoppable. No covert listening, no hidden background capture, and no silent calls/messages. Do not store ambient recordings.
