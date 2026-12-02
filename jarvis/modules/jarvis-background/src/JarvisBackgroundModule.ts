import { NativeModule, requireNativeModule } from "expo";

declare class JarvisBackgroundModule extends NativeModule<{
  onStopped: () => void;
}> {
  start(): boolean;
  stop(): void;
  getLaunchableApps(): { name: string; packageName: string }[];
  openApp(packageName: string): boolean;
}

export default requireNativeModule<JarvisBackgroundModule>("JarvisBackground");
