import { describe, expect, it } from "vitest";
import { materializeDailyPlanInData } from "@/lib/daily/actions";
import { createDemoData } from "@/lib/storage";
import { buildNotificationSchedule } from "./schedule";

const now = new Date(2026, 7, 27, 6, 0, 0, 0);
const date = "2026-08-27";

describe("notification schedule", () => {
  it("schedules task and routine reminders at their configured lead times", () => {
    const data = createDemoData(now);
    materializeDailyPlanInData(data, date, {
      now,
      routineId: data.routines[0].id,
      createId: (prefix) => prefix + "-test",
    });
    data.settings.notifications.taskReminders = true;
    data.settings.notifications.routineReminders = true;

    const schedule = buildNotificationSchedule(data, now);
    const routine = schedule.find((item) => item.id.startsWith("routine:"));
    const wakeTask = schedule.find((item) => item.id.startsWith("task:") && item.title.includes("Wake up"));

    expect(routine?.at).toBe(new Date(2026, 7, 27, 6, 45).getTime());
    expect(routine?.url).toBe("/");
    expect(wakeTask?.at).toBe(new Date(2026, 7, 27, 6, 55).getTime());
    expect(wakeTask?.url).toBe("/timeline");
  });

  it("schedules daily planning and weekly review at their local configured times", () => {
    const data = createDemoData(now);
    data.settings.notifications.dailyPlanning = true;
    data.settings.notifications.dailyPlanningTime = "06:30";
    data.settings.notifications.weeklyReview = true;
    data.settings.notifications.weeklyReviewDay = now.getDay();
    data.settings.notifications.weeklyReviewTime = "06:40";

    const schedule = buildNotificationSchedule(data, now);
    const planning = schedule.find((item) => item.id === "planning:2026-08-27");
    const review = schedule.find((item) => item.id === "weekly-review:2026-08-27");

    expect(planning?.at).toBe(new Date(2026, 7, 27, 6, 30).getTime());
    expect(planning?.url).toBe("/");
    expect(review?.at).toBe(new Date(2026, 7, 27, 6, 40).getTime());
    expect(review?.url).toBe("/weekly-review");
  });

  it("excludes completed and rescheduled tasks and sorts notifications chronologically", () => {
    const data = createDemoData(now);
    let sequence = 0;
    materializeDailyPlanInData(data, date, {
      now,
      routineId: data.routines[0].id,
      createId: (prefix) => `${prefix}-${sequence++}`,
    });
    data.settings.notifications.taskReminders = true;
    const [completed, rescheduled] = data.dailyTaskInstances;
    completed.status = "completed";
    rescheduled.rescheduledTo = "2026-08-28";

    const schedule = buildNotificationSchedule(data, now);
    const taskItems = schedule.filter((item) => item.id.startsWith("task:"));

    expect(taskItems.some((item) => item.id.includes(completed.id))).toBe(false);
    expect(taskItems.some((item) => item.id.includes(rescheduled.id))).toBe(false);
    expect(schedule.map((item) => item.at)).toEqual([...schedule.map((item) => item.at)].sort((a, b) => a - b));
  });

  it("schedules weekly review only on the configured weekday", () => {
    const data = createDemoData(now);
    data.settings.notifications.weeklyReview = true;
    data.settings.notifications.weeklyReviewDay = 1;
    data.settings.notifications.weeklyReviewTime = "18:00";
    const schedule = buildNotificationSchedule(data, now);
    const reviews = schedule.filter((item) => item.id.startsWith("weekly-review:"));
    expect(reviews.length).toBeGreaterThan(0);
    expect(reviews.every((item) => new Date(item.at).getDay() === 1)).toBe(true);
  });

  it("does not schedule reminders outside the 14-day horizon or in the past", () => {
    const data = createDemoData(now);
    data.settings.notifications.dailyPlanning = true;
    data.settings.notifications.dailyPlanningTime = "05:00";

    const schedule = buildNotificationSchedule(data, now);

    expect(schedule.some((item) => item.id === "planning:2026-08-27")).toBe(false);
    expect(schedule.some((item) => item.id === "planning:2026-09-10")).toBe(false);
    expect(schedule.some((item) => item.id === "planning:2026-09-09")).toBe(true);
  });
});
