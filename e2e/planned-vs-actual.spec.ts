import { expect, test, type Page } from "@playwright/test";
import { createPlannedActualHistory } from "./fixtures/planned-actual-history";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("identifies category time and delivery differences from recorded history", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  const history = createPlannedActualHistory();
  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => localStorage.setItem("routine-tracker:data", JSON.stringify(data)), history);
  await page.goto("/analytics");
  await page.getByRole("link", { name: "Planned vs actual" }).click();

  await expect(page).toHaveTitle("Planned vs Actual · Daily OS");
  await expect(page.getByRole("link", { name: "Analytics" }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Coding is consistently underestimated", { exact: true })).toBeVisible();
  await expect(page.getByText("Projects is consistently overestimated", { exact: true })).toBeVisible();
  await expect(page.getByText("Wellbeing completes less than planned", { exact: true })).toBeVisible();
  await expect(page.getByText("Study completes more than planned", { exact: true })).toBeVisible();
  await expect(page.getByText("Underestimated", { exact: true })).toBeVisible();
  await expect(page.getByText("Overestimated", { exact: true })).toBeVisible();
  await expect(page.getByText("Less than planned", { exact: true })).toBeVisible();
  await expect(page.getByText("More than planned", { exact: true })).toBeVisible();
  await expect(page.locator(".recharts-wrapper")).toBeVisible();

  await page.getByRole("button", { name: "7d" }).click();
  await expect(page.getByText(/recorded days/).first()).toBeVisible();
  await page.getByRole("button", { name: "All" }).click();
  await expect(page.getByText("Category detail", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

test("does not invent comparisons when no plans exist", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  await page.goto("/analytics/planned-vs-actual");
  await expect(page.getByRole("heading", { name: "No recorded plans in this range" })).toBeVisible();
});
