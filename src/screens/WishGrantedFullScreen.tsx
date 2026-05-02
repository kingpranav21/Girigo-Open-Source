import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  pauseRitualDroneAtZero,
  startRitualDroneLoop,
  warmupRitualDrone,
} from '../audio/ritualDroneSound';
import { GrantedHandsMark } from '../components/GrantedHandsMark';
import type { WishEntry } from '../types';
import { wishCountdownRemainMs } from '../wishRitual';

type Props = {
  wish: WishEntry;
  onClose?: () => void;
};

function formatHms(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/**
 * Plays the pre-warmed looping drone (`warmupRitualDrone` from WishPlaybackScreen).
 * The MP3 is large; decoding on first tap used to stall audio for seconds.
 */
function useRitualDrone() {
  useEffect(() => {
    let cancelled = false;

    warmupRitualDrone().catch(() => undefined);
    (async () => {
      try {
        await startRitualDroneLoop();
        if (cancelled) return;
      } catch {
        /* best-effort */
      }
    })();

    return () => {
      cancelled = true;
      pauseRitualDroneAtZero().catch(() => undefined);
    };
  }, []);
}

export function WishGrantedFullScreen({ wish, onClose }: Props) {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const [remaining, setRemaining] = useState(() => wishCountdownRemainMs(wish));

  useEffect(() => {
    const i = setInterval(() => {
      setRemaining(wishCountdownRemainMs(wish));
    }, 1000);
    return () => clearInterval(i);
  }, [wish]);

  useRitualDrone();

  const expired = remaining <= 0;

  // Size the rotating mark to fit the available area without clipping when it
  // spins (a rotating rect's bounding box is its diagonal). Using diagonal/√2
  // ≈ 0.7 of the smaller of width/height keeps the corners clear.
  const safeAreaShort = Math.min(width, height - insets.top - insets.bottom - 240);
  const markWidth = Math.max(140, Math.min(280, safeAreaShort * 0.6));

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 16) + 8 }]}>
      {onClose ? (
        <Pressable hitSlop={12} style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeLabel}>×</Text>
        </Pressable>
      ) : null}

      <Text style={styles.title}>소원이 이루어졌습니다</Text>
      <Text style={styles.titleEn}>Your wish has been granted</Text>

      <View style={styles.handsBlock}>
        <GrantedHandsMark width={markWidth} />
      </View>

      <Text style={styles.timerLabel}>남은 시간 · Time remaining</Text>
      <Text style={styles.timer}>{formatHms(remaining)}</Text>

      {expired ? (
        <Text style={styles.expired}>의식이 끝났습니다 · Ritual complete</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingBottom: 36,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    right: 18,
    paddingVertical: 6,
    paddingHorizontal: 14,
    zIndex: 5,
  },
  closeLabel: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 30,
    fontWeight: '300',
  },
  title: {
    marginTop: 12,
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '700',
    letterSpacing: 2,
    textAlign: 'center',
  },
  titleEn: {
    marginTop: 8,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  handsBlock: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  timerLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 12,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  timer: {
    color: '#ff2a2a',
    fontSize: 64,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    letterSpacing: 2,
    textShadowColor: 'rgba(255,42,42,0.45)',
    textShadowOffset: { width: 0, height: 0 },
    textShadowRadius: 18,
  },
  expired: {
    marginTop: 18,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 14,
    letterSpacing: 1,
    textAlign: 'center',
  },
});
