import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrayingHandsMark } from '../components/PrayingHandsMark';
import { WishVideoThumb } from '../components/WishVideoThumb';
import type { WishEntry } from '../types';
import { ritualHintLine } from '../wishRitual';

type Props = {
  wishes: WishEntry[];
  onOpenWish: (w: WishEntry) => void;
  onRecord: () => void;
  formatDate: (ms: number) => string;
};

export function HomeScreen({ wishes, onOpenWish, onRecord }: Props) {
  const insets = useSafeAreaInsets();
  const [, setTick] = useState(0);
  useEffect(() => {
    const i = setInterval(() => setTick((x) => x + 1), 1000);
    return () => clearInterval(i);
  }, []);

  const { width } = useWindowDimensions();
  const markW = Math.min(width * 0.46, 200);

  const hasWish = wishes.length > 0;
  const wish = hasWish ? wishes[0] : null;
  const ritualLine = wish ? ritualHintLine(wish) : null;

  const thumbSize = 96;

  return (
    <View style={styles.root}>
      <View
        style={[
          styles.hero,
          { paddingTop: insets.top + 28, paddingBottom: 36 },
        ]}
      >
        <PrayingHandsMark width={markW} animated />
        <Text style={styles.brandKo}>기리고</Text>
        <Text style={styles.tagKo}>소원을 기리고, 간직하세요</Text>
        <Text style={styles.tagEn}>
          One wish, kept forever — make it count.
        </Text>
      </View>

      <View style={styles.sheet}>
        <Text style={styles.sectionLabel}>Today</Text>

        {!hasWish ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>No wish yet</Text>
            <Text style={styles.emptySub}>
              You can record one wish, only one. It cannot be deleted.
            </Text>
          </View>
        ) : (
          <View style={styles.todayBlock}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.thumbRow}
            >
              {wish ? (
                <WishVideoThumb
                  uri={wish.fileUri}
                  size={thumbSize}
                  onPress={() => onOpenWish(wish)}
                />
              ) : null}
            </ScrollView>
            {ritualLine ? (
              <Text style={styles.ritualLine}>{ritualLine}</Text>
            ) : null}
          </View>
        )}

        <Pressable
          style={[styles.primaryBtn, hasWish && styles.primaryBtnDisabled]}
          disabled={hasWish}
          onPress={onRecord}
        >
          <Text
            style={[
              styles.primaryBtnKo,
              hasWish && styles.primaryBtnKoDisabled,
            ]}
          >
            소원 빌기
          </Text>
          <Text
            style={[
              styles.primaryBtnEn,
              hasWish && styles.primaryBtnEnDisabled,
            ]}
          >
            {hasWish ? 'Wish already made' : 'Make your one wish'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#f4f4f4',
  },
  hero: {
    backgroundColor: '#000000',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  brandKo: {
    marginTop: 22,
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '200',
    letterSpacing: 14,
  },
  tagKo: {
    marginTop: 18,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: 'center',
  },
  tagEn: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.45)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 18,
  },
  sheet: {
    flex: 1,
    paddingHorizontal: 18,
    paddingTop: 22,
    paddingBottom: 18,
  },
  sectionLabel: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111111',
    marginBottom: 16,
  },
  todayBlock: {
    flex: 1,
  },
  thumbRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 8,
  },
  ritualLine: {
    marginTop: 14,
    fontSize: 13,
    color: '#8b0000',
    fontWeight: '600',
  },
  emptyWrap: {
    flex: 1,
    justifyContent: 'flex-start',
    paddingHorizontal: 4,
  },
  emptyText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  emptySub: {
    fontSize: 14,
    lineHeight: 20,
    color: '#777',
  },
  primaryBtn: {
    backgroundColor: '#000000',
    paddingVertical: 16,
    borderRadius: 4,
    alignItems: 'center',
    marginTop: 16,
  },
  primaryBtnDisabled: {
    backgroundColor: '#dcdcdc',
  },
  primaryBtnKo: {
    color: '#ffffff',
    fontSize: 17,
    fontWeight: '600',
    letterSpacing: 2,
  },
  primaryBtnKoDisabled: {
    color: '#888',
  },
  primaryBtnEn: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: 12,
    marginTop: 4,
  },
  primaryBtnEnDisabled: {
    color: '#9a9a9a',
  },
});
