import { describe, expect, it } from "vitest";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  saveTaskProgressInData,
  skipDailyTaskInData,
} from "@/lib/daily";
import { createDemoData } from "@/lib/storage";
import {
  calculateDailyAnalytics,
  calculateMonthlyAnalytics,
  calculateWeeklyAnalytics,
} from "./calculate";

function createHistory() {
  const seedDate = new Date("2026-08-17T08:00:00");
  const data = createDemoData(seedDate);
  let sequence = 0;
  const createId = (prefix: string) => `${prefix}_${++sequence}`;
  const dates = ["2026-08-24", "2026-08-25", "2026-08-26", "2026-08-27", "2026-08-28"];
  const completionCounts = [7, 4, 3, 6, 0];

  dates.forEach((date, dayIndex) => {
    const now = new Date(`${date}T12:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );

    instances.slice(0, completionCounts[dayIndex]).forEach((instance) => {
      completeDailyTaskInData(data, instance.id, { now, createId });
      instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
    });

    if (dayIndex === 1) {
      saveTaskProgressInData(
        data,
        instances[4].id,
        { progress: 50, actualValue: 5, actualDuration: 42, notes: "Partial set" },
        { now, createId },
      );
      skipDailyTaskInData(data, instances[5].id, "Lower priority today", {
        now,
        createId,
      });
    }
  });

  for (const [index, score] of [90, 70].entries()) {
    const timestamp = `${dates[index]}T20:00:00.000Z`;
    data.dailyLogs.push({
      id: `log_${index}`,
      date: dates[index],
      energy: 4,
      focus: 4,
      stress: 2,
      notes: "",
      dailyScore: score,
      scoreBreakdown: {
        algorithmVersion: 1,
        calculatedAt: timestamp,
        total: score,
        components: [
          {
            key: "test",
            label: "Test score",
            score,
            weight: 1,
            explanation: "Fixture score",
          },
        ],
      },
      createdAt: timestamp,
      updatedAt: timestamp,
    });
  }

  return data;
}

const analyticsNow = new Date("2026-08-31T12:00:00");

describe("analytics calculations", () => {
  it("calculates transparent daily completion, outcomes, time, and priority metrics", () => {
    const daily = calculateDailyAnalytics(
      createHistory(),
      "2026-08-25",
      analyticsNow,
    )!;

    expect(daily.taskCount).toBe(7);
    expect(daily.completedTasks).toBe(4);
    expect(daily.partialTasks).toBe(1);
    expect(daily.skippedTasks).toBe(1);
    expect(daily.missedTasks).toBe(1);
    expect(daily.completionPercentage).toBe(64);
    expect(daily.priorityCompletion).toBe(63);
    expect(daily.plannedMinutes).toBe(605);
    expect(daily.actualMinutes).toBeGreaterThan(400);
    expect(daily.planningDeviation).toBe(daily.actualMinutes - daily.plannedMinutes);
    expect(daily.categories.some((category) => category.category === "Study")).toBe(true);
  });

  it("summarizes a week using only days with recorded plans", () => {
    const weekly = calculateWeeklyAnalytics(
      createHistory(),
      "2026-08-26",
      analyticsNow,
      1,
    );

    expect(weekly.startDate).toBe("2026-08-24");
    expect(weekly.endDate).toBe("2026-08-30");
    expect(weekly.plannedDays).toBe(5);
    expect(weekly.averageCompletion).toBe(59);
    expect(weekly.averageDailyScore).toBe(80);
    expect(weekly.bestDay?.date).toBe("2026-08-24");
    expect(weekly.worstDay?.date).toBe("2026-08-28");
    expect(weekly.mostConsistentCategory?.category).toBe("Wellbeing");
    expect(weekly.totalProductiveMinutes).toBeGreaterThan(0);
  });

  it("builds monthly trends, consistency, category distribution, and goal progress", () => {
    const monthly = calculateMonthlyAnalytics(
      createHistory(),
      "2026-08",
      analyticsNow,
    );

    expect(monthly.days).toHaveLength(31);
    expect(monthly.plannedDays).toBe(5);
    expect(monthly.averageCompletion).toBe(59);
    expect(monthly.consistency).toBe(40);
    expect(monthly.totalTrackedMinutes).toBeGreaterThan(0);
    expect(monthly.categories.length).toBeGreaterThan(3);
    expect(monthly.goals[0].percentage).toBe(28);
  });
});
