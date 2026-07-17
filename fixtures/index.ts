import { test as base, type Page } from '@playwright/test';
import { AccountApiClient } from '../api-clients/AccountApiClient.js';
import { BookStoreApiClient } from '../api-clients/BookStoreApiClient.js';
import { LoginPage } from '../pages/LoginPage.js';
import { uniqueUsername, validPassword } from '../utils/testData.js';
import type { CreateUserResponse, GenerateTokenResponse } from '../types/index.js';

export interface TestUser {
  userId: string;
  username: string;
  password: string;
  token: string;
}

interface Fixtures {
  accountApi: AccountApiClient;
  bookStoreApi: BookStoreApiClient;
  /** Provisions a fresh DemoQA user via the API (bypassing the UI's reCAPTCHA-gated
   *  register form) and deletes it again once the test finishes. */
  testUser: TestUser;
  /** A page already logged in as `testUser`, sitting on /profile. */
  loggedInPage: Page;
}

export const test = base.extend<Fixtures>({
  accountApi: async ({ request }, use) => {
    await use(new AccountApiClient(request));
  },

  bookStoreApi: async ({ request }, use) => {
    await use(new BookStoreApiClient(request));
  },

  testUser: async ({ accountApi }, use) => {
    const username = uniqueUsername();
    const password = validPassword();

    const createRes = await accountApi.createUser(username, password);
    const created = (await createRes.json()) as CreateUserResponse;

    const tokenRes = await accountApi.generateToken(username, password);
    const tokenBody = (await tokenRes.json()) as GenerateTokenResponse;

    const user: TestUser = {
      userId: created.userID,
      username,
      password,
      token: tokenBody.token ?? '',
    };

    await use(user);

    await accountApi.deleteUser(user.userId, user.token).catch(() => undefined);
  },

  loggedInPage: async ({ page, testUser }, use) => {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(testUser.username, testUser.password);
    await page.waitForURL('**/profile');
    await use(page);
  },
});

export { expect } from '@playwright/test';
