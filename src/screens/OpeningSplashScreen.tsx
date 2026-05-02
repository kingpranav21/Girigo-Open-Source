import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrayingHandsMark } from '../components/PrayingHandsMark';

/** First launch only: praying hands + tag line on black (~5 s) before Home. */
export function OpeningSplashScreen() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const handsW = Math.min(width * 0.72, 320);

  return (
    <View
      style={[
        styles.root,
        {
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 32,
          paddingHorizontal: 28,
        },
      ]}
    >
      <PrayingHandsMark width={handsW} animated={false} />
      <Text style={styles.brandKo}>기리고</Text>
      <Text style={styles.tagKo}>소원을 기리고, 간직하세요</Text>
      <Text style={styles.tagEn}>One wish, kept forever — make it count.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandKo: {
    marginTop: 28,
    color: '#ffffff',
    fontSize: 26,
    fontWeight: '200',
    letterSpacing: 12,
  },
  tagKo: {
    marginTop: 14,
    color: 'rgba(255,255,255,0.88)',
    fontSize: 14,
    letterSpacing: 0.5,
    textAlign: 'center',
    lineHeight: 22,
  },
  tagEn: {
    marginTop: 10,
    color: 'rgba(255,255,255,0.55)',
    fontSize: 15,
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 22,
    letterSpacing: 0.3,
    maxWidth: 320,
  },
});
