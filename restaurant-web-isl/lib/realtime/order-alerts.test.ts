import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

// Minimal browser environment globals before importing client modules.
const storage = new Map<string, string>();
const windowListeners = new Map<string, Set<(event: unknown) => void>>();
const documentListeners = new Map<string, Set<(event: unknown) => void>>();
const dispatchedEvents: Array<{ type: string; detail?: unknown }> = [];

class FakeAudio {
  static instances: FakeAudio[] = [];
  static shouldBlockAutoplay = false;
  static shouldFailPlay = false;
  static shouldThrowAbortOnce = false;

  src: string;
  preload = "";
  volume = 1;
  muted = false;
  paused = true;
  currentTime = 0;
  playCalls = 0;
  audiblePlayCalls = 0;
  pauseCalls = 0;

  constructor(src = "") {
    this.src = src;
    FakeAudio.instances.push(this);
  }

  async play() {
    this.playCalls += 1;
    if (FakeAudio.shouldBlockAutoplay) {
      const err = new Error("play() failed because the user didn't interact with the document first.");
      err.name = "NotAllowedError";
      throw err;
    }
    if (FakeAudio.shouldThrowAbortOnce) {
      FakeAudio.shouldThrowAbortOnce = false;
      const err = new Error("The play() request was interrupted.");
      err.name = "AbortError";
      throw err;
    }
    if (FakeAudio.shouldFailPlay) {
      throw new Error("Audio decode failed");
    }
    this.paused = false;
    if (!this.muted) {
      this.audiblePlayCalls += 1;
    }
  }

  pause() {
    this.paused = true;
    this.pauseCalls += 1;
  }
}

class FakeOscillator {
  type = "sine";
  frequency = { value: 0 };
  startedAt: number[] = [];
  stoppedAt: number[] = [];
  connect() {}
  start(when = 0) {
    this.startedAt.push(when);
  }
  stop(when = 0) {
    this.stoppedAt.push(when);
  }
}

class FakeGain {
  gain = {
    setValueAtTime() {},
    linearRampToValueAtTime() {},
    exponentialRampToValueAtTime() {},
  };
  connect() {}
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = [];
  static initialState: "running" | "suspended" = "suspended";
  static allowResume = true;

  state: "running" | "suspended";
  currentTime = 0;
  oscillators: FakeOscillator[] = [];

  constructor() {
    this.state = FakeAudioContext.initialState;
    FakeAudioContext.instances.push(this);
  }

  async resume() {
    if (FakeAudioContext.allowResume) {
      this.state = "running";
    }
  }

  createOscillator() {
    const osc = new FakeOscillator();
    this.oscillators.push(osc);
    return osc;
  }

  createGain() {
    return new FakeGain();
  }

  get destination() {
    return {};
  }
}

class FakeCustomEvent {
  type: string;
  detail: unknown;
  constructor(type: string, init?: { detail?: unknown }) {
    this.type = type;
    this.detail = init?.detail;
  }
}

const fakeWindow = {
  localStorage: {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => {
      storage.set(key, value);
    },
    removeItem: (key: string) => {
      storage.delete(key);
    },
  },
  AudioContext: FakeAudioContext,
  addEventListener(type: string, fn: (event: unknown) => void) {
    if (!windowListeners.has(type)) windowListeners.set(type, new Set());
    windowListeners.get(type)!.add(fn);
  },
  removeEventListener(type: string, fn: (event: unknown) => void) {
    windowListeners.get(type)?.delete(fn);
  },
  dispatchEvent(event: { type: string; detail?: unknown }) {
    dispatchedEvents.push(event);
    windowListeners.get(event.type)?.forEach((fn) => fn(event));
    return true;
  },
  setInterval: globalThis.setInterval.bind(globalThis),
  clearInterval: globalThis.clearInterval.bind(globalThis),
};

const fakeDocument = {
  visibilityState: "visible" as "visible" | "hidden",
  head: { appendChild() {} },
  createElement: () => ({ appendChild() {}, style: {} }),
  createTextNode: () => ({}),
  getElementsByTagName: () => [{ appendChild() {} }],
  addEventListener(type: string, fn: (event: unknown) => void) {
    if (!documentListeners.has(type)) documentListeners.set(type, new Set());
    documentListeners.get(type)!.add(fn);
  },
  removeEventListener(type: string, fn: (event: unknown) => void) {
    documentListeners.get(type)?.delete(fn);
  },
  dispatchEvent(event: { type: string }) {
    documentListeners.get(event.type)?.forEach((fn) => fn(event));
    return true;
  },
};

