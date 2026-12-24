import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../theme';

type Props = {
  index: number;
  total: number;
  text: string;
  size: number;
  mirror: boolean;
  width: number;
  /** Lines shown before the card scrolls. */
  lines?: number;
};

/** The cue card: one scene's words, static, under the lens. Scrolls by finger past `lines`. */
export function ScriptCard({ index, total, text, size, mirror, width, lines = 4 }: Props) {
  const lineHeight = Math.round(size * 1.3);
  return (
    <View style={[styles.card, { width }]} accessibilityRole="text" accessibilityLabel={`Scene ${index + 1} of ${total}. ${text}`}>
      <ScrollView style={{ maxHeight: lineHeight * lines }} showsVerticalScrollIndicator>
        <Text style={[styles.script, { fontSize: size, lineHeight }, mirror && styles.mirror]}>{text}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingHorizontal: space(2),
    paddingVertical: space(1.5),
  },
  script: { ...type.script, color: colors.text },
  mirror: { transform: [{ scaleX: -1 }] },
});
