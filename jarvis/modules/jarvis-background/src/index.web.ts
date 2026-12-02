type StoppedListener = { remove: () => void };

export function start(): boolean {
  return false;
}

export function stop(): void {
  // The persistent microphone service is available only on Android.
}

export function addStoppedListener(_listener: () => void): StoppedListener {
  return { remove: () => undefined };
}

export function getLaunchableApps(): { name: string; packageName: string }[] {
  return [];
}

export function openApp(_packageName: string): boolean {
  return false;
}
