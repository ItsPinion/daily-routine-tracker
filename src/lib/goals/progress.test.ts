import { describe, expect, it } from "vitest";
import { materializeDailyPlanInData } from "@/lib/daily";
import { appDataSchema, createDemoData } from "@/lib/storage";
import {
  calculateGoalProgress,
  goalsNeedingProgressSync,
  synchronizeGoalProgressInData,
} from "./progress";
import { createGoalInData, deleteGoalInData, updateGoalInData } from "./actions";

const now = new Date("2026-08-26T12:00:00");

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

describe("goal progress", () => {
  it("preserves manual-only progress", () => {
    const data = createDemoData(now);
    const summary = calculateGoalProgress(data, data.goals[0]);

    expect(summary.manualValue).toBe(8.5);
    expect(summary.linkedValue).toBe(0);
    expect(summary.effectiveValue).toBe(8.5);
    expect(summary.percentage).toBe(28);
  });

  it("derives hour goals from recorded duration on linked historical instances", () => {
    const data = createDemoData(now);
    const createId = ids();
    const goal = data.goals[0];
    goal.progressMode = "linked_tasks";
    goal.manualValue = 0;
    goal.currentValue = 0;
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const linked = data.dailyTaskInstances.filter(
      (instance) => instance.snapshot.goalId === goal.id,
    );
    linked[0].actualDuration = 60;
    linked[1].actualDuration = 30;
    linked[2].actualDuration = 90;

    const summary = calculateGoalProgress(data, goal);
    expect(summary.linkedValue).toBe(3);
    expect(summary.contributionCount).toBe(3);
    expect(goalsNeedingProgressSync(data)).toEqual([goal.id]);

    synchronizeGoalProgressInData(data, [goal.id], now);
    expect(goal.currentValue).toBe(3);
    expect(goalsNeedingProgressSync(data)).toEqual([]);
  });

  it("derives matching quantity units and combines them with a manual baseline", () => {
    const data = createDemoData(now);
    const createId = ids();
    const goal = data.goals[0];
    goal.unit = "problems";
    goal.targetValue = 20;
    goal.manualValue = 2;
    goal.progressMode = "combined";
    goal.currentValue = 2;
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const quantity = data.dailyTaskInstances.find(
      (instance) =>
        instance.snapshot.goalId === goal.id &&
        instance.snapshot.targetUnit === "problems",
    )!;
    quantity.actualValue = 13;

    const summary = calculateGoalProgress(data, goal);
    expect(summary.supported).toBe(true);
    expect(summary.linkedValue).toBe(13);
    expect(summary.effectiveValue).toBe(15);
    expect(summary.percentage).toBe(75);
  });

  it("creates and updates goals with validated progress sources", () => {
    const data = createDemoData(now);
    const createId = ids();
    const goal = createGoalInData(
      data,
      {
        title: "Read consistently",
        description: "",
        targetValue: 500,
        manualValue: 25,
        unit: "pages",
        deadline: "2026-12-31",
        status: "in_progress",
        progressMode: "manual",
        projectId: null,
      },
      { now, createId },
    );
    expect(goal.currentValue).toBe(25);

    updateGoalInData(
      data,
      goal.id,
      {
        title: "Read 500 pages",
        description: "Updated",
        targetValue: 500,
        manualValue: 50,
        unit: "pages",
        deadline: "2026-12-31",
        status: "in_progress",
        progressMode: "combined",
        projectId: null,
      },
      { now },
    );
    expect(goal.title).toBe("Read 500 pages");
    expect(goal.currentValue).toBe(50);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("deletes a goal by unlinking live templates while preserving historical snapshots", () => {
    const data = createDemoData(now);
    const createId = ids();
    const goal = data.goals[0];
    materializeDailyPlanInData(data, "2026-08-26", { now, createId });
    const historical = data.dailyTaskInstances.find(
      (instance) => instance.snapshot.goalId === goal.id,
    )!;

    deleteGoalInData(data, goal.id);

    expect(data.goals.some((candidate) => candidate.id === goal.id)).toBe(false);
    expect(data.routineTasks.some((task) => task.goalId === goal.id)).toBe(false);
    expect(historical.snapshot.goalId).toBe(goal.id);
    expect(historical.snapshot.goalTitle).toBe(goal.title);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });
});