Object.assign(globalThis, {
  window: fakeWindow,
  document: fakeDocument,
  localStorage: fakeWindow.localStorage,
  Audio: FakeAudio,
  CustomEvent: FakeCustomEvent,
});

const soundMod = await import("./notification-sound");
const alertsMod = await import("./order-alerts");
const socketMod = await import("./order-socket");

function resetEnv() {
  storage.clear();
  dispatchedEvents.length = 0;
  FakeAudio.instances.length = 0;
  FakeAudioContext.instances.length = 0;
  FakeAudio.shouldBlockAutoplay = false;
  FakeAudio.shouldFailPlay = false;
  FakeAudio.shouldThrowAbortOnce = false;
  FakeAudioContext.initialState = "suspended";
  FakeAudioContext.allowResume = true;
  fakeDocument.visibilityState = "visible";
  soundMod.resetNotificationSoundForTesting();
  alertsMod.clearAlertedOrders();
}

test("order alert WAV asset exists and has valid RIFF/WAVE header", () => {
  const wavPath = path.join(process.cwd(), "public/sounds/order-alert.wav");
  assert.equal(fs.existsSync(wavPath), true, "public/sounds/order-alert.wav should exist");
  const buf = fs.readFileSync(wavPath);
  assert.ok(buf.length > 50_000, "WAV file should contain audible audio samples");
  assert.equal(buf.subarray(0, 4).toString("ascii"), "RIFF");
  assert.equal(buf.subarray(8, 12).toString("ascii"), "WAVE");
});

test("plays sound every time a new order arrives via Socket.IO order.created", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  assert.ok(audio, "Audio element should be initialized");
  assert.equal(audio.src, "/sounds/order-alert.wav");

  const startAudibleCalls = audio.audiblePlayCalls;

  const orders = [
    { id: "ord-1", orderNumber: "DHF-101" },
    { id: "ord-2", orderNumber: "DHF-102" },
    { id: "ord-3", orderNumber: "DHF-103" },
  ];

  for (const order of orders) {
    const alerted = alertsMod.notifyOrderEvent(
      {
        type: "order.created",
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          tenantId: "dharfar",
          userId: "cust-1",
          restaurantId: "rest-1",
          status: "PENDING",
          paymentStatus: "PENDING",
          total: 250,
          orderType: "DELIVERY",
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
        emittedAt: new Date().toISOString(),
      },
      "New kitchen order",
    );
    assert.equal(alerted, true);
  }

  await new Promise((r) => setTimeout(r, 10));

  assert.equal(audio.audiblePlayCalls - startAudibleCalls, 3);
  assert.equal(dispatchedEvents.filter((e) => e.type === "dharfar:order-notification").length, 3);
});

test("ignores non-creation order events so status updates do not ring", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;

  for (const type of ["order.accepted", "order.preparing", "order.ready", "order.delivered", "order.cancelled"] as const) {
    const alerted = alertsMod.notifyOrderEvent({
      type,
      order: {
        id: "ord-status-1",
        orderNumber: "DHF-200",
        tenantId: "dharfar",
        userId: "cust-1",
        restaurantId: "rest-1",
        status: "PREPARING",
        paymentStatus: "PAID",
        total: 300,
        orderType: "DELIVERY",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      emittedAt: new Date().toISOString(),
    });
    assert.equal(alerted, false);
  }

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(audio.audiblePlayCalls, before);
});

test("deduplicates when both Socket.IO and polling observe the same order", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;

  alertsMod.notifyOrderEvent({
    type: "order.created",
    order: {
      id: "ord-dedup-1",
      orderNumber: "DHF-301",
      tenantId: "dharfar",
      userId: "cust-1",
      restaurantId: "rest-1",
      status: "PENDING",
      paymentStatus: "PENDING",
      total: 199,
      orderType: "DELIVERY",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    emittedAt: new Date().toISOString(),
  });

  const secondAlert = alertsMod.notifyNewOrderAlert(
    { id: "ord-dedup-1", orderNumber: "DHF-301", restaurantId: "rest-1" },
    "New kitchen order",
  );
  assert.equal(secondAlert, false);

  await new Promise((r) => setTimeout(r, 10));
  assert.equal(audio.audiblePlayCalls - before, 1);
});

