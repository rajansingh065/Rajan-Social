const { withAndroidManifest } = require("expo/config-plugins");

const SERVICE_NAME = "expo.modules.jarvisbackground.JarvisMicService";

const withJarvisMicService = (config) => withAndroidManifest(config, (mod) => {
  const manifest = mod.modResults.manifest;
  const app = manifest.application && manifest.application[0];
  if (!app) throw new Error("JARVIS Android manifest has no application element.");

  manifest.queries = manifest.queries || [];
  const hasLauncherQuery = manifest.queries.some((query) =>
    query.intent && query.intent.some((intent) =>
      intent.action && intent.action.some((action) => action.$["android:name"] === "android.intent.action.MAIN") &&
      intent.category && intent.category.some((category) => category.$["android:name"] === "android.intent.category.LAUNCHER")
    )
  );
  if (!hasLauncherQuery) {
    manifest.queries.push({
      intent: [{
        action: [{ $: { "android:name": "android.intent.action.MAIN" } }],
        category: [{ $: { "android:name": "android.intent.category.LAUNCHER" } }]
      }]
    });
  }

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
