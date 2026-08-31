import { expect, test, type Page } from "@playwright/test";

function captureBrowserErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  return errors;
}

test("materializes today once and persists fast task actions across refresh", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const browserErrors = captureBrowserErrors(page);

  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Good (morning|afternoon|evening)/ })).toBeVisible();
  await expect(page.getByText("0 of 7 tasks complete")).toBeVisible();
  await expect(page.getByText("Wake up & reset", { exact: true }).first()).toBeVisible();

  await page.getByRole("button", { name: "Complete Wake up & reset" }).click();
  await expect(page.getByText("1 of 7 tasks complete")).toBeVisible();

  await page.getByRole("button", { name: "Start DSA practice" }).first().click();
  await expect(page.getByText("Current focus")).toBeVisible();

  const stateBeforeReload = await page.evaluate(() => {
    const raw = window.localStorage.getItem("routine-tracker:data");
    return raw ? JSON.parse(raw) : null;
  });
  expect(stateBeforeReload.schemaVersion).toBe(8);
  expect(stateBeforeReload.dailyPlans).toHaveLength(1);
  expect(stateBeforeReload.dailyTaskInstances).toHaveLength(7);
  expect(
    stateBeforeReload.dailyTaskInstances.find(
      (instance: { snapshot: { title: string } }) => instance.snapshot.title === "DSA practice",
    ).status,
  ).toBe("in_progress");

  await page.reload();
  await expect(page.getByText("1 of 7 tasks complete")).toBeVisible();
  await expect(page.getByText("Current focus")).toBeVisible();

  const stateAfterReload = await page.evaluate(() => {
    const raw = window.localStorage.getItem("routine-tracker:data");
    return raw ? JSON.parse(raw) : null;
  });
  expect(stateAfterReload.dailyPlans).toHaveLength(1);
  expect(stateAfterReload.dailyTaskInstances).toHaveLength(7);
  expect(browserErrors).toEqual([]);
});
