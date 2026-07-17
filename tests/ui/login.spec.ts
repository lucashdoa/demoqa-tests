import { test, expect } from '../../fixtures/index.js';
import { LoginPage } from '../../pages/LoginPage.js';
import { ProfilePage } from '../../pages/ProfilePage.js';

// TC9 — Login (/login): successful login with valid credentials.
test('TC9 - successful login with valid credentials redirects to profile', { tag: '@smoke' }, async ({
  page,
  testUser,
}) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(testUser.username, testUser.password);

  await page.waitForURL('**/profile');

  const profilePage = new ProfilePage(page);
  await expect(profilePage.userNameValue).toHaveText(testUser.username);
  await expect(profilePage.logoutButton).toBeVisible();
});

// TC10 — Login (/login): login fails with invalid username or password.
test('TC10 - login fails with invalid username or password', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login('nonexistent_user_zzz', 'WrongPass1!');

  await expect(page).toHaveURL(/\/login$/);
  await expect(loginPage.errorOutput).toHaveText('Invalid username or password!');
});
