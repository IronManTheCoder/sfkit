import { SalesforceAuth } from '../SalesforceAuth';
import { makeMockPage } from '../../__tests__/helpers/mockPage';

const INSTANCE_URL = 'https://test.my.salesforce.com';
const USERNAME = 'user@example.com';
const PASSWORD = 'p@ssw0rd';

describe('SalesforceAuth', () => {
  describe('login()', () => {
    it('navigates to login.salesforce.com by default', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.login({ username: USERNAME, password: PASSWORD, instanceUrl: INSTANCE_URL });

      expect(page.goto).toHaveBeenCalledWith('https://login.salesforce.com');
    });

    it('navigates to a custom loginUrl when provided', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.login({
        username: USERNAME,
        password: PASSWORD,
        instanceUrl: INSTANCE_URL,
        loginUrl: 'https://test.salesforce.com',
      });

      expect(page.goto).toHaveBeenCalledWith('https://test.salesforce.com');
    });

    it('fills username and password fields', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.login({ username: USERNAME, password: PASSWORD, instanceUrl: INSTANCE_URL });

      expect(page.getByLabel).toHaveBeenCalledWith('Username');
      expect(page.getByLabel).toHaveBeenCalledWith('Password');
    });

    it('clicks the Log In button', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.login({ username: USERNAME, password: PASSWORD, instanceUrl: INSTANCE_URL });

      expect(page.getByRole).toHaveBeenCalledWith('button', { name: 'Log In' });
    });

    it('waits for redirect away from /login', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.login({ username: USERNAME, password: PASSWORD, instanceUrl: INSTANCE_URL });

      expect(page.waitForURL).toHaveBeenCalledWith(
        expect.any(Function),
        expect.objectContaining({ waitUntil: 'domcontentloaded', timeout: 30_000 }),
      );
    });

    it('the waitForURL predicate rejects /login paths', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.login({ username: USERNAME, password: PASSWORD, instanceUrl: INSTANCE_URL });

      // Extract the URL predicate that was passed to waitForURL
      const predicate = (page.waitForURL as jest.Mock).mock.calls[0][0] as (url: URL) => boolean;

      expect(predicate(new URL('https://test.my.salesforce.com/login'))).toBe(false);
      expect(predicate(new URL('https://test.my.salesforce.com/lightning/page/home'))).toBe(true);
    });
  });

  describe('loginWithSession()', () => {
    const SESSION_ID = 'fake-session-id-abc123';

    it('injects the session cookie with correct properties', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.loginWithSession(SESSION_ID, INSTANCE_URL);

      const context = page.context();
      expect(context.addCookies).toHaveBeenCalledWith([
        expect.objectContaining({
          name: 'sid',
          value: encodeURIComponent(SESSION_ID),
          domain: 'test.my.salesforce.com',
          secure: true,
          httpOnly: true,
        }),
      ]);
    });

    it('navigates to the Lightning home page after injecting the cookie', async () => {
      const page = makeMockPage();
      const auth = new SalesforceAuth(page);

      await auth.loginWithSession(SESSION_ID, INSTANCE_URL);

      expect(page.goto).toHaveBeenCalledWith(`${INSTANCE_URL}/lightning/page/home`);
    });

    it('throws if the page redirects back to /login (invalid session)', async () => {
      const page = makeMockPage({ url: 'https://test.my.salesforce.com/login?ec=301' });
      const auth = new SalesforceAuth(page);

      await expect(auth.loginWithSession(SESSION_ID, INSTANCE_URL)).rejects.toThrow(
        'loginWithSession: session ID was rejected',
      );
    });

    it('does not throw when redirected to a non-login Lightning page', async () => {
      const page = makeMockPage({ url: 'https://test.my.salesforce.com/lightning/page/home' });
      const auth = new SalesforceAuth(page);

      await expect(auth.loginWithSession(SESSION_ID, INSTANCE_URL)).resolves.toBeUndefined();
    });
  });
});
