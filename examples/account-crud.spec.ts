import { test } from 'sfkit';

/**
 * End-to-end CRUD example for the Account standard object.
 * Demonstrates sfkit's full field-interaction API in idiomatic Playwright style.
 *
 * Prerequisites:
 *   - SF_INSTANCE_URL, SF_USERNAME, SF_PASSWORD set in environment
 *   - The org must have the Sales app and Account object accessible
 */

test.describe('Account CRUD', () => {
  test('create a new account', async ({ sfPage }) => {
    await sfPage.navigateToApp('Sales');
    await sfPage.navigateToObject('Account');
    await sfPage.clickNew();

    await sfPage.fillField('Account Name', 'Acme Corp');
    await sfPage.fillPicklist('Industry', 'Technology');
    await sfPage.fillPicklist('Type', 'Prospect');
    await sfPage.fillField('Phone', '415-555-0100');
    await sfPage.fillField('Website', 'https://acme.example.com');

    await sfPage.save();

    await sfPage.expectToast('was saved.');
    await sfPage.expectRecordTitle('Acme Corp');
    await sfPage.expectNoErrors();
  });

  test('edit an existing account', async ({ sfPage }) => {
    await sfPage.navigateToObject('Account');

    // Click on the first account in the list view
    await sfPage.page.getByRole('link', { name: 'Acme Corp' }).first().click();
    await sfPage.waitForPageLoad();

    // Edit the record
    await sfPage.clickButton('Edit');
    await sfPage.fillField('Phone', '415-555-0199');
    await sfPage.save();

    await sfPage.expectToast('was saved.');
    await sfPage.expectNoErrors();
  });

  test('view account details tab', async ({ sfPage }) => {
    await sfPage.navigateToObject('Account');

    await sfPage.page.getByRole('link', { name: 'Acme Corp' }).first().click();
    await sfPage.waitForPageLoad();

    await sfPage.clickTab('Details');

    await sfPage.expectFieldValue('Industry', 'Technology');
    await sfPage.expectFieldValue('Type', 'Prospect');
  });

  test('fill a lookup field on a Contact', async ({ sfPage }) => {
    await sfPage.navigateToObject('Contact');
    await sfPage.clickNew();

    await sfPage.fillField('Last Name', 'Test Contact');
    await sfPage.fillLookup('Account Name', 'Acme');

    await sfPage.save();

    await sfPage.expectToast('was saved.');
    await sfPage.expectRecordTitle('Test Contact');
    await sfPage.expectNoErrors();
  });

  test('create an opportunity with a date field', async ({ sfPage }) => {
    await sfPage.navigateToApp('Sales');
    await sfPage.navigateToObject('Opportunity');
    await sfPage.clickNew();

    await sfPage.fillField('Opportunity Name', 'Acme Q1 Deal');
    await sfPage.fillLookup('Account Name', 'Acme');
    await sfPage.fillPicklist('Stage', 'Prospecting');
    await sfPage.fillDate('Close Date', '03/31/2025');
    await sfPage.fillField('Amount', '50000');

    await sfPage.save();

    await sfPage.expectToast('was saved.');
    await sfPage.expectRecordTitle('Acme Q1 Deal');
    await sfPage.expectNoErrors();
  });
});
