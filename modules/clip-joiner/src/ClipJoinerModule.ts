import { NativeModule, requireNativeModule } from 'expo';

/** One video file and the part of it to use, in seconds. Without `start` and `end`, all of it. */
export type ClipInput = { uri: string; start?: number; end?: number };

declare class ClipJoinerModule extends NativeModule<{}> {
  /** Joins videos end to end, each cut to its part. Resolves with the output file URI. */
  join(inputs: ClipInput[], output: string): Promise<string>;
  /** Small pictures of a video at these seconds, `height` pixels tall, as data URIs; '' where one fails. */
  frames(uri: string, times: number[], height: number): Promise<string[]>;
}

export default requireNativeModule<ClipJoinerModule>('ClipJoiner');
