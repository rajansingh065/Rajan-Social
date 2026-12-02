# JARVIS — Android Voice Assistant

A separate Hindi-first Android assistant prototype with a blue futuristic interface.

## Included in this first build
- Hindi text chat interface.
- Hindi speech recognition entry point (microphone permission required).
- Both wake names are accepted at the start of a spoken phrase: “Jarvis/जार्विस” selects a lower-pitch voice style; “Simran/सिमरन” selects a higher-pitch voice style.
- Hindi text-to-speech replies with persona-specific pitch.
- Web search handoff.
- Shortcuts for YouTube and WhatsApp.
- Call and SMS handoff through Android's own dialer/messaging apps; the user confirms and sends manually.

## Not complete yet
- A real AI model/backend is not connected. The chat currently uses transparent local placeholder replies.
- General control of every Android setting or installed app is not supported.
- Device testing, Android build signing, and a production APK are still pending.
- Speech recognition availability depends on Android speech services and the device.
- Wake-name detection currently runs only after the user taps the microphone; it is not an always-listening background hotword service. The exact perceived male/female voice depends on the Hindi TTS voice installed on the phone; pitch is adjusted per persona.

## Privacy and safety
- No API keys are stored in the app.
- No call is placed and no SMS is sent silently.
- Android permissions and user confirmation are required for device actions.
- Add any future AI provider through a secure server, never by embedding a secret key in the mobile app.

## Run
Install dependencies, then run the Expo development server. A development build may be required for the native speech-recognition module; Expo Go alone may not support it.
