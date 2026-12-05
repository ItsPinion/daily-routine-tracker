import { describe, expect, it } from "vitest";
import { appDataSchema, createDemoData } from "@/lib/storage";
import { updateSettingsInData } from "./actions";

const now = new Date("2026-08-27T10:00:00.000Z");

describe("settings actions", () => {
  it("updates appearance, planning, time, and notifications without losing nested values", () => {
    const data = createDemoData(now);
    updateSettingsInData(data, { theme: "dark" });
    updateSettingsInData(data, { weekStartsOn: 0, timeFormat: "24h" });
    updateSettingsInData(data, {
      notifications: {
        ...data.settings.notifications,
        taskReminders: true,
      },
    });

    expect(data.settings).toMatchObject({
      theme: "dark",
      weekStartsOn: 0,
      timeFormat: "24h",
      notifications: {
        taskReminders: true,
        routineReminders: false,
        dailyPlanning: false,
        weeklyReview: false,
        dailyPlanningTime: "08:00",
        weeklyReviewDay: 0,
        weeklyReviewTime: "18:00",
      },
    });
    expect(appDataSchema.safeParse(data).success).toBe(true);
  });

  it("sets and clears a valid default routine", () => {
    const data = createDemoData(now);
    updateSettingsInData(data, { defaultRoutineId: data.routines[0].id });
    expect(data.settings.defaultRoutineId).toBe(data.routines[0].id);
    updateSettingsInData(data, { defaultRoutineId: null });
    expect(data.settings.defaultRoutineId).toBeNull();
  });

  it("rejects a missing default routine reference", () => {
    const data = createDemoData(now);
    expect(() =>
      updateSettingsInData(data, { defaultRoutineId: "missing-routine" }),
    ).toThrow(/no longer exists/);
  });
});
