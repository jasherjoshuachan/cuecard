import { NativeModule, requireNativeModule } from 'expo';

declare class ShareMenuModule extends NativeModule<{}> {
  /**
   * Opens the phone's own share menu with these videos. Resolves once it is open, not once a video is sent:
   * neither phone says for certain when the other app has finished reading.
   * iPhone: file URIs. Android: content URIs, such as an `Asset.id`.
   */
  open(uris: string[]): Promise<void>;
  /** iPhone only: a tap outside its menu also reaches the screen below. Android's menu is a screen of its own. */
  isOpen(): Promise<boolean>;
}

export default requireNativeModule<ShareMenuModule>('ShareMenu');
