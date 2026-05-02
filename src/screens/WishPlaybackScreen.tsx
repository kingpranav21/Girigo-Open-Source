import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Video, ResizeMode } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { RotatingPrayingHandsMark } from '../components/PrayingHandsMark';
import type { WishEntry } from '../types';
import { warmupRitualDrone } from '../audio/ritualDroneSound';
import {
  wishHasRitualClock,
  wishIsGrantedCountdownPhase,
  wishIsProcessing,
} from '../wishRitual';
import { WishGrantedFullScreen } from './WishGrantedFullScreen';

type Props = {
  wish: WishEntry;
  formattedDate: string;
  onBack: () => void;
};

export function WishPlaybackScreen({ wish, formattedDate, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const [, setTick] = useState(0);

  useEffect(() => {
    const i = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, []);

  useEffect(() => {
    if (!wishHasRitualClock(wish)) return;
    warmupRitualDrone().catch(() => undefined);
  }, [wish.id]);

  const now = Date.now();
  const ritual = wishHasRitualClock(wish);
  const processing = ritual && wishIsProcessing(wish, now);
  const granted = ritual && wishIsGrantedCountdownPhase(wish, now);

  if (granted) {
    return <WishGrantedFullScreen wish={wish} onClose={onBack} />;
  }

  return (
    <View style={[styles.root, { paddingTop: Math.max(insets.top, 12) + 8 }]}>
      <View style={styles.topBar}>
        <Pressable hitSlop={12} onPress={onBack}>
          <Text style={styles.back}>←</Text>
        </Pressable>
        <Text style={styles.brand}>기리고</Text>
        <View style={{ width: 24 }} />
      </View>

      {processing ? (
        <View style={styles.procBanner}>
          <RotatingPrayingHandsMark width={58} />
          <View style={styles.procTextCol}>
            <Text style={styles.procKo}>소원 처리 중...</Text>
            <Text style={styles.procSub}>Processing</Text>
          </View>
        </View>
      ) : null}

      <Text style={styles.title}>Your wish</Text>
      <Text style={styles.date}>{formattedDate}</Text>

      <View style={styles.videoWrap}>
        <Video
          source={{ uri: wish.fileUri }}
          style={styles.video}
          useNativeControls
          resizeMode={ResizeMode.CONTAIN}
          isLooping={false}
          shouldPlay={false}
        />
      </View>

      <Text style={styles.footerNote}>
        Wishes are permanent in Girigo — you cannot delete or remake them.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#ffffff',
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  brand: {
    fontSize: 17,
    fontWeight: '600',
    color: '#111',
    letterSpacing: 4,
  },
  back: {
    color: '#111',
    fontSize: 24,
    fontWeight: '400',
  },
  procBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#111',
    padding: 14,
    borderRadius: 10,
    marginBottom: 16,
    gap: 14,
  },
  procTextCol: {
    flex: 1,
  },
  procKo: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 4,
  },
  procSub: {
    color: 'rgba(255,255,255,0.65)',
    fontSize: 13,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#666',
    marginBottom: 12,
  },
  videoWrap: {
    flex: 1,
    borderRadius: 8,
    overflow: 'hidden',
    backgroundColor: '#f0f0f0',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#ddd',
    justifyContent: 'center',
    minHeight: 220,
  },
  video: {
    flex: 1,
    width: '100%',
    minHeight: 220,
  },
  footerNote: {
    marginTop: 12,
    fontSize: 11,
    color: '#999',
    lineHeight: 16,
    textAlign: 'center',
  },
});
