import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text } from 'react-native';
import type { Rect } from '../frame';
import { colors, type } from '../theme';

/**
 * Plays one take on a loop, inside the same frame the camera preview uses.
 * Starts muted; tapping the video toggles sound. Remount (key) to play another take.
 */
export function TakePlayer({
  uri,
  frame,
  muted,
  onToggleSound,
}: {
  uri: string;
  frame: Rect;
  muted: boolean;
  onToggleSound: () => void;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }) => setFailed(status === 'error'));
    return () => sub.remove();
  }, [player]);

  // iOS pauses playback when the app goes to the background; pick it up again on return.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => s === 'active' && player.play());
    return () => sub.remove();
  }, [player]);

  return (
    <Pressable
      style={[styles.box, { left: frame.x, top: frame.y, width: frame.width, height: frame.height }]}
      onPress={onToggleSound}
      accessibilityRole="button"
      accessibilityLabel={
        failed ? 'This take can’t be played' : muted ? 'Play this take with sound' : 'Mute this take'
      }
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        nativeControls={false}
        surfaceType="textureView" // Android: draws above the camera view reliably
        pointerEvents="none"
      />
      {failed && <Text style={styles.error}>This take can’t be played.</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { position: 'absolute', backgroundColor: colors.background, justifyContent: 'center' },
  error: { ...type.label, color: colors.textSecondary, textAlign: 'center' },
});
