import { useEffect, useRef, useState } from 'react';
import { BackHandler, Keyboard, Platform, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View } from 'react-native';
import { SCRIPT_GROWTH, typingLayout } from '../cardLines';
import { cleanScene } from '../script';
import { colors, radius, space, touch, type } from '../theme';

type Props = {
  scene: number;
  initial: string;
  size: number;
  width: number;
  /** Where the record controls start: the card stays above them when no keyboard shows. */
  floor: number;
  onCancel: () => void;
  onSave: (text: string) => void;
  /** Offers Delete between Cancel and Save. */
  onDelete?: () => void;
};

/** The cue card while its words are being changed. */
export function SceneEditor({ scene, initial, size, width, floor, onCancel, onSave, onDelete }: Props) {
  const [text, setText] = useState(initial);
  const [top, setTop] = useState(0);
  const [keyboardTop, setKeyboardTop] = useState(() => Keyboard.metrics()?.screenY ?? Infinity);
  useEffect(() => {
    const ios = Platform.OS === 'ios';
    const subs = [
      Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setKeyboardTop(e.endCoordinates.screenY)),
      Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setKeyboardTop(Infinity)),
    ];
    return () => subs.forEach((s) => s.remove());
  }, []);

  // Android: Back leaves the card instead of closing the app.
  const cancel = useRef(onCancel);
  cancel.current = onCancel;
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancel.current();
      return true;
    });
    return () => sub.remove();
  }, []);

  const lineHeight = Math.round(size * 1.3);
  const drawn = lineHeight * Math.min(SCRIPT_GROWTH, Math.max(1, useWindowDimensions().fontScale));
  const { beside, lines } = typingLayout(Math.min(keyboardTop, floor) - top, drawn);
  const words = cleanScene(text);
  return (
    <View style={[styles.card, beside && styles.cardBeside, { width }]} onLayout={(e) => setTop(e.nativeEvent.layout.y)}>
      <TextInput
        style={[styles.input, { fontSize: size, lineHeight, maxHeight: drawn * lines }, beside && styles.inputBeside]}
        maxFontSizeMultiplier={SCRIPT_GROWTH}
        value={text}
        onChangeText={setText}
        multiline
        autoFocus
        // Android would cover the camera with its own full-screen editor when the phone is on its side.
        disableFullscreenUI
        keyboardAppearance="dark"
        selectionColor={colors.warning}
        textAlignVertical="top"
        accessibilityLabel={`Words of scene ${scene + 1}`}
      />
      <View style={[styles.actions, beside && styles.actionsBeside]}>
        <Pressable style={styles.action} onPress={onCancel} accessibilityRole="button" accessibilityLabel="Cancel editing">
          <Text style={styles.cancel} maxFontSizeMultiplier={1.4}>Cancel</Text>
        </Pressable>
        {onDelete && (
          <Pressable style={styles.action} onPress={onDelete} accessibilityRole="button" accessibilityLabel="Delete these words">
            <Text style={styles.delete} maxFontSizeMultiplier={1.4}>Delete</Text>
          </Pressable>
        )}
        <Pressable
          style={[styles.action, !words && { opacity: 0.3 }]}
          onPress={() => onSave(words)}
          disabled={!words}
          accessibilityRole="button"
          accessibilityLabel="Save words"
        >
          <Text style={styles.save} maxFontSizeMultiplier={1.4}>Save</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    alignSelf: 'center',
    backgroundColor: '#141414',
    borderColor: colors.warning,
    borderWidth: 1,
    borderRadius: radius.card,
    paddingHorizontal: space(2),
    paddingTop: space(1.5),
  },
  input: { ...type.script, color: colors.text, padding: 0 },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: space(1),
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  cardBeside: { flexDirection: 'row', alignItems: 'center', gap: space(2), paddingTop: space(0.5), paddingBottom: space(0.5) },
  inputBeside: { flex: 1 },
  actionsBeside: { gap: space(2), marginTop: 0, borderTopWidth: 0 },
  action: { minHeight: touch, minWidth: touch, justifyContent: 'center' },
  cancel: { color: colors.textSecondary, fontSize: 17 },
  delete: { color: colors.record, fontSize: 17, textAlign: 'center' },
  save: { color: colors.warning, fontSize: 17, fontWeight: '600', textAlign: 'right' },
});
