import { Audio } from 'expo-av';

const SOURCE = require('../../assets/sounds/wish-ritual-drone.mp3');

let audioModeOnce: Promise<void> | null = null;

function ensureAudioMode(): Promise<void> {
  audioModeOnce ??= Audio.setAudioModeAsync({
    playsInSilentModeIOS: true,
    staysActiveInBackground: false,
    shouldDuckAndroid: true,
    allowsRecordingIOS: false,
  });
  return audioModeOnce;
}

let soundInstance: Audio.Sound | null = null;
let inflightLoad: Promise<Audio.Sound | null> | null = null;

/** Decode + load (~7 MB MP3 takes time — call early from playback / processing). */
export function warmupRitualDrone(): Promise<void> {
  return getRitualDroneSound().then(() => undefined);
}

export async function getRitualDroneSound(): Promise<Audio.Sound | null> {
  if (soundInstance) return soundInstance;
  if (!inflightLoad) {
    inflightLoad = (async (): Promise<Audio.Sound | null> => {
      try {
        await ensureAudioMode();
        const { sound } = await Audio.Sound.createAsync(SOURCE, {
          shouldPlay: false,
          isLooping: true,
          volume: 1,
        });
        soundInstance = sound;
        return sound;
      } catch {
        return null;
      } finally {
        inflightLoad = null;
      }
    })();
  }
  return inflightLoad;
}

export async function startRitualDroneLoop(): Promise<Audio.Sound | null> {
  const sound = await getRitualDroneSound();
  if (!sound) return null;
  try {
    await sound.setPositionAsync(0);
    await sound.setIsLoopingAsync(true);
    await sound.setVolumeAsync(1);
    await sound.playAsync();
    return sound;
  } catch {
    return sound;
  }
}

/** Pause transport; keeps native decoder warm for the next granted visit. */
export async function pauseRitualDroneAtZero(): Promise<void> {
  if (!soundInstance) return;
  try {
    await soundInstance.stopAsync();
    await soundInstance.setPositionAsync(0);
  } catch {
    /* best-effort */
  }
}
