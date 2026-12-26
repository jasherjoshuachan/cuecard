import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, space, type } from '../theme';
import { rowStyles } from './ExportSheet';
import { Sheet } from './Sheet';

type Props = {
  visible: boolean;
  /** What was saved, from `savedRow`. */
  title: string;
  detail: string;
  landscape: boolean;
  onClose: () => void;
  onSend: () => void;
};

/** After a save: what is in Photos now, and a button that opens the phone's own share menu with it. */
export function SavedSheet({ visible, title, detail, landscape, onClose, onSend }: Props) {
  return (
    <Sheet visible={visible} title="Saved to Photos" closeLabel="Done" onClose={onClose} landscape={landscape}>
      <View style={rowStyles.row} accessible accessibilityLabel={`${title}. ${detail}`}>
        <View style={rowStyles.words}>
          <Text style={rowStyles.title}>{title}</Text>
          <Text style={rowStyles.detail}>{detail}</Text>
        </View>
        <Image source={require('../../assets/check.png')} />
      </View>
      <Pressable onPress={onSend} accessibilityRole="button" style={({ pressed }) => [styles.send, pressed && { opacity: 0.6 }]}>
        <Image source={require('../../assets/send.png')} />
        <Text style={styles.sendText} maxFontSizeMultiplier={1.4}>
          Send to…
        </Text>
      </Pressable>
      <Text style={styles.hint}>Pick TikTok, Instagram or another app</Text>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  send: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space(1),
    minHeight: 48,
    marginTop: space(1.5),
    borderRadius: radius.pill,
    backgroundColor: colors.text,
  },
  sendText: { color: colors.background, fontSize: 17, fontWeight: '600' },
  hint: { ...type.header, fontWeight: '400', color: colors.textSecondary, textAlign: 'center', marginTop: 10 },
});
