import { StyleSheet, Text, View } from 'react-native';
import type { Rect } from '../frame';
import type { Insets } from '../safeZones';
import { colors, type } from '../theme';

type Props = { frame: Rect; insets: Insets | null; faceBand: boolean; landscape: boolean };

/** Safe-zone lines and the face band, drawn exactly over the recorded frame. Never recorded. */
export function Guides({ frame, insets, faceBand, landscape }: Props) {
  const band = landscape ? { top: 0.15, bottom: 0.6 } : { top: 0.18, bottom: 0.48 };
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
      {faceBand && (
        <View style={[styles.band, { top: band.top * frame.height, height: (band.bottom - band.top) * frame.height }]}>
          <Text style={styles.bandLabel}>Keep your face in the band</Text>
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
  bandLabel: { ...type.label, color: 'rgba(255,255,255,0.55)', marginBottom: 4 },
});
