import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("calculates, explains, updates, and persists the daily score", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);

  await page.goto("/");
  await expect(page.getByText("Daily score", { exact: true })).toBeVisible();
  await expect(page.getByText("2 factors", { exact: true })).toBeVisible();
  await expect(page.getByText(/Time adherence, Planning accuracy, Consistency/)).toBeVisible();
  await expect(page.getByText("Score 0", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Open DSA practice details" }).click();
  await page.getByLabel("Completed quantity").fill("6");
  await page.getByRole("button", { name: "Save progress" }).click();

  await expect(page.getByText("Score 11", { exact: true })).toBeVisible();

  const stored = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"),
  );
  const today = await page.evaluate(() => {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  });
  const log = stored.dailyLogs.find((candidate: { date: string }) => candidate.date === today);
  expect(log.dailyScore).toBe(11);
  expect(log.scoreBreakdown.algorithmVersion).toBe(2);
  expect(log.scoreBreakdown.components).toHaveLength(2);
  expect(log.scoreBreakdown.components.map((component: { score: number }) => component.score)).toEqual([9, 15]);
  expect(
    log.scoreBreakdown.components.reduce(
      (sum: number, component: { weight: number }) => sum + component.weight,
      0,
    ),
  ).toBeCloseTo(1);

  await page.reload();
  await expect(page.getByText("Score 11", { exact: true })).toBeVisible();
  await page.goto("/analytics");
  await expect(page.getByText(/11\s*\/\s*100/)).toBeVisible();
  expect(errors).toEqual([]);
});
