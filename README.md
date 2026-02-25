# sfkit

Playwright wrapper for reliable Salesforce UI testing — LWC + Aura aware.

QA engineers at Salesforce shops spend excessive time on manual regression testing because
standard automation tools break against Salesforce's LWC native shadow DOM, dynamic element
IDs, and 3x/year release cycle. sfkit wraps Playwright with Salesforce-aware helpers so you
can write stable tests in minutes, not days.

## Why sfkit?

| Problem | sfkit's answer |
|---|---|
| LWC native shadow DOM blocks `querySelector` | Uses Playwright ARIA locators that pierce shadow natively |
| Dynamic class names and IDs break selectors | Targets by label text and ARIA role — stable across releases |
| Toasts auto-dismiss in ~3s | `expectToast()` races the timer and captures immediately |
| Login setup is boilerplate | `sfConfig()` + fixture handle auth before every test |
| CI can't store Salesforce passwords | `loginWithSession()` accepts a token from Salesforce CLI |

---

## Installation

```bash
yarn add sfkit @playwright/test --dev
```

Playwright is a peer dependency — sfkit works with Playwright `^1.40.0`.

---

## Setup

**1. Configure your Playwright project**

```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';
import { sfConfig } from 'sfkit';

export default defineConfig({
  timeout: 60_000,
  retries: 1,
  use: sfConfig({
    instanceUrl: process.env.SF_INSTANCE_URL!,
    username: process.env.SF_USERNAME!,
    password: process.env.SF_PASSWORD!,
  }),
  reporter: [['html', { open: 'never' }]],
});
```

**2. Set environment variables**

```bash
export SF_INSTANCE_URL=https://your-org.my.salesforce.com
export SF_USERNAME=your@email.com
export SF_PASSWORD=yourpassword
```

For CI, use `SF_SESSION_ID` instead of a password (see [CI Authentication](#ci-authentication)).

---

## Writing tests

Import `test` and `expect` from `sfkit` instead of `@playwright/test`:

```typescript
import { test, expect } from 'sfkit';

test('create an account', async ({ sfPage }) => {
  await sfPage.navigateToApp('Sales');
  await sfPage.navigateToObject('Account');
  await sfPage.clickNew();

  await sfPage.fillField('Account Name', 'Acme Corp');
  await sfPage.fillPicklist('Industry', 'Technology');
  await sfPage.fillDate('Close Date', '03/31/2025');

  await sfPage.save();

  await sfPage.expectToast('was saved.');
  await sfPage.expectRecordTitle('Acme Corp');
  await sfPage.expectNoErrors();
});
```

---

## Running tests

```bash
# Run all tests
npx playwright test

# Run a specific spec file
npx playwright test account-crud.spec.ts

# View the HTML report
npx playwright show-report
```

---

## API Reference

### Auth

```typescript
// Username + password (dev orgs, sandboxes)
await sfPage.login({ username, password, instanceUrl });

// Session ID injection (CI — see below)
await sfPage.loginWithSession(sessionId, instanceUrl);
```

### Navigation

```typescript
await sfPage.navigateToApp('Sales');
await sfPage.navigateToObject('Account');              // list view
await sfPage.navigateToRecord('Account', recordId);   // specific record
await sfPage.navigateToSetup();
```

### Field interactions

```typescript
await sfPage.fillField('Account Name', 'Acme Corp');
await sfPage.fillLookup('Account Name', 'Acme');        // type-ahead lookup
await sfPage.fillPicklist('Industry', 'Technology');
await sfPage.fillDate('Close Date', '03/31/2025');
await sfPage.fillCheckbox('Active', true);
```

### Actions

```typescript
await sfPage.clickButton('Edit');
await sfPage.clickTab('Details');
await sfPage.clickNew();
await sfPage.save();
await sfPage.cancel();
```

### Assertions

```typescript
await sfPage.expectToast('was saved.');
await sfPage.expectFieldValue('Industry', 'Technology');
await sfPage.expectRecordTitle('Acme Corp');
await sfPage.expectNoErrors();
```

### Utilities

```typescript
await sfPage.waitForPageLoad();   // wait for SF spinners to clear
await sfPage.dismissModals();     // close open modal dialogs
```

---

## CI Authentication

Storing Salesforce passwords in CI is a security risk. Use session ID injection instead:

**1. Authenticate with Salesforce CLI locally or in CI:**
```bash
sf org login web --alias my-org
```

**2. Export the session token:**
```bash
export SF_SESSION_ID=$(sf org display --json | jq -r '.result.accessToken')
```

**3. Use `loginWithSession` in your test:**
```typescript
import { test } from 'sfkit';

test('my test', async ({ page }) => {
  const { SalesforcePage } = await import('sfkit');
  const sfPage = new SalesforcePage(page);

  await sfPage.loginWithSession(
    process.env.SF_SESSION_ID!,
    process.env.SF_INSTANCE_URL!,
  );

  // ... rest of your test
});
```

---

## Viewing reports

After a test run, open the HTML report:

```bash
npx playwright show-report
```

The report shows pass/fail per test, screenshots on failure, and execution timeline.
No additional configuration needed — sfkit uses Playwright's built-in reporter.

---

## LWC + Aura compatibility

sfkit targets Salesforce elements by ARIA role and label text — never by CSS class or
dynamic ID. This approach works across:

- **LWC** (Lightning Web Components) — native shadow DOM
- **Aura** — synthetic shadow DOM
- **Mixed orgs** — LWC and Aura components on the same page

You don't need to know which framework a component uses. `fillField`, `fillPicklist`,
and friends handle both transparently.

---

## Contributing

PRs welcome. Please open an issue first for significant changes.

```bash
# Install deps
yarn install

# Type check
yarn typecheck

# Lint
yarn lint

# Fix formatting
yarn format
```

---

## License

MIT
