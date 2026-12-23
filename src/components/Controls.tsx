import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { dotLabel } from '../a11y';
import { dotRows } from '../dotRows';
import { colors, radius, space, touch, type } from '../theme';

export function IconButton({ label, glyph, onPress, disabled }: { label: string; glyph: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.icon, (pressed || disabled) && { opacity: disabled ? 0.3 : 0.6 }]}
    >
      <Text style={styles.iconGlyph}>{glyph}</Text>
    </Pressable>
  );
}

export function Pill({ label, active, onPress, a11y }: { label: string; active?: boolean; onPress: () => void; a11y?: string }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      style={[styles.pill, active && styles.pillActive]}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]}>{label}</Text>
    </Pressable>
  );
}

export function RecordButton({
  recording,
  counting,
  onPress,
  disabled,
}: {
  recording: boolean;
  /** A countdown is running: a press cancels it. */
  counting?: boolean;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={recording ? 'Stop recording' : counting ? 'Cancel countdown' : 'Start recording'}
      disabled={disabled}
      onPress={onPress}
      style={[styles.ring, disabled && { opacity: 0.4 }]}
    >
      <View style={recording ? styles.stop : styles.dot} />
    </Pressable>
  );
}

/** One dot per scene; tap a dot to jump to that scene. */
export function SceneDots({
  states,
  kept,
  current,
  onPick,
  disabled,
}: {
  states: ('empty' | 'recorded' | 'pending')[];
  /** Which scenes have a kept clip, for the labels. */
  kept: boolean[];
  current: number;
  onPick: (i: number) => void;
  disabled?: boolean;
}) {
  // 16 px clear of each edge. When the dots need more than one row, the rows differ by at most one dot
  // (13 is 7 + 6, not 12 + 1).
  const { width } = useWindowDimensions();
  const safe = useSafeAreaInsets();
  const room = width - safe.left - safe.right - 2 * DOTS_MARGIN - 2 * DOTS_PAD;
  const rows = dotRows(states.length, room, DOT_SIZE, DOT_GAP);
  let first = 0;
  return (
    // No label here: screen readers skip it, and the scene header says how many are recorded (src/a11y.ts).
    <View style={styles.dots}>
      {rows.map((size) => {
        const start = first;
        first += size;
        return (
          <View key={start} style={styles.dotRow}>
            {states.slice(start, start + size).map((s, j) => {
              const i = start + j;
              return (
                <Pressable
                  key={i}
                  onPress={() => onPick(i)}
                  disabled={disabled}
                  hitSlop={6}
                  style={styles.dotHit}
                  accessibilityRole="button"
                  accessibilityLabel={dotLabel(i, kept[i])}
                >
                  <View
                    style={[
                      styles.dotSmall,
                      s === 'recorded' && { backgroundColor: colors.success, borderColor: colors.success },
                      s === 'pending' && { backgroundColor: colors.warning, borderColor: colors.warning },
                      i === current && styles.dotCurrent,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>
        );
      })}
    </View>
  );
}

const DOT_SIZE = 28; // tap target for one dot
const DOT_GAP = 2;
const DOTS_PAD = space(1);
const DOTS_MARGIN = space(2);

const styles = StyleSheet.create({
  icon: { minWidth: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  iconGlyph: { color: colors.text, fontSize: 24, fontWeight: '500' },
  pill: {
    minHeight: 32,
    minWidth: 44,
    paddingHorizontal: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActive: { backgroundColor: 'rgba(255,255,255,0.9)' },
  pillText: { ...type.label, color: colors.text },
  pillTextActive: { color: '#000' },
  ring: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 4,
    borderColor: colors.text,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dot: { width: 60, height: 60, borderRadius: 30, backgroundColor: colors.record },
  stop: { width: 28, height: 28, borderRadius: 6, backgroundColor: colors.record },
  // On a translucent pill so the dots read over a bright picture (landscape puts them over the frame).
  dots: {
    gap: DOT_GAP,
    alignItems: 'center',
    backgroundColor: colors.surface,
    // One row is 28 tall, so this is still a full pill; two rows get rounded corners instead of a blob.
    borderRadius: radius.card,
    paddingHorizontal: DOTS_PAD,
    marginHorizontal: DOTS_MARGIN,
  },
  dotRow: { flexDirection: 'row', gap: DOT_GAP },
  dotHit: { width: DOT_SIZE, height: DOT_SIZE, alignItems: 'center', justifyContent: 'center' },
  dotSmall: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.textMuted },
  dotCurrent: { transform: [{ scale: 1.5 }], borderColor: colors.text },
});
