import { test, expect } from '../../fixtures/index.js';
import { BooksPage } from '../../pages/BooksPage.js';
import { BookDetailPage } from '../../pages/BookDetailPage.js';
import type { BooksListResponse } from '../../types/index.js';

// TC1 — Book Store (/books): book list loads with all catalogue books and correct columns.
test('TC1 - book list loads with all catalogue books and correct columns', { tag: '@smoke' }, async ({
  page,
  bookStoreApi,
}) => {
  const apiRes = await bookStoreApi.getAllBooks();
  const { books } = (await apiRes.json()) as BooksListResponse;
  expect(books.length).toBeGreaterThan(0);

  const booksPage = new BooksPage(page);
  await booksPage.goto();

  await expect(booksPage.rows).toHaveCount(books.length);

  for (const book of books) {
    const row = booksPage.rows.filter({ hasText: book.title });
    await expect(row).toHaveCount(1);
    await expect(row.locator('img')).toBeVisible();
    await expect(row).toContainText(book.author);
    await expect(row).toContainText(book.publisher);
  }
});

// TC2 — Book Store (/books): search filters the book list by title.
test('TC2 - search filters the book list by title', async ({ page }) => {
  const booksPage = new BooksPage(page);
  await booksPage.goto();

  await booksPage.search('git');

  await expect(booksPage.rows).toHaveCount(1);
  await expect(booksPage.rows).toContainText('Git Pocket Guide');
});

// TC5 — Book Store (/books): clicking a book title navigates to its detail page.
test('TC5 - clicking a book title navigates to its detail page', { tag: '@smoke' }, async ({ page }) => {
  const booksPage = new BooksPage(page);
  await booksPage.goto();

  const title = 'Git Pocket Guide';
  const isbn = '9781449325862';

  await booksPage.clickBookTitle(title);

  await expect(page).toHaveURL(new RegExp(`/books\\?search=${isbn}$`));

  const detailPage = new BookDetailPage(page);
  await expect.poll(() => detailPage.fieldValue('ISBN')).toBe(isbn);
  await expect.poll(() => detailPage.fieldValue('title')).toBe(title);
});
