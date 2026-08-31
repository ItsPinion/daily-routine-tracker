import { describe, expect, it } from "vitest";
import { createDemoData } from "@/lib/storage";
import { appDataSchema } from "@/lib/storage/schema";
import { createDailyTaskInstance, createTaskSnapshot } from "./daily-task";

const now = new Date("2026-08-26T10:00:00.000Z");

describe("daily task data model", () => {
  it("creates an independently readable immutable task snapshot", () => {
    const data = createDemoData(now);
    const routine = data.routines[0];
    const task = data.routineTasks.find((candidate) => candidate.projectId !== null)!;
    const project = data.projects.find((candidate) => candidate.id === task.projectId)!;
    const goal = data.goals.find((candidate) => candidate.id === task.goalId)!;
    const snapshot = createTaskSnapshot(task, { routine, project, goal });

    task.title = "Changed template title";
    routine.name = "Changed routine name";
    project.name = "Changed project name";
    goal.title = "Changed goal title";

    expect(snapshot.title).toBe("Portfolio project");
    expect(snapshot.routineName).toBe("College day");
    expect(snapshot.projectName).toBe("Portfolio refresh");
    expect(snapshot.goalTitle).toBe("Build a deep-work habit");
  });

  it("generates a valid pending daily instance with an initial audit event", () => {
    const data = createDemoData(now);
    const routine = data.routines[0];
    const task = data.routineTasks[0];
    const instance = createDailyTaskInstance({
      task,
      routine,
      date: "2026-08-26",
      now,
      id: "instance_generated",
    });

    data.dailyTaskInstances.push(instance);
    data.dailyPlans.push({
      id: "plan_test",
      date: "2026-08-26",
      source: "routine",
      routineId: routine.id,
      routineName: routine.name,
      routineUpdatedAt: routine.updatedAt,
      routineVersionId: null,
      routineVersionNumber: null,
      routineVersionName: null,
      generatedAt: now.toISOString(),
      taskInstanceIds: [instance.id],
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });

    expect(instance.status).toBe("pending");
    expect(instance.statusHistory).toHaveLength(1);
    expect(instance.statusHistory[0].toStatus).toBe("pending");
    expect(instance.actualDuration).toBe(0);
    expect(instance.actualValue).toBeNull();
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("rejects mismatched live relationships when making a snapshot", () => {
    const data = createDemoData(now);
    const task = data.routineTasks[0];
    const wrongRoutine = { ...data.routines[0], id: "wrong_routine" };

    expect(() => createTaskSnapshot(task, { routine: wrongRoutine })).toThrow(
      /routine relationship mismatch/,
    );
  });
});
