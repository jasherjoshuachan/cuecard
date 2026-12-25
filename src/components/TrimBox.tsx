import type { VideoPlayer } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, type GestureResponderEvent, Image, PixelRatio, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ClipJoiner from '../../modules/clip-joiner';
import { colors, radius, space, touch, type } from '../theme';
import { frameTimes, moveEnd, moveStart, tenths, type Trim } from '../trim';

export type TrimEnd = 'start' | 'end';

type Props = {
  player: VideoPlayer;
  uri: string;
  /** The take's full length in seconds, or 0 until the player knows it. */
  length: number;
  range: Trim;
  /** The end under the finger, if any. */
  held: TrimEnd | null;
  landscape: boolean;
  /** Space beside and under the box. */
  edge: number;
  bottom: number;
  /** The box sits under the video, not over it: the kept length moves up into the picture. */
  under: boolean;
  onHold: (end: TrimEnd) => void;
  onMove: (end: TrimEnd, range: Trim) => void;
  /** Let go, with the trim as it now is. */
  onRelease: (end: TrimEnd, range: Trim) => void;
  onCancel: () => void;
  onSave: () => void;
};

const HANDLE = 16;
/** Room beside the pictures for a handle, and for the finger that takes hold of it. */
const PAD = HANDLE * 2;

