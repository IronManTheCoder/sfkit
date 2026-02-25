import { test, expect } from 'sfkit';

/**
 * Demonstrates the two authentication approaches sfkit supports.
 * Run these against a real org — they require SF_INSTANCE_URL, SF_USERNAME,
 * and SF_PASSWORD environment variables (or SF_SESSION_ID for the session flow).
 */

test.describe('Salesforce login', () => {
  test('username + password login lands on home page', async ({ sfPage }) => {
    // sfPage is already logged in via sfConfig in playwright.config.ts.
    // This test just verifies we're on a Lightning page after auth.
    await expect(sfPage.page).toHaveURL(/\/lightning\/page\/home|\/lightning\/o\//);
  });

  test('session ID login works from pre-authenticated token', async ({ page }) => {
    // This test shows the manual session injection path — useful in CI
    // when the Salesforce CLI has already authenticated and you want to
    // avoid re-sending credentials.
    //
    // To get a session ID:
    //   sf org display --json | jq -r '.result.accessToken'
    //
    const sessionId = process.env.SF_SESSION_ID;
    const instanceUrl = process.env.SF_INSTANCE_URL;

    if (!sessionId || !instanceUrl) {
      test.skip();
      return;
    }

    const { SalesforcePage } = await import('sfkit');
    const sfPage = new SalesforcePage(page);
    await sfPage.loginWithSession(sessionId, instanceUrl);

    await expect(page).toHaveURL(/\/lightning\//);
  });
});
