import type { ReactNode } from 'react';
import { useCallback, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Alert, StatusBar, View } from 'react-native';
import * as MediaLibrary from 'expo-media-library';
import * as Notifications from 'expo-notifications';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { HomeScreen } from './src/screens/HomeScreen';
import { OpeningSplashScreen } from './src/screens/OpeningSplashScreen';
import { RecordWishScreen } from './src/screens/RecordWishScreen';
import { WishPlaybackScreen } from './src/screens/WishPlaybackScreen';
import type { WishEntry } from './src/types';
import {
  addWishFromRecordedUri,
  loadWishes,
  WishAlreadyExistsError,
} from './src/wishesStorage';
import {
  configureWishNotificationHandlerOnce,
  scheduleWishGrantedNotification,
} from './src/wishNotifications';

type Route =
  | { name: 'home' }
  | { name: 'record' }
  | { name: 'play'; wish: WishEntry };

const OPENING_SPLASH_SEEN_KEY = '@girigo/opening_splash_seen';

type BootPhase = 'loading' | 'splash' | 'ready';

function formatWishDate(ms: number) {
  try {
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(ms));
  } catch {
    return new Date(ms).toLocaleString();
  }
}

async function trySaveWishVideoToGallery(fileUri: string) {
  try {
    let perm = await MediaLibrary.getPermissionsAsync();
    if (!perm.granted) {
      perm = await MediaLibrary.requestPermissionsAsync();
    }
    if (perm.granted) {
      await MediaLibrary.saveToLibraryAsync(fileUri);
    }
  } catch {
    /* gallery save optional */
  }
}

export default function App() {
  const [route, setRoute] = useState<Route>({ name: 'home' });
  const [wishes, setWishes] = useState<WishEntry[]>([]);
  const [bootPhase, setBootPhase] = useState<BootPhase>('loading');

  const refresh = useCallback(async () => {
    const list = await loadWishes();
    setWishes(list);
  }, []);

  useEffect(() => {
    configureWishNotificationHandlerOnce();
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const seen = await AsyncStorage.getItem(OPENING_SPLASH_SEEN_KEY);
        if (cancelled) return;
        setBootPhase(seen === '1' ? 'ready' : 'splash');
      } catch {
        if (!cancelled) setBootPhase('ready');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (bootPhase !== 'splash') return;
    const timer = setTimeout(() => {
      void (async () => {
        await AsyncStorage.setItem(OPENING_SPLASH_SEEN_KEY, '1');
        setBootPhase('ready');
      })();
    }, 5000);
    return () => clearTimeout(timer);
  }, [bootPhase]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const a = Notifications.addNotificationReceivedListener(() => {
      void refresh();
    });
    const b = Notifications.addNotificationResponseReceivedListener(() => {
      void refresh();
    });
    return () => {
      a.remove();
      b.remove();
    };
  }, [refresh]);

  const onSubmitWishFromRecord = useCallback(
    async (cacheUri: string) => {
      try {
        const entry = await addWishFromRecordedUri(cacheUri);
        await trySaveWishVideoToGallery(entry.fileUri);
        void scheduleWishGrantedNotification(entry);
        setWishes(await loadWishes());
        // Drop the user straight into playback so they can immediately see
        // the wish they just recorded; the screen also shows the "processing"
        // banner and auto-flips to the granted full-screen when the timer
        // elapses.
        setRoute({ name: 'play', wish: entry });
      } catch (e) {
        if (e instanceof WishAlreadyExistsError) {
          Alert.alert(
            'Only one wish',
            'You have already made your wish. Wishes are permanent.',
          );
          setWishes(await loadWishes());
          setRoute({ name: 'home' });
          return;
        }
        throw new Error('submit failed');
      }
    },
    [],
  );

  let body: ReactNode;
  switch (route.name) {
    case 'record':
      body = (
        <RecordWishScreen
          onClose={() => setRoute({ name: 'home' })}
          onSubmitWish={onSubmitWishFromRecord}
        />
      );
      break;
    case 'play':
      body = (
        <WishPlaybackScreen
          wish={route.wish}
          formattedDate={formatWishDate(route.wish.createdAt)}
          onBack={() => setRoute({ name: 'home' })}
        />
      );
      break;
    default:
      body = (
        <HomeScreen
          wishes={wishes}
          onOpenWish={(w) => setRoute({ name: 'play', wish: w })}
          onRecord={() => setRoute({ name: 'record' })}
          formatDate={formatWishDate}
        />
      );
  }

  const statusStyle =
    route.name === 'play' ? 'dark-content' : 'light-content';

  if (bootPhase === 'loading') {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <View style={{ flex: 1, backgroundColor: '#000000' }} />
      </SafeAreaProvider>
    );
  }

  if (bootPhase === 'splash') {
    return (
      <SafeAreaProvider>
        <StatusBar barStyle="light-content" />
        <View
          style={{
            flex: 1,
            backgroundColor: '#000000',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <OpeningSplashScreen />
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={statusStyle} />
      {route.name === 'record' ? (
        body
      ) : (
        <View
          style={{
            flex: 1,
            backgroundColor: route.name === 'play' ? '#ffffff' : '#f4f4f4',
          }}
        >
          {body}
        </View>
      )}
    </SafeAreaProvider>
  );
}
