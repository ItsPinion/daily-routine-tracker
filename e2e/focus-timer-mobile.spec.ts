import { expect, test } from "@playwright/test";

test("focus timer controls remain usable across mobile navigation", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/");
  await page.getByRole("button", { name: "Start DSA practice" }).first().click();
  await expect(page.getByLabel("Active focus timer")).toContainText("DSA practice");
  await expect(page.getByRole("timer", { name: "Focus session elapsed time" })).toBeVisible();

  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await navigation.getByRole("link", { name: "Goals" }).click();
  await expect(page.getByLabel("Active focus timer")).toContainText("DSA practice");
  await page.getByRole("button", { name: "Pause focus timer" }).click();
  await expect(page.getByRole("button", { name: "Resume focus timer" })).toBeVisible();
  await page.getByRole("button", { name: "Stop focus timer" }).click();
  await expect(page.getByLabel("Active focus timer")).toHaveCount(0);
});
