import * as IntentLauncher from "expo-intent-launcher";

export async function launchInstalledApp(packageName: string): Promise<void> {
  await IntentLauncher.startActivityAsync("android.intent.action.MAIN", {
    category: "android.intent.category.LAUNCHER",
    packageName,
  });
}
