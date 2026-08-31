import { expect, test } from "@playwright/test";

test("goals workspace remains usable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/goals");
  await expect(page.getByRole("heading", { name: /Aim beyond today/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Goals" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Goals" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByText("Build a deep-work habit", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "New goal" }).click();
  await page.getByLabel("Goal name").fill("Mobile goal");
  await page.getByLabel("Target").fill("10");
  await page.getByRole("button", { name: "Show goal unit suggestions" }).click();
  await expect(page.getByRole("listbox", { name: "goal unit suggestions" })).toBeVisible();
  await page.getByRole("option", { name: "pages" }).click();
  await expect(page.getByRole("combobox", { name: "Unit" })).toHaveValue("pages");
  await page.getByLabel("Current progress").fill("2");
  await page.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText("Mobile goal", { exact: true })).toBeVisible();
  await expect(page.getByText("20% complete", { exact: true })).toBeVisible();
});
