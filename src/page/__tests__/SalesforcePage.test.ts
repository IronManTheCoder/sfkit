import { SalesforcePage } from '../SalesforcePage';
import { makeMockPage, makeMockLocator } from '../../__tests__/helpers/mockPage';
import { expect as jestExpect } from '@jest/globals';

const INSTANCE_URL = 'https://test.my.salesforce.com';

describe('SalesforcePage', () => {
  // ---------------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------------

  describe('navigateToObject()', () => {
    it('navigates to the standard list view URL for an object', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.navigateToObject('Account');

      jestExpect(page.goto).toHaveBeenCalledWith('/lightning/o/Account/list');
    });
  });

  describe('navigateToRecord()', () => {
    it('navigates to the record view URL', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.navigateToRecord('Contact', 'abc123');

      jestExpect(page.goto).toHaveBeenCalledWith('/lightning/r/Contact/abc123/view');
    });
  });

  describe('navigateToSetup()', () => {
    it('navigates to the Setup home URL', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.navigateToSetup();

      jestExpect(page.goto).toHaveBeenCalledWith('/lightning/setup/SetupOneHome/home');
    });
  });

  // ---------------------------------------------------------------------------
  // Field interactions
  // ---------------------------------------------------------------------------

  describe('fillField()', () => {
    it('locates the field by label and fills it', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.fillField('Account Name', 'Acme Corp');

      jestExpect(page.getByLabel).toHaveBeenCalledWith('Account Name', { exact: true });
      const locator = page.getByLabel('Account Name', { exact: true });
      jestExpect(locator.fill).toHaveBeenCalledWith('Acme Corp');
    });

    it('clears the field before filling', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.fillField('Account Name', 'Acme Corp');

      const locator = page.getByLabel('Account Name', { exact: true });
      // clear() must be called before fill()
      const clearOrder = (locator.clear as jest.Mock).mock.invocationCallOrder[0];
      const fillOrder = (locator.fill as jest.Mock).mock.invocationCallOrder[0];
      jestExpect(clearOrder).toBeLessThan(fillOrder);
    });
  });

  describe('fillPicklist()', () => {
    it('clicks the combobox then clicks the option', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.fillPicklist('Industry', 'Technology');

      jestExpect(page.getByRole).toHaveBeenCalledWith('combobox', { name: 'Industry' });
      jestExpect(page.getByRole).toHaveBeenCalledWith('option', { name: 'Technology' });
    });
  });

  describe('fillCheckbox()', () => {
    it('clicks the checkbox when current state differs from desired state', async () => {
      const locator = makeMockLocator({ isChecked: jest.fn().mockResolvedValue(false) });
      const page = makeMockPage();
      (page.getByLabel as jest.Mock).mockReturnValue(locator);
      const sfPage = new SalesforcePage(page);

      await sfPage.fillCheckbox('Active', true); // want true, currently false → should click

      jestExpect(locator.click).toHaveBeenCalledTimes(1);
    });

    it('does not click the checkbox when it is already in the desired state', async () => {
      const locator = makeMockLocator({ isChecked: jest.fn().mockResolvedValue(true) });
      const page = makeMockPage();
      (page.getByLabel as jest.Mock).mockReturnValue(locator);
      const sfPage = new SalesforcePage(page);

      await sfPage.fillCheckbox('Active', true); // want true, already true → no click

      jestExpect(locator.click).not.toHaveBeenCalled();
    });
  });

  describe('fillDate()', () => {
    it('fills the date field and presses Tab to dismiss the picker', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.fillDate('Close Date', '03/31/2025');

      const locator = page.getByLabel('Close Date', { exact: true });
      jestExpect(locator.fill).toHaveBeenCalledWith('03/31/2025');
      jestExpect(locator.press).toHaveBeenCalledWith('Tab');
    });
  });

  // ---------------------------------------------------------------------------
  // Actions
  // ---------------------------------------------------------------------------

  describe('clickButton()', () => {
    it('locates a button by accessible name and clicks it', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.clickButton('Save');

      jestExpect(page.getByRole).toHaveBeenCalledWith('button', { name: 'Save' });
      const locator = page.getByRole('button', { name: 'Save' });
      jestExpect(locator.click).toHaveBeenCalled();
    });
  });

  describe('save()', () => {
    it('clicks the Save button', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.save();

      jestExpect(page.getByRole).toHaveBeenCalledWith('button', { name: 'Save' });
    });
  });

  describe('cancel()', () => {
    it('clicks the Cancel button', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.cancel();

      jestExpect(page.getByRole).toHaveBeenCalledWith('button', { name: 'Cancel' });
    });
  });

  // ---------------------------------------------------------------------------
  // Utilities
  // ---------------------------------------------------------------------------

  describe('waitForPageLoad()', () => {
    it('waits for domcontentloaded', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.waitForPageLoad();

      jestExpect(page.waitForLoadState).toHaveBeenCalledWith('domcontentloaded');
    });

    it('does not throw when no spinner appears (timeout path)', async () => {
      // The spinner waitFor will reject (spinner never appeared) — should be swallowed
      const spinnerLocator = makeMockLocator({
        waitFor: jest.fn().mockRejectedValue(new Error('Timeout')),
      });
      const page = makeMockPage();
      (page.locator as jest.Mock).mockReturnValue(spinnerLocator);
      const sfPage = new SalesforcePage(page);

      await jestExpect(sfPage.waitForPageLoad()).resolves.toBeUndefined();
    });
  });

  describe('dismissModals()', () => {
    it('clicks the close button for each open modal', async () => {
      const closeLocator = makeMockLocator({ count: jest.fn().mockResolvedValue(2) });
      const page = makeMockPage();
      (page.locator as jest.Mock).mockReturnValue(closeLocator);
      const sfPage = new SalesforcePage(page);

      await sfPage.dismissModals();

      // nth(0) and nth(1) should both be clicked
      jestExpect(closeLocator.nth).toHaveBeenCalledWith(0);
      jestExpect(closeLocator.nth).toHaveBeenCalledWith(1);
      jestExpect(closeLocator.click).toHaveBeenCalledTimes(2);
    });

    it('does nothing when no modals are open', async () => {
      const closeLocator = makeMockLocator({ count: jest.fn().mockResolvedValue(0) });
      const page = makeMockPage();
      (page.locator as jest.Mock).mockReturnValue(closeLocator);
      const sfPage = new SalesforcePage(page);

      await sfPage.dismissModals();

      jestExpect(closeLocator.click).not.toHaveBeenCalled();
    });
  });

  // ---------------------------------------------------------------------------
  // Auth delegation
  // ---------------------------------------------------------------------------

  describe('login()', () => {
    it('delegates to SalesforceAuth.login() using the default login URL', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.login({ username: 'u', password: 'p', instanceUrl: INSTANCE_URL });

      jestExpect(page.goto).toHaveBeenCalledWith('https://login.salesforce.com');
    });
  });

  describe('loginWithSession()', () => {
    it('delegates to SalesforceAuth.loginWithSession()', async () => {
      const page = makeMockPage();
      const sfPage = new SalesforcePage(page);

      await sfPage.loginWithSession('sid-token', INSTANCE_URL);

      const ctx = page.context();
      jestExpect(ctx.addCookies).toHaveBeenCalled();
      jestExpect(page.goto).toHaveBeenCalledWith(`${INSTANCE_URL}/lightning/page/home`);
    });
  });
});
