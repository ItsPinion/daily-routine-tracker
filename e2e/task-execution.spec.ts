import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("tracks partial work, notes, postpone, skip, miss, reschedule, pause, and resume", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  await page.goto("/");
  await expect(page.getByText("0 of 7 tasks complete")).toBeVisible();

  await page.getByRole("button", { name: "Open DSA practice details" }).click();
  await page.getByLabel("Completed quantity").fill("6");
  await page.getByLabel("Actual duration (minutes)").fill("42");
  await page.getByLabel("Notes").fill("Six problems completed with careful review.");
  await page.getByRole("button", { name: "Save progress" }).click();
  await expect(page.getByText("60% done", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Open DSA practice details" }).click();
  await page.getByRole("button", { name: "Postpone" }).click();
  await page.getByLabel("New start").fill("23:00");
  await page.getByLabel("New end").fill("23:30");
  await page.getByRole("button", { name: "Postpone task" }).click();
  await expect(page.getByText("23:00", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Open Breakfast details" }).click();
  await page.getByRole("button", { name: "Skip", exact: true }).click();
  await page.getByLabel("Why are you skipping this task?").fill("Already handled outside the routine.");
  await page.getByRole("button", { name: "Skip task" }).click();

  await page.getByRole("button", { name: "Open College details" }).click();
  await page.getByRole("button", { name: "Mark missed" }).click();

  await page.getByRole("button", { name: "Open Coding practice details" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await page.getByRole("button", { name: "Open Coding practice details" }).click();
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Open Coding practice details" }).click();
  await page.getByRole("button", { name: "Resume", exact: true }).click();

  const tomorrow = await page.evaluate(() => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  await page.getByRole("button", { name: "Open Daily review details" }).click();
  await page.getByRole("button", { name: "Reschedule", exact: true }).click();
  await page.getByLabel("New date").fill(tomorrow);
  await page.getByLabel("Start", { exact: true }).fill("09:00");
  await page.getByLabel("End", { exact: true }).fill("09:20");
  await page.getByRole("button", { name: "Reschedule task" }).click();

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
  );
  const byTitle = (title: string) =>
    stored.dailyTaskInstances.find(
      (instance: { date: string; snapshot: { title: string } }) =>
        instance.snapshot.title === title && instance.date !== tomorrow,
    );

  expect(stored.schemaVersion).toBe(8);
  expect(byTitle("DSA practice")).toMatchObject({
    status: "partially_completed",
    actualValue: 6,
    actualDuration: 42,
    progress: 60,
    scheduledStartOverride: "23:00",
  });
  expect(byTitle("Breakfast")).toMatchObject({
    status: "skipped",
    skipReason: "Already handled outside the routine.",
  });
  expect(byTitle("College").status).toBe("missed");
  expect(byTitle("Coding practice").status).toBe("in_progress");
  expect(byTitle("Daily review")).toMatchObject({
    status: "rescheduled",
    rescheduledTo: tomorrow,
  });
  expect(
    stored.dailyTaskInstances.find(
      (instance: { date: string; snapshot: { title: string } }) =>
        instance.snapshot.title === "Daily review" && instance.date === tomorrow,
    ),
  ).toMatchObject({
    status: "pending",
    rescheduledFromInstanceId: byTitle("Daily review").id,
    scheduledStartOverride: "09:00",
  });
  expect(errors).toEqual([]);
});
