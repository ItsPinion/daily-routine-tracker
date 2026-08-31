import { createId } from "@/lib/ids";
import {
  completeDailyTaskInData,
  pauseDailyTaskInData,
  startDailyTaskInData,
  transitionDailyTaskInData,
} from "@/lib/daily/actions";
import type { AppData, FocusTimer } from "@/types";

interface TimerActionOptions {
  now?: Date;
  createId?: (prefix: string) => string;
}

function actionContext(options: TimerActionOptions = {}) {
  return {
    now: options.now ?? new Date(),
    idFactory: options.createId ?? createId,
  };
}

function elapsedCurrentSegment(timer: FocusTimer, now: Date) {
  if (timer.status !== "running" || !timer.segmentStartedAt) return 0;
  const startedAt = new Date(timer.segmentStartedAt).getTime();
  if (Number.isNaN(startedAt)) return 0;
  return Math.max(0, (now.getTime() - startedAt) / 1000);
}

function settleTimer(timer: FocusTimer, now: Date) {
  timer.accumulatedSeconds += elapsedCurrentSegment(timer, now);
  timer.segmentStartedAt = null;
  timer.updatedAt = now.toISOString();
}

export function startFocusTimerInData(
  data: AppData,
  instanceId: string,
  options: TimerActionOptions = {},
) {
  const instance = data.dailyTaskInstances.find(
    (candidate) => candidate.id === instanceId,
  );
  if (!instance) throw new Error("Daily task not found.");
  if (instance.status === "completed") {
    throw new Error("Reopen the completed task before starting a timer.");
  }
  if (instance.status === "rescheduled") {
    throw new Error("A rescheduled source task cannot start a timer.");
  }

  const { now, idFactory } = actionContext(options);
  const timestamp = now.toISOString();
  const existing = data.focusTimer;

  if (existing?.instanceId === instanceId) {
    if (existing.status === "running") return existing;
    startDailyTaskInData(data, instanceId, { now, createId: idFactory });
    existing.status = "running";
    existing.segmentStartedAt = timestamp;
    existing.updatedAt = timestamp;
    return existing;
  }

  if (existing?.status === "running") {
    pauseFocusTimerInData(data, { now, createId: idFactory });
  }

  startDailyTaskInData(data, instanceId, { now, createId: idFactory });
  const timer: FocusTimer = {
    id: idFactory("focus-timer"),
    instanceId,
    status: "running",
    accumulatedSeconds: 0,
    segmentStartedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
  data.focusTimer = timer;
  return timer;
}

export function pauseFocusTimerInData(
  data: AppData,
  options: TimerActionOptions = {},
) {
  const timer = data.focusTimer;
  if (!timer) throw new Error("No focus timer is active.");
  if (timer.status === "paused") return timer;
  const { now, idFactory } = actionContext(options);
  pauseDailyTaskInData(data, timer.instanceId, {
    now,
    createId: idFactory,
  });
  settleTimer(timer, now);
  timer.status = "paused";
  return timer;
}

export function resumeFocusTimerInData(
  data: AppData,
  options: TimerActionOptions = {},
) {
  const timer = data.focusTimer;
  if (!timer) throw new Error("No paused focus timer exists.");
  return startFocusTimerInData(data, timer.instanceId, options);
}

export function stopFocusTimerInData(
  data: AppData,
  options: TimerActionOptions = {},
) {
  const timer = data.focusTimer;
  if (!timer) throw new Error("No focus timer is active.");
  const instance = data.dailyTaskInstances.find(
    (candidate) => candidate.id === timer.instanceId,
  );
  if (!instance) throw new Error("The timed task no longer exists.");
  const { now, idFactory } = actionContext(options);
  transitionDailyTaskInData(data, instance.id, "pending", {
    now,
    createId: idFactory,
    progress: instance.progress,
    reason: "Focus timer stopped without completing the task.",
  });
  data.focusTimer = null;
  return instance;
}

export function completeFocusTimerInData(
  data: AppData,
  options: TimerActionOptions = {},
) {
  const timer = data.focusTimer;
  if (!timer) throw new Error("No focus timer is active.");
  const { now, idFactory } = actionContext(options);
  const instance = completeDailyTaskInData(data, timer.instanceId, {
    now,
    createId: idFactory,
  });
  data.focusTimer = null;
  return instance;
}

export function getFocusTimerElapsedSeconds(
  timer: FocusTimer,
  now = new Date(),
) {
  return Math.max(
    0,
    Math.floor(timer.accumulatedSeconds + elapsedCurrentSegment(timer, now)),
  );
}
