# JARVIS — Android Voice Assistant

A separate Hindi-first Android assistant prototype with a blue futuristic interface.

## Included in this first build
- Text chat with language-aware built-in status replies for the currently listed languages.
- A manual language selector for Hindi, English, Bhojpuri, Maithili, Magahi, Angika, Bajjika (Hindi speech-recognition fallback), Surjapuri, Urdu, Nepali, Marathi, Bengali, Tamil, Telugu, Gujarati, and Punjabi. On Android 13 and below, the selected language is sent to the installed speech-recognition service, but recognition and speech output depend on that device's installed language packs. Bajjika currently uses Hindi as a fallback because a stable speech locale is not available in this prototype. Android 14+ can optionally detect and switch spoken languages when Google on-device speech service and the relevant downloaded language models are available.
- Both wake names are accepted at the start of a spoken phrase: “Jarvis/जार्विस” selects a lower-pitch voice style; “Simran/सिमरन” selects a higher-pitch voice style.
- Text-to-speech uses a matching installed voice for the detected language where available, while retaining separate Jarvis/Simran pitch styles.
- Web search handoff.
- Shortcuts for YouTube and WhatsApp.
- Call and SMS handoff through Android's own dialer/messaging apps; the user confirms and sends manually.

## Not complete yet
- General control of every Android setting or installed app is not supported.
- Device testing, Android build signing, and a production APK are still pending.
- Automatic speech-language detection requires Android 14+, the `com.google.android.as` service, and downloaded language models. Android 11–13 use the manual language selector instead of automatic detection. TTS requires a matching voice installed on the phone; if none is installed, Android may use its default voice.
- A real AI model/backend is still not connected. The selector, speech/TTS locale routing, and a few built-in localized status replies are in place; full free-form conversation in every language still requires a multilingual AI backend.
- Wake-name detection currently runs only after the user taps the microphone; it is not an always-listening background hotword service. The exact perceived male/female voice depends on the language-specific TTS voice installed on the phone; pitch is adjusted per persona.

## Privacy and safety
- No API keys are stored in the app.
- No call is placed and no SMS is sent silently.
- Android permissions and user confirmation are required for device actions.
- Add any future AI provider through a secure server, never by embedding a secret key in the mobile app.

## Run
Install dependencies, then run the Expo development server. A development build may be required for the native speech-recognition module; Expo Go alone may not support it.
