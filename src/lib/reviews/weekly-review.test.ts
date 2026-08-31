import { describe, expect, it } from "vitest";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  missDailyTaskInData,
  skipDailyTaskInData,
} from "@/lib/daily";
import { createDemoData } from "@/lib/storage";
import { recalculateDailyScoreInData } from "@/lib/scoring";
import { calculateWeeklyReview, previousWeekAnchor } from "./weekly-review";

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

function createReviewHistory() {
  const data = createDemoData(new Date("2026-08-10T08:00:00"));
  const createId = ids();
  const dates = ["2026-08-17", "2026-08-18", "2026-08-19", "2026-08-20", "2026-08-21"];
  const completedPerDay = [7, 5, 4, 6, 2];

  dates.forEach((date, dayIndex) => {
    const now = new Date(`${date}T20:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );
    instances.slice(0, completedPerDay[dayIndex]).forEach((instance) => {
      completeDailyTaskInData(data, instance.id, { now, createId });
      instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
    });
    if (dayIndex === 2) {
      missDailyTaskInData(data, instances[4].id, { now, createId });
    }
    if (dayIndex === 4) {
      skipDailyTaskInData(data, instances[5].id, "Deferred deliberately", {
        now,
        createId,
      });
    }
    recalculateDailyScoreInData(data, date, { now, createId });
  });

  return data;
}

describe("weekly review", () => {
  it("automatically targets the previous completed week", () => {
    expect(previousWeekAnchor("2026-08-26", 1)).toBe("2026-08-23");
    expect(previousWeekAnchor("2026-08-26", 0)).toBe("2026-08-22");
  });

  it("summarizes tasks, time, categories, accuracy, scores, and supported observations", () => {
    const review = calculateWeeklyReview(
      createReviewHistory(),
      "2026-08-23",
      new Date("2026-08-26T12:00:00"),
    );

    expect(review.startDate).toBe("2026-08-17");
    expect(review.endDate).toBe("2026-08-23");
    expect(review.recordedDays).toBe(5);
    expect(review.averageCompletion).toBe(69);
    expect(review.completedTasks).toBe(24);
    expect(review.totalTasks).toBe(35);
    expect(review.productiveMinutes).toBeGreaterThan(0);
    expect(review.deepWorkMinutes).toBeGreaterThan(0);
    expect(review.averageDailyScore).not.toBeNull();
    expect(review.planningAccuracy).not.toBeNull();
    expect(review.bestCategory?.category).toBe("Wellbeing");
    expect(review.needsAttentionCategory?.category).toBe("Planning");
    expect(review.observations.some((item) => item.kind === "recorded_fact")).toBe(true);
    expect(review.observations.some((item) => item.id === "category-gap")).toBe(true);
    expect(review.insufficientDataReasons).toEqual([]);
  });

  it("does not invent conclusions when a week has insufficient data", () => {
    const data = createDemoData(new Date("2026-08-17T08:00:00"));
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-17", {
      now: new Date("2026-08-17T08:00:00"),
      createId,
    });

    const review = calculateWeeklyReview(
      data,
      "2026-08-17",
      new Date("2026-08-26T12:00:00"),
    );

    expect(review.recordedDays).toBe(1);
    expect(review.bestCategory).toBeNull();
    expect(review.needsAttentionCategory).toBeNull();
    expect(review.observations).toHaveLength(0);
    expect(review.insufficientDataReasons.length).toBeGreaterThanOrEqual(2);
  });
});
