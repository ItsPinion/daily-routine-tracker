import { describe, expect, it } from "vitest";
import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  postponeDailyTaskInData,
} from "@/lib/daily";
import { createDemoData } from "@/lib/storage";
import { calculateRoutineIntelligence } from "./calculate";

const dates = [
  "2026-08-10",
  "2026-08-11",
  "2026-08-12",
  "2026-08-13",
  "2026-08-14",
  "2026-08-17",
  "2026-08-18",
  "2026-08-19",
  "2026-08-20",
  "2026-08-21",
];

function ids() {
  let value = 0;
  return (prefix: string) => `${prefix}_${++value}`;
}

function createPatternHistory() {
  const data = createDemoData(new Date("2026-08-01T08:00:00"));
  const createId = ids();

  dates.forEach((date, dayIndex) => {
    if (dayIndex === 5) {
      const source = data.routineTasks[0];
      data.routineTasks.push({
        ...structuredClone(source),
        id: "extra_heavy_day_task",
        title: "Extra admin",
        category: "Planning",
        priority: "low",
        type: "duration",
        scheduledStart: "12:00",
        scheduledEnd: "12:20",
        estimatedDuration: 20,
        targetValue: null,
        targetUnit: null,
        order: 99,
        projectId: null,
        goalId: null,
      });
    }

    const now = new Date(`${date}T22:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );
    const coding = instances.find(
      (instance) => instance.snapshot.title === "Coding practice",
    )!;
    const dsa = instances.find(
      (instance) => instance.snapshot.title === "DSA practice",
    )!;

    if (dayIndex < 5) {
      postponeDailyTaskInData(data, coding.id, "18:30", "19:45", {
        now,
        createId,
      });
      instances.forEach((instance) => {
        completeDailyTaskInData(data, instance.id, { now, createId });
        instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
      });
    } else {
      const titlesToComplete = new Set([
        "Wake up & reset",
        "Breakfast",
        "College",
        "DSA practice",
      ]);
      instances
        .filter((instance) => titlesToComplete.has(instance.snapshot.title))
        .forEach((instance) => {
          completeDailyTaskInData(data, instance.id, { now, createId });
          instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
        });
    }
    dsa.actualDuration = 84;
  });

  return data;
}

describe("routine intelligence", () => {
  it("separates recorded facts, calculated metrics, patterns, and suggestions", () => {
    const intelligence = calculateRoutineIntelligence(
      createPatternHistory(),
      new Date("2026-08-22T12:00:00"),
    );

    expect(intelligence.facts.some((item) => item.id === "history-volume")).toBe(true);
    expect(
      intelligence.metrics.some(
        (item) => item.title === "DSA practice: 1h 24m average",
      ),
    ).toBe(true);
    expect(
      intelligence.patterns.some((item) => item.id.includes("duration-pattern")),
    ).toBe(true);
    expect(
      intelligence.patterns.some((item) => item.id.startsWith("postpone-")),
    ).toBe(true);
    expect(
      intelligence.patterns.some((item) => item.id === "workload-completion"),
    ).toBe(true);
    expect(
      intelligence.suggestions.some((item) => item.id === "workload-suggestion"),
    ).toBe(true);
    expect(intelligence.readiness.recordedDays).toBe(10);
    expect(intelligence.readiness.lighterDaySample).toBe(5);
    expect(intelligence.readiness.fullerDaySample).toBe(5);
  });

  it("does not present statistical patterns when sample thresholds are not met", () => {
    const data = createDemoData(new Date("2026-08-10T08:00:00"));
    const createId = ids();
    materializeDailyPlanInData(data, "2026-08-10", {
      now: new Date("2026-08-10T20:00:00"),
      createId,
    });

    const intelligence = calculateRoutineIntelligence(
      data,
      new Date("2026-08-11T12:00:00"),
    );

    expect(intelligence.facts).toHaveLength(1);
    expect(intelligence.metrics).toHaveLength(0);
    expect(intelligence.patterns).toHaveLength(0);
    expect(intelligence.suggestions).toHaveLength(0);
    expect(intelligence.readiness.recordedDays).toBe(1);
  });

  it("requires five duration observations before calling a deviation a pattern", () => {
    const data = createPatternHistory();
    data.dailyPlans = data.dailyPlans.slice(0, 4);
    const retained = new Set(data.dailyPlans.flatMap((plan) => plan.taskInstanceIds));
    data.dailyTaskInstances = data.dailyTaskInstances.filter((instance) => retained.has(instance.id));

    const intelligence = calculateRoutineIntelligence(
      data,
      new Date("2026-08-22T12:00:00"),
    );

    expect(
      intelligence.metrics.some((item) => item.title.includes("DSA practice")),
    ).toBe(true);
    expect(
      intelligence.patterns.some((item) => item.id.includes("duration-pattern")),
    ).toBe(false);
  });
});
