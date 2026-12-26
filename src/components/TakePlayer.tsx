import { useVideoPlayer, type VideoPlayer, VideoView } from 'expo-video';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text } from 'react-native';
import type { Rect } from '../frame';
import { colors, type } from '../theme';
import { openTrim, storedTrim, type Trim } from '../trim';
import { TrimBox, type TrimEnd } from './TrimBox';

/** Repeats one part of the video, or all of it without a range. */
function useRepeat(player: VideoPlayer, range: Trim | undefined) {
  const live = useRef(range);
  live.current = range;
  const part = range !== undefined;
  useEffect(() => {
    player.loop = !part;
    player.timeUpdateEventInterval = part ? 0.05 : 0;
    if (!part) return;
    const restart = () => {
      if (!live.current) return;
      player.currentTime = live.current.start;
      player.play();
    };
    const check = (at: number) => {
      const r = live.current;
      // A seek can land a frame early, so only well before the start counts.
      if (r && (at >= r.end || at < r.start - 0.2)) restart();
    };
    check(player.currentTime);
    const subs = [
      player.addListener('timeUpdate', (e) => check(e.currentTime)),
      player.addListener('playToEnd', restart),
    ];
    return () => subs.forEach((s) => s.remove());
  }, [player, part]);
}

/**
 * Plays the kept part of one take on a loop, inside the same frame the camera preview uses.
 * Starts muted; tapping the video toggles sound. Remount (key) to play another take.
 */
export function TakePlayer({
  uri,
  frame,
  corner,
  muted,
  onToggleSound,
  trim,
  trimming,
  landscape,
  trimEdge,
  trimBottom,
  onTrimCancel,
  onTrimSave,
  over,
}: {
  uri: string;
  frame: Rect;
  /** Corner radius of the video. */
  corner: number;
  muted: boolean;
  onToggleSound: () => void;
  /** The part to play; the whole take without it. */
  trim: Trim | undefined;
  /** The trim is being changed. */
  trimming: boolean;
  landscape: boolean;
  /** Space beside and under the trim box. */
  trimEdge: number;
  trimBottom: number;
  onTrimCancel: () => void;
  /** Undefined when the whole take is kept. */
  onTrimSave: (trim: Trim | undefined) => void;
  /** Drawn over the video. */
  over?: (player: VideoPlayer) => ReactNode;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    if (trim) p.currentTime = trim.start;
    p.play();
  });
  const [failed, setFailed] = useState(false);
  const [length, setLength] = useState(0);

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    const look = () => player.duration > 0 && setLength(player.duration);
    look();
    const sub = player.addListener('statusChange', ({ status }) => {
      setFailed(status === 'error');
      look();
    });
    return () => sub.remove();
  }, [player]);

  // iOS pauses playback when the app goes to the background; pick it up again on return.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && player.play());
    return () => sub.remove();
  }, [player]);

  // The trim being changed, until Save or Cancel.
  const [draft, setDraft] = useState<Trim | null>(null);
  const range = (trimming && draft) || openTrim(trim, length);
  const [held, setHeld] = useState<TrimEnd | null>(null);
  useRepeat(player, held || !length || (!trimming && !trim) ? undefined : range);

  // Shows the picture under the finger. A new seek waits a moment for the one before it, or none would finish.
  const wanted = useRef(0);
  const seeking = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = (at: number) => {
    wanted.current = at;
    if (seeking.current) return;
    player.currentTime = at;
    seeking.current = setTimeout(() => {
      seeking.current = null;
      if (wanted.current !== at) show(wanted.current);
    }, 60);
  };
  const stopSeeking = () => {
    if (seeking.current) clearTimeout(seeking.current);
    seeking.current = null;
  };
  useEffect(() => stopSeeking, []);

  // Android's Back can leave the trim with a finger still on an end, which then never lets go.
  useEffect(() => {
    if (trimming) return;
    stopSeeking();
    setDraft(null);
    setHeld(null);
    player.play();
  }, [player, trimming]);

  return (
    <>
      <Pressable
        style={[styles.box, { left: frame.x, top: frame.y, width: frame.width, height: frame.height, borderRadius: corner }]}
        onPress={onToggleSound}
        accessibilityRole="button"
        accessibilityLabel={
          failed ? 'This take can’t be played' : muted ? 'Play this take with sound' : 'Mute this take'
        }
      >
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          nativeControls={false}
          surfaceType="textureView" // Android: draws above the camera view reliably
          pointerEvents="none"
        />
        {!failed && over?.(player)}
        {failed && <Text style={styles.error}>This take can’t be played.</Text>}
      </Pressable>
      {trimming && (
        <TrimBox
          player={player}
          uri={uri}
          length={length}
          range={range}
          held={held}
          landscape={landscape}
          edge={trimEdge}
          bottom={trimBottom}
          under={corner > 0}
          onHold={(end) => {
            player.pause();
            setHeld(end);
          }}
          onMove={(end, next) => {
            setDraft(next);
            show(end === 'start' ? next.start : Math.max(next.start, next.end - 0.03));
          }}
          onRelease={(end, { start, end: stop }) => {
            stopSeeking();
            // After moving the end, play its last second: that is the part to check.
            player.currentTime = end === 'end' ? Math.max(start, stop - 1) : start;
            player.play();
            setHeld(null);
          }}
          onCancel={onTrimCancel}
          onSave={() => onTrimSave(storedTrim(range, length))}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', overflow: 'hidden', backgroundColor: colors.background, justifyContent: 'center' },
  error: { ...type.label, color: colors.textSecondary, textAlign: 'center' },
});
