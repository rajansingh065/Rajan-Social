import { NativeModule, requireNativeModule } from "expo";

declare class JarvisBackgroundModule extends NativeModule<{
  onStopped: () => void;
}> {
  start(): boolean;
  stop(): void;
}

export default requireNativeModule<JarvisBackgroundModule>("JarvisBackground");
