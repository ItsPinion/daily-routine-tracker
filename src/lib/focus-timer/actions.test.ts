import { describe, expect, it } from "vitest";
import { materializeDailyPlanInData } from "@/lib/daily";
import { appDataSchema, createDemoData } from "@/lib/storage";
import {
  completeFocusTimerInData,
  getFocusTimerElapsedSeconds,
  pauseFocusTimerInData,
  resumeFocusTimerInData,
  startFocusTimerInData,
  stopFocusTimerInData,
} from "./actions";

const base = new Date("2026-08-26T10:00:00.000Z");

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

function setup() {
  const data = createDemoData(base);
  const createId = ids();
  materializeDailyPlanInData(data, "2026-08-26", {
    now: base,
    createId,
  });
  return { data, createId };
}

describe("focus timer", () => {
  it("starts one persistent timer from a daily task", () => {
    const { data, createId } = setup();
    const task = data.dailyTaskInstances[0];

    const timer = startFocusTimerInData(data, task.id, {
      now: base,
      createId,
    });

    expect(timer.instanceId).toBe(task.id);
    expect(timer.status).toBe("running");
    expect(task.status).toBe("in_progress");
    expect(getFocusTimerElapsedSeconds(timer, new Date("2026-08-26T10:00:30.000Z"))).toBe(30);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("pauses, resumes, stops, and settles actual task duration", () => {
    const { data, createId } = setup();
    const task = data.dailyTaskInstances[0];
    startFocusTimerInData(data, task.id, { now: base, createId });

    const paused = pauseFocusTimerInData(data, {
      now: new Date("2026-08-26T10:01:00.000Z"),
      createId,
    });
    expect(paused.status).toBe("paused");
    expect(paused.accumulatedSeconds).toBe(60);
    expect(task.status).toBe("paused");
    expect(task.actualDuration).toBe(1);
    expect(getFocusTimerElapsedSeconds(paused, new Date("2026-08-26T10:02:00.000Z"))).toBe(60);

    resumeFocusTimerInData(data, {
      now: new Date("2026-08-26T10:02:00.000Z"),
      createId,
    });
    stopFocusTimerInData(data, {
      now: new Date("2026-08-26T10:03:00.000Z"),
      createId,
    });

    expect(data.focusTimer).toBeNull();
    expect(task.status).toBe("pending");
    expect(task.actualDuration).toBe(2);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("completes the timed task and records the final active segment", () => {
    const { data, createId } = setup();
    const task = data.dailyTaskInstances[0];
    startFocusTimerInData(data, task.id, { now: base, createId });

    completeFocusTimerInData(data, {
      now: new Date("2026-08-26T10:02:00.000Z"),
      createId,
    });

    expect(data.focusTimer).toBeNull();
    expect(task.status).toBe("completed");
    expect(task.actualDuration).toBe(2);
    expect(task.progress).toBe(100);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("pauses the previous task when a new focus timer starts", () => {
    const { data, createId } = setup();
    const first = data.dailyTaskInstances[0];
    const second = data.dailyTaskInstances[1];
    startFocusTimerInData(data, first.id, { now: base, createId });

    startFocusTimerInData(data, second.id, {
      now: new Date("2026-08-26T10:00:30.000Z"),
      createId,
    });

    expect(first.status).toBe("paused");
    expect(first.actualDuration).toBe(0.5);
    expect(second.status).toBe("in_progress");
    expect(data.focusTimer?.instanceId).toBe(second.id);
    expect(data.dailyTaskInstances.filter((instance) => instance.status === "in_progress")).toHaveLength(1);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });
});
