import { describe, expect, it } from "vitest";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  saveTaskProgressInData,
} from "@/lib/daily";
import { appDataSchema, createDemoData } from "@/lib/storage";
import {
  DAILY_SCORE_ALGORITHM_VERSION,
  calculateDailyScore,
  datesNeedingScoreRecalculation,
  recalculateDailyScoreInData,
} from "./daily-score";

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

function createPerfectHistory() {
  const data = createDemoData(new Date("2026-08-17T08:00:00"));
  const createId = ids();
  const dates = ["2026-08-21", "2026-08-24", "2026-08-25", "2026-08-26"];

  for (const date of dates) {
    materializeDailyPlanInData(data, date, {
      now: new Date(`${date}T06:00:00`),
      createId,
    });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    for (const instanceId of plan.taskInstanceIds) {
      const instance = data.dailyTaskInstances.find((candidate) => candidate.id === instanceId)!;
      const start = instance.snapshot.scheduledStart ?? "12:00";
      completeDailyTaskInData(data, instance.id, {
        now: new Date(`${date}T${start}:00`),
        createId,
      });
      instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
    }
  }

  return { data, createId };
}

describe("daily score", () => {
  it("produces a perfect transparent score when every available factor is perfect", () => {
    const { data } = createPerfectHistory();
    const result = calculateDailyScore(
      data,
      "2026-08-26",
      new Date("2026-08-26T23:00:00"),
    )!;

    expect(result.breakdown.total).toBe(100);
    expect(result.breakdown.algorithmVersion).toBe(DAILY_SCORE_ALGORITHM_VERSION);
    expect(result.breakdown.components).toHaveLength(5);
    expect(
      result.breakdown.components.reduce((sum, component) => sum + component.weight, 0),
    ).toBeCloseTo(1);
    expect(result.unavailableFactors).toEqual([]);
  });

  it("normalizes available weights and explains unavailable factors without inventing values", () => {
    const data = createDemoData(new Date("2026-08-26T08:00:00"));
    materializeDailyPlanInData(data, "2026-08-26", {
      now: new Date("2026-08-26T08:00:00"),
      createId: ids(),
    });

    const result = calculateDailyScore(data, "2026-08-26")!;

    expect(result.breakdown.components.map((component) => component.key)).toEqual([
      "completion",
      "priority",
    ]);
    expect(result.breakdown.total).toBe(0);
    expect(result.unavailableFactors).toEqual([
      "Time adherence",
      "Planning accuracy",
      "Consistency",
    ]);
    expect(
      result.breakdown.components.reduce((sum, component) => sum + component.weight, 0),
    ).toBeCloseTo(1);
  });

  it("persists the full breakdown while preserving an existing daily reflection", () => {
    const data = createDemoData(new Date("2026-08-26T08:00:00"));
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-26", {
      now: new Date("2026-08-26T08:00:00"),
      createId,
    });
    data.dailyLogs.push({
      id: "existing_log",
      date: "2026-08-26",
      energy: 4,
      focus: 3,
      stress: 2,
      notes: "Keep this reflection",
      dailyScore: null,
      scoreBreakdown: null,
      createdAt: "2026-08-26T08:00:00.000Z",
      updatedAt: "2026-08-26T08:00:00.000Z",
    });

    recalculateDailyScoreInData(data, "2026-08-26", {
      now: new Date("2026-08-26T20:00:00"),
      createId,
    });

    expect(data.dailyLogs).toHaveLength(1);
    expect(data.dailyLogs[0].notes).toBe("Keep this reflection");
    expect(data.dailyLogs[0].energy).toBe(4);
    expect(data.dailyLogs[0].dailyScore).toBe(0);
    expect(data.dailyLogs[0].scoreBreakdown?.components.length).toBe(2);
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("detects stale scores after execution data changes", () => {
    const data = createDemoData(new Date("2026-08-26T08:00:00"));
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-26", {
      now: new Date("2026-08-26T08:00:00"),
      createId,
    });
    recalculateDailyScoreInData(data, "2026-08-26", {
      now: new Date("2026-08-26T09:00:00"),
      createId,
    });
    expect(datesNeedingScoreRecalculation(data)).toEqual([]);

    const instance = data.dailyTaskInstances[0];
    saveTaskProgressInData(
      data,
      instance.id,
      { progress: 50, actualValue: null, actualDuration: 10, notes: "" },
      { now: new Date("2026-08-26T10:00:00"), createId },
    );

    expect(datesNeedingScoreRecalculation(data)).toEqual(["2026-08-26"]);
  });
});
