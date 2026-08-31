import { describe, expect, it } from "vitest";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  saveTaskProgressInData,
} from "@/lib/daily";
import { appDataSchema, createDemoData } from "@/lib/storage";
import {
  calculateProjectProgress,
  projectsNeedingProgressSync,
  synchronizeProjectProgressInData,
} from "./progress";
import {
  createProjectInData,
  deleteProjectInData,
  updateProjectInData,
} from "./actions";

const now = new Date("2026-08-26T12:00:00");

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

describe("project progress", () => {
  it("preserves manual project progress", () => {
    const data = createDemoData(now);
    const summary = calculateProjectProgress(data, data.projects[0]);
    expect(summary.effectiveProgress).toBe(41);
    expect(summary.timeSpentMinutes).toBe(0);
  });

  it("derives task-completion progress and synchronizes the cached value", () => {
    const data = createDemoData(now);
    const createId = ids();
    const project = data.projects[0];
    project.progressMode = "task_completion";
    project.progress = 0;
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const projectTask = data.dailyTaskInstances.find(
      (instance) => instance.snapshot.projectId === project.id,
    )!;
    saveTaskProgressInData(
      data,
      projectTask.id,
      { progress: 60, actualValue: null, actualDuration: 45, notes: "" },
      { now, createId },
    );

    const summary = calculateProjectProgress(data, project);
    expect(summary.taskCompletionProgress).toBe(60);
    expect(summary.effectiveProgress).toBe(60);
    expect(summary.timeSpentMinutes).toBe(45);
    expect(projectsNeedingProgressSync(data)).toEqual([project.id]);

    synchronizeProjectProgressInData(data, [project.id], now);
    expect(project.progress).toBe(60);
    expect(projectsNeedingProgressSync(data)).toEqual([]);
  });

  it("tracks completed tasks, time spent, and immutable activity history", () => {
    const data = createDemoData(now);
    const createId = ids();
    const project = data.projects[0];
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const projectTask = data.dailyTaskInstances.find(
      (instance) => instance.snapshot.projectId === project.id,
    )!;
    completeDailyTaskInData(data, projectTask.id, { now, createId });
    projectTask.actualDuration = 90;

    const summary = calculateProjectProgress(data, project);
    expect(summary.completedTasks).toBe(1);
    expect(summary.totalTaskInstances).toBe(1);
    expect(summary.timeSpentMinutes).toBe(90);
    expect(summary.activities[0].title).toBe("Portfolio project");
    expect(summary.activities[0].status).toBe("completed");
  });

  it("creates and updates projects with either progress mode", () => {
    const data = createDemoData(now);
    const createId = ids();
    const project = createProjectInData(
      data,
      {
        name: "New product",
        description: "Build it",
        category: "Work",
        status: "active",
        progressMode: "manual",
        manualProgress: 25,
        color: "#5b5bd6",
      },
      { now, createId },
    );
    expect(project.progress).toBe(25);

    updateProjectInData(
      data,
      project.id,
      {
        name: "New product v2",
        description: "Updated",
        category: "Work",
        status: "on_hold",
        progressMode: "task_completion",
        manualProgress: 25,
        color: "#27856a",
      },
      { now },
    );
    expect(project.name).toBe("New product v2");
    expect(project.progress).toBe(0);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("deletes live project links while preserving historical snapshots", () => {
    const data = createDemoData(now);
    const createId = ids();
    const project = data.projects[0];
    data.goals[0].projectId = project.id;
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const historical = data.dailyTaskInstances.find(
      (instance) => instance.snapshot.projectId === project.id,
    )!;

    deleteProjectInData(data, project.id, { now });

    expect(data.projects.some((candidate) => candidate.id === project.id)).toBe(false);
    expect(data.routineTasks.some((task) => task.projectId === project.id)).toBe(false);
    expect(data.goals[0].projectId).toBeNull();
    expect(historical.snapshot.projectId).toBe(project.id);
    expect(historical.snapshot.projectName).toBe(project.name);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });
});
