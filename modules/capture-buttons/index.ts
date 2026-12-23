import { useEffect, useRef } from 'react';
import CaptureButtons from './src/CaptureButtonsModule';

/** While `enabled`, a volume button or Bluetooth remote press calls `onPress`. */
export function useCaptureButtons(enabled: boolean, onPress: () => void) {
  const handler = useRef(onPress);
  handler.current = onPress;
  useEffect(() => {
    if (!enabled || !CaptureButtons.isSupported()) return;
    const sub = CaptureButtons.addListener('onPress', () => handler.current());
    CaptureButtons.enable().catch(() => {});
    return () => {
      sub.remove();
      CaptureButtons.disable().catch(() => {});
    };
  }, [enabled]);
}
