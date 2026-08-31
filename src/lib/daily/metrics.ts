import type { AppData, DailyTaskInstance, ISODate } from "@/types";

export interface TodayTaskView {
  instance: DailyTaskInstance;
  isOverdue: boolean;
}

function localTimeKey(date: Date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

export function getEffectiveScheduledStart(instance: DailyTaskInstance) {
  return instance.scheduledStartOverride ?? instance.snapshot.scheduledStart;
}

export function getEffectiveScheduledEnd(instance: DailyTaskInstance) {
  return instance.scheduledEndOverride ?? instance.snapshot.scheduledEnd;
}

export function getEffectiveActualDuration(instance: DailyTaskInstance, now: Date) {
  if (instance.status !== "in_progress") return instance.actualDuration;
  const latestStart = [...instance.statusHistory]
    .reverse()
    .find((change) => change.toStatus === "in_progress");
  if (!latestStart) return instance.actualDuration;
  const startedAt = new Date(latestStart.changedAt).getTime();
  if (Number.isNaN(startedAt)) return instance.actualDuration;
  return instance.actualDuration + Math.max(0, (now.getTime() - startedAt) / 60_000);
}

export function getDailyPlanMetrics(data: AppData, date: ISODate, now: Date) {
  const plan = data.dailyPlans?.find((candidate) => candidate.date === date) ?? null;
  const instancesById = new Map(
    data.dailyTaskInstances.map((instance) => [instance.id, instance]),
  );
  const instances = (plan?.taskInstanceIds ?? [])
    .map((id) => instancesById.get(id))
    .filter((instance): instance is DailyTaskInstance => Boolean(instance))
    .sort((a, b) => {
      const timeComparison = (getEffectiveScheduledStart(a) ?? "99:99").localeCompare(
        getEffectiveScheduledStart(b) ?? "99:99",
      );
      return timeComparison || a.snapshot.order - b.snapshot.order;
    });
  const currentTime = localTimeKey(now);
  const views: TodayTaskView[] = instances.map((instance) => ({
    instance,
    isOverdue:
      instance.status === "pending" &&
      Boolean(getEffectiveScheduledEnd(instance)) &&
      getEffectiveScheduledEnd(instance)! < currentTime,
  }));

  const completed = instances.filter((instance) => instance.status === "completed");
  const partial = instances.filter((instance) => instance.status === "partially_completed");
  const missed = views.filter(
    ({ instance, isOverdue }) => instance.status === "missed" || isOverdue,
  );
  const remaining = instances.filter(
    (instance) => !["completed", "skipped", "rescheduled", "missed"].includes(instance.status),
  );
  const current =
    instances.find((instance) => instance.status === "in_progress") ??
    instances.find((instance) => instance.status === "paused") ??
    instances.find((instance) => {
      const start = getEffectiveScheduledStart(instance);
      const end = getEffectiveScheduledEnd(instance);
      return (
        (instance.status === "pending" || instance.status === "partially_completed") &&
        Boolean(start) &&
        start! <= currentTime &&
        (!end || currentTime < end)
      );
    }) ??
    null;
  const upcoming = instances.filter(
    (instance) =>
      instance.status === "pending" &&
      Boolean(getEffectiveScheduledStart(instance)) &&
      getEffectiveScheduledStart(instance)! > currentTime,
  );
  const totalProgress = instances.reduce(
    (sum, instance) => sum + (instance.status === "completed" ? 100 : instance.progress),
    0,
  );

  return {
    plan,
    instances,
    views,
    completed,
    partial,
    missed,
    remaining,
    current,
    upcoming,
    progressPercentage: instances.length ? Math.round(totalProgress / instances.length) : 0,
    plannedMinutes: instances.reduce(
      (sum, instance) => sum + (instance.snapshot.estimatedDuration ?? 0),
      0,
    ),
    actualMinutes: instances.reduce(
      (sum, instance) => sum + getEffectiveActualDuration(instance, now),
      0,
    ),
  };
}
