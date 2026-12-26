import { Linking, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { colors, radius, space, type } from '../theme';
import { Pill } from './Controls';

/** Under the cue card while the microphone is not allowed, so nobody records a silent take by surprise. */
export function MicNotice({ width }: { width: number }) {
  // Large text needs the whole width: the button goes under the words. Not on a phone on its side, which is wide but
  // short. Android's 1.3 setting arrives as 1.2999999.
  const { width: W, height: H, fontScale } = useWindowDimensions();
  const stacked = fontScale >= 1.29 && W < H;
  return (
    <View style={[styles.card, { width }, stacked && styles.stacked]}>
      <View style={[styles.words, !stacked && styles.wordsBeside]}>
        <Text style={styles.title} maxFontSizeMultiplier={1.4}>Microphone is off</Text>
        <Text style={styles.text} maxFontSizeMultiplier={1.4}>Takes will have no sound.</Text>
      </View>
      <Pill label="Open Settings" active a11y="Open Settings to turn on the microphone" onPress={() => Linking.openSettings()} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(1.5),
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingVertical: space(1),
    paddingLeft: space(2),
    paddingRight: space(1.5),
  },
  stacked: { flexDirection: 'column', alignItems: 'flex-start', gap: space(1), paddingVertical: space(1.5) },
  words: { gap: 2 },
  wordsBeside: { flex: 1 },
  title: { ...type.header, color: colors.warning },
  text: { ...type.label, color: colors.text },
});
