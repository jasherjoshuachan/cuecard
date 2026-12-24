import { Linking, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../theme';
import { Pill } from './Controls';

/** Under the cue card while the microphone is not allowed, so nobody records a silent take by surprise. */
export function MicNotice({ width }: { width: number }) {
  return (
    <View style={[styles.card, { width }]}>
      <View style={styles.words}>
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
  words: { flex: 1, gap: 2 },
  title: { ...type.header, color: colors.warning },
  text: { ...type.label, color: colors.text },
});
