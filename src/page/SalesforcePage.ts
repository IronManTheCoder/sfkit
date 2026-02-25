import type { Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { SalesforceAuth, type LoginOptions } from '../auth/SalesforceAuth';
import {
  lwcFieldByLabel,
  lwcButtonByLabel,
  lwcComboboxByLabel,
  lwcDropdownOption,
  lwcLookupByLabel,
  lwcLookupOption,
  lwcCheckboxByLabel,
  SF_SPINNER_SELECTOR,
  SF_ERROR_SELECTOR,
} from '../selectors/lwc';
import {
  auraTabByLabel,
  appLauncherTile,
  APP_LAUNCHER_BUTTON_SELECTOR,
  APP_LAUNCHER_SEARCH_SELECTOR,
  RECORD_TITLE_SELECTOR,
  MODAL_CLOSE_SELECTOR,
} from '../selectors/aura';

/**
 * Core sfkit class. Wraps a Playwright Page with Salesforce-aware helpers.
 * Handles LWC native shadow DOM and Aura synthetic shadow transparently —
 * test code stays clean and doesn't need to know which component framework
 * a given UI element is built with.
 */
export class SalesforcePage {
  private readonly auth: SalesforceAuth;

  constructor(readonly page: Page) {
    this.auth = new SalesforceAuth(page);
  }

  // ---------------------------------------------------------------------------
  // Auth
  // ---------------------------------------------------------------------------

  async login(opts: LoginOptions): Promise<void> {
    await this.auth.login(opts);
  }

  async loginWithSession(sessionId: string, instanceUrl: string): Promise<void> {
    await this.auth.loginWithSession(sessionId, instanceUrl);
  }

  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  /**
   * Open an app via the App Launcher. Handles the search + click flow.
   */
  async navigateToApp(appName: string): Promise<void> {
    await this.page.locator(APP_LAUNCHER_BUTTON_SELECTOR).first().click();

    const searchInput = this.page.locator(APP_LAUNCHER_SEARCH_SELECTOR);
    await searchInput.waitFor({ state: 'visible', timeout: 10_000 });
    await searchInput.fill(appName);

    const tile = appLauncherTile(this.page, appName);
    await tile.waitFor({ state: 'visible', timeout: 10_000 });
    await tile.click();

    await this.waitForPageLoad();
  }

  /**
   * Navigate to a standard object list view.
   * Example: navigateToObject('Account')
   */
  async navigateToObject(objectApiName: string): Promise<void> {
    await this.page.goto(`/lightning/o/${objectApiName}/list`);
    await this.waitForPageLoad();
  }

  /**
   * Navigate directly to a record page.
   */
  async navigateToRecord(objectApiName: string, recordId: string): Promise<void> {
    await this.page.goto(`/lightning/r/${objectApiName}/${recordId}/view`);
    await this.waitForPageLoad();
  }

  /**
   * Navigate to Salesforce Setup.
   */
  async navigateToSetup(): Promise<void> {
    await this.page.goto('/lightning/setup/SetupOneHome/home');
    await this.waitForPageLoad();
  }

  // ---------------------------------------------------------------------------
  // Field interactions — LWC + Aura transparent
  // ---------------------------------------------------------------------------

  /**
   * Fill a text, number, or textarea field by its label.
   */
  async fillField(label: string, value: string): Promise<void> {
    const field = lwcFieldByLabel(this.page, label);
    await field.waitFor({ state: 'visible', timeout: 10_000 });
    await field.clear();
    await field.fill(value);
  }

  /**
   * Fill a lookup field by typing a search term and selecting the first match.
   */
  async fillLookup(label: string, searchTerm: string): Promise<void> {
    const input = lwcLookupByLabel(this.page, label);
    await input.waitFor({ state: 'visible', timeout: 10_000 });
    await input.fill(searchTerm);

    // Wait for dropdown results to appear
    const option = lwcLookupOption(this.page, searchTerm);
    await option.waitFor({ state: 'visible', timeout: 10_000 });
    await option.first().click();
  }

  /**
   * Select an option from a picklist / combobox by label and option text.
   */
  async fillPicklist(label: string, option: string): Promise<void> {
    const combobox = lwcComboboxByLabel(this.page, label);
    await combobox.waitFor({ state: 'visible', timeout: 10_000 });
    await combobox.click();

    const item = lwcDropdownOption(this.page, option);
    await item.waitFor({ state: 'visible', timeout: 5_000 });
    await item.click();
  }

  /**
   * Fill a date field by label. Accepts ISO format (YYYY-MM-DD) or locale strings.
   * Clears the field first to avoid appending to existing values.
   */
  async fillDate(label: string, date: string): Promise<void> {
    const field = lwcFieldByLabel(this.page, label);
    await field.waitFor({ state: 'visible', timeout: 10_000 });
    await field.click();
    await field.clear();
    await field.fill(date);
    // Dismiss the date picker by pressing Tab
    await field.press('Tab');
  }

  /**
   * Set a checkbox by label to the desired checked state.
   */
  async fillCheckbox(label: string, checked: boolean): Promise<void> {
    const checkbox = lwcCheckboxByLabel(this.page, label);
    await checkbox.waitFor({ state: 'visible', timeout: 10_000 });
    const current = await checkbox.isChecked();
    if (current !== checked) {
      await checkbox.click();
    }
  }

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  /**
   * Click a button by its accessible label (header, footer, or inline).
   */
  async clickButton(label: string): Promise<void> {
    const btn = lwcButtonByLabel(this.page, label);
    await btn.waitFor({ state: 'visible', timeout: 10_000 });
    await btn.click();
  }

  /**
   * Click a tab by its visible label text.
   */
  async clickTab(label: string): Promise<void> {
    const tab = auraTabByLabel(this.page, label);
    await tab.waitFor({ state: 'visible', timeout: 10_000 });
    await tab.click();
    await this.waitForPageLoad();
  }

  /**
   * Click the "New" button on a list view.
   */
  async clickNew(): Promise<void> {
    await this.clickButton('New');
    await this.waitForPageLoad();
  }

  /**
   * Click the "Save" button on a record form.
   */
  async save(): Promise<void> {
    await this.clickButton('Save');
    await this.waitForPageLoad();
  }

  /**
   * Click the "Cancel" button on a record form.
   */
  async cancel(): Promise<void> {
    await this.clickButton('Cancel');
    await this.waitForPageLoad();
  }

  // ---------------------------------------------------------------------------
  // Assertions
  // ---------------------------------------------------------------------------

  /**
   * Assert that a Salesforce toast notification appears with the given message.
   * Toasts auto-dismiss in ~3s — this helper races the dismiss timer.
   *
   * Uses ARIA role locators (role="status" for success/info, role="alert" for
   * error/warning) which pierce LWC native shadow DOM natively. This is more
   * reliable than CSS class selectors, which changed in Spring '24 when
   * Salesforce migrated toasts to the lightning-toast LWC component.
   */
  async expectToast(message: string): Promise<void> {
    const toast = this.page.getByRole('status').or(this.page.getByRole('alert')).first();

    await toast.waitFor({ state: 'visible', timeout: 15_000 });
    await expect(toast).toContainText(message, { timeout: 5_000 });
  }

  /**
   * Read a field by label and assert its displayed value.
   *
   * In view mode, Salesforce does NOT render fields as labeled inputs — values
   * are plain text inside a .slds-form-element container alongside a <label> or <span>.
   * getByLabel() only works in edit mode. Instead, we locate the field container
   * that contains the label text and assert the value anywhere within it.
   */
  async expectFieldValue(label: string, value: string): Promise<void> {
    const fieldContainer = this.page
      .locator('.slds-form-element, lightning-output-field, records-record-layout-item')
      .filter({ hasText: label })
      .first();

    await expect(fieldContainer).toContainText(value, { timeout: 10_000 });
  }

  /**
   * Assert the record page title (h1 in the highlights panel).
   */
  async expectRecordTitle(title: string): Promise<void> {
    const heading = this.page.locator(RECORD_TITLE_SELECTOR);
    await expect(heading.first()).toContainText(title, { timeout: 10_000 });
  }

  /**
   * Assert no validation error messages are visible on the current page.
   */
  async expectNoErrors(): Promise<void> {
    const errors = this.page.locator(SF_ERROR_SELECTOR);
    await expect(errors).toHaveCount(0, { timeout: 5_000 });
  }

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  /**
   * Wait for Salesforce loading overlays and spinners to disappear.
   * Should be called after navigation and after actions that trigger re-renders.
   */
  async waitForPageLoad(): Promise<void> {
    await this.page.waitForLoadState('domcontentloaded');

    // Wait for any SF spinner to appear then disappear (or skip if it never appears)
    const spinner = this.page.locator(SF_SPINNER_SELECTOR);
    try {
      // Give the spinner a short window to appear
      await spinner.first().waitFor({ state: 'visible', timeout: 2_000 });
      // If it appeared, wait for it to go away
      await spinner.first().waitFor({ state: 'hidden', timeout: 30_000 });
    } catch {
      // Spinner never appeared — page was already ready, which is fine
    }
  }

  /**
   * Close any open modal dialogs on the page.
   */
  async dismissModals(): Promise<void> {
    const closeBtn = this.page.locator(MODAL_CLOSE_SELECTOR);
    const count = await closeBtn.count();
    for (let i = 0; i < count; i++) {
      await closeBtn.nth(i).click();
    }
  }
}
