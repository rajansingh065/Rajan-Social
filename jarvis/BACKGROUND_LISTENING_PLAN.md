# Background Listening — Native Android Implementation Plan

## Goal
Make JARVIS/SIMRAN capable of optional, transparent wake-word listening while the screen is locked, on supported Android devices. Keep the app portable across Android phone brands; do not hard-code Oppo-specific behavior.

## Current verified state
- The React Native app has a user-enabled foreground speech-recognition loop.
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

## Cross-device compatibility
- Keep Android code independent of a specific phone manufacturer or model.
- Test on at least one Android 11/12 device and one Android 14+ device.
- Document OEM battery-management settings as device-specific troubleshooting only; never promise identical behavior on every phone.
- Rebuild and test the native app after changing native code or config plugins.

## Completion checklist
- [ ] Native foreground service implemented and declared correctly.
- [ ] Runtime permissions and visible notification verified.
- [ ] Speech recognizer demonstrably continues with screen locked.
- [ ] Notification Stop and in-app Stop both stop microphone use.
- [ ] No restart after explicit Stop.
- [ ] Battery use and failure cases checked.
- [ ] Release APK/AAB built and installed.
- [ ] Real-device tests recorded for supported Android versions.

## Safety and privacy requirements
Microphone use must be explicit, visible, and stoppable. No covert listening, no hidden background capture, and no silent calls/messages. Do not store ambient recordings.
