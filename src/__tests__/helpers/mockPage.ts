import type { Page, Locator, BrowserContext } from '@playwright/test';

/**
 * Creates a chainable Locator mock.
 * All methods return either the locator itself (for chaining) or a jest.fn().
 */
export function makeMockLocator(overrides: Record<string, jest.Mock> = {}): jest.Mocked<Locator> {
  // Locator methods that return a new Locator (for chaining / .first() / .nth() / .or() / .filter())
  const locator = {} as jest.Mocked<Locator>;

  const chainSelf = jest.fn().mockReturnValue(locator);

  Object.assign(locator, {
    fill: jest.fn().mockResolvedValue(undefined),
    click: jest.fn().mockResolvedValue(undefined),
    clear: jest.fn().mockResolvedValue(undefined),
    press: jest.fn().mockResolvedValue(undefined),
    waitFor: jest.fn().mockResolvedValue(undefined),
    isChecked: jest.fn().mockResolvedValue(false),
    count: jest.fn().mockResolvedValue(0),
    first: chainSelf,
    nth: chainSelf,
    or: chainSelf,
    filter: chainSelf,
    ...overrides,
  });

  return locator;
}

/**
 * Creates a minimal Page mock suitable for sfkit tests.
 */
export function makeMockPage(
  overrides: {
    url?: string;
    locatorOverrides?: Partial<Record<keyof Locator, jest.Mock>>;
  } = {},
): jest.Mocked<Page> {
  const locator = makeMockLocator(overrides.locatorOverrides);

  const context: Partial<jest.Mocked<BrowserContext>> = {
    addCookies: jest.fn().mockResolvedValue(undefined),
  };

  const page = {
    goto: jest.fn().mockResolvedValue(null),
    url: jest
      .fn()
      .mockReturnValue(overrides.url ?? 'https://example.my.salesforce.com/lightning/page/home'),
    waitForURL: jest.fn().mockResolvedValue(undefined),
    waitForLoadState: jest.fn().mockResolvedValue(undefined),
    waitForSelector: jest.fn().mockResolvedValue(null),
    getByLabel: jest.fn().mockReturnValue(locator),
    getByRole: jest.fn().mockReturnValue(locator),
    locator: jest.fn().mockReturnValue(locator),
    context: jest.fn().mockReturnValue(context),
  } as unknown as jest.Mocked<Page>;

  return page;
}
