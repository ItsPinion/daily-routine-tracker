"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useAppData } from "@/hooks/use-app-data";
import {
  pauseFocusTimerInData,
  startFocusTimerInData,
} from "@/lib/focus-timer";
import { CURRENT_SCHEMA_VERSION } from "@/lib/storage";
import {
  completeDailyTaskInData,
  getDailyPlanMetrics,
  materializeDailyPlanInData,
  missDailyTaskInData,
  postponeDailyTaskInData,
  reopenDailyTaskInData,
  rescheduleDailyTaskInData,
  saveTaskNotesInData,
  saveTaskProgressInData,
  selectRoutineForDate,
  skipDailyTaskInData,
  type RescheduleTaskInput,
  type SaveTaskProgressInput,
} from "@/lib/daily";
import type { ISODate } from "@/types";

export function useTodayPlan(date: ISODate | null, now: Date | null) {
  const { data, status, updateData } = useAppData();
  const isCurrentSchema = data?.schemaVersion === CURRENT_SCHEMA_VERSION;
  const plan = date && isCurrentSchema
    ? data.dailyPlans?.find((candidate) => candidate.date === date) ?? null
    : null;
  const candidateRoutine = date && data && isCurrentSchema
    ? selectRoutineForDate(data, date)
    : null;

  useEffect(() => {
    if (!date || !data || !isCurrentSchema || status !== "ready" || plan || !candidateRoutine) return;
    updateData((draft) => {
      materializeDailyPlanInData(draft, date);
    });
  }, [candidateRoutine, data, date, isCurrentSchema, plan, status, updateData]);

  const metrics = useMemo(
    () => (data && date && now && isCurrentSchema ? getDailyPlanMetrics(data, date, now) : null),
    [data, date, isCurrentSchema, now],
  );

  const completeTask = useCallback(
    (instanceId: string) => {
      updateData((draft) => completeDailyTaskInData(draft, instanceId));
    },
    [updateData],
  );

  const startTask = useCallback(
    (instanceId: string) => {
      updateData((draft) => startFocusTimerInData(draft, instanceId));
    },
    [updateData],
  );

  const reopenTask = useCallback(
    (instanceId: string) => {
      updateData((draft) => reopenDailyTaskInData(draft, instanceId));
    },
    [updateData],
  );

  const pauseTask = useCallback(
    (instanceId: string) => {
      updateData((draft) => {
        if (draft.focusTimer?.instanceId !== instanceId) {
          throw new Error("This task does not own the active focus timer.");
        }
        pauseFocusTimerInData(draft);
      });
    },
    [updateData],
  );

  const saveProgress = useCallback(
    (instanceId: string, input: SaveTaskProgressInput) => {
      updateData((draft) => saveTaskProgressInData(draft, instanceId, input));
    },
    [updateData],
  );

  const saveNotes = useCallback(
    (instanceId: string, notes: string) => {
      updateData((draft) => saveTaskNotesInData(draft, instanceId, notes));
    },
    [updateData],
  );

  const skipTask = useCallback(
    (instanceId: string, reason: string) => {
      updateData((draft) => skipDailyTaskInData(draft, instanceId, reason));
    },
    [updateData],
  );

  const missTask = useCallback(
    (instanceId: string) => {
      updateData((draft) => missDailyTaskInData(draft, instanceId));
    },
    [updateData],
  );

  const postponeTask = useCallback(
    (instanceId: string, start: string, end: string | null) => {
      updateData((draft) => postponeDailyTaskInData(draft, instanceId, start, end));
    },
    [updateData],
  );

  const rescheduleTask = useCallback(
    (instanceId: string, input: RescheduleTaskInput) => {
      updateData((draft) => rescheduleDailyTaskInData(draft, instanceId, input));
    },
    [updateData],
  );

  return {
    metrics,
    candidateRoutine,
    isPreparing: Boolean(
      date && data && (!isCurrentSchema || (candidateRoutine && !plan)),
    ),
    completeTask,
    startTask,
    pauseTask,
    reopenTask,
    saveProgress,
    saveNotes,
    skipTask,
    missTask,
    postponeTask,
    rescheduleTask,
  };
}
