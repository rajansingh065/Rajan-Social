# JARVIS Apps & Websites

The reusable `AppWebsiteManager` screen lets a user save website URLs and Android app package IDs, reopen them, and remove shortcuts. Shortcuts are persisted locally with AsyncStorage.

## Websites
- Accepts HTTP/HTTPS only; a missing scheme defaults to HTTPS.
- Opens through React Native Linking in the system browser or registered handler.

## Android apps
- User adds the app's display name and Android package ID.
- The Android adapter starts the app's launcher activity with Expo Intent Launcher.
- It does not silently enumerate every installed app. Broad package visibility is restricted by Android/Google Play policy; users may need to provide the package ID.
- Launching an app does not grant access to its internal data or controls.

## Integration
Import `AppWebsiteManager` into a JARVIS navigation/settings route to display it. It is a standalone screen component and must be wired into the main app navigation before it appears in the app.

## Safety
- No background scraping, hidden control, credential capture, or bypassing app permissions.
- Websites are opened externally; JARVIS does not log in or automate actions on them.
- App launching is initiated only after the user taps Open.
