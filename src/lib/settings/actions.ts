import type { AppData, AppSettings } from "@/types";

export function updateSettingsInData(
  data: AppData,
  updates: Partial<AppSettings>,
) {
  if (
    updates.defaultRoutineId &&
    !data.routines.some((routine) => routine.id === updates.defaultRoutineId)
  ) {
    throw new Error("Default routine no longer exists.");
  }
  data.settings = {
    ...data.settings,
    ...updates,
    notifications: updates.notifications
      ? { ...data.settings.notifications, ...updates.notifications }
      : data.settings.notifications,
  };
  return data.settings;
}
