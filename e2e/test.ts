import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test as base } from "@playwright/test";

export { expect };
export type { Page } from "@playwright/test";

const demoSeed = JSON.parse(readFileSync(resolve(process.cwd(), "e2e/fixtures/demo-data.json"), "utf8"));

// Seed a disposable demo fixture with unrestricted recurrence. Date stays native; all
// weekday-specific recurrence behavior remains covered by explicit unit tests.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript((seed) => {
      (window as Window & { __DAILY_OS_TEST_SEED__?: unknown }).__DAILY_OS_TEST_SEED__ = seed;
    }, demoSeed);
    // Playwright fixture lifecycle callback; this is not a React Hook.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },
});
