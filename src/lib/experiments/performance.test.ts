import { describe, expect, it } from "vitest";
import { completeDailyTaskInData, materializeDailyPlanInData } from "@/lib/daily";
import { createDemoData } from "@/lib/storage";
import { createRoutineVersionInData } from "./actions";
import {
  calculateRoutineVersionPerformance,
  compareRoutineVersions,
} from "./performance";

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

function createComparisonHistory() {
  const data = createDemoData(new Date("2026-08-01T08:00:00"));
  const createId = ids();
  const routine = data.routines[0];
  const baseline = createRoutineVersionInData(
    data,
    routine.id,
    { name: "Baseline", notes: "", activeFrom: "2026-08-03" },
    { now: new Date("2026-08-03T08:00:00"), createId },
  );
  const baselineDates = ["2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06"];
  baselineDates.forEach((date) => {
    const now = new Date(`${date}T20:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((item) => item.date === date)!;
    plan.taskInstanceIds.slice(0, 3).forEach((id) => {
      const task = data.dailyTaskInstances.find((instance) => instance.id === id)!;
      completeDailyTaskInData(data, id, { now, createId });
      task.actualDuration = task.snapshot.estimatedDuration ?? 0;
    });
  });

  const candidate = createRoutineVersionInData(
    data,
    routine.id,
    { name: "Focused", notes: "Fewer distractions", activeFrom: "2026-08-07" },
    { now: new Date("2026-08-07T08:00:00"), createId },
  );
  const candidateDates = ["2026-08-07", "2026-08-10", "2026-08-11", "2026-08-12"];
  candidateDates.forEach((date) => {
    const now = new Date(`${date}T20:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((item) => item.date === date)!;
    plan.taskInstanceIds.forEach((id) => {
      const task = data.dailyTaskInstances.find((instance) => instance.id === id)!;
      completeDailyTaskInData(data, id, { now, createId });
      task.actualDuration = task.snapshot.estimatedDuration ?? 0;
    });
  });

  return { data, baseline, candidate };
}

describe("routine version performance", () => {
  it("compares attributed plans and reports an evidence-based improvement", () => {
    const { data, baseline, candidate } = createComparisonHistory();
    const baselinePerformance = calculateRoutineVersionPerformance(data, baseline, new Date("2026-08-13T12:00:00"));
    const candidatePerformance = calculateRoutineVersionPerformance(data, candidate, new Date("2026-08-13T12:00:00"));
    const comparison = compareRoutineVersions(baselinePerformance, candidatePerformance);

    expect(baselinePerformance.recordedDays).toBe(4);
    expect(baselinePerformance.averageCompletion).toBe(43);
    expect(candidatePerformance.recordedDays).toBe(4);
    expect(candidatePerformance.averageCompletion).toBe(100);
    expect(comparison.completionDelta).toBe(57);
    expect(comparison.verdict).toBe("improved");
    expect(comparison.explanation).toMatch(/associated/);
  });

  it("withholds a verdict until both versions have three recorded days", () => {
    const { data, baseline, candidate } = createComparisonHistory();
    data.dailyPlans = data.dailyPlans.filter(
      (plan) =>
        plan.routineVersionId !== candidate.id ||
        ["2026-08-07", "2026-08-10"].includes(plan.date),
    );
    const retained = new Set(data.dailyPlans.flatMap((plan) => plan.taskInstanceIds));
    data.dailyTaskInstances = data.dailyTaskInstances.filter((instance) => retained.has(instance.id));
    const comparison = compareRoutineVersions(
      calculateRoutineVersionPerformance(data, baseline),
      calculateRoutineVersionPerformance(data, candidate),
    );

    expect(comparison.candidate.recordedDays).toBe(2);
    expect(comparison.verdict).toBe("insufficient");
    expect(comparison.explanation).toMatch(/at least three/);
  });
});
