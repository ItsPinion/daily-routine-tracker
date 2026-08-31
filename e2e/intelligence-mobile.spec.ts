import { expect, test } from "@playwright/test";
import { createIntelligenceHistory } from "./fixtures/intelligence-history";

test("routine intelligence remains readable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  const history = createIntelligenceHistory();

  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => {
    localStorage.setItem("routine-tracker:data", JSON.stringify(data));
  }, history);
  await page.goto("/insights");

  await expect(page.getByRole("heading", { name: /Learn from repetition/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Insights" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Insights" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByText("Statistical patterns", { exact: true })).toBeVisible();
  await expect(page.getByText("Suggestions", { exact: true })).toBeVisible();
  await expect(page.getByText("Pattern readiness", { exact: true })).toBeVisible();
});
