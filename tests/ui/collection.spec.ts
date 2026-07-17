import { test, expect } from '../../fixtures/index.js';
import { BookDetailPage } from '../../pages/BookDetailPage.js';
import { ProfilePage } from '../../pages/ProfilePage.js';
import { LoginPage } from '../../pages/LoginPage.js';
import { uniqueUsername, validPassword } from '../../utils/testData.js';

const BOOK_A = { isbn: '9781449325862', title: 'Git Pocket Guide' };
const BOOK_B = { isbn: '9781449331818', title: 'Learning JavaScript Design Patterns' };

// TC13 — Book Detail (authenticated): a logged-in user can add a book to their collection.
test('TC13 - logged-in user can add a book to their collection', { tag: '@smoke' }, async ({
  loggedInPage,
}) => {
  const detailPage = new BookDetailPage(loggedInPage);
  await detailPage.goto(BOOK_A.isbn);
  await detailPage.addToCollection();

  const profilePage = new ProfilePage(loggedInPage);
  await profilePage.goto();

  await expect(profilePage.bookTitleCell(BOOK_A.title)).toBeVisible();
});

// TC15 — Profile (/profile): the profile page lists only the current user's collection.
test("TC15 - profile page lists only the current user's collection", async ({
  page,
  accountApi,
  bookStoreApi,
}) => {
  const userA = { username: uniqueUsername('userA'), password: validPassword() };
  const userB = { username: uniqueUsername('userB'), password: validPassword() };

  const createdA = await (await accountApi.createUser(userA.username, userA.password)).json();
  const createdB = await (await accountApi.createUser(userB.username, userB.password)).json();
  const tokenA = (
    await (await accountApi.generateToken(userA.username, userA.password)).json()
  ).token as string;
  const tokenB = (
    await (await accountApi.generateToken(userB.username, userB.password)).json()
  ).token as string;

  await bookStoreApi.addBooksToCollection(createdA.userID, [BOOK_A.isbn], tokenA);
  await bookStoreApi.addBooksToCollection(createdB.userID, [BOOK_B.isbn], tokenB);

  try {
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(userA.username, userA.password);
    await page.waitForURL('**/profile');

    const profilePage = new ProfilePage(page);
    await expect(profilePage.rows).toHaveCount(1);
    await expect(profilePage.bookTitleCell(BOOK_A.title)).toBeVisible();
    await expect(profilePage.bookTitleCell(BOOK_B.title)).toHaveCount(0);
    await expect(profilePage.userNameValue).toHaveText(userA.username);
  } finally {
    await accountApi.deleteUser(createdA.userID, tokenA).catch(() => undefined);
    await accountApi.deleteUser(createdB.userID, tokenB).catch(() => undefined);
  }
});

// TC16 — Profile (/profile): deleting a single book removes it from the collection.
// Books must be added via the API *before* logging in through the UI: DemoQA
// hydrates the profile page's book list from the state captured at login, so a
// book added via the API to an already-logged-in session never appears without
// a fresh login (see TC17 below for the same constraint).
test('TC16 - deleting a single book removes it from the collection', async ({
  page,
  testUser,
  bookStoreApi,
}) => {
  await bookStoreApi.addBooksToCollection(testUser.userId, [BOOK_A.isbn], testUser.token);

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(testUser.username, testUser.password);
  await page.waitForURL('**/profile');

  const profilePage = new ProfilePage(page);
  await expect(profilePage.rows).toHaveCount(1);

  await profilePage.deleteBook(BOOK_A.isbn);

  await expect(profilePage.rows).toHaveCount(0);
});

// TC17 — Profile (/profile): "Delete All Books" clears the entire collection.
test('TC17 - Delete All Books clears the entire collection', async ({
  page,
  testUser,
  bookStoreApi,
}) => {
  await bookStoreApi.addBooksToCollection(
    testUser.userId,
    [BOOK_A.isbn, BOOK_B.isbn],
    testUser.token,
  );

  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(testUser.username, testUser.password);
  await page.waitForURL('**/profile');

  const profilePage = new ProfilePage(page);
  await expect(profilePage.rows).toHaveCount(2);

  await profilePage.deleteAllBooks();

  await expect(profilePage.rows).toHaveCount(0);
});

// TC19 — Profile (/profile): logout ends the session.
test('TC19 - logout ends the session', async ({ loggedInPage }) => {
  const profilePage = new ProfilePage(loggedInPage);

  await profilePage.logoutButton.click();
  await loggedInPage.waitForURL('**/login');

  await profilePage.goto();
  await expect(profilePage.loggedOutMessage).toBeVisible();
});

// TC20 — Profile (/profile): direct navigation while logged out does not show an authenticated view.
test('TC20 - direct navigation to /profile while logged out does not show an authenticated view', { tag: '@smoke' }, async ({
  page,
}) => {
  const profilePage = new ProfilePage(page);
  await profilePage.goto();

  await expect(profilePage.loggedOutMessage).toBeVisible();
  await expect(profilePage.rows).toHaveCount(0);
});
