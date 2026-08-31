import { describe, expect, it } from "vitest";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  postponeDailyTaskInData,
  rescheduleDailyTaskInData,
  saveTaskProgressInData,
  startDailyTaskInData,
} from "@/lib/daily";
import { appDataSchema, createDemoData } from "@/lib/storage";
import { buildDailyTimeline } from "./build-timeline";

const now = new Date("2026-08-26T10:00:00.000Z");

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

describe("daily timeline model", () => {
  it("keeps planned time separate from same-day schedule adjustments", () => {
    const data = createDemoData(now);
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const task = data.dailyTaskInstances[0];
    postponeDailyTaskInData(data, task.id, "11:00", "11:30", { now, createId });

    const timeline = buildDailyTimeline(data, "2026-08-26", now)!;
    const entry = timeline.entries.find((candidate) => candidate.instance.id === task.id)!;

    expect(entry.plannedStart).toBe(7 * 60);
    expect(entry.effectiveStart).toBe(11 * 60);
    expect(entry.scheduleChanged).toBe(true);
    expect(entry.actualKind).toBe("adjusted");
    expect(task.snapshot.scheduledStart).toBe("07:00");
  });

  it("places recorded execution using actual start and duration", () => {
    const data = createDemoData(now);
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const task = data.dailyTaskInstances[0];
    startDailyTaskInData(data, task.id, {
      now: new Date("2026-08-26T09:10:00"),
      createId,
    });
    completeDailyTaskInData(data, task.id, {
      now: new Date("2026-08-26T09:35:00"),
      createId,
    });

    const timeline = buildDailyTimeline(data, "2026-08-26", now)!;
    const entry = timeline.entries.find((candidate) => candidate.instance.id === task.id)!;

    expect(entry.actualStart).toBe(9 * 60 + 10);
    expect(entry.actualDuration).toBe(25);
    expect(entry.actualEnd).toBe(9 * 60 + 35);
    expect(entry.actualKind).toBe("recorded");
  });

  it("includes partial quantities and linked reschedule markers without breaking integrity", () => {
    const data = createDemoData(now);
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const quantity = data.dailyTaskInstances.find((instance) => instance.snapshot.type === "quantity")!;
    const moved = data.dailyTaskInstances.at(-1)!;
    saveTaskProgressInData(
      data,
      quantity.id,
      { progress: 60, actualValue: 6, actualDuration: 42, notes: "" },
      { now, createId },
    );
    rescheduleDailyTaskInData(
      data,
      moved.id,
      { date: "2026-08-29", scheduledStart: "09:00", scheduledEnd: "09:30" },
      { now, createId },
    );

    const sourceTimeline = buildDailyTimeline(data, "2026-08-26", now)!;
    const movedEntry = sourceTimeline.entries.find((entry) => entry.instance.id === moved.id)!;
    const destination = buildDailyTimeline(data, "2026-08-29", now)!;

    expect(movedEntry.actualKind).toBe("status");
    expect(movedEntry.actualLabel).toBe("Moved to 2026-08-29");
    expect(sourceTimeline.actualMinutes).toBe(42);
    expect(destination.entries[0].effectiveStart).toBe(9 * 60);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });
});
