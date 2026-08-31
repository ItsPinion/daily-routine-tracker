import { describe, expect, it } from "vitest";
import { createDailyTaskInstance } from "@/lib/data-model";
import { createDemoData } from "./seed";
import { appDataSchema } from "./schema";

const fixedDate = new Date("2026-08-26T10:00:00.000Z");

function attachDailyPlan(data: ReturnType<typeof createDemoData>, instanceId: string) {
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
    generatedAt: fixedDate.toISOString(),
    taskInstanceIds: [instanceId],
    createdAt: fixedDate.toISOString(),
    updatedAt: fixedDate.toISOString(),
  });
}

describe("application data schema", () => {
  it("accepts the development seed", () => {
    const result = appDataSchema.safeParse(createDemoData(fixedDate));
    expect(result.success).toBe(true);
  });

  it("rejects duplicate stable IDs and impossible calendar dates", () => {
    const duplicateIds = createDemoData(fixedDate);
    duplicateIds.routines.push(structuredClone(duplicateIds.routines[0]));
    expect(appDataSchema.safeParse(duplicateIds).success).toBe(false);

    const invalidDate = createDemoData(fixedDate);
    invalidDate.routineTasks[0].recurrence!.startDate = "2026-02-31";
    expect(appDataSchema.safeParse(invalidDate).success).toBe(false);
  });

  it("requires immutable snapshots on historical daily task instances", () => {
    const data = createDemoData(fixedDate);
    const instance = createDailyTaskInstance({
      task: data.routineTasks[0],
      routine: data.routines[0],
      date: "2026-08-26",
      now: fixedDate,
      id: "instance_test",
    });
    instance.status = "completed";
    instance.progress = 100;
    instance.startedAt = "2026-08-26T07:00:00.000Z";
    instance.completedAt = "2026-08-26T07:20:00.000Z";
    instance.actualDuration = 20;
    instance.statusHistory.push({
      id: "status_completed",
      fromStatus: "pending",
      toStatus: "completed",
      changedAt: "2026-08-26T07:20:00.000Z",
      reason: null,
    });
    data.dailyTaskInstances.push(instance);
    attachDailyPlan(data, instance.id);

    expect(appDataSchema.safeParse(data).success).toBe(true);

    const withoutSnapshot = structuredClone(data) as unknown as {
      dailyTaskInstances: Array<Record<string, unknown>>;
    };
    delete withoutSnapshot.dailyTaskInstances[0].snapshot;
    expect(appDataSchema.safeParse(withoutSnapshot).success).toBe(false);
  });

  it("enforces live references while allowing historical source tasks to be deleted", () => {
    const orphanedTemplate = createDemoData(fixedDate);
    orphanedTemplate.routineTasks[0].routineId = "missing_routine";
    expect(appDataSchema.safeParse(orphanedTemplate).success).toBe(false);

    const historical = createDemoData(fixedDate);
    const sourceTask = historical.routineTasks[0];
    historical.dailyTaskInstances.push(
      createDailyTaskInstance({
        task: sourceTask,
        routine: historical.routines[0],
        date: "2026-08-26",
        now: fixedDate,
        id: "historical_instance",
      }),
    );
    attachDailyPlan(historical, "historical_instance");
    historical.routineTasks = historical.routineTasks.filter((task) => task.id !== sourceTask.id);
    expect(appDataSchema.safeParse(historical).success).toBe(true);
  });
});