/** The filmstrip with its two yellow ends, over the lower part of a take that is playing. */
export function TrimBox({ player, uri, length, range, held, landscape, edge, bottom, under, onHold, onMove, onRelease, onCancel, onSave }: Props) {
  const safe = useSafeAreaInsets();
  const height = landscape ? 48 : 56;
  const [width, setWidth] = useState(0);
  const film = Math.max(0, width - 2 * PAD);
  const count = Math.round(film / (height * (9 / 16)));

  const [frames, setFrames] = useState<string[]>([]);
  useEffect(() => {
    if (!length || !count) return;
    let gone = false;
    ClipJoiner.frames(uri, frameTimes(length, count), Math.round(height * PixelRatio.get()))
      .then((f) => !gone && setFrames(f))
      // The ends still work on an empty strip: the take itself shows the exact picture.
      .catch((e) => console.warn('Cuecard: no filmstrip', e));
    return () => {
      gone = true;
    };
  }, [uri, length, count, height]);

  const [now, setNow] = useState(range.start);
  useEffect(() => {
    const sub = player.addListener('timeUpdate', (e) => setNow(e.currentTime));
    return () => sub.remove();
  }, [player]);

  // Android: Back leaves the trim instead of closing the app.
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const x = (seconds: number) => PAD + (length ? seconds / length : 0) * film;
  const from = x(range.start);
  const to = length ? x(range.end) : PAD + film;

  // `range` is the newest trim: a quick release can come before the last move is drawn.
  const grabbed = useRef({ pageX: 0, value: 0, range });
  const move = (end: TrimEnd, value: number) => {
    const next = end === 'start' ? moveStart(range, value) : moveEnd(range, value, length);
    grabbed.current.range = next;
    onMove(end, next);
  };
  const handle = (end: TrimEnd) => (
    <View
      style={[styles.touch, { left: end === 'start' ? from - PAD : to - 12 }]}
      onStartShouldSetResponder={() => length > 0 && held === null}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e: GestureResponderEvent) => {
        grabbed.current = { pageX: e.nativeEvent.pageX, value: range[end], range };
        onHold(end);
      }}
      onResponderMove={(e: GestureResponderEvent) => {
        const seconds = ((e.nativeEvent.pageX - grabbed.current.pageX) / film) * length;
        move(end, grabbed.current.value + seconds);
      }}
      onResponderRelease={() => onRelease(end, grabbed.current.range)}
      onResponderTerminate={() => onRelease(end, grabbed.current.range)}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={end === 'start' ? 'Start of the take' : 'End of the take'}
      accessibilityValue={{ text: `${range[end].toFixed(1)} seconds` }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => {
        onHold(end);
        move(end, range[end] + (e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1));
        onRelease(end, grabbed.current.range);
      }}
    />
  );

  const cancelButton = (
    <Pressable style={styles.action} onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel trimming">
      <Text style={styles.cancel} maxFontSizeMultiplier={1.4}>Cancel</Text>
    </Pressable>
  );
  const saveButton = (
    <Pressable
      style={[styles.action, !length && { opacity: 0.3 }]}
      onPress={onSave}
      disabled={!length}
      accessibilityRole="button"
      accessibilityLabel="Save trim"
    >
      <Text style={styles.save} maxFontSizeMultiplier={1.4}>Save</Text>
    </Pressable>
  );

  return (
    <View
      pointerEvents="box-none"
      style={[styles.bottom, { paddingBottom: bottom, paddingLeft: safe.left + edge, paddingRight: safe.right + edge }]}
    >
      <View style={[styles.chip, under && { marginBottom: space(1.5) }, !length && { opacity: 0 }]}>
        <Text style={styles.kept} maxFontSizeMultiplier={1.2}>
          {tenths(range.end - range.start)}
          <Text style={styles.whole}> of {tenths(length)}</Text>
        </Text>
      </View>
      <View style={[styles.panel, landscape && styles.panelWide]}>
        {landscape && cancelButton}
        <View style={[{ height }, landscape && styles.fill]} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          <View style={[styles.film, { left: PAD, width: film }]}>
            {Array.from({ length: count }, (_, i) =>
              frames[i] ? (
                <Image key={i} source={{ uri: frames[i] }} style={styles.picture} resizeMode="cover" fadeDuration={0} />
              ) : (
                <View key={i} style={styles.picture} />
              ),
            )}
          </View>
          <View pointerEvents="none" style={[styles.cut, { left: PAD, width: from - PAD }]} />
          <View pointerEvents="none" style={[styles.cut, { left: to, width: PAD + film - to }]} />
          <View pointerEvents="none" style={[styles.window, { left: from - HANDLE, width: to - from + 2 * HANDLE }]}>
            <View style={styles.grip} />
            <View style={styles.grip} />
          </View>
          {length > 0 && held === null && (
            <View pointerEvents="none" style={[styles.playhead, { left: x(Math.min(Math.max(now, range.start), range.end)) - 1.5 }]} />
          )}
          {handle('start')}
          {handle('end')}
        </View>
        {landscape ? (
          saveButton
        ) : (
          <View style={styles.actions}>
            {cancelButton}
            {saveButton}
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center', gap: space(1.5) },
  chip: { backgroundColor: colors.surface, borderRadius: radius.pill, paddingHorizontal: space(1.5), paddingVertical: 4 },
  kept: { ...type.label, color: colors.text, fontVariant: ['tabular-nums'] },
  whole: { color: colors.textSecondary },
  panel: {
    width: '100%',
    maxWidth: 800,
    backgroundColor: '#141414',
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingTop: space(2),
  },
  panelWide: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space(2), paddingVertical: space(1) },
  film: { position: 'absolute', top: 0, bottom: 0, flexDirection: 'row', borderRadius: 4, overflow: 'hidden' },
  picture: { flex: 1, height: '100%', backgroundColor: 'rgba(255,255,255,0.12)' },
  cut: { position: 'absolute', top: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.62)' },
  window: {
    position: 'absolute',
    top: -3,
    bottom: -3,
    borderColor: colors.warning,
    borderWidth: 3,
    borderLeftWidth: HANDLE,
    borderRightWidth: HANDLE,
    borderRadius: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  // Drawn on the handles: outside the window's own content.
  grip: { width: 3, height: 20, borderRadius: 2, backgroundColor: colors.background, marginHorizontal: -(HANDLE + 3) / 2 },
  playhead: { position: 'absolute', top: -6, bottom: -6, width: 3, borderRadius: 2, backgroundColor: colors.text },
  touch: { position: 'absolute', top: 0, bottom: 0, width: touch },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space(2), marginTop: space(1) },
  action: { minHeight: touch, minWidth: touch, justifyContent: 'center' },
  cancel: { color: colors.textSecondary, fontSize: 17 },
  save: { color: colors.warning, fontSize: 17, fontWeight: '600', textAlign: 'right' },
});
