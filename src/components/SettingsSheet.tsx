import { Alert, Linking, Platform, StyleSheet, Switch, Text, View } from 'react-native';
import { clampExposure, exposureLabel, exposureStep } from '../exposure';
import { GUIDE_OPTIONS } from '../safeZones';
import type { Settings } from '../store';
import { colors, scriptSize, space, type } from '../theme';
import { IconButton, Pill } from './Controls';
import { Sheet } from './Sheet';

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
  /** This camera can lock brightness or colour. */
  canLock: boolean;
  /** This camera can lock focus too (the iPhone front camera can't). */
  canFocus: boolean;
  /** The open script has a saved look. */
  lookSaved: boolean;
  onUnlock: () => void;
};

const STEP = exposureStep(Platform.OS);

const PRIVACY_URL = 'https://github.com/jasherjoshuachan/cuecard/blob/main/docs/privacy.md';

/** Opens the policy in the phone's browser: Cuecard itself never goes online. */
const openPrivacy = () =>
  Linking.openURL(PRIVACY_URL).catch(() => Alert.alert('Could not open the page', `Read it at ${PRIVACY_URL}`));

/** Every camera and reading setting in one sheet, so the main screen stays clear. */
export function SettingsSheet({ visible, onClose, settings, onChange, exposure, exposureRange, onExposure, resolutionNote, fpsNote, landscape, textSize, onTextSize, canLock, canFocus, lookSaved, onUnlock }: Props) {
  const set = (patch: Partial<Settings>) => onChange({ ...settings, ...patch });
  const step = (v: number) => {
    if (exposureRange) onExposure(clampExposure(v, exposureRange, STEP));
  };
  return (
    <Sheet visible={visible} title="Settings" closeLabel="Done" onClose={onClose} landscape={landscape} gap={space(2)}>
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
      <Row label="Same look in every scene" note={lookNote(settings.sameLook, lookSaved, canLock, canFocus)} warn={settings.sameLook && lookSaved}>
        {settings.sameLook && canLock && lookSaved && <Pill label="Unlock" onPress={onUnlock} />}
        <Switch
          value={settings.sameLook && canLock}
          disabled={!canLock}
          onValueChange={(v) => set({ sameLook: v })}
          accessibilityLabel="Same look in every scene"
        />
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
      <Row label="Privacy policy">
        <Pill label="Open" a11y="Open the privacy policy" onPress={openPrivacy} />
      </Row>
    </Sheet>
  );
}

/** What "Same look in every scene" is doing right now. */
function lookNote(on: boolean, saved: boolean, canLock: boolean, canFocus: boolean): string {
  if (!canLock) return Platform.OS === 'android' ? 'Not available on this phone yet' : 'Not available on this camera';
  if (!on) return `Locks brightness, colour${canFocus ? ' and focus' : ''} at the first take`;
  return saved ? 'Look locked from this script’s first take' : 'Locks at the next take';
}

function Row({ label, note, warn, children }: { label: string; note?: string; warn?: boolean; children: React.ReactNode }) {
  return (
    <View>
      <View style={styles.row}>
        <Text style={styles.label}>{label}</Text>
        <View style={styles.controls}>{children}</View>
      </View>
      {note && <Text style={[styles.note, warn && styles.warn]}>{note}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space(2) },
  label: { ...type.header, color: colors.text, fontSize: 15 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: space(1), flexShrink: 1 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space(1), justifyContent: 'flex-end' },
  value: { ...type.timer, color: colors.text, minWidth: 44, textAlign: 'center' },
  note: { ...type.label, color: colors.textSecondary, marginTop: 4, textAlign: 'right' },
  warn: { color: colors.warning },
});
