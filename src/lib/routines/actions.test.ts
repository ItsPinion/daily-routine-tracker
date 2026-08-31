import { describe, expect, it } from "vitest";
import { createDailyTaskInstance } from "@/lib/data-model";
import { appDataSchema, createDemoData, createEmptyData } from "@/lib/storage";
import {
  createRoutineInData,
  deleteRoutineInData,
  moveRoutineTaskInData,
  updateRoutineInData,
} from "./actions";

const now = new Date("2026-08-26T10:00:00.000Z");

function sequentialIds() {
  let index = 0;
  return (prefix: string) => `${prefix}_${++index}`;
}

function attachPlan(data: ReturnType<typeof createDemoData>, instanceId: string) {
  const routine = data.routines[0];
  data.dailyPlans.push({
    id: `plan_${instanceId}`,
    date: "2026-08-26",
    source: "routine",
    routineId: routine.id,
    routineName: routine.name,
    routineUpdatedAt: routine.updatedAt,
    routineVersionId: null,
    routineVersionNumber: null,
    routineVersionName: null,
    generatedAt: now.toISOString(),
    taskInstanceIds: [instanceId],
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  });
}

describe("routine actions", () => {
  it("creates a complete routine from a template with valid relationships", () => {
    const data = createEmptyData(now);
    const created = createRoutineInData(
      data,
      {
        templateId: "college",
        name: "My college day",
        description: "A tailored weekday",
        dayType: "weekday",
        customDays: [],
        isActive: true,
        color: "#5b5bd6",
      },
      { now, createId: sequentialIds() },
    );

    expect(created.tasks).toHaveLength(8);
    expect(created.tasks.every((task) => task.routineId === created.routine.id)).toBe(true);
    expect(created.tasks.every((task) => task.recurrence?.daysOfWeek.join() === "1,2,3,4,5")).toBe(true);
    expect(data.settings.defaultRoutineId).toBe(created.routine.id);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("does not mutate historical snapshots when a routine is edited", () => {
    const data = createDemoData(now);
    const routine = data.routines[0];
    const task = data.routineTasks[0];
    data.dailyTaskInstances.push(
      createDailyTaskInstance({
        task,
        routine,
        date: "2026-08-26",
        now,
        id: "history_1",
      }),
    );
    attachPlan(data, "history_1");

    updateRoutineInData(
      data,
      routine.id,
      {
        name: "Renamed routine",
        description: "Changed",
        dayType: "weekend",
        customDays: [],
        isActive: true,
        color: "#27856a",
      },
      { now },
    );

    expect(data.dailyTaskInstances[0].snapshot.routineName).toBe("College day");
    expect(data.dailyTaskInstances[0].snapshot.title).toBe("Wake up & reset");
  });

  it("deletes live routine templates while retaining valid historical records", () => {
    const data = createDemoData(now);
    const routine = data.routines[0];
    const task = data.routineTasks[0];
    data.dailyTaskInstances.push(
      createDailyTaskInstance({
        task,
        routine,
        date: "2026-08-26",
        now,
        id: "history_1",
      }),
    );
    attachPlan(data, "history_1");

    deleteRoutineInData(data, routine.id);

    expect(data.routines).toHaveLength(0);
    expect(data.routineTasks).toHaveLength(0);
    expect(data.dailyTaskInstances).toHaveLength(1);
    expect(data.dailyTaskInstances[0].snapshot.routineName).toBe("College day");
    expect(data.settings.defaultRoutineId).toBeNull();
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("reorders tasks and normalizes their order values", () => {
    const data = createDemoData(now);
    const ordered = [...data.routineTasks].sort((a, b) => a.order - b.order);
    const firstId = ordered[0].id;
    const secondId = ordered[1].id;

    moveRoutineTaskInData(data, secondId, "up", { now });

    const reordered = [...data.routineTasks].sort((a, b) => a.order - b.order);
    expect(reordered[0].id).toBe(secondId);
    expect(reordered[1].id).toBe(firstId);
    expect(reordered.map((task) => task.order)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
});
