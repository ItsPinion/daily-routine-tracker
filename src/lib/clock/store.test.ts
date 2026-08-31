import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CLOCK_MINUTE, CLOCK_SECOND, readClock, subscribeToClock } from "@/lib/clock";

describe("application clock", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2025-03-04T08:15:30.400Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("reports no time before the first subscriber starts it", () => {
    expect(readClock(CLOCK_SECOND)).toBeNull();
  });

  it("quantizes the current time to the requested interval", () => {
    const unsubscribe = subscribeToClock(CLOCK_SECOND, () => {});

    expect(readClock(CLOCK_SECOND)?.toISOString()).toBe("2025-03-04T08:15:30.000Z");
    expect(readClock(CLOCK_MINUTE)?.toISOString()).toBe("2025-03-04T08:15:00.000Z");

    unsubscribe();
  });

  it("keeps a stable value between ticks and notifies only on a boundary", () => {
    const perSecond = vi.fn();
    const perMinute = vi.fn();
    const unsubscribeSecond = subscribeToClock(CLOCK_SECOND, perSecond);
    const unsubscribeMinute = subscribeToClock(CLOCK_MINUTE, perMinute);

    const initialSecond = readClock(CLOCK_SECOND);
    const initialMinute = readClock(CLOCK_MINUTE);

    vi.advanceTimersByTime(400);
    expect(readClock(CLOCK_SECOND)).toBe(initialSecond);
    expect(perSecond).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1_000);
    expect(readClock(CLOCK_SECOND)).not.toBe(initialSecond);
    expect(perSecond).toHaveBeenCalled();
    expect(readClock(CLOCK_MINUTE)).toBe(initialMinute);
    expect(perMinute).not.toHaveBeenCalled();

    vi.advanceTimersByTime(60_000);
    expect(perMinute).toHaveBeenCalled();
    expect(readClock(CLOCK_MINUTE)).not.toBe(initialMinute);

    unsubscribeSecond();
    unsubscribeMinute();
  });

  it("stays available for screens mounted after an earlier subscriber left", () => {
    subscribeToClock(CLOCK_SECOND, () => {})();

    vi.setSystemTime(new Date("2025-03-04T09:00:00.000Z"));
    expect(readClock(CLOCK_MINUTE)?.toISOString()).toBe("2025-03-04T09:00:00.000Z");
  });
});
