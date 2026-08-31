import { expect, test, type Page } from "@playwright/test";
import { createExperimentHistory } from "./fixtures/experiment-history";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("captures, edits, and removes chronological routine versions", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  await page.goto("/experiments");
  await page.getByRole("button", { name: "Capture first version" }).click();
  await page.getByLabel("Version name").fill("Baseline");
  await page.getByRole("button", { name: "Capture version" }).click();
  await expect(page.getByText("Baseline", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Capture next version" }).click();
  await page.getByLabel("Version name").fill("Focused test");
  await page.getByRole("button", { name: "Capture version" }).click();
  await expect(page.getByText("Focused test", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Edit Focused test" }).click();
  await page.getByLabel("Version name").fill("Focused v2");
  await page.getByRole("button", { name: "Save notes" }).click();
  await expect(page.getByText("Focused v2", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Delete Focused v2" }).click();
  await page.getByRole("button", { name: "Delete version" }).click();
  await expect(page.getByText("Focused v2", { exact: true })).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null"));
  expect(stored.routineVersions).toHaveLength(1);
  expect(stored.routineVersions[0].activeTo).toBeNull();
});

test("compares routine versions using attributed recorded days", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const errors = captureErrors(page);
  const history = createExperimentHistory();
  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => localStorage.setItem("routine-tracker:data", JSON.stringify(data)), history);
  await page.goto("/experiments");

  await expect(page).toHaveTitle("Routine Experiments · Daily OS");
  await expect(page.getByRole("link", { name: "Experiments" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText("Improved", { exact: true })).toBeVisible();
  await expect(page.getByText(/higher completion without lower consistency/)).toBeVisible();
  await expect(page.getByText("43%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("100%", { exact: true }).first()).toBeVisible();
  await expect(page.getByText("+57 pts", { exact: true })).toBeVisible();
  await expect(page.getByText(/association, not causation/i)).toBeVisible();
  expect(errors).toEqual([]);
});
