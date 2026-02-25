import { test as base } from '@playwright/test';
import { SalesforcePage } from '../page/SalesforcePage';
import type { SfKitConfig } from '../index';

interface SfFixtures {
  sfPage: SalesforcePage;
}

/**
 * Extend Playwright's base test with an sfPage fixture.
 *
 * sfPage is a fresh SalesforcePage per test. If sfConfig() was used in
 * playwright.config.ts, the instanceUrl, username, and password are available
 * via test.use() options — login is handled automatically before each test.
 */
export const test = base.extend<SfFixtures & { sfkitOptions: SfKitConfig }>({
  // Declare the options fixture so it can be overridden via test.use()
  sfkitOptions: [
    {
      instanceUrl: '',
    },
    { option: true },
  ],

  sfPage: async ({ page, sfkitOptions }, use) => {
    const sfPage = new SalesforcePage(page);

    if (sfkitOptions.instanceUrl) {
      if (sfkitOptions.sessionId) {
        // Prefer session ID — bypasses MFA, works in CI
        await sfPage.loginWithSession(sfkitOptions.sessionId, sfkitOptions.instanceUrl);
      } else if (sfkitOptions.username && sfkitOptions.password) {
        // Fall back to username/password for orgs without MFA enforcement
        await sfPage.login({
          instanceUrl: sfkitOptions.instanceUrl,
          username: sfkitOptions.username,
          password: sfkitOptions.password,
          loginUrl: sfkitOptions.loginUrl,
        });
      }
    }

    await use(sfPage);
  },
});

export { expect } from '@playwright/test';
