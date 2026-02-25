import type { Page } from '@playwright/test';

export interface LoginOptions {
  username: string;
  password: string;
  instanceUrl: string;
  /**
   * The URL of the Salesforce login page.
   * Defaults to https://login.salesforce.com (production / Developer Edition).
   * Use https://test.salesforce.com for sandboxes and scratch orgs.
   */
  loginUrl?: string;
}

/**
 * Handle Salesforce authentication flows.
 * Supports username/password (dev/test orgs) and session ID injection (CI).
 */
export class SalesforceAuth {
  constructor(private readonly page: Page) {}

  /**
   * Log in via Salesforce username + password form.
   * Works for Developer Edition, Sandbox, and Scratch orgs.
   *
   * For CI environments, prefer loginWithSession() to avoid storing passwords.
   */
  async login({ username, password, loginUrl = 'https://login.salesforce.com' }: LoginOptions): Promise<void> {
    await this.page.goto(loginUrl);

    await this.page.getByLabel('Username').fill(username);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Log In' }).click();

    await this.page.waitForURL(
      (url) => !url.pathname.startsWith('/login') && !url.pathname.startsWith('/_ui/core/chatter/ui'),
      { waitUntil: 'domcontentloaded', timeout: 30_000 },
    );

    // Detect Salesforce identity verification (MFA / email verification).
    // This happens when Salesforce doesn't recognise the browser or IP.
    const currentUrl = this.page.url();
    if (currentUrl.includes('/identity/verification') || currentUrl.includes('Verification')) {
      throw new Error(
        'Salesforce requires identity verification (MFA) for this login session.\n' +
          'For automated testing, choose one of:\n' +
          '  1. Add the test runner IP to Trusted IP Ranges:\n' +
          '     Setup → Security → Network Access → New Trusted IP Range\n' +
          '  2. Use loginWithSession() with a pre-authenticated SF CLI token:\n' +
          '     sf org display --json | jq -r .result.accessToken',
      );
    }
  }

  /**
   * Inject a Salesforce session ID directly into the browser.
   * Recommended for CI — obtain the session via:
   *   sf org display --json | jq '.result.accessToken'
   *
   * This avoids storing credentials in CI environment variables while
   * still achieving an authenticated browser session.
   */
  async loginWithSession(sessionId: string, instanceUrl: string): Promise<void> {
    const sid = encodeURIComponent(sessionId);
    const domain = new URL(instanceUrl).hostname;

    await this.page.context().addCookies([
      {
        name: 'sid',
        value: sid,
        domain,
        path: '/',
        secure: true,
        httpOnly: true,
        sameSite: 'None',
      },
    ]);

    // Navigate to the home page to validate the session
    await this.page.goto(`${instanceUrl}/lightning/page/home`);

    // If redirected back to login, the session ID was invalid
    const currentUrl = this.page.url();
    if (currentUrl.includes('/login')) {
      throw new Error(
        'loginWithSession: session ID was rejected. Ensure the token is current and the instance URL matches.',
      );
    }
  }
}
