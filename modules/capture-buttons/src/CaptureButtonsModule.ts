import { NativeModule, requireNativeModule } from 'expo';

type Events = { onPress: () => void };

declare class CaptureButtonsModule extends NativeModule<Events> {
  /** iPhone: iOS 17.2 or later. Android: always. */
  isSupported(): boolean;
  /** Volume buttons and Bluetooth remotes send onPress instead of changing the volume. */
  enable(): Promise<void>;
  disable(): Promise<void>;
}

export default requireNativeModule<CaptureButtonsModule>('CaptureButtons');
