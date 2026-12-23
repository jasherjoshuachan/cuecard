import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { splitScript } from '../script';
import { formatDuration, readingSeconds } from '../timing';
import { colors, radius, space, type } from '../theme';

type Props = {
  visible: boolean;
  initial: string;
  initialTitle: string;
  hasRecordings: boolean;
  onCancel: () => void;
  onSave: (title: string, scenes: string[]) => void;
};

/** Paste a whole script; it splits on "Scene N" lines, or on blank lines when there are none. */
export function ScriptEditor({ visible, initial, initialTitle, hasRecordings, onCancel, onSave }: Props) {
  const [text, setText] = useState(initial);
  const [title, setTitle] = useState(initialTitle);
  const insets = useSafeAreaInsets();
  useEffect(() => {
    if (visible) {
      setText(initial);
      setTitle(initialTitle);
    }
  }, [visible, initial, initialTitle]);
  const scenes = splitScript(text);
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onCancel} supportedOrientations={['portrait', 'landscape']}>
      <KeyboardAvoidingView
        style={[styles.screen, {
            paddingTop: insets.top + space(1),
            paddingBottom: insets.bottom + space(1),
            paddingLeft: space(2) + insets.left,
            paddingRight: space(2) + insets.right,
          }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.head}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.cancel}>Cancel</Text>
          </Pressable>
          <Text style={styles.count}>
            {scenes.length} {scenes.length === 1 ? 'scene' : 'scenes'}
            {scenes.length > 0 ? ` · ~${formatDuration(scenes.reduce((t, sc) => t + readingSeconds(sc), 0))}` : ''}
          </Text>
          <Pressable
            onPress={() => onSave(title.trim(), scenes)}
            disabled={scenes.length === 0}
            accessibilityRole="button"
            hitSlop={12}
            style={{ opacity: scenes.length === 0 ? 0.3 : 1 }}
          >
            <Text style={styles.save}>Use script</Text>
          </Pressable>
        </View>
        <TextInput
          style={styles.title}
          value={title}
          onChangeText={setTitle}
          placeholder="Title (optional)"
          placeholderTextColor={colors.textMuted}
          returnKeyType="done"
          maxLength={60}
          accessibilityLabel="Script title"
        />
        <TextInput
          style={styles.input}
          value={text}
          onChangeText={setText}
          multiline
          autoFocus={!initial}
          placeholder={'Paste your script.\n\nScene 1\nFirst line…\n\nScene 2\nNext line…'}
          placeholderTextColor={colors.textMuted}
          textAlignVertical="top"
          accessibilityLabel="Script"
        />
        <Text style={styles.hint}>
          Start each scene with a line like “Scene 1”. No headings? Blank lines split the scenes.
          {hasRecordings ? ' Changed or removed scenes lose their takes; unchanged scenes keep theirs.' : ''}
        </Text>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, gap: space(1.5) },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44 },
  cancel: { color: colors.textSecondary, fontSize: 17 },
  count: { ...type.header, color: colors.textSecondary },
  save: { color: colors.warning, fontSize: 17, fontWeight: '600' },
  input: {
    flex: 1,
    color: colors.text,
    fontSize: 17,
    lineHeight: 24,
    backgroundColor: '#141414',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: space(2),
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '600',
    backgroundColor: '#141414',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space(2),
    paddingVertical: space(1.5),
  },
  hint: { ...type.label, color: colors.textSecondary },
});