test("polling fallback seeds initial backlog and rings for every new order even starting from 0", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;

  const pollQueue: Array<Array<{ id: string; orderNumber: string }>> = [
    [], // initial poll: 0 pending orders!
    [{ id: "ord-poll-1", orderNumber: "DHF-401" }], // 1st order arrives while New column was empty
    [
      { id: "ord-poll-1", orderNumber: "DHF-401" },
      { id: "ord-poll-2", orderNumber: "DHF-402" },
    ], // 2nd order arrives
  ];
  let idx = 0;

  const stop = alertsMod.startPendingOrderPoller({
    fetchPending: async () => pollQueue[Math.min(idx++, pollQueue.length - 1)],
    label: "New kitchen order",
    intervalMs: 25,
  });

  await new Promise((r) => setTimeout(r, 90));
  stop();

  assert.equal(audio.audiblePlayCalls - before, 2);
});

test("handles browser autoplay block, surfaces blocked state, and unlocks on user gesture", async () => {
  resetEnv();
  FakeAudio.shouldBlockAutoplay = true;
  FakeAudioContext.allowResume = false;

  const cleanup = soundMod.registerAudioUnlockListeners();
  const playedWhileBlocked = await soundMod.playOrderAlertSound();
  assert.equal(playedWhileBlocked, false);
  assert.equal(soundMod.getAudioUnlockState().blocked, true);

  // User taps/clicks anywhere -> browser allows audio playback
  FakeAudio.shouldBlockAutoplay = false;
  FakeAudioContext.allowResume = true;
  fakeWindow.dispatchEvent({ type: "pointerdown" });
  await new Promise((r) => setTimeout(r, 10));

  assert.equal(soundMod.getAudioUnlockState().blocked, false);
  assert.equal(soundMod.getAudioUnlockState().unlocked, true);

  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;
  const playedAfterUnlock = await soundMod.playOrderAlertSound();
  assert.equal(playedAfterUnlock, true);
  assert.equal(audio.audiblePlayCalls - before, 1);
  cleanup();
});

test("respects mute setting unless forced via Test Sound", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;

  storage.set(soundMod.KITCHEN_SOUND_STORAGE_KEY, "false");
  const mutedResult = await soundMod.playOrderAlertSound();
  assert.equal(mutedResult, false);
  assert.equal(audio.audiblePlayCalls, before);

  const forcedResult = await soundMod.playOrderAlertSound({ force: true });
  assert.equal(forcedResult, true);
  assert.equal(audio.audiblePlayCalls - before, 1);
});

test("falls back to WebAudio chime if HTMLAudio playback fails", async () => {
  resetEnv();
  FakeAudio.shouldFailPlay = true;
  FakeAudioContext.initialState = "running";
  await soundMod.unlockNotificationSound();

  const ctx = FakeAudioContext.instances[0];
  const oscBefore = ctx.oscillators.length;

  const played = await soundMod.playOrderAlertSound();
  assert.equal(played, true);
  assert.ok(ctx.oscillators.length > oscBefore, "WebAudio fallback should schedule chime oscillators");
});

test("socket client disables withCredentials for cross-origin wildcard CORS compatibility", () => {
  const sock = socketMod.getOrderSocket();
  try {
    assert.equal((sock.io.opts as { withCredentials?: boolean }).withCredentials, false);
  } finally {
    sock.close();
  }
});

test("replays missed blocked alert automatically when user later taps anywhere", async () => {
  resetEnv();
  FakeAudio.shouldBlockAutoplay = true;
  FakeAudioContext.allowResume = false;

  const cleanup = soundMod.registerAudioUnlockListeners();
  const blocked = await soundMod.playOrderAlertSound();
  assert.equal(blocked, false);
  assert.equal(soundMod.getAudioUnlockState().blocked, true);

  // User taps anywhere on screen -> unlocks AND replays missed alert automatically
  FakeAudio.shouldBlockAutoplay = false;
  FakeAudioContext.allowResume = true;
  fakeWindow.dispatchEvent({ type: "pointerdown" });
  await new Promise((r) => setTimeout(r, 15));

  const audio = FakeAudio.instances[0];
  assert.equal(soundMod.getAudioUnlockState().blocked, false);
  assert.equal(audio.audiblePlayCalls, 1);
  cleanup();
});

test("unlockNotificationSound({ replayMissed: false }) prevents double-play when caller plays Test/Enable Sound", async () => {
  resetEnv();
  FakeAudio.shouldBlockAutoplay = true;
  FakeAudioContext.allowResume = false;

  await soundMod.playOrderAlertSound();
  assert.equal(soundMod.getAudioUnlockState().blocked, true);

  FakeAudio.shouldBlockAutoplay = false;
  FakeAudioContext.allowResume = true;
  await soundMod.unlockNotificationSound({ replayMissed: false });
  await soundMod.playOrderAlertSound({ force: true });

  const audio = FakeAudio.instances[0];
  assert.equal(audio.audiblePlayCalls, 1);
});

