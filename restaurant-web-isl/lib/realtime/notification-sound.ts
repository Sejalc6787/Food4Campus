"use client";

const ORDER_ALERT_SOUND_URL = "/sounds/order-alert.wav";
export const KITCHEN_SOUND_STORAGE_KEY = "kitchen_sound_enabled";

let audioCtx: AudioContext | null = null;
let alertAudio: HTMLAudioElement | null = null;
let audioUnlocked = false;
let audioBlocked = false;
let hasMissedBlockedAlert = false;
let unlockInFlight: Promise<boolean> | null = null;
const stateListeners = new Set<() => void>();

function notifyStateListeners() {
  stateListeners.forEach((listener) => listener());
}

export function isNotificationSoundEnabled(): boolean {
  if (typeof window === "undefined") return true;
  try {
    return window.localStorage.getItem(KITCHEN_SOUND_STORAGE_KEY) !== "false";
  } catch {
    return true;
  }
}

export function getAudioUnlockState(): { unlocked: boolean; blocked: boolean } {
  return { unlocked: audioUnlocked, blocked: audioBlocked };
}

export function subscribeAudioUnlockState(listener: () => void): () => void {
  stateListeners.add(listener);
  return () => {
    stateListeners.delete(listener);
  };
}

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) audioCtx = new Ctor();
  return audioCtx;
}

function getAlertAudio(): HTMLAudioElement | null {
  if (typeof window === "undefined" || typeof Audio === "undefined") return null;
  if (!alertAudio) {
    alertAudio = new Audio(ORDER_ALERT_SOUND_URL);
    alertAudio.preload = "auto";
    alertAudio.volume = 1.0;
  }
  return alertAudio;
}

/** Call on user interaction (click/touch/keydown) so browser autoplay allows order alerts. */
export async function unlockNotificationSound(options?: { replayMissed?: boolean }): Promise<boolean> {
  if (unlockInFlight) {
    return unlockInFlight;
  }

  unlockInFlight = (async () => {
    let ctxOk = false;
    let elemOk = false;

    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === "suspended") {
        try {
          await ctx.resume();
        } catch {
          // Ignore resume rejection outside user gesture.
        }
      }
      ctxOk = ctx.state === "running";
    }

    const audio = getAlertAudio();
    if (audio) {
      if (audioUnlocked) {
        elemOk = true;
      } else if (audio.paused) {
        try {
          audio.muted = true;
          await audio.play();
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
          elemOk = true;
        } catch {
          audio.muted = false;
        }
      }
    }

    if (ctxOk || elemOk) {
      const shouldReplayMissed =
        options?.replayMissed !== false &&
        hasMissedBlockedAlert &&
        isNotificationSoundEnabled();
      hasMissedBlockedAlert = false;
      audioUnlocked = true;
      audioBlocked = false;
      notifyStateListeners();
      if (shouldReplayMissed) {
        void playOrderAlertSound();
      }
      return true;
    }
    return false;
  })();

  try {
    return await unlockInFlight;
  } finally {
    unlockInFlight = null;
  }
}

function beep(ctx: AudioContext, startAt: number, freq: number, duration: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(0.45, startAt + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration);
}

function playWebAudioChime(): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;
  if (ctx.state === "suspended") {
    void ctx.resume().catch(() => {});
  }
  if (ctx.state !== "running") return false;

  const now = ctx.currentTime;
  const pattern = [
    [0, 659.25, 0.28],
    [0.14, 830.61, 0.3],
    [0.28, 987.77, 0.34],
    [0.42, 1318.51, 0.55],
    [1.05, 659.25, 0.28],
    [1.19, 830.61, 0.3],
    [1.33, 987.77, 0.34],
    [1.47, 1318.51, 0.6],
  ];
  for (const [offset, freq, dur] of pattern) {
    beep(ctx, now + offset, freq, dur);
  }
  return true;
}

/** Play restaurant order ringtone (WAV file first, WebAudio chime fallback). */
export async function playOrderAlertSound(options?: { force?: boolean }): Promise<boolean> {
  if (!options?.force && !isNotificationSoundEnabled()) {
    return false;
  }

  const audio = getAlertAudio();
  if (audio) {
    try {
      if (!audio.paused) {
        audio.pause();
      }
      audio.muted = false;
      audio.volume = 1.0;
      audio.currentTime = 0;
      await audio.play();
      hasMissedBlockedAlert = false;
      audioUnlocked = true;
      audioBlocked = false;
      notifyStateListeners();
      return true;
    } catch (err) {
      const errorName = err instanceof Error ? err.name : "";
      if (errorName === "AbortError") {
        // Interrupted by a newer play request; let the newer playback succeed without marking blocked.
        return false;
      }
      // Fallback to WebAudio if <audio> play is blocked or unsupported.
    }
  }

  const webAudioPlayed = playWebAudioChime();
  if (webAudioPlayed) {
    hasMissedBlockedAlert = false;
    audioUnlocked = true;
    audioBlocked = false;
    notifyStateListeners();
    return true;
  }

  hasMissedBlockedAlert = true;
  audioBlocked = true;
  notifyStateListeners();
  return false;
}

/** Attach user-gesture listeners until browser audio playback is unlocked. */
export function registerAudioUnlockListeners(): () => void {
  if (typeof window === "undefined" || audioUnlocked) return () => {};

  const events: Array<keyof WindowEventMap> = ["pointerdown", "touchstart", "click", "keydown"];
  const handleUnlock = () => {
    void unlockNotificationSound().then((ok) => {
      if (ok) {
        events.forEach((evt) => window.removeEventListener(evt, handleUnlock));
      }
    });
  };

  events.forEach((evt) => window.addEventListener(evt, handleUnlock, { passive: true }));
  return () => {
    events.forEach((evt) => window.removeEventListener(evt, handleUnlock));
  };
}

export function resetNotificationSoundForTesting(): void {
  audioCtx = null;
  alertAudio = null;
  audioUnlocked = false;
  audioBlocked = false;
  hasMissedBlockedAlert = false;
  unlockInFlight = null;
  stateListeners.clear();
}
