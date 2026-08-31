import { expect, test, type Page } from "@playwright/test";
import { createWeeklyHistory } from "./fixtures/weekly-history";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("summarizes the previous week from recorded history", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  const history = createWeeklyHistory();

  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => {
    localStorage.setItem("routine-tracker:data", JSON.stringify(data));
  }, history);
  await page.goto("/weekly-review");

  await expect(page).toHaveTitle("Weekly Review · Daily OS");
  await expect(page.getByRole("link", { name: "Weekly review" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("69% average completion", { exact: true })).toBeVisible();
  await expect(page.getByText("24 / 35", { exact: true })).toBeVisible();
  await expect(page.getByText("Best category", { exact: true })).toBeVisible();
  await expect(page.getByText("Wellbeing", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Needs attention", { exact: true })).toBeVisible();
  await expect(page.getByText("Planning", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Recorded fact", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Calculated metric", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("Observation", { exact: true })).toBeVisible();
  await expect(page.locator(".recharts-wrapper").first()).toBeVisible();

  await page.getByRole("button", { name: "Previous week" }).click();
  await expect(page.getByRole("heading", { name: "No review data for this week" })).toBeVisible();
  await page.getByRole("button", { name: "Next week" }).click();
  await expect(page.getByText("69% average completion", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("shows an honest empty state when the previous week has no plans", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  await page.goto("/weekly-review");
  await expect(page.getByRole("heading", { name: "No review data for this week" })).toBeVisible();
  await expect(page.getByText(/No daily plans were recorded/)).toBeVisible();
});
