import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

function timerSeconds(label: string) {
  const [hours, minutes, seconds] = label.split(":").map(Number);
  return hours * 3600 + minutes * 60 + seconds;
}

test("focus timer persists across navigation, pause, reload, resume, stop, and completion", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);

  await page.goto("/");
  await page.getByRole("button", { name: "Start Coding practice" }).first().click();
  const timer = page.getByRole("timer", { name: "Focus session elapsed time" });
  await expect(timer).toBeVisible();
  await page.waitForTimeout(2200);
  const firstElapsed = timerSeconds((await timer.textContent()) ?? "00:00:00");
  expect(firstElapsed).toBeGreaterThanOrEqual(2);

  await page.getByRole("link", { name: "Routines" }).first().click();
  await expect(page.getByLabel("Active focus timer")).toContainText("Coding practice");
  const afterNavigation = timerSeconds((await timer.textContent()) ?? "00:00:00");
  expect(afterNavigation).toBeGreaterThanOrEqual(firstElapsed);

  await page.getByRole("button", { name: "Pause focus timer" }).click();
  const pausedAt = (await timer.textContent()) ?? "00:00:00";
  await page.waitForTimeout(1400);
  await expect(timer).toHaveText(pausedAt);

  await page.reload();
  await expect(page.getByRole("button", { name: "Resume focus timer" })).toBeVisible();
  await expect(timer).toHaveText(pausedAt);
  await page.getByRole("button", { name: "Resume focus timer" }).click();
  await page.waitForTimeout(1200);
  expect(timerSeconds((await timer.textContent()) ?? "00:00:00")).toBeGreaterThan(timerSeconds(pausedAt));

  await page.goto("/projects");
  await expect(page.getByLabel("Active focus timer")).toContainText("Coding practice");
  await page.getByRole("button", { name: "Stop focus timer" }).click();
  await expect(page.getByLabel("Active focus timer")).toHaveCount(0);

  const stoppedState = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null");
    const task = data.dailyTaskInstances.find(
      (instance: { snapshot: { title: string } }) =>
        instance.snapshot.title === "Coding practice",
    );
    return { timer: data.focusTimer, status: task.status, actualDuration: task.actualDuration };
  });
  expect(stoppedState.timer).toBeNull();
  expect(stoppedState.status).toBe("pending");
  expect(stoppedState.actualDuration).toBeGreaterThan(0);

  await page.goto("/");
  await page.getByRole("button", { name: "Start Coding practice" }).first().click();
  await page.waitForTimeout(1100);
  await page.getByRole("button", { name: "Complete timed task" }).click();
  await expect(page.getByLabel("Active focus timer")).toHaveCount(0);
  const completedState = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null");
    const task = data.dailyTaskInstances.find(
      (instance: { snapshot: { title: string } }) =>
        instance.snapshot.title === "Coding practice",
    );
    return { schema: data.schemaVersion, timer: data.focusTimer, status: task.status, progress: task.progress };
  });
  expect(completedState).toEqual({ schema: 8, timer: null, status: "completed", progress: 100 });
  expect(errors).toEqual([]);
});
