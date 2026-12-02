import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const json = (file) => JSON.parse(read(file));

const app = json("app.json").expo;
assert.equal(app.android.package, "com.rajansingh.jarvis", "Android package ID is missing");
for (const permission of [
  "android.permission.RECORD_AUDIO",
  "android.permission.FOREGROUND_SERVICE",
  "android.permission.FOREGROUND_SERVICE_MICROPHONE",
  "android.permission.POST_NOTIFICATIONS"
]) {
  assert.ok(app.android.permissions.includes(permission), `Missing Android permission: ${permission}`);
}
assert.ok(app.plugins.includes("./app.plugin.js"), "Custom Android service config plugin is not registered");

const moduleConfig = json("modules/jarvis-background/expo-module.config.json");
assert.ok(moduleConfig.android.modules.includes("expo.modules.jarvisbackground.JarvisBackgroundModule"));

const appSource = read("App.tsx");
for (const marker of [
  "startRecognitionSession",
  "JarvisBackground.start()",
  "JarvisBackground.stop()",
  "Hey Jarvis",
  "Hey Simran",
  "startWebRecognitionSession"
]) {
  assert.ok(appSource.includes(marker), `App source is missing required integration: ${marker}`);
}

const nativeModule = read("modules/jarvis-background/android/src/main/java/expo/modules/jarvisbackground/JarvisBackgroundModule.kt");
for (const marker of ["Function(\"start\")", "Function(\"stop\")", "Function(\"getLaunchableApps\")", "Function(\"openApp\")"]) {
  assert.ok(nativeModule.includes(marker), `Native module is missing: ${marker}`);
}

const plugin = read("plugins/withJarvisMicService.js");
assert.ok(plugin.includes("android:foregroundServiceType"), "Microphone foreground service type is not configured");
assert.ok(plugin.includes("android.intent.category.LAUNCHER"), "Launcher app visibility query is missing");

console.log("JARVIS source/config validation passed.");
