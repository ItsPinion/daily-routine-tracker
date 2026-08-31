import { describe, expect, it } from "vitest";
import { appDataSchema, createDemoData } from "@/lib/storage";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  missDailyTaskInData,
  pauseDailyTaskInData,
  postponeDailyTaskInData,
  rescheduleDailyTaskInData,
  saveTaskProgressInData,
  skipDailyTaskInData,
  startDailyTaskInData,
  transitionDailyTaskInData,
} from "./actions";
import { getDailyPlanMetrics } from "./metrics";
import { isRoutineScheduledForDate, isTaskScheduledForDate } from "./recurrence";

const now = new Date("2026-08-26T10:00:00.000Z");

function sequentialIds() {
  let index = 0;
  return (prefix: string) => `${prefix}_${++index}`;
}

describe("daily planning", () => {
  it("evaluates routine and task recurrence against local calendar dates", () => {
    const data = createDemoData(now);
    const routine = data.routines[0];
    const task = data.routineTasks[0];

    expect(isRoutineScheduledForDate(routine, "2026-08-26")).toBe(true);
    expect(isRoutineScheduledForDate(routine, "2026-08-29")).toBe(false);
    expect(isTaskScheduledForDate(task, "2026-08-26")).toBe(true);
    expect(isTaskScheduledForDate(task, "2026-08-29")).toBe(false);
  });

  it("materializes one immutable daily plan and remains idempotent", () => {
    const data = createDemoData(now);
    const ids = sequentialIds();
    const first = materializeDailyPlanInData(data, "2026-08-26", { now, createId: ids });
    const originalTitle = data.dailyTaskInstances[0].snapshot.title;

    data.routineTasks[0].title = "Changed after generation";
    const second = materializeDailyPlanInData(data, "2026-08-26", { now, createId: ids });

    expect(first.created).toBe(true);
    expect(second.created).toBe(false);
    expect(data.dailyPlans).toHaveLength(1);
    expect(data.dailyTaskInstances).toHaveLength(7);
    expect(data.dailyTaskInstances[0].snapshot.title).toBe(originalTitle);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("supports fast start and completion transitions with an audit history", () => {
    const data = createDemoData(now);
    const transitionIds = sequentialIds();
    materializeDailyPlanInData(data, "2026-08-26", {
      now,
      createId: transitionIds,
    });
    const [first, second] = data.dailyTaskInstances;

    startDailyTaskInData(data, first.id, { now, createId: transitionIds });
    startDailyTaskInData(data, second.id, { now, createId: transitionIds });
    completeDailyTaskInData(data, second.id, { now, createId: transitionIds });

    expect(first.status).toBe("paused");
    expect(second.status).toBe("completed");
    expect(second.progress).toBe(100);
    expect(second.statusHistory.at(-1)?.toStatus).toBe("completed");
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("accounts only active execution segments across pause and resume", () => {
    const data = createDemoData(now);
    const ids = sequentialIds();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId: ids });
    const task = data.dailyTaskInstances[0];

    startDailyTaskInData(data, task.id, {
      now: new Date("2026-08-26T10:00:00.000Z"),
      createId: ids,
    });
    pauseDailyTaskInData(data, task.id, {
      now: new Date("2026-08-26T10:30:00.000Z"),
      createId: ids,
    });
    startDailyTaskInData(data, task.id, {
      now: new Date("2026-08-26T10:40:00.000Z"),
      createId: ids,
    });
    completeDailyTaskInData(data, task.id, {
      now: new Date("2026-08-26T11:00:00.000Z"),
      createId: ids,
    });

    expect(task.actualDuration).toBe(50);
    expect(task.status).toBe("completed");
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("stores quantity-based partial completion instead of forcing a checkbox", () => {
    const data = createDemoData(now);
    const ids = sequentialIds();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId: ids });
    const quantityTask = data.dailyTaskInstances.find(
      (instance) => instance.snapshot.type === "quantity",
    )!;

    saveTaskProgressInData(
      data,
      quantityTask.id,
      { progress: 60, actualValue: 6, actualDuration: 42, notes: "Six solid problems" },
      { now, createId: ids },
    );

    expect(quantityTask.status).toBe("partially_completed");
    expect(quantityTask.actualValue).toBe(6);
    expect(quantityTask.progress).toBe(60);
    expect(quantityTask.notes).toBe("Six solid problems");
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("persists skip, miss, and same-day postpone outcomes", () => {
    const data = createDemoData(now);
    const ids = sequentialIds();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId: ids });
    const [skipped, missed, postponed] = data.dailyTaskInstances;
    const originalStart = postponed.snapshot.scheduledStart;

    skipDailyTaskInData(data, skipped.id, "Schedule conflict", { now, createId: ids });
    missDailyTaskInData(data, missed.id, { now, createId: ids });
    postponeDailyTaskInData(data, postponed.id, "16:00", "17:00", {
      now,
      createId: ids,
    });

    expect(skipped.status).toBe("skipped");
    expect(skipped.skipReason).toBe("Schedule conflict");
    expect(missed.status).toBe("missed");
    expect(postponed.scheduledStartOverride).toBe("16:00");
    expect(postponed.snapshot.scheduledStart).toBe(originalStart);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("reschedules by preserving the source and creating a linked destination instance", () => {
    const data = createDemoData(now);
    const ids = sequentialIds();
    materializeDailyPlanInData(data, "2026-08-26", { now, createId: ids });
    const original = data.dailyTaskInstances[0];

    const result = rescheduleDailyTaskInData(
      data,
      original.id,
      { date: "2026-08-29", scheduledStart: "10:00", scheduledEnd: "10:30" },
      { now, createId: ids },
    );

    expect(result.original.status).toBe("rescheduled");
    expect(result.original.rescheduledTo).toBe("2026-08-29");
    expect(result.replacement.rescheduledFromInstanceId).toBe(original.id);
    expect(result.replacement.date).toBe("2026-08-29");
    expect(result.replacement.scheduledStartOverride).toBe("10:00");
    expect(data.dailyPlans.find((plan) => plan.date === "2026-08-29")?.source).toBe("manual");
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("derives dashboard metrics only from persisted daily instances", () => {
    const data = createDemoData(now);
    materializeDailyPlanInData(data, "2026-08-26", {
      now,
      createId: sequentialIds(),
    });
    const [first, second] = data.dailyTaskInstances;
    completeDailyTaskInData(data, first.id, { now, createId: sequentialIds() });
    transitionDailyTaskInData(data, second.id, "partially_completed", {
      now,
      createId: sequentialIds(),
      progress: 50,
    });

    const metrics = getDailyPlanMetrics(
      data,
      "2026-08-26",
      new Date("2026-08-26T18:30:00"),
    );

    expect(metrics.completed).toHaveLength(1);
    expect(metrics.partial).toHaveLength(1);
    expect(metrics.missed).toHaveLength(2);
    expect(metrics.upcoming[0].snapshot.title).toBe("DSA practice");
    expect(metrics.progressPercentage).toBe(21);
    expect(metrics.plannedMinutes).toBe(605);
  });
});
