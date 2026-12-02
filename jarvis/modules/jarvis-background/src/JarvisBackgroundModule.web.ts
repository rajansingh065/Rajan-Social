type StoppedListener = { remove: () => void };

const JarvisBackgroundWeb = {
  start(): boolean {
    return false;
  },
  stop(): void {
    // Background microphone service is Android-only.
  },
  addListener(_eventName: "onStopped", _listener: () => void): StoppedListener {
    return { remove: () => undefined };
  },
  getLaunchableApps(): { name: string; packageName: string }[] {
    return [];
  },
  openApp(_packageName: string): boolean {
    return false;
  },
};

export default JarvisBackgroundWeb;
