import { useEffect, useMemo } from 'react';
import {
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';

import { RotatingPrayingHandsMark } from './PrayingHandsMark';

/**
 * Full-screen ritual overlay shown while a wish recording is uploading.
 *
 * Netflix / streaming series soundtrack is copyrighted — this app cannot ship “the exact audio” from a show.
 * To attach your own licensed ambience, bundle an MP3 and play it via expo-av from this screen yourself.
 */

type RingProps = {
  cx: number;
  cy: number;
  baseDiam: number;
  delayMs: number;
};

function PulseRing({ cx, cy, baseDiam, delayMs }: RingProps) {
  const scale = useMemo(() => new Animated.Value(0.32), []);
  const opacity = useMemo(() => new Animated.Value(0), []);

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.delay(delayMs),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 1.12,
            duration: 2400,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(opacity, {
              toValue: 0.5,
              duration: 280,
              useNativeDriver: true,
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 2120,
              useNativeDriver: true,
            }),
          ]),
        ]),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: 0.32,
            duration: 0,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0,
            duration: 0,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    pulse.start();
    return () => pulse.stop();
  }, [delayMs, opacity, scale]);

  const left = cx - baseDiam / 2;
  const top = cy - baseDiam / 2;

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.ring,
        {
          left,
          top,
          width: baseDiam,
          height: baseDiam,
          borderRadius: baseDiam / 2,
          opacity,
          transform: [{ scale }],
        },
      ]}
    />
  );
}

export function WishSubmissionOverlay() {
  const { width, height } = useWindowDimensions();
  const maxR = Math.min(width, height) * 0.42;
  const baseDiam = maxR * 2;
  const cx = width / 2;
  const cy = height * 0.42;

  return (
    <View style={styles.root} pointerEvents="auto">
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        {[0, 1, 2, 3].map((i) => (
          <PulseRing
            key={i}
            cx={cx}
            cy={cy}
            baseDiam={baseDiam}
            delayMs={i * 420}
          />
        ))}
      </View>

      <View style={styles.centerBlock}>
        <RotatingPrayingHandsMark width={Math.min(width * 0.42, 168)} />
        <Text style={styles.ko}>소원 처리 중...</Text>
        <Text style={styles.en}>Your wish is processing…</Text>
      </View>
    </View>
  );
}

/** @deprecated Prefer WishSubmissionOverlay; kept for gradual renames */
export const WishSendingPulse = WishSubmissionOverlay;

const styles = StyleSheet.create({
  root: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    zIndex: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  centerBlock: {
    alignItems: 'center',
    marginTop: -24,
  },
  ko: {
    marginTop: 28,
    color: '#ffffff',
    fontSize: 19,
    fontWeight: '600',
    letterSpacing: 3,
  },
  en: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 14,
    letterSpacing: 0.5,
  },
});
