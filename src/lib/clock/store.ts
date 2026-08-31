/**
 * A single application-wide clock.
 *
 * Every screen used to own a `useState<Date | null>(null)` clock that was filled
 * in by an effect after mount. That produced one placeholder render on every
 * navigation, which is exactly the flash the application must never show. The
 * clock therefore lives outside React: it keeps ticking while the user moves
 * between pages, so a freshly mounted screen can read the current time during
 * its very first render.
 *
 * Values are quantized to the interval a consumer asks for, so a screen that
 * only cares about minutes keeps a stable `Date` reference (and stable memo
 * results) between minute boundaries.
 */

export const CLOCK_SECOND = 1_000;
export const CLOCK_MINUTE = 60_000;

type ClockListener = () => void;

const listeners = new Map<number, Set<ClockListener>>();
const snapshots = new Map<number, Date>();

let masterTimer: ReturnType<typeof setInterval> | null = null;
/**
 * Stays `false` until the first subscriber attaches on the client, so server
 * rendering and hydration agree on an empty clock.
 */
let isRunning = false;

function bucketFor(intervalMs: number, timestamp: number) {
  return Math.floor(timestamp / intervalMs) * intervalMs;
}

function snapshotFor(intervalMs: number, timestamp: number) {
  const bucket = bucketFor(intervalMs, timestamp);
  const cached = snapshots.get(intervalMs);
  if (cached && cached.getTime() === bucket) return cached;
  const next = new Date(bucket);
  snapshots.set(intervalMs, next);
  return next;
}

function tick() {
  const timestamp = Date.now();
  for (const [intervalMs, intervalListeners] of listeners) {
    const previous = snapshots.get(intervalMs);
    const current = snapshotFor(intervalMs, timestamp);
    if (previous === current) continue;
    for (const listener of intervalListeners) listener();
  }
}

function startMasterTimer() {
  if (masterTimer !== null) return;
  masterTimer = setInterval(tick, CLOCK_SECOND);
}

function stopMasterTimer() {
  if (masterTimer === null) return;
  clearInterval(masterTimer);
  masterTimer = null;
}

/**
 * Current time rounded down to `intervalMs`, or `null` before the clock has
 * started (server render and hydration).
 */
export function readClock(intervalMs: number): Date | null {
  if (!isRunning) return null;
  return snapshotFor(intervalMs, Date.now());
}

export function subscribeToClock(intervalMs: number, listener: ClockListener) {
  const wasRunning = isRunning;
  isRunning = true;

  const intervalListeners = listeners.get(intervalMs) ?? new Set<ClockListener>();
  intervalListeners.add(listener);
  listeners.set(intervalMs, intervalListeners);
  startMasterTimer();

  // The first subscriber turns the clock on, which changes every snapshot.
  if (!wasRunning) {
    for (const others of listeners.values()) {
      for (const other of others) other();
    }
  }

  return () => {
    intervalListeners.delete(listener);
    if (intervalListeners.size === 0) listeners.delete(intervalMs);
    if (listeners.size === 0) stopMasterTimer();
  };
}
