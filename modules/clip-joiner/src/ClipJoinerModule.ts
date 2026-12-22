import { NativeModule, requireNativeModule } from 'expo';

declare class ClipJoinerModule extends NativeModule<{}> {
  /** Joins video files end to end. Resolves with the output file URI. */
  join(inputs: string[], output: string): Promise<string>;
}

export default requireNativeModule<ClipJoinerModule>('ClipJoiner');
