import type { Locator, Page } from '@playwright/test';

/**
 * LWC uses native shadow DOM — document.querySelector won't pierce it.
 * Playwright's ARIA locators (getByRole, getByLabel) pierce native shadow natively.
 * These utilities provide the fallback paths when ARIA alone isn't enough.
 */

/**
 * Locate a form field label within LWC shadow DOM by its visible label text.
 * Prefers ARIA/label locators which pierce shadow natively.
 */
export function lwcFieldByLabel(page: Page, label: string): Locator {
  return page.getByLabel(label, { exact: true });
}

/**
 * Locate a button within LWC shadow by its accessible name.
 */
export function lwcButtonByLabel(page: Page, label: string): Locator {
  return page.getByRole('button', { name: label });
}

/**
 * Locate a combobox (picklist) by its label.
 * LWC comboboxes render as <lightning-combobox> with native shadow.
 */
export function lwcComboboxByLabel(page: Page, label: string): Locator {
  return page.getByRole('combobox', { name: label });
}

/**
 * Locate an option inside an open LWC dropdown by its visible text.
 */
export function lwcDropdownOption(page: Page, optionText: string): Locator {
  return page.getByRole('option', { name: optionText });
}

/**
 * Locate a lookup input by label. LWC lookups are autocomplete comboboxes.
 */
export function lwcLookupByLabel(page: Page, label: string): Locator {
  return page.getByRole('combobox', { name: label });
}

/**
 * Locate a lookup suggestion by its visible name in the dropdown.
 */
export function lwcLookupOption(page: Page, optionText: string): Locator {
  return page.getByRole('option', { name: optionText });
}

/**
 * Locate a checkbox by label. LWC checkboxes are native <input type="checkbox">
 * wrapped in shadow — getByLabel pierces it.
 */
export function lwcCheckboxByLabel(page: Page, label: string): Locator {
  return page.getByLabel(label, { exact: true });
}

/**
 * Salesforce spinner/loading overlay selector.
 * Used by waitForPageLoad to know when the page is ready.
 */
export const SF_SPINNER_SELECTOR = 'lightning-spinner, .slds-spinner_container';

/**
 * Toast notification container selector.
 * Covers both modern lightning-toast-container and legacy .toastContainer.
 */
export const SF_TOAST_SELECTOR = 'lightning-toast-container, .toastContainer';

/**
 * Toast message ARIA roles.
 * Modern lightning-toast renders a div[role="status"] (success/info) or
 * div[role="alert"] (error/warning) inside its shadow DOM.
 * Playwright's getByRole() pierces native shadow — no CSS class dependency.
 *
 * @deprecated Use expectToast() which targets by ARIA role directly.
 */
export const SF_TOAST_MESSAGE_SELECTOR = '[role="status"], [role="alert"]';

/**
 * Validation error message selector on record forms.
 */
export const SF_ERROR_SELECTOR =
  '.errorMessageBlock, .slds-has-error .slds-form-error, lightning-input .slds-has-error';
