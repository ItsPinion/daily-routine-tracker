import { expect, test } from "@playwright/test";

test("data management remains accessible through the mobile camera navigation", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  await page.goto("/data");
  await expect(page.getByRole("heading", { name: /Keep your data portable/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole("link", { name: "Data" })).toHaveAttribute("aria-current", "page");
  await expect(navigation.getByRole("link", { name: "Data" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByRole("button", { name: "Export data" })).toBeVisible();
  await expect(page.getByText("Import data", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear all data" })).toBeVisible();
});
