import { Modal, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { clampExposure, exposureLabel, exposureStep } from '../exposure';
import { GUIDE_OPTIONS } from '../safeZones';
import type { Settings } from '../store';
import { colors, radius, scriptSize, space, type } from '../theme';
import { IconButton, Pill } from './Controls';

type Props = {
  visible: boolean;
  onClose: () => void;
  settings: Settings;
  onChange: (s: Settings) => void;
  exposure: number;
  exposureRange: { min: number; max: number } | null;
  onExposure: (v: number) => void;
  /** Said under the choice when the camera records less than picked. */
  resolutionNote?: string;
  fpsNote?: string;
  landscape: boolean;
  /** Text size of the open script, or null when no script is open. */
  textSize: number | null;
  onTextSize: (size: number) => void;
};

const STEP = exposureStep(Platform.OS);

/** Every camera and reading setting in one sheet, so the main screen stays clear. */
export function SettingsSheet({ visible, onClose, settings, onChange, exposure, exposureRange, onExposure, resolutionNote, fpsNote, landscape, textSize, onTextSize }: Props) {
  const safe = useSafeAreaInsets();
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const step = (v: number) => {
    if (exposureRange) onExposure(clampExposure(v, exposureRange, STEP));
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close settings" />
      {/* Keep clear of the notch and home bar, which sit at the sides in landscape. The side padding is
          inside the scroll view, so its scroll bar runs in the margin, not over the pills on the right. */}
      <View style={[styles.sheet, landscape && styles.sheetLandscape, { paddingBottom: space(2) + safe.bottom }]}>
        <View style={[styles.head, { paddingLeft: space(2) + safe.left, paddingRight: space(2) + safe.right }]}>
          <Text style={styles.title}>Settings</Text>
          <Pressable onPress={onClose} accessibilityRole="button" hitSlop={12}>
            <Text style={styles.done}>Done</Text>
          </Pressable>
        </View>
        <ScrollView
          persistentScrollbar
          contentContainerStyle={{
            gap: space(2),
            paddingBottom: space(3),
            paddingLeft: space(2) + safe.left,
            paddingRight: space(2) + safe.right,
          }}
        >
          <Row label="Resolution" note={resolutionNote}>
            {(['1080p', '4K'] as const).map((r) => (
              <Pill key={r} label={r} active={settings.resolution === r} onPress={() => set({ resolution: r })} />
            ))}
          </Row>
          <Row label="Frame rate" note={fpsNote}>
            {([30, 60] as const).map((f) => (
              <Pill key={f} label={`${f} fps`} active={settings.fps === f} onPress={() => set({ fps: f })} />
            ))}
          </Row>
          <Row label="Brightness" note={exposureRange ? undefined : 'Not adjustable on this camera'}>
            <IconButton label="Darker" glyph="−" disabled={!exposureRange} onPress={() => step(exposure - STEP)} />
            <Text style={styles.value} accessibilityLabel={`Exposure ${exposureLabel(exposure, STEP)}`}>
              {exposureLabel(exposure, STEP)}
            </Text>
            <IconButton label="Brighter" glyph="+" disabled={!exposureRange} onPress={() => step(exposure + STEP)} />
            <Pill label="Reset" onPress={() => step(0)} />
          </Row>
          <Row label="Safe zones" note={landscape ? 'Landscape shows YouTube 16:9' : undefined}>
            <View style={styles.wrap}>
              {GUIDE_OPTIONS.map((g) => (
                <Pill key={g.id} label={g.label} active={settings.guide === g.id} onPress={() => set({ guide: g.id })} />
              ))}
            </View>
          </Row>
          <Row label="Face band">
            <Switch value={settings.faceBand} onValueChange={(v) => set({ faceBand: v })} accessibilityLabel="Face band" />
          </Row>
          {textSize !== null && (
            <Row label="Text size" note="Saved with this script">
              <IconButton label="Smaller text" glyph="−" onPress={() => onTextSize(Math.max(scriptSize.min, textSize - 2))} />
              <Text style={styles.value}>{textSize}px</Text>
              <IconButton label="Larger text" glyph="+" onPress={() => onTextSize(Math.min(scriptSize.max, textSize + 2))} />
            </Row>
          )}
          <Row label="Countdown" note="3-2-1 before recording starts">
            {([0, 3] as const).map((c) => (
              <Pill key={c} label={c === 0 ? 'Off' : `${c} s`} active={settings.countdown === c} onPress={() => set({ countdown: c })} />
            ))}
          </Row>
          <Row label="Mirror text">
            <Switch value={settings.mirrorText} onValueChange={(v) => set({ mirrorText: v })} accessibilityLabel="Mirror text" />
          </Row>
        </ScrollView>
      </View>
    </Modal>
  );
}

function Row({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <View>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.controls}>{children}</View>
      </View>
      {note && <Text style={styles.note}>{note}</Text>}
    </View>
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
  done: { color: colors.warning, fontSize: 17, fontWeight: '600' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(2) },
  label: { ...type.header, color: colors.text, fontSize: 15 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space(1), flexShrink: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1), justifyContent: 'flex-end' },
  value: { ...type.timer, color: colors.text, minWidth: 44, textAlign: 'center' },
  note: { ...type.label, color: colors.textSecondary, marginTop: 4, textAlign: 'right' },
});
