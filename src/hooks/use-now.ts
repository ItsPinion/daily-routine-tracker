"use client";

import { useCallback, useSyncExternalStore } from "react";
import { CLOCK_SECOND, readClock, subscribeToClock } from "@/lib/clock";

function getServerSnapshot() {
  return null;
}

/**
 * Reads the shared application clock.
 *
 * The returned `Date` only changes once per `intervalMs`, and it is already
 * available on the first render of a screen once the clock is running, so
 * navigating between pages never renders an empty placeholder frame.
 *
 * It is `null` only during server rendering and the initial hydration pass.
 */
export function useNow(intervalMs: number = CLOCK_SECOND): Date | null {
  const subscribe = useCallback(
    (listener: () => void) => subscribeToClock(intervalMs, listener),
    [intervalMs],
  );
  const getSnapshot = useCallback(() => readClock(intervalMs), [intervalMs]);

  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
