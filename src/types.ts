export type WishEntry = {
  id: string;
  /** Stable copy under the app sandbox (playback from list) */
  fileUri: string;
  /** When you submitted this wish */
  createdAt: number;
  /** When the app moves from “processing” to “wish granted” (+1 h after submit) */
  grantsAt: number;
  /** End of the 24h countdown after grant time */
  countdownEndsAt: number;
};
