import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';

import type { WishEntry } from './types';
import { cancelScheduledWishNotification } from './wishNotifications';
import {
  COUNTDOWN_AFTER_GRANT_MS,
  GRANT_AFTER_SUBMIT_MS,
  migrateWishRow,
} from './wishRitual';

const STORAGE_KEY = '@girigo/wishes';

function wishesDir(): string {
  const base = FileSystem.documentDirectory;
  if (!base) throw new Error('Document storage is unavailable on this platform.');
  return `${base}wishes`;
}

async function ensureWishesDir() {
  const dir = wishesDir();
  const info = await FileSystem.getInfoAsync(dir);
  if (!info.exists) {
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
  }
}

export async function loadWishes(): Promise<WishEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown[];
    const valid: WishEntry[] = [];
    for (const row of parsed) {
      const w = migrateWishRow(row);
      if (!w) continue;
      const f = await FileSystem.getInfoAsync(w.fileUri);
      if (f.exists) valid.push(w);
    }
    if (valid.length !== parsed.length) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(valid));
    }
    return valid.sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}

/** Thrown by `addWishFromRecordedUri` when the user already has a wish saved. */
export class WishAlreadyExistsError extends Error {
  constructor() {
    super('You can only make one wish.');
    this.name = 'WishAlreadyExistsError';
  }
}

export async function hasAnyWish(): Promise<boolean> {
  const list = await loadWishes();
  return list.length > 0;
}

export async function addWishFromRecordedUri(cacheUri: string): Promise<WishEntry> {
  const existing = await loadWishes();
  if (existing.length > 0) {
    throw new WishAlreadyExistsError();
  }

  await ensureWishesDir();
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  const dest = `${wishesDir()}/${id}.mp4`;
  await FileSystem.copyAsync({ from: cacheUri, to: dest });

  const createdAt = Date.now();
  const grantsAt = createdAt + GRANT_AFTER_SUBMIT_MS;
  const countdownEndsAt = grantsAt + COUNTDOWN_AFTER_GRANT_MS;

  const entry: WishEntry = {
    id,
    fileUri: dest,
    createdAt,
    grantsAt,
    countdownEndsAt,
  };

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify([entry]));
  return entry;
}

/**
 * Internal-only: a wish is intentionally permanent once made.
 * Kept here so notifications can be cleaned up by automated maintenance.
 */
export async function _internalRemoveWish(id: string): Promise<void> {
  await cancelScheduledWishNotification(id);

  const wishes = await loadWishes();
  const target = wishes.find((w) => w.id === id);
  if (target) {
    try {
      await FileSystem.deleteAsync(target.fileUri, { idempotent: true });
    } catch {
      /* ignore */
    }
  }
  await AsyncStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(wishes.filter((w) => w.id !== id)),
  );
}
