import type { Locator, Page } from '@playwright/test';

/**
 * Aura uses synthetic shadow DOM — standard selectors work, but class names
 * are auto-generated and unstable across releases. Strategy: target by visible
 * label text and ARIA role, which are stable across Salesforce releases.
 *
 * Both LWC and Aura are handled by the same ARIA-based approach, so these
 * utilities are thin wrappers that share the same strategy.
 */

/**
 * Locate a form field input by its label text in an Aura component.
 */
export function auraFieldByLabel(page: Page, label: string): Locator {
  return page.getByLabel(label, { exact: true });
}

/**
 * Locate a button by accessible name in an Aura component.
 */
export function auraButtonByLabel(page: Page, label: string): Locator {
  return page.getByRole('button', { name: label });
}

/**
 * Locate a picklist/select in an Aura component by its label.
 * Aura picklists may render as <select> or a custom combobox.
 */
export function auraPicklistByLabel(page: Page, label: string): Locator {
  // Try native select first, fall back to combobox role
  const selectLocator = page.locator('select').filter({ has: page.getByLabel(label) });
  const comboLocator = page.getByRole('combobox', { name: label });

  // Return a union that tries select first — Playwright will use whichever is visible
  return selectLocator.or(comboLocator);
}

/**
 * Locate a lookup field by label in an Aura component.
 */
export function auraLookupByLabel(page: Page, label: string): Locator {
  return page.getByLabel(label, { exact: true });
}

/**
 * Locate a lookup suggestion pill/option by its text.
 */
export function auraLookupOption(page: Page, optionText: string): Locator {
  return page.getByRole('option', { name: optionText });
}

/**
 * Locate a tab by its label text in an Aura tabset.
 */
export function auraTabByLabel(page: Page, label: string): Locator {
  return page.getByRole('tab', { name: label });
}

/**
 * App Launcher app tile by name.
 * The App Launcher renders a grid of app tiles — target by heading role.
 */
export function appLauncherTile(page: Page, appName: string): Locator {
  return page
    .locator('.appTile, .slds-app-launcher__tile, one-app-nav-bar-item-root')
    .filter({ hasText: appName })
    .first();
}

/**
 * App Launcher search input selector.
 */
export const APP_LAUNCHER_SEARCH_SELECTOR = 'input[placeholder="Search apps and items..."]';

/**
 * App Launcher open button selector (the grid icon in the nav bar).
 */
export const APP_LAUNCHER_BUTTON_SELECTOR =
  'button[title="App Launcher"], .appLauncher button, one-app-nav-bar-item-root[data-id="AppLauncher"] button';

/**
 * Record page header title selector — the h1 that shows the record name.
 */
export const RECORD_TITLE_SELECTOR =
  '.slds-page-header__title, records-record-layout-header h1, .highlights-region h1';

/**
 * Modal close button selector.
 */
export const MODAL_CLOSE_SELECTOR = 'button[title="Close"], button.slds-modal__close';
