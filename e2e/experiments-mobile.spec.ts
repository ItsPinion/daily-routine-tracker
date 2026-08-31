import { expect, test } from "@playwright/test";
import { createExperimentHistory } from "./fixtures/experiment-history";

test("routine experiments remain usable through mobile camera navigation", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  const history = createExperimentHistory();
  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => localStorage.setItem("routine-tracker:data", JSON.stringify(data)), history);
  await page.goto("/experiments");

  await expect(page.getByRole("heading", { name: /Test the routine, not yourself/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation.getByRole("link", { name: "Experiments" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Experiments" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByText("Improved", { exact: true })).toBeVisible();
  await expect(page.getByText("Version comparison", { exact: true })).toBeVisible();
});
