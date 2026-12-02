# JARVIS Update System — Implementation Plan

## Current verified state

- The Android app is an Expo / React Native prototype on branch `jarvis-android-start`.
- `jarvis/app.json` currently has no `extra.eas.projectId`, `updates.url`, or `runtimeVersion`.
- `jarvis/package.json` does not include `expo-updates`.
- No `jarvis/eas.json` is present on this branch.
- There is no configured update channel or known signed release build for this app.
- Therefore, self-update is **not active** and the app cannot currently check or install a real release.

## Intended safe design

1. **Check** — use Expo Updates to check only the configured update channel for a compatible update.
2. **Explain** — show the installed version, available update, release notes, and compatibility status.
3. **Validate** — rely on Expo's signed/compatible update delivery and runtime-version isolation; reject unknown or incompatible update sources.
4. **Ask** — show a clear confirmation before downloading/applying an update initiated by a voice command.
5. **Apply** — download the compatible OTA update and apply it on a controlled reload. Do not run downloaded scripts from arbitrary URLs.
6. **Report** — tell the user whether the update was found, downloaded, applied, or failed.
7. **Recover** — keep a known-good published update available for republishing/rollback.

## Important platform boundary

Expo Updates can update JavaScript, styling, and bundled assets when the installed native runtime is compatible. It cannot add native modules, change Android permissions, change the Expo SDK, or replace the installed native binary. Those changes require a newly built Android APK/AAB. Android requires the user to approve installation of a new APK through the system installer; JARVIS must not bypass that approval or claim it can silently install itself.

## Required setup before implementation can be completed

- Create/link a dedicated EAS project for the JARVIS app (do not reuse the Rajan Social app's EAS project).
- Install the Expo-SDK-compatible `expo-updates` package with `npx expo install expo-updates`.
- Run `eas update:configure` to generate the project URL, runtime version, and update configuration.
- Add development/preview/production build profiles and an update channel.
- Produce and test a new signed Android build that contains `expo-updates`.
- Then implement the in-app update screen, voice command, confirmation, download/apply flow, and failure reporting.

## Safety requirements

- Never install an update from a user-supplied or arbitrary URL.
- Never execute downloaded code outside Expo's update mechanism.
- Never bypass Android's package installer or user consent for APK installation.
- Never update native code through OTA.
- Keep Rajan Social's branch, EAS project, signing identity, and release channel separate from JARVIS.
