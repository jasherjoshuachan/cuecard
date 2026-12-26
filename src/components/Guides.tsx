import { StyleSheet, Text, View } from 'react-native';
import type { Rect } from '../frame';
import type { Insets } from '../safeZones';
import { colors, type } from '../theme';

/**
 * band: face band in screen points (see src/faceBand.ts), or null when switched off.
 * labelFloor: screen y the band's label must stay above (the top of the home bar or gesture bar).
 */
type Props = { frame: Rect; insets: Insets | null; band: { top: number; bottom: number } | null; labelFloor: number };

/** Safe-zone lines and the face band, drawn exactly over the recorded frame. Never recorded. */
export function Guides({ frame, insets, band, labelFloor }: Props) {
  return (
    <View pointerEvents="none" style={[styles.abs, { left: frame.x, top: frame.y, width: frame.width, height: frame.height }]}>
      {insets && <Zone insets={insets} width={frame.width} height={frame.height} />}
      {band && (
        <View style={[styles.band, { top: band.top - frame.y, height: band.bottom - band.top }]}>
          {/* In landscape the band can reach the screen's bottom edge: lift the label clear of the system bar. */}
          <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={[styles.bandLabel, { marginBottom: 4 + Math.max(0, band.bottom - labelFloor) }]}>
            Keep your face in the band
          </Text>
        </View>
      )}
    </View>
  );
}

/**
 * The dimmed edges and the outline of the safe area. With a step, the right edge moves in from step.from down,
 * so the outline is drawn as six lines instead of one box.
 */
function Zone({ insets, width: W, height: H }: { insets: Insets; width: number; height: number }) {
  const T = insets.top * H;
  const B = insets.bottom * H;
  const L = insets.left * W;
  const R = insets.right * W;
  const stepY = insets.step ? insets.step.from * H : H - B;
  const stepR = insets.step ? insets.step.right * W : R;
  const line = (left: number, top: number, width: number, height: number) => ({ left, top, width, height });
  return (
    <>
      <View style={[styles.dim, { left: 0, right: 0, top: 0, height: T }]} />
      <View style={[styles.dim, { left: 0, right: 0, bottom: 0, height: B }]} />
      <View style={[styles.dim, { left: 0, width: L, top: T, bottom: B }]} />
      <View style={[styles.dim, { right: 0, width: R, top: T, height: stepY - T }]} />
      {insets.step && <View style={[styles.dim, { right: 0, width: stepR, top: stepY, bottom: B }]} />}
      {insets.step ? (
        <View testID="safe-zone" style={StyleSheet.absoluteFill}>
          <View style={[styles.line, line(L, T, W - R - L, 1)]} />
          <View style={[styles.line, line(W - R - 1, T, 1, stepY - T)]} />
          <View style={[styles.line, line(W - stepR - 1, stepY, stepR - R + 1, 1)]} />
          <View style={[styles.line, line(W - stepR - 1, stepY, 1, H - B - stepY)]} />
          <View style={[styles.line, line(L, H - B - 1, W - stepR - L, 1)]} />
          <View style={[styles.line, line(L, T, 1, H - B - T)]} />
        </View>
      ) : (
        <View testID="safe-zone" style={[styles.zone, { left: L, right: R, top: T, bottom: B }]} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  dim: { position: 'absolute', backgroundColor: colors.guideDim },
  zone: { position: 'absolute', borderWidth: 1, borderColor: colors.guide },
  line: { position: 'absolute', backgroundColor: colors.guide },
  band: {
    position: 'absolute',
    left: 0,
    right: 0,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(255,255,255,0.35)',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  bandLabel: { ...type.label, color: 'rgba(255,255,255,0.55)' },
});
