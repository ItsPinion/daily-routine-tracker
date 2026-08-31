import { expect, test, type Page } from "@playwright/test";

function captureErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("desktop shell navigation reuses the loaded application without document reloads", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop shell only");
  const errors = captureErrors(page);

  await page.goto("/");
  await page.locator("h1").waitFor();
  await page.evaluate(() => {
    (window as Window & { __dailyOsShellMarker?: string }).__dailyOsShellMarker = "preserved";
  });

  await page.getByRole("navigation", { name: "Workspace" }).getByRole("link", { name: "Routines" }).click();
  await expect(page).toHaveURL(/\/routines$/);
  await expect(page.getByRole("heading", { name: /Design your defaults/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as Window & { __dailyOsShellMarker?: string }).__dailyOsShellMarker)).toBe("preserved");
  await expect(page.getByRole("status", { name: "Loading all Daily OS pages" })).toHaveCount(0);

  await page.getByRole("link", { name: "Settings", exact: true }).click();
  await expect(page).toHaveURL(/\/settings$/);
  await expect(page.getByRole("heading", { name: /Make Daily OS yours/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as Window & { __dailyOsShellMarker?: string }).__dailyOsShellMarker)).toBe("preserved");
  expect(errors).toEqual([]);
});
