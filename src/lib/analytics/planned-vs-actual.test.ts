import { describe, expect, it } from "vitest";
import { completeDailyTaskInData, materializeDailyPlanInData } from "@/lib/daily";
import { createDemoData } from "@/lib/storage";
import { calculatePlannedVsActual } from "./planned-vs-actual";

const dates = [
  "2026-08-10",
  "2026-08-11",
  "2026-08-12",
  "2026-08-13",
  "2026-08-14",
];

function createHistory() {
  const data = createDemoData(new Date("2026-08-01T08:00:00"));
  let sequence = 0;
  const createId = (prefix: string) => `${prefix}_${++sequence}`;

  dates.forEach((date) => {
    const now = new Date(`${date}T22:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );
    const byTitle = (title: string) =>
      instances.find((instance) => instance.snapshot.title === title)!;

    const wake = byTitle("Wake up & reset");
    completeDailyTaskInData(data, wake.id, { now, createId });
    wake.actualDuration = 20;

    const college = byTitle("College");
    completeDailyTaskInData(data, college.id, { now, createId });
    college.actualDuration = 330;

    const coding = byTitle("Coding practice");
    completeDailyTaskInData(data, coding.id, { now, createId });
    coding.actualDuration = 100;

    const dsa = byTitle("DSA practice");
    completeDailyTaskInData(data, dsa.id, { now, createId });
    dsa.actualDuration = 40;
    dsa.actualValue = 15;

    const project = byTitle("Portfolio project");
    completeDailyTaskInData(data, project.id, { now, createId });
    project.actualDuration = 45;

    const review = byTitle("Daily review");
    completeDailyTaskInData(data, review.id, { now, createId });
    review.actualDuration = 15;
  });

  return data;
}

describe("planned versus actual analysis", () => {
  it("aggregates category planned time, actual time, deviation, and delivery", () => {
    const analysis = calculatePlannedVsActual(
      createHistory(),
      "2026-08-10",
      "2026-08-14",
      new Date("2026-08-15T12:00:00"),
    );
    const coding = analysis.categories.find((category) => category.category === "Coding")!;
    const wellbeing = analysis.categories.find((category) => category.category === "Wellbeing")!;

    expect(analysis.recordedDays).toBe(5);
    expect(analysis.totalTasks).toBe(35);
    expect(analysis.completedTasks).toBe(30);
    expect(coding.plannedMinutes).toBe(375);
    expect(coding.actualMinutes).toBe(500);
    expect(coding.deviationMinutes).toBe(125);
    expect(wellbeing.deliveryPercentage).toBe(50);
  });

  it("identifies underestimation, overestimation, under-delivery, and over-delivery with evidence", () => {
    const analysis = calculatePlannedVsActual(
      createHistory(),
      "2026-08-10",
      "2026-08-14",
      new Date("2026-08-15T12:00:00"),
    );

    expect(analysis.observations.some((item) => item.type === "underestimated" && item.category === "Coding")).toBe(true);
    expect(analysis.observations.some((item) => item.type === "overestimated" && item.category === "Projects")).toBe(true);
    expect(analysis.observations.some((item) => item.type === "less_completed" && item.category === "Wellbeing")).toBe(true);
    expect(analysis.observations.some((item) => item.type === "more_completed" && item.category === "Study")).toBe(true);
    expect(analysis.observations.every((item) => item.sampleSize >= 3)).toBe(true);
  });

  it("withholds category claims below the required sample sizes", () => {
    const data = createHistory();
    data.dailyPlans = data.dailyPlans.slice(0, 2);
    const retained = new Set(data.dailyPlans.flatMap((plan) => plan.taskInstanceIds));
    data.dailyTaskInstances = data.dailyTaskInstances.filter((instance) => retained.has(instance.id));

    const analysis = calculatePlannedVsActual(
      data,
      "2026-08-10",
      "2026-08-11",
      new Date("2026-08-15T12:00:00"),
    );

    expect(analysis.observations).toHaveLength(0);
    expect(analysis.categories.length).toBeGreaterThan(0);
  });
});
