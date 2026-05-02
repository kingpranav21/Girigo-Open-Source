import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import type { WishEntry } from './types';

export const ANDROID_NOTIF_CHANNEL = 'wish-ritual';

// Filename of the bundled chime declared in app.json's expo-notifications
// `sounds` array. Reference it from the notification payload by basename.
// Custom sounds only take effect in dev/standalone builds — Expo Go falls
// back to the default system chime.
const WISH_NOTIF_SOUND = 'wish_granted_chime.wav';

const NOTIF_ID_MAP_KEY = '@girigo/scheduled-notification-ids';

let handlerConfigured = false;

async function loadIdMap(): Promise<Record<string, string>> {
  try {
    const raw = await AsyncStorage.getItem(NOTIF_ID_MAP_KEY);
    if (!raw) return {};
    const o = JSON.parse(raw) as unknown;
    return o && typeof o === 'object' ? { ...(o as Record<string, string>) } : {};
  } catch {
    return {};
  }
}

async function saveIdMap(map: Record<string, string>) {
  await AsyncStorage.setItem(NOTIF_ID_MAP_KEY, JSON.stringify(map));
}

export function configureWishNotificationHandlerOnce() {
  if (handlerConfigured) return;
  handlerConfigured = true;

  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
      priority: Notifications.AndroidNotificationPriority.MAX,
    }),
  });
}

export async function ensureAndroidWishChannel() {
  if (Platform.OS !== 'android') return;

  await Notifications.setNotificationChannelAsync(ANDROID_NOTIF_CHANNEL, {
    name: 'Wish ritual',
    importance: Notifications.AndroidImportance.MAX,
    vibrationPattern: [0, 280, 200, 280],
    enableVibrate: true,
    // Channel sound is set per-build by the expo-notifications plugin (see
    // app.json `sounds`). For Expo Go we fall back to the default chime.
    sound: WISH_NOTIF_SOUND,
  });
}

export async function requestWishNotificationPermissions(): Promise<boolean> {
  const first = await Notifications.getPermissionsAsync();
  if (first.status === Notifications.PermissionStatus.GRANTED) {
    return true;
  }
  const next = await Notifications.requestPermissionsAsync();
  return next.status === Notifications.PermissionStatus.GRANTED;
}

export async function scheduleWishGrantedNotification(
  wish: WishEntry,
): Promise<string | null> {
  await ensureAndroidWishChannel();

  const allowed = await requestWishNotificationPermissions();
  if (!allowed) return null;

  const delaySeconds = Math.max(
    5,
    Math.floor((wish.grantsAt - Date.now()) / 1000),
  );

  try {
    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'Wish granted',
        body:
          'Your wish has been answered. Open Girigo — the countdown has begun.',
        data: { wishId: wish.id },
        sound: WISH_NOTIF_SOUND,
        ...(Platform.OS === 'android'
          ? { channelId: ANDROID_NOTIF_CHANNEL }
          : {}),
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: delaySeconds,
        repeats: false,
      },
    });

    const map = await loadIdMap();
    map[wish.id] = id;
    await saveIdMap(map);
    return id;
  } catch {
    return null;
  }
}

export async function cancelScheduledWishNotification(wishId: string) {
  const map = await loadIdMap();
  const nid = map[wishId];
  if (nid) {
    try {
      await Notifications.cancelScheduledNotificationAsync(nid);
    } catch {
      /* ignore */
    }
    delete map[wishId];
    await saveIdMap(map);
  }
}
