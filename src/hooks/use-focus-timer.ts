"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAppData } from "@/hooks/use-app-data";
import { getEffectiveActualDuration } from "@/lib/daily";
import {
  completeFocusTimerInData,
  getFocusTimerElapsedSeconds,
  pauseFocusTimerInData,
  resumeFocusTimerInData,
  stopFocusTimerInData,
} from "@/lib/focus-timer";

export function formatTimerDuration(totalSeconds: number) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
}

export function useFocusTimer() {
  const { data, updateData } = useAppData();
  const [now, setNow] = useState<Date | null>(null);
  const timer = data?.focusTimer ?? null;

  useEffect(() => {
    const updateClock = () => setNow(new Date());
    updateClock();
    if (!timer || timer.status !== "running") return;
    const interval = window.setInterval(updateClock, 1_000);
    return () => window.clearInterval(interval);
  }, [timer]);

  const snapshot = useMemo(() => {
    if (!data || !timer || !now) return null;
    const instance = data.dailyTaskInstances.find(
      (candidate) => candidate.id === timer.instanceId,
    );
    if (!instance) return null;
    const elapsedSeconds = getFocusTimerElapsedSeconds(timer, now);
    return {
      timer,
      instance,
      elapsedSeconds,
      elapsedLabel: formatTimerDuration(elapsedSeconds),
      totalActualMinutes: getEffectiveActualDuration(instance, now),
    };
  }, [data, now, timer]);

  const pause = useCallback(() => {
    updateData((draft) => pauseFocusTimerInData(draft));
  }, [updateData]);

  const resume = useCallback(() => {
    updateData((draft) => resumeFocusTimerInData(draft));
  }, [updateData]);

  const stop = useCallback(() => {
    updateData((draft) => stopFocusTimerInData(draft));
  }, [updateData]);

  const complete = useCallback(() => {
    updateData((draft) => completeFocusTimerInData(draft));
  }, [updateData]);

  return {
    snapshot,
    pause,
    resume,
    stop,
    complete,
  };
}
