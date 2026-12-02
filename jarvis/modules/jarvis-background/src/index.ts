import JarvisBackgroundModule from "./JarvisBackgroundModule";

export function start(): boolean {
  return JarvisBackgroundModule.start();
}

export function stop(): void {
  JarvisBackgroundModule.stop();
}

export function addStoppedListener(listener: () => void) {
  return JarvisBackgroundModule.addListener("onStopped", listener);
}

export function getLaunchableApps(): { name: string; packageName: string }[] {
  return JarvisBackgroundModule.getLaunchableApps();
}

export function openApp(packageName: string): boolean {
  return JarvisBackgroundModule.openApp(packageName);
}
