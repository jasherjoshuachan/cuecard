import { Pressable, StyleSheet, Text, View } from 'react-native';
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
  current,
  onPick,
  disabled,
}: {
  states: ('empty' | 'recorded' | 'pending')[];
  current: number;
  onPick: (i: number) => void;
  disabled?: boolean;
}) {
  return (
    <View style={styles.dots} accessibilityLabel={`${states.filter((s) => s === 'recorded').length} of ${states.length} scenes recorded`}>
      {states.map((s, i) => (
        <Pressable
          key={i}
          onPress={() => onPick(i)}
          disabled={disabled}
          hitSlop={6}
          style={styles.dotHit}
          accessibilityRole="button"
          accessibilityLabel={`Go to scene ${i + 1}${s === 'recorded' ? ', recorded' : ''}`}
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
      ))}
    </View>
  );
}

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
    flexDirection: 'row',
    gap: 2,
    justifyContent: 'center',
    flexWrap: 'wrap',
    backgroundColor: colors.surface,
    borderRadius: radius.pill,
    paddingHorizontal: space(1),
  },
  dotHit: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  dotSmall: { width: 8, height: 8, borderRadius: 4, borderWidth: 1, borderColor: colors.textMuted },
  dotCurrent: { transform: [{ scale: 1.5 }], borderColor: colors.text },
});
