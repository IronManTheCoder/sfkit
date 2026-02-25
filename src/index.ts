// Public API — everything a consumer of sfkit needs to import
export { SalesforcePage } from './page/SalesforcePage';
export { SalesforceAuth } from './auth/SalesforceAuth';
export type { LoginOptions } from './auth/SalesforceAuth';

// Playwright fixtures — the primary entry point for most users
export { test, expect } from './fixtures/sfFixtures';

// Selector utilities — exported for advanced use cases
export * as lwcSelectors from './selectors/lwc';
export * as auraSelectors from './selectors/aura';

// Config helper for playwright.config.ts
export interface SfKitConfig {
  instanceUrl: string;
  /**
   * Session ID from the Salesforce CLI (`sf org display --json | jq -r .result.accessToken`).
   * When provided, sfkit uses loginWithSession() and skips username/password entirely.
   * Recommended for CI and for orgs with MFA enforced.
   */
  sessionId?: string;
  username?: string;
  password?: string;
  /**
   * Salesforce login page URL.
   * Defaults to https://login.salesforce.com (production / Developer Edition).
   * Use https://test.salesforce.com for sandboxes and scratch orgs.
   */
  loginUrl?: string;
}

/**
 * Returns a Playwright `use` config block pre-populated with sfkit options.
 * Pass the result to defineConfig({ use: sfConfig({...}) }).
 *
 * Example:
 *   export default defineConfig({
 *     use: sfConfig({
 *       instanceUrl: process.env.SF_INSTANCE_URL!,
 *       username: process.env.SF_USERNAME!,
 *       password: process.env.SF_PASSWORD!,
 *     }),
 *   });
 */
export function sfConfig(opts: SfKitConfig): Record<string, unknown> {
  return {
    baseURL: opts.instanceUrl,
    sfkitOptions: opts,
  };
}
