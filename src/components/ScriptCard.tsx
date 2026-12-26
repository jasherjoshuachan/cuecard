import { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SCRIPT_GROWTH, shownLines } from '../cardLines';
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
  /** Lines to show even when large text on the phone makes the card taller for it. */
  atLeast: number;
  /** Tapping the card opens its words for editing. */
  onEdit: () => void;
  disabled: boolean;
};

/** The cue card: one scene's words, static, under the lens. Scrolls by finger past `lines`. */
export function ScriptCard({ index, total, text, size, mirror, width, lines = 4, atLeast, onEdit, disabled }: Props) {
  const lineHeight = Math.round(size * 1.3);
  const [drawn, setDrawn] = useState(lineHeight);
  const shown = shownLines(lines, lineHeight, drawn, atLeast);
  // A swipe or pinch that starts here can end as a press: only a still finger opens the words.
  const pressedAt = useRef<{ x: number; y: number } | null>(null);
  return (
    <View style={[styles.card, { width }]}>
      <ScrollView style={{ maxHeight: Math.max(lineHeight, drawn) * shown }} showsVerticalScrollIndicator>
        {/* Inside the ScrollView: around it, Android would never scroll the words. */}
        <Pressable
          onPressIn={(e) => {
            pressedAt.current = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY };
          }}
          onPress={(e) => {
            const from = pressedAt.current;
            pressedAt.current = null;
            // No start when a screen reader pressed it.
            if (!from || Math.hypot(e.nativeEvent.pageX - from.x, e.nativeEvent.pageY - from.y) < 10) onEdit();
          }}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Scene ${index + 1} of ${total}. ${text}`}
          accessibilityHint="Edits these words"
        >
          <Text
            maxFontSizeMultiplier={SCRIPT_GROWTH}
            onTextLayout={(e) => e.nativeEvent.lines.length > 0 && setDrawn(e.nativeEvent.lines[0].height)}
            style={[styles.script, { fontSize: size, lineHeight }, mirror && styles.mirror]}
          >
            {text}
          </Text>
        </Pressable>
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
