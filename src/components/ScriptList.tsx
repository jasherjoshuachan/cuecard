import { Alert, FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { recordedCount } from '../a11y';
import { byRecent, type Script, titleFor } from '../library';
import { clipsIn } from '../project';
import { colors, radius, space, touch, type } from '../theme';
import { formatDuration, keptSeconds, scriptReadingSeconds } from '../timing';

type Props = {
  visible: boolean;
  scripts: Script[];
  active: string;
  onClose: () => void;
  onOpen: (id: string) => void;
  onEdit: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
};

/** Every saved script, newest first. Tap one to switch to it. */
export function ScriptList({ visible, scripts, active, onClose, onOpen, onEdit, onNew, onDelete, onDuplicate }: Props) {
  const insets = useSafeAreaInsets();
  const confirmDelete = (s: Script) => {
    const recorded = s.scenes.flatMap(clipsIn).length;
    Alert.alert(
      `Delete “${titleFor(s)}”?`,
      recorded > 0
        ? `Its ${recorded} recorded ${recorded === 1 ? 'take is' : 'takes are'} deleted too. Clips already exported to Photos stay.`
        : 'This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => onDelete(s.id) },
      ],
    );
  };
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <View
        style={[
          styles.screen,
          {
            paddingTop: insets.top + space(1),
            paddingBottom: insets.bottom + space(1),
            paddingLeft: space(2) + insets.left,
            paddingRight: space(2) + insets.right,
          },
        ]}
      >
        <View style={styles.head}>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.done}>Done</Text>
          </Pressable>
          <Text style={styles.heading}>Scripts</Text>
          <Pressable onPress={onNew} accessibilityRole="button" accessibilityLabel="New script" hitSlop={12}>
            <Text style={styles.action}>New</Text>
          </Pressable>
        </View>
        <FlatList
          data={byRecent(scripts)}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ gap: space(1), paddingBottom: space(2) }}
          ListEmptyComponent={<Text style={styles.empty}>No scripts yet. Tap New to paste one.</Text>}
          renderItem={({ item: s }) => {
            const recorded = recordedCount(s.scenes);
            const read = formatDuration(scriptReadingSeconds(s.scenes));
            const kept = keptSeconds(s.scenes);
            const isActive = s.id === active;
            return (
              <View style={[styles.row, isActive && styles.rowActive]}>
                <Pressable
                  style={styles.rowMain}
                  onPress={() => onOpen(s.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`${titleFor(s)}, ${s.scenes.length} scenes, ${recorded} recorded${isActive ? ', open now' : ''}`}
                >
                  <Text style={styles.title} numberOfLines={1}>
                    {titleFor(s)}
                  </Text>
                  <Text style={styles.meta}>
                    {s.scenes.length} {s.scenes.length === 1 ? 'scene' : 'scenes'} · ~{read} · {recorded} recorded
                    {kept > 0 ? ` (${formatDuration(kept)})` : ''}
                    {isActive ? ' · open' : ''}
                  </Text>
                </Pressable>
                <Pressable style={styles.rowBtn} onPress={() => onEdit(s.id)} accessibilityRole="button" accessibilityLabel={`Edit ${titleFor(s)}`}>
                  <Text style={styles.rowBtnText}>Edit</Text>
                </Pressable>
                <Pressable
                  style={styles.rowBtn}
                  onPress={() => onDuplicate(s.id)}
                  accessibilityRole="button"
                  accessibilityLabel={`Copy ${titleFor(s)}`}
                >
                  <Text style={styles.rowBtnText}>Copy</Text>
                </Pressable>
                <Pressable style={styles.rowBtn} onPress={() => confirmDelete(s)} accessibilityRole="button" accessibilityLabel={`Delete ${titleFor(s)}`}>
                  <Text style={[styles.rowBtnText, { color: colors.record }]}>Delete</Text>
                </Pressable>
              </View>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background, gap: space(1.5) },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: touch },
  heading: { color: colors.text, fontSize: 17, fontWeight: '600' },
  done: { color: colors.textSecondary, fontSize: 17 },
  action: { color: colors.warning, fontSize: 17, fontWeight: '600' },
  empty: { ...type.label, color: colors.textSecondary, textAlign: 'center', marginTop: space(4) },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#141414',
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: space(2),
  },
  rowActive: { borderColor: colors.warning },
  rowMain: { flex: 1, paddingVertical: space(1.5), gap: 2 },
  title: { color: colors.text, fontSize: 17, fontWeight: '600' },
  meta: { ...type.label, color: colors.textSecondary },
  rowBtn: { minHeight: touch, minWidth: touch, paddingHorizontal: space(1.5), justifyContent: 'center' },
  rowBtnText: { ...type.header, color: colors.text, fontSize: 15 },
});
