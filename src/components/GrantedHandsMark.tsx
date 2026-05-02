import { useEffect, useMemo } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { PRAYING_HANDS_SVG_NO_BLOOM } from './PrayingHandsMark';

/** Radial halo behind hands (standalone layer so we can breathe scale / opacity without tilting artwork). */
const HALO_XML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="50 50 380 380">
  <defs>
    <radialGradient id="ghGrantedHalo" cx="48%" cy="42%" r="68%">
      <stop offset="0%" stop-color="#7a7a7a"/>
      <stop offset="50%" stop-color="#3d3d3d"/>
      <stop offset="100%" stop-color="#0d0d0d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="246" cy="258" rx="168" ry="172" fill="url(#ghGrantedHalo)" opacity="0.5"/>
</svg>`;

/** `praying-hands.svg` viewBox is square (380×380 inside crop). */
export const GRANTED_HANDS_ASPECT = 1;

type Props = {
  width: number;
  /** Cycle length for halo breathe (scale + glow). Kept optional for tuning. */
  pulseMs?: number;
};

export function GrantedHandsMark({ width, pulseMs = 4600 }: Props) {
  const pulse = useMemo(() => new Animated.Value(0), []);
  const height = width / GRANTED_HANDS_ASPECT;

  const haloScale = pulse.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.94, 1.12, 0.94],
  });
  const haloOpacity = pulse.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.28, 0.62, 0.28],
  });

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(pulse, {
        toValue: 1,
        duration: pulseMs,
        easing: Easing.inOut(Easing.sin),
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, pulseMs]);

  return (
    <View style={[styles.wrap, { width, height }]} collapsable={false}>
      <Animated.View
        pointerEvents="none"
        style={[
          styles.halo,
          {
            width,
            height,
            transform: [{ scale: haloScale }],
            opacity: haloOpacity,
          },
        ]}
      >
        <SvgXml xml={HALO_XML} width={width} height={height} />
      </Animated.View>
      <SvgXml xml={PRAYING_HANDS_SVG_NO_BLOOM} width={width} height={height} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  halo: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
