import {
  completeDailyTaskInData,
  materializeDailyPlanInData,
  missDailyTaskInData,
  skipDailyTaskInData,
} from "../../src/lib/daily";
import { addDaysToDateKey, toLocalDateKey } from "../../src/lib/dates";
import { previousWeekAnchor } from "../../src/lib/reviews";
import { recalculateDailyScoreInData } from "../../src/lib/scoring";
import { createDemoData } from "../../src/lib/storage";

export function createWeeklyHistory(now = new Date()) {
  const today = toLocalDateKey(now);
  const previousAnchor = previousWeekAnchor(today, 1);
  const weekStart = addDaysToDateKey(previousAnchor, -6);
  const seedDate = new Date(`${addDaysToDateKey(weekStart, -7)}T08:00:00`);
  const data = createDemoData(seedDate);
  let sequence = 0;
  const createId = (prefix: string) => `${prefix}_e2e_${++sequence}`;
  const completedPerDay = [7, 5, 4, 6, 2];

  completedPerDay.forEach((completedCount, dayIndex) => {
    const date = addDaysToDateKey(weekStart, dayIndex);
    const executionTime = new Date(`${date}T20:00:00`);
    materializeDailyPlanInData(data, date, {
      now: executionTime,
      createId,
    });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map(
      (id) => data.dailyTaskInstances.find((instance) => instance.id === id)!,
    );
    instances.slice(0, completedCount).forEach((instance) => {
      completeDailyTaskInData(data, instance.id, {
        now: executionTime,
        createId,
      });
      instance.actualDuration = instance.snapshot.estimatedDuration ?? 0;
    });
    if (dayIndex === 2) {
      missDailyTaskInData(data, instances[4].id, {
        now: executionTime,
        createId,
      });
    }
    if (dayIndex === 4) {
      skipDailyTaskInData(data, instances[5].id, "Deferred deliberately", {
        now: executionTime,
        createId,
      });
    }
    recalculateDailyScoreInData(data, date, {
      now: executionTime,
      createId,
    });
  });

  return data;
}
