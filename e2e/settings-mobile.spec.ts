import { expect, test } from "@playwright/test";

const expectedOrder = [
  "Goals",
  "Projects",
  "Insights",
  "Routines",
  "Timeline",
  "Today",
  "Analytics",
  "Weekly review",
  "Experiments",
  "Data",
  "Settings",
];

test("settings remains accessible in the unified mobile navigation", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  await page.goto("/settings");
  await expect(page.getByRole("heading", { name: /Make Daily OS yours/ })).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  const settingsLink = navigation.getByRole("link", { name: "Settings" });
  await expect(settingsLink).toHaveAttribute("aria-current", "page");
  await expect(settingsLink).toHaveAttribute("data-centered", "true");
  await expect(page.getByText("Appearance", { exact: true })).toBeVisible();
  await expect(page.getByText("Storage information", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Export data" })).toBeVisible();
});

test("scrolling the mobile camera rail opens the centered page without a click", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("mobile"), "Mobile project only");
  await page.goto("/");
  await page.locator("h1").waitFor();

  const navigation = page.getByRole("navigation", { name: "Mobile navigation" });
  const dial = page.getByTestId("mobile-navigation-dial");
  await expect(navigation.getByRole("link")).toHaveCount(expectedOrder.length);
  expect(await navigation.getByRole("link").allTextContents()).toEqual(expectedOrder);

  const today = navigation.getByRole("link", { name: "Today" });
  await expect(today).toHaveAttribute("aria-current", "page");
  await expect(today).toHaveAttribute("data-centered", "true");
  const initialScrollLeft = await dial.evaluate((element) => element.scrollLeft);
  expect(initialScrollLeft).toBeGreaterThan(0);

  await dial.hover();
  await page.mouse.wheel(0, 152);
  await expect(page).toHaveURL(/\/analytics$/);
  const analyticsNavigation = page.getByRole("navigation", { name: "Mobile navigation" });
  await expect(analyticsNavigation.getByRole("link", { name: "Analytics" })).toHaveAttribute("aria-current", "page");
  await expect(analyticsNavigation.getByRole("link", { name: "Analytics" })).toHaveAttribute("data-centered", "true");
  await expect(page.getByRole("heading", { name: /Understand the pattern/ })).toBeVisible();
});
