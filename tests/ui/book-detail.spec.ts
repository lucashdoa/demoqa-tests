import { test, expect } from '../../fixtures/index.js';
import { BookDetailPage } from '../../pages/BookDetailPage.js';
import type { Book } from '../../types/index.js';

const ISBN = '9781449325862';

// TC6 — Book Detail (/books?search={ISBN}): the detail page displays all expected fields.
test('TC6 - book detail page displays all expected fields', async ({ page, bookStoreApi }) => {
  const apiRes = await bookStoreApi.getBookByIsbn(ISBN);
  const expected = (await apiRes.json()) as Book;

  const detailPage = new BookDetailPage(page);
  await detailPage.goto(ISBN);

  await expect.poll(() => detailPage.fieldValue('ISBN')).toBe(expected.isbn);
  await expect.poll(() => detailPage.fieldValue('title')).toBe(expected.title);
  await expect.poll(() => detailPage.fieldValue('subtitle')).toBe(expected.subTitle);
  await expect.poll(() => detailPage.fieldValue('author')).toBe(expected.author);
  await expect.poll(() => detailPage.fieldValue('publisher')).toBe(expected.publisher);
  await expect.poll(() => detailPage.fieldValue('pages')).toBe(String(expected.pages));
  await expect.poll(() => detailPage.fieldValue('description')).toBe(expected.description);
  await expect.poll(() => detailPage.fieldValue('website')).toBe(expected.website);
});

// TC8 — Book Detail: an anonymous user does not see the collection button.
test('TC8 - anonymous user does not see the collection button', async ({ page }) => {
  const detailPage = new BookDetailPage(page);
  await detailPage.goto(ISBN);

  await expect(detailPage.addToCollectionButton).toHaveCount(0);
});
