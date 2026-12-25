import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { dotLabel } from '../a11y';
import { dotRows } from '../dotRows';
import { RECORD } from '../frame';
import { colors, radius, space, touch, type } from '../theme';

export function IconButton({
  label,
  glyph,
  onPress,
  disabled,
  round,
}: {
  label: string;
  glyph: string;
  onPress: () => void;
  disabled?: boolean;
  /** On a filled circle, for the buttons beside the video. */
  round?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => [styles.icon, round && styles.round, (pressed || disabled) && { opacity: disabled ? 0.3 : 0.6 }]}
    >
      <Text style={[styles.iconGlyph, round && glyph === '⟲' && styles.flipGlyph]} maxFontSizeMultiplier={round ? 1 : 1.3}>
        {glyph}
      </Text>
    </Pressable>
  );
}

export function Pill({
  label,
  active,
  onPress,
  a11y,
  beside,
  width,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
  a11y?: string;
  /** On the black beside the video, not over a picture. */
  beside?: boolean;
  /** Drawn this wide with 4 more to touch, so three zoom chips fit next to the record button. */
  width?: number;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      accessibilityState={{ selected: !!active }}
      onPress={onPress}
      // Drawn 32 high, 44 to touch.
      hitSlop={{ top: 6, bottom: 6, left: width ? 2 : 0, right: width ? 2 : 0 }}
      style={[styles.pill, beside && styles.beside, width !== undefined && { width, minWidth: 0, paddingHorizontal: 0 }, active && styles.pillActive]}
    >
      <Text style={[styles.pillText, active && styles.pillTextActive]} maxFontSizeMultiplier={width ? 1.2 : undefined}>{label}</Text>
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
  width,
  onPick,
  disabled,
}: {
  states: ('empty' | 'recorded' | 'pending')[];
  /** Which scenes have a kept clip, for the labels. */
  kept: boolean[];
  current: number;
  /** The most room the pill may take. */
  width: number;
  onPick: (i: number) => void;
  disabled?: boolean;
}) {
  // When the dots need more than one row, the rows differ by at most one dot (13 is 7 + 6, not 12 + 1).
  const rows = dotRows(states.length, width - 2 * DOTS_PAD, DOT_SIZE, DOT_GAP);
  let first = 0;
  return (
    // No label here: screen readers skip it, and the scene header says how many are recorded (src/a11y.ts).
    <View style={styles.dots}>
      {rows.map((size, row) => {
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
                  // 44 tall to touch in one row. Never over a neighbour, or its edge would pick the wrong scene.
                  hitSlop={{ top: row === 0 ? 8 : 1, bottom: row === rows.length - 1 ? 8 : 1, left: 1, right: 1 }}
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

const styles = StyleSheet.create({
  icon: { minWidth: touch, height: touch, alignItems: 'center', justifyContent: 'center' },
  iconGlyph: { color: colors.text, fontSize: 24, fontWeight: '500' },
  round: { width: touch, borderRadius: touch / 2, backgroundColor: colors.control },
  // This symbol is drawn smaller than the others and off its line's middle, a little differently per system font.
  flipGlyph: { fontSize: 34, lineHeight: 44, transform: [{ translateY: Platform.OS === 'ios' ? 2 : -4 }] },
  pill: {
    minHeight: 32,
    minWidth: 44,
    paddingHorizontal: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  beside: { backgroundColor: colors.control },
  pillActive: { backgroundColor: 'rgba(255,255,255,0.9)' },
  pillText: { ...type.label, color: colors.text },
  pillTextActive: { color: '#000' },
  ring: {
    width: RECORD,
    height: RECORD,
    borderRadius: RECORD / 2,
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
  },
  dotRow: { flexDirection: 'row', gap: DOT_GAP },
  dotHit: { width: DOT_SIZE, height: DOT_SIZE, alignItems: 'center', justifyContent: 'center' },
  dotSmall: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.textMuted },
  dotCurrent: { transform: [{ scale: 1.5 }], borderColor: colors.text },
});
