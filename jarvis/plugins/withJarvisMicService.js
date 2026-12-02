const { withAndroidManifest } = require("expo/config-plugins");

const SERVICE_NAME = "expo.modules.jarvisbackground.JarvisMicService";

const withJarvisMicService = (config) => withAndroidManifest(config, (mod) => {
  const manifest = mod.modResults.manifest;
  const app = manifest.application && manifest.application[0];
  if (!app) throw new Error("JARVIS Android manifest has no application element.");

  app.service = app.service || [];
  const exists = app.service.some((item) => item.$ && item.$["android:name"] === SERVICE_NAME);
  if (!exists) {
    app.service.push({
      $: {
        "android:name": SERVICE_NAME,
        "android:enabled": "true",
        "android:exported": "false",
        "android:foregroundServiceType": "microphone"
      }
    });
  }
  return mod;
});

module.exports = withJarvisMicService;