test("coalesces concurrent unlockNotificationSound calls from pointerdown+click into one silent unlock", async () => {
  resetEnv();
  const [r1, r2, r3] = await Promise.all([
    soundMod.unlockNotificationSound(),
    soundMod.unlockNotificationSound(),
    soundMod.unlockNotificationSound(),
  ]);

  const audio = FakeAudio.instances[0];
  assert.equal(r1, true);
  assert.equal(r2, true);
  assert.equal(r3, true);
  assert.equal(audio.playCalls, 1);
  assert.equal(audio.audiblePlayCalls, 0);
});

test("handles rapid back-to-back orders without marking audio blocked on AbortError", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];

  await soundMod.playOrderAlertSound();
  assert.equal(audio.paused, false);

  // Second order arrives while first audio is still playing -> pauses cleanly before replay
  const pauseBefore = audio.pauseCalls;
  await soundMod.playOrderAlertSound();
  assert.equal(audio.pauseCalls - pauseBefore, 1);
  assert.equal(audio.audiblePlayCalls, 2);

  // AbortError should not falsely surface blocked state
  FakeAudio.shouldThrowAbortOnce = true;
  const abortRes = await soundMod.playOrderAlertSound();
  assert.equal(abortRes, false);
  assert.equal(soundMod.getAudioUnlockState().blocked, false);
});

test("initial poll swallows old backlog but rings for brand-new orders created during mount", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;

  const oldIso = new Date(Date.now() - 10 * 60_000).toISOString();
  const freshIso = new Date().toISOString();

  const stop = alertsMod.startPendingOrderPoller({
    fetchPending: async () => [
      { id: "ord-old-1", orderNumber: "DHF-OLD", createdAt: oldIso },
      { id: "ord-fresh-1", orderNumber: "DHF-NEW", createdAt: freshIso },
    ],
    label: "New kitchen order",
    intervalMs: 5000,
  });

  await new Promise((r) => setTimeout(r, 15));
  stop();

  assert.equal(audio.audiblePlayCalls - before, 1);
  assert.equal(alertsMod.hasOrderBeenAlerted("ord-old-1"), true);
  assert.equal(alertsMod.hasOrderBeenAlerted("ord-fresh-1"), true);
});

test("visibilitychange polls immediately on wake-from-sleep and rings for new orders", async () => {
  resetEnv();
  await soundMod.unlockNotificationSound();
  const audio = FakeAudio.instances[0];
  const before = audio.audiblePlayCalls;

  let returnNewOrder = false;
  const stop = alertsMod.startPendingOrderPoller({
    fetchPending: async () =>
      returnNewOrder ? [{ id: "ord-wake-1", orderNumber: "DHF-WAKE" }] : [],
    label: "New restaurant order",
    intervalMs: 60_000,
  });

  await new Promise((r) => setTimeout(r, 15));
  assert.equal(audio.audiblePlayCalls - before, 0);

  returnNewOrder = true;
  fakeDocument.visibilityState = "visible";
  fakeDocument.dispatchEvent({ type: "visibilitychange" });
  await new Promise((r) => setTimeout(r, 15));
  stop();

  assert.equal(audio.audiblePlayCalls - before, 1);
});

test("shouldHandleOrderEventForUser scopes by restaurantId first, then tenantId", () => {
  const sampleEvent = {
    type: "order.created" as const,
    order: {
      id: "ord-scope-1",
      orderNumber: "DHF-900",
      tenantId: "isoftwarelab-template",
      userId: "cust-1",
      restaurantId: "rest-1",
      status: "PENDING",
      paymentStatus: "PENDING",
      total: 100,
      orderType: "DELIVERY",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    emittedAt: new Date().toISOString(),
  };

  assert.equal(
    alertsMod.shouldHandleOrderEventForUser(sampleEvent, { tenantId: "dharfar", restaurantId: "rest-1" }),
    true,
  );
  assert.equal(
    alertsMod.shouldHandleOrderEventForUser(sampleEvent, { tenantId: "dharfar", restaurantId: "rest-2" }),
    false,
  );
  assert.equal(
    alertsMod.shouldHandleOrderEventForUser(sampleEvent, { tenantId: "dharfar", restaurantId: null }),
    false,
  );
  assert.equal(
    alertsMod.shouldHandleOrderEventForUser(sampleEvent, { tenantId: "isoftwarelab-template", restaurantId: null }),
    true,
  );
});
