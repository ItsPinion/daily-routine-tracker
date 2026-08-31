import { expect, test } from "@playwright/test";
import { createWeeklyHistory } from "./fixtures/weekly-history";

test("weekly review remains readable and navigable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  const history = createWeeklyHistory();

  await page.goto("/routines");
  await page.waitForFunction(() => Boolean(localStorage.getItem("routine-tracker:data")));
  await page.evaluate((data) => {
    localStorage.setItem("routine-tracker:data", JSON.stringify(data));
  }, history);
  await page.goto("/weekly-review");

  await expect(page.getByRole("heading", { name: /Close the loop/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Weekly review" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Weekly review" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByText("69% average completion", { exact: true })).toBeVisible();
  await expect(page.getByText("What the data says", { exact: true })).toBeVisible();
  await expect(page.getByText("Day by day", { exact: true })).toBeVisible();
});
