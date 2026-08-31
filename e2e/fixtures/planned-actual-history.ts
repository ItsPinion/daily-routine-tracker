import { completeDailyTaskInData, materializeDailyPlanInData } from "../../src/lib/daily";
import { addDaysToDateKey, toLocalDateKey } from "../../src/lib/dates";
import { createDemoData } from "../../src/lib/storage";

export function createPlannedActualHistory(now = new Date()) {
  const today = toLocalDateKey(now);
  let cursor = addDaysToDateKey(today, -8);
  const dates: string[] = [];
  while (dates.length < 5 && cursor <= today) {
    const day = new Date(`${cursor}T12:00:00`).getDay();
    if (day >= 1 && day <= 5) dates.push(cursor);
    cursor = addDaysToDateKey(cursor, 1);
  }
  const data = createDemoData(new Date(`${addDaysToDateKey(dates[0], -7)}T08:00:00`));
  let sequence = 0;
  const createId = (prefix: string) => `${prefix}_planactual_${++sequence}`;

  dates.forEach((date) => {
    const executionTime = new Date(`${date}T22:00:00`);
    materializeDailyPlanInData(data, date, { now: executionTime, createId });
    const plan = data.dailyPlans.find((candidate) => candidate.date === date)!;
    const instances = plan.taskInstanceIds.map((id) => data.dailyTaskInstances.find((instance) => instance.id === id)!);
    const byTitle = (title: string) => instances.find((instance) => instance.snapshot.title === title)!;
    const records = [
      ["Wake up & reset", 20],
      ["College", 330],
      ["Coding practice", 100],
      ["DSA practice", 40],
      ["Portfolio project", 45],
      ["Daily review", 15],
    ] as const;
    records.forEach(([title, actualDuration]) => {
      const instance = byTitle(title);
      completeDailyTaskInData(data, instance.id, { now: executionTime, createId });
      instance.actualDuration = actualDuration;
    });
    byTitle("DSA practice").actualValue = 20;
  });

  return data;
}
