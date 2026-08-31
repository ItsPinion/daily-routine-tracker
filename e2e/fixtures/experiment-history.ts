import { completeDailyTaskInData, materializeDailyPlanInData } from "../../src/lib/daily";
import { createRoutineVersionInData } from "../../src/lib/experiments";
import { createDemoData } from "../../src/lib/storage";

export function createExperimentHistory() {
  const data = createDemoData(new Date("2026-08-01T08:00:00"));
  let sequence = 0;
  const createId = (prefix: string) => `${prefix}_experiment_${++sequence}`;
  const routine = data.routines[0];
  createRoutineVersionInData(data, routine.id, { name: "Baseline", notes: "Original workload", activeFrom: "2026-08-03" }, { now: new Date("2026-08-03T08:00:00"), createId });

  ["2026-08-03", "2026-08-04", "2026-08-05", "2026-08-06"].forEach((date) => {
    const now = new Date(`${date}T20:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((item) => item.date === date)!;
    plan.taskInstanceIds.slice(0, 3).forEach((id) => {
      const task = data.dailyTaskInstances.find((instance) => instance.id === id)!;
      completeDailyTaskInData(data, id, { now, createId });
      task.actualDuration = task.snapshot.estimatedDuration ?? 0;
    });
  });

  createRoutineVersionInData(data, routine.id, { name: "Focused", notes: "Protected evening", activeFrom: "2026-08-07" }, { now: new Date("2026-08-07T08:00:00"), createId });
  ["2026-08-07", "2026-08-10", "2026-08-11", "2026-08-12"].forEach((date) => {
    const now = new Date(`${date}T20:00:00`);
    materializeDailyPlanInData(data, date, { now, createId });
    const plan = data.dailyPlans.find((item) => item.date === date)!;
    plan.taskInstanceIds.forEach((id) => {
      const task = data.dailyTaskInstances.find((instance) => instance.id === id)!;
      completeDailyTaskInData(data, id, { now, createId });
      task.actualDuration = task.snapshot.estimatedDuration ?? 0;
    });
  });
  return data;
}
