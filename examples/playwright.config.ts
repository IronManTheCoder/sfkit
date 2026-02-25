import { defineConfig, devices } from '@playwright/test';
import { sfConfig } from 'sfkit';

export default defineConfig({
  testDir: '.',
  testMatch: '*.spec.ts',
  timeout: 60_000,
  retries: 1,
  use: sfConfig({
    instanceUrl: process.env.SF_INSTANCE_URL!,
    sessionId: process.env.SF_SESSION_ID,
    username: process.env.SF_USERNAME,
    password: process.env.SF_PASSWORD,
    loginUrl: process.env.SF_LOGIN_URL,
  }),
  reporter: [['html', { open: 'never' }]],
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
});
