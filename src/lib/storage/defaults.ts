import { CURRENT_SCHEMA_VERSION } from "./constants";
import type { AppData, AppSettings } from "@/types";

export const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  defaultRoutineId: null,
  weekStartsOn: 1,
  timeFormat: "12h",
  notifications: {
    taskReminders: false,
    routineReminders: false,
    dailyPlanning: false,
    weeklyReview: false,
    dailyPlanningTime: "08:00",
    weeklyReviewDay: 0,
    weeklyReviewTime: "18:00",
  },
};

export function createEmptyData(now = new Date()): AppData {
  const timestamp = now.toISOString();

  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    meta: {
      createdAt: timestamp,
      updatedAt: timestamp,
      lastExportedAt: null,
    },
    routines: [],
    routineTasks: [],
    routineVersions: [],
    dailyPlans: [],
    dailyTaskInstances: [],
    dailyLogs: [],
    focusTimer: null,
    projects: [],
    goals: [],
    settings: structuredClone(DEFAULT_SETTINGS),
  };
}
