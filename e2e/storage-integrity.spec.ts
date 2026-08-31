import { expect, test } from "@playwright/test";

test("quarantines corrupt local data without silently overwriting it", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");
  const corruptValue = "{not-valid-json";

  await page.goto("/");
  await page.evaluate((value) => localStorage.setItem("routine-tracker:data", value), corruptValue);
  await page.reload();

  const storageAlert = page.getByRole("alert").filter({ hasText: "Local data needs attention" });
  await expect(storageAlert).toContainText("Local data needs attention");
  await expect(storageAlert).toContainText("No changes will be saved");
  const storage = await page.evaluate(() => ({
    main: localStorage.getItem("routine-tracker:data"),
    recoveryKeys: Object.keys(localStorage).filter((key) =>
      key.startsWith("routine-tracker:recovery:corrupt:"),
    ),
  }));

  expect(storage.main).toBe(corruptValue);
  expect(storage.recoveryKeys.length).toBeGreaterThanOrEqual(1);
});

test("keeps same-page task interaction working after the network goes offline", async ({ page, context }, testInfo) => {
  test.skip(!testInfo.project.name.startsWith("desktop"), "Desktop project only");

  await page.goto("/");
  await expect(page.getByText("Wake up & reset", { exact: true }).first()).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("button", { name: "Complete Wake up & reset" }).click();
  await expect(page.getByText("1 of 7 tasks complete")).toBeVisible();

  const completed = await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem("routine-tracker:data") ?? "null");
    return data.dailyTaskInstances.find(
      (instance: { snapshot: { title: string } }) =>
        instance.snapshot.title === "Wake up & reset",
    ).status;
  });
  expect(completed).toBe("completed");
});
