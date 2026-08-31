import { expect, test } from "@playwright/test";

test("projects workspace remains usable on mobile", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");

  await page.goto("/projects");
  await expect(page.getByRole("heading", { name: /Move meaningful work forward/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Projects" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Projects" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByText("Portfolio refresh", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "New project" }).click();
  await page.getByLabel("Project name").fill("Mobile project");
  await page.getByRole("button", { name: "Show project category suggestions" }).click();
  await expect(page.getByRole("listbox", { name: "project category suggestions" })).toBeVisible();
  await page.getByRole("option", { name: "Creative" }).click();
  await expect(page.getByRole("combobox", { name: "Category" })).toHaveValue("Creative");
  await page.getByLabel("Project progress (%)").fill("35");
  await page.getByRole("button", { name: "Create project" }).click();
  await expect(page.getByText("Mobile project", { exact: true })).toBeVisible();
  await expect(page.getByText("35%", { exact: true }).first()).toBeVisible();
});
