import { expect, test as base } from "@playwright/test";

export { expect };
export type { Page } from "@playwright/test";

// The demo College day is a weekday routine. Keep the real clock (and SSR date)
// intact, but treat today's recurrence weekday as Thursday for browser workflows.
export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addInitScript(() => {
      const actualGetUTCDay = Date.prototype.getUTCDay;
      const now = new Date();
      const todayKey = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");

      Date.prototype.getUTCDay = function () {
        const key = [
          this.getUTCFullYear(),
          String(this.getUTCMonth() + 1).padStart(2, "0"),
          String(this.getUTCDate()).padStart(2, "0"),
        ].join("-");
        return key === todayKey ? 4 : actualGetUTCDay.call(this);
      };
    });
    // Playwright fixture lifecycle callback; this is not a React Hook.
    // eslint-disable-next-line react-hooks/rules-of-hooks
    await use(page);
  },
});
