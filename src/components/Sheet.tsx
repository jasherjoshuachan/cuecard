import type { ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, radius, space } from '../theme';

type Props = {
  visible: boolean;
  title: string;
  /** The word on the button that closes it. */
  closeLabel: string;
  onClose: () => void;
  landscape: boolean;
  /** Space between the children. */
  gap?: number;
  children: ReactNode;
};

/** A panel that slides up over the camera and scrolls when it is taller than the phone. */
export function Sheet({ visible, title, closeLabel, onClose, landscape, gap, children }: Props) {
  const safe = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel={`Close ${title}`} />
      {/* Keep clear of the notch and home bar, which sit at the sides in landscape. The side padding is
          inside the scroll view, so its scroll bar runs in the margin, not over the pills on the right. */}
      <View style={[styles.sheet, landscape && styles.sheetLandscape, { paddingBottom: space(2) + safe.bottom }]}>
        <View style={[styles.head, { paddingLeft: space(2) + safe.left, paddingRight: space(2) + safe.right }]}>
          <Text style={styles.title}>{title}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.close}>{closeLabel}</Text>
          </Pressable>
        </View>
        <ScrollView
          persistentScrollbar
          contentContainerStyle={{
            gap,
            paddingBottom: space(3),
            paddingLeft: space(2) + safe.left,
            paddingRight: space(2) + safe.right,
          }}
        >
          {children}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1 },
  sheet: {
    backgroundColor: '#141414',
    borderTopLeftRadius: radius.card,
    borderTopRightRadius: radius.card,
    borderColor: colors.border,
    borderWidth: 1,
    paddingTop: space(2),
    maxHeight: '75%',
  },
  // A landscape phone is short: give the rows more of the height so less is hidden below.
  sheetLandscape: { maxHeight: '90%' },
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space(2) },
  title: { color: colors.text, fontSize: 17, fontWeight: '600' },
  close: { color: colors.warning, fontSize: 17, fontWeight: '600' },
});
