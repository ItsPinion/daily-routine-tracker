"use client";

import { useEffect, useMemo } from "react";
import { useAppData } from "@/hooks/use-app-data";
import {
  goalsNeedingProgressSync,
  synchronizeGoalProgressInData,
} from "@/lib/goals";
import {
  projectsNeedingProgressSync,
  synchronizeProjectProgressInData,
} from "@/lib/projects";
import {
  datesNeedingScoreRecalculation,
  recalculateDailyScoreInData,
} from "@/lib/scoring";

/** Keeps derived persisted metrics synchronized without coupling them to UI actions. */
export function AppDataEffects() {
  const { data, status, updateData } = useAppData();
  const staleDates = useMemo(
    () => (data && status === "ready" ? datesNeedingScoreRecalculation(data) : []),
    [data, status],
  );
  const staleGoalIds = useMemo(
    () => (data && status === "ready" ? goalsNeedingProgressSync(data) : []),
    [data, status],
  );
  const staleProjectIds = useMemo(
    () => (data && status === "ready" ? projectsNeedingProgressSync(data) : []),
    [data, status],
  );
  const scoreSignature = staleDates.join("|");
  const goalSignature = staleGoalIds.join("|");
  const projectSignature = staleProjectIds.join("|");
  const theme = data?.settings.theme;

  useEffect(() => {
    if (!theme) return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const applyTheme = () => {
      const resolved = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      document.documentElement.dataset.theme = resolved;
      document.documentElement.style.colorScheme = resolved;
      document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute("content", resolved === "dark" ? "#111218" : "#f6f7fb");
    };
    applyTheme();
    if (theme === "system") media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  useEffect(() => {
    if (!scoreSignature && !goalSignature && !projectSignature) return;
    const dates = scoreSignature ? scoreSignature.split("|") : [];
    const goalIds = goalSignature ? goalSignature.split("|") : [];
    const projectIds = projectSignature ? projectSignature.split("|") : [];
    updateData((draft) => {
      const now = new Date();
      for (const date of dates) {
        recalculateDailyScoreInData(draft, date, { now });
      }
      if (goalIds.length) synchronizeGoalProgressInData(draft, goalIds, now);
      if (projectIds.length) {
        synchronizeProjectProgressInData(draft, projectIds, now);
      }
    });
  }, [goalSignature, projectSignature, scoreSignature, updateData]);

  return null;
}
