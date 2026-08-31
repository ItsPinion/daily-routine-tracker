import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  postponeDailyTaskInData,
} from "../../src/lib/daily";
import { addDaysToDateKey, toLocalDateKey } from "../../src/lib/dates";
import { createDemoData } from "../../src/lib/storage";

export function createIntelligenceHistory(now = new Date()) {
  const today = toLocalDateKey(now);
  let cursor = addDaysToDateKey(today, -18);
  const dates: string[] = [];
  while (dates.length < 10) {
    const day = new Date(`${cursor}T12:00:00`).getDay();
    if (day >= 1 && day <= 5) dates.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
  }

  const data = createDemoData(new Date(`${addDaysToDateKey(dates[0], -7)}T08:00:00`));
  let sequence = 0;
  const createId = (prefix: string) => `${prefix}_intel_${++sequence}`;

  dates.forEach((date, dayIndex) => {
    if (dayIndex === 5) {
      const source = data.routineTasks[0];
      data.routineTasks.push({
        ...structuredClone(source),
        id: "intelligence_extra_task",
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

    const executionTime = new Date(`${date}T22:00:00`);
    materializeDailyPlanInData(data, date, { now: executionTime, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );
    const coding = instances.find((instance) => instance.snapshot.title === "Coding practice")!;
    const dsa = instances.find((instance) => instance.snapshot.title === "DSA practice")!;

    if (dayIndex < 5) {
      postponeDailyTaskInData(data, coding.id, "18:30", "19:45", {
        now: executionTime,
        createId,
      });
      instances.forEach((instance) => {
        completeDailyTaskInData(data, instance.id, { now: executionTime, createId });
        instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
      });
    } else {
      const completeTitles = new Set([
        "Wake up & reset",
        "Breakfast",
        "College",
        "DSA practice",
      ]);
      instances.filter((instance) => completeTitles.has(instance.snapshot.title)).forEach((instance) => {
        completeDailyTaskInData(data, instance.id, { now: executionTime, createId });
        instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
      });
    }
    dsa.actualDuration = 84;
  });

  return data;
}
