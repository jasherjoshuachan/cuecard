import { Pressable, StyleSheet, Text, View } from 'react-native';
import { type ExportKind, exportRows, leftOutNote } from '../exporter';
import type { Scene } from '../project';
import { colors, space, type } from '../theme';
import { Sheet } from './Sheet';

type Props = {
  visible: boolean;
  scenes: Scene[];
  current: number;
  landscape: boolean;
  onClose: () => void;
  onPick: (kind: ExportKind) => void;
};

/** What to save to Photos: the full video, the open scene, or every scene on its own. A tap saves. */
export function ExportSheet({ visible, scenes, current, landscape, onClose, onPick }: Props) {
  const note = leftOutNote(scenes);
  return (
    <Sheet visible={visible} title="Save to Photos" closeLabel="Cancel" onClose={onClose} landscape={landscape}>
      {note && <Text style={styles.note}>{note}</Text>}
      {exportRows(scenes, current).map((r) => (
        <Pressable
          key={r.kind}
          onPress={() => onPick(r.kind)}
          disabled={r.disabled}
          accessibilityRole="button"
          accessibilityLabel={`${r.title}. ${r.detail}`}
          accessibilityState={{ disabled: !!r.disabled }}
          style={({ pressed }) => [rowStyles.row, (pressed || r.disabled) && { opacity: r.disabled ? 0.4 : 0.6 }]}
        >
          <View style={rowStyles.words}>
            <Text style={rowStyles.title}>{r.title}</Text>
            <Text style={rowStyles.detail}>{r.detail}</Text>
          </View>
          {r.length && <Text style={styles.length}>{r.length}</Text>}
        </Pressable>
      ))}
    </Sheet>
  );
}

/** A row in the export sheets: a title with a grey line under it, and something at the right. */
export const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space(2),
    minHeight: 60,
    paddingVertical: space(1),
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  words: { flex: 1, gap: 2 },
  title: { color: colors.text, fontSize: 17, fontWeight: '600' },
  detail: { ...type.header, fontWeight: '400', color: colors.textSecondary },
});

const styles = StyleSheet.create({
  note: { ...type.header, fontWeight: '400', color: colors.textSecondary, marginBottom: space(1.5) },
  length: { ...type.timer, color: colors.textSecondary },
});
