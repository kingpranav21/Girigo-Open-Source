import type { WishEntry } from './types';

/** After you submit a wish recording, UI stays in “processing” until this passes (then “Wish granted”). */
export const GRANT_AFTER_SUBMIT_MS = 60 * 60 * 1000;

/** After grant, a 24h countdown timer runs until this window ends (roleplay-only; not affiliated with Netflix). */
export const COUNTDOWN_AFTER_GRANT_MS = 24 * 60 * 60 * 1000;

const RITUAL_SLOP_MS = 60_000;

export function migrateWishRow(raw: unknown): WishEntry | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<WishEntry> & {
    id?: unknown;
    fileUri?: unknown;
    createdAt?: unknown;
    grantsAt?: unknown;
    countdownEndsAt?: unknown;
  };
  if (
    typeof r.id !== 'string' ||
    typeof r.fileUri !== 'string' ||
    typeof r.createdAt !== 'number'
  ) {
    return null;
  }

  const hasRitual =
    typeof r.grantsAt === 'number' &&
    typeof r.countdownEndsAt === 'number';

  if (hasRitual) {
    return {
      id: r.id,
      fileUri: r.fileUri,
      createdAt: r.createdAt,
      grantsAt: r.grantsAt!,
      countdownEndsAt: r.countdownEndsAt!,
    };
  }

  // Legacy recordings (before ritual fields): plain wish video, skip ritual UX.
  return {
    id: r.id,
    fileUri: r.fileUri,
    createdAt: r.createdAt,
    grantsAt: r.createdAt,
    countdownEndsAt: r.createdAt,
  };
}

export function wishHasRitualClock(wish: WishEntry, now = Date.now()): boolean {
  return wish.grantsAt > wish.createdAt + RITUAL_SLOP_MS;
}

export function wishIsProcessing(
  wish: WishEntry,
  now = Date.now(),
): boolean {
  if (!wishHasRitualClock(wish, now)) return false;
  return now < wish.grantsAt;
}

export function wishIsGrantedCountdownPhase(
  wish: WishEntry,
  now = Date.now(),
): boolean {
  if (!wishHasRitualClock(wish, now)) return false;
  return now >= wish.grantsAt && now < wish.countdownEndsAt;
}

export function wishCountdownRemainMs(
  wish: WishEntry,
  now = Date.now(),
): number {
  return Math.max(0, wish.countdownEndsAt - now);
}

export function formatHm(ms: number): string {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return `${String(h)}h ${String(m).padStart(2, '0')}m ${String(sec).padStart(2, '0')}s`;
}

export function ritualHintLine(wish: WishEntry, now = Date.now()): string | null {
  if (!wishHasRitualClock(wish, now)) return null;
  if (wishIsProcessing(wish, now)) {
    return '처리 중 · Processing';
  }
  if (wishIsGrantedCountdownPhase(wish, now)) {
    return `Wish granted · ${formatHm(wishCountdownRemainMs(wish, now))} remaining`;
  }
  if (now >= wish.countdownEndsAt) {
    return `Ritual timeline complete`;
  }
  return null;
}
