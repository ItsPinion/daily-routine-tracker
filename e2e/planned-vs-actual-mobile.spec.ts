import { expect, test } from "@playwright/test";
import { createPlannedActualHistory } from "./fixtures/planned-actual-history";

test("planned-versus-actual analysis remains readable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  const history = createPlannedActualHistory();
  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => localStorage.setItem("routine-tracker:data", JSON.stringify(data)), history);
  await page.goto("/analytics/planned-vs-actual");

  await expect(page.getByRole("heading", { name: /Plan versus actual/ })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
  await expect(page.getByText("Category detail", { exact: true })).toBeVisible();
  await expect(page.getByText("Where the plan differs", { exact: true })).toBeVisible();
});
