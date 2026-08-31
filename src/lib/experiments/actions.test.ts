import { describe, expect, it } from "vitest";
import { materializeDailyPlanInData } from "@/lib/daily";
import { appDataSchema, createDemoData } from "@/lib/storage";
import {
  createRoutineVersionInData,
  deleteLatestRoutineVersionInData,
  updateRoutineVersionInData,
} from "./actions";

const now = new Date("2026-08-10T10:00:00");

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

describe("routine experiment actions", () => {
  it("captures frozen snapshots and attributes existing plans by date", () => {
    const data = createDemoData(new Date("2026-08-01T08:00:00"));
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-03", { now, createId });
    const routine = data.routines[0];

    const version = createRoutineVersionInData(
      data,
      routine.id,
      { name: "Baseline", notes: "Original schedule", activeFrom: "2026-08-01" },
      { now, createId },
    );

    expect(version.versionNumber).toBe(1);
    expect(version.taskSnapshots).toHaveLength(7);
    expect(data.dailyPlans[0].routineVersionId).toBe(version.id);

    data.routineTasks[0].title = "Changed later";
    expect(version.taskSnapshots[0].title).toBe("Wake up & reset");
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("closes the previous range and attributes new plans to the next version", () => {
    const data = createDemoData(new Date("2026-08-01T08:00:00"));
    const createId = ids();
    const routine = data.routines[0];
    const first = createRoutineVersionInData(
      data,
      routine.id,
      { name: "v1", notes: "", activeFrom: "2026-08-01" },
      { now, createId },
    );
    materializeDailyPlanInData(data, "2026-08-03", { now, createId });
    data.routineTasks[0].estimatedDuration = 30;
    const second = createRoutineVersionInData(
      data,
      routine.id,
      { name: "v2", notes: "Longer morning", activeFrom: "2026-08-05" },
      { now, createId },
    );
    materializeDailyPlanInData(data, "2026-08-06", { now, createId });

    expect(first.activeTo).toBe("2026-08-04");
    expect(second.versionNumber).toBe(2);
    expect(second.taskSnapshots[0].estimatedDuration).toBe(30);
    expect(data.dailyPlans.find((plan) => plan.date === "2026-08-03")?.routineVersionId).toBe(first.id);
    expect(data.dailyPlans.find((plan) => plan.date === "2026-08-06")?.routineVersionId).toBe(second.id);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("updates labels on attributed plans and safely removes only the latest version", () => {
    const data = createDemoData(new Date("2026-08-01T08:00:00"));
    const createId = ids();
    const routine = data.routines[0];
    const first = createRoutineVersionInData(data, routine.id, { name: "v1", notes: "", activeFrom: "2026-08-01" }, { now, createId });
    const second = createRoutineVersionInData(data, routine.id, { name: "v2", notes: "", activeFrom: "2026-08-05" }, { now, createId });
    materializeDailyPlanInData(data, "2026-08-06", { now, createId });

    updateRoutineVersionInData(data, second.id, { name: "Focused v2", notes: "Updated" }, { now });
    expect(data.dailyPlans[0].routineVersionName).toBe("Focused v2");
    expect(() => deleteLatestRoutineVersionInData(data, first.id, { now })).toThrow(/latest/);

    deleteLatestRoutineVersionInData(data, second.id, { now });
    expect(first.activeTo).toBeNull();
    expect(data.dailyPlans[0].routineVersionId).toBe(first.id);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });
});
