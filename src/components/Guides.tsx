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
      {insets && (
        <>
          <View style={[styles.dim, { left: 0, right: 0, top: 0, height: insets.top * frame.height }]} />
          <View style={[styles.dim, { left: 0, right: 0, bottom: 0, height: insets.bottom * frame.height }]} />
          <View
            style={[
              styles.dim,
              { left: 0, width: insets.left * frame.width, top: insets.top * frame.height, bottom: insets.bottom * frame.height },
            ]}
          />
          <View
            style={[
              styles.dim,
              { right: 0, width: insets.right * frame.width, top: insets.top * frame.height, bottom: insets.bottom * frame.height },
            ]}
          />
          <View
            testID="safe-zone"
            style={[
              styles.zone,
              {
                left: insets.left * frame.width,
                right: insets.right * frame.width,
                top: insets.top * frame.height,
                bottom: insets.bottom * frame.height,
              },
            ]}
          />
        </>
      )}
      {band && (
        <View style={[styles.band, { top: band.top - frame.y, height: band.bottom - band.top }]}>
          {/* In landscape the band can reach the screen's bottom edge: lift the label clear of the system bar. */}
          <Text style={[styles.bandLabel, { marginBottom: 4 + Math.max(0, band.bottom - labelFloor) }]}>
            Keep your face in the band
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  dim: { position: 'absolute', backgroundColor: colors.guideDim },
  zone: { position: 'absolute', borderWidth: 1, borderColor: colors.guide },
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
