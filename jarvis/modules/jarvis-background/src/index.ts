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
