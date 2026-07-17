import { test, expect } from '../../fixtures/index.js';
import type { AddBookResponse, ApiErrorResponse, BooksListResponse } from '../../types/index.js';

const KNOWN_ISBN = '9781449325862';

// TC31 — BookStore API GET /BookStore/v1/Books: full catalogue returned with correct schema.
test('TC31 - full catalogue is returned with the correct schema', { tag: '@smoke' }, async ({ bookStoreApi }) => {
  const res = await bookStoreApi.getAllBooks();
  expect(res.status()).toBe(200);

  const body = (await res.json()) as BooksListResponse;
  expect(Array.isArray(body.books)).toBe(true);
  expect(body.books.length).toBeGreaterThan(0);

  for (const book of body.books) {
    expect(book).toEqual(
      expect.objectContaining({
        isbn: expect.any(String),
        title: expect.any(String),
        subTitle: expect.any(String),
        author: expect.any(String),
        publisher: expect.any(String),
        pages: expect.any(Number),
        description: expect.any(String),
        website: expect.any(String),
      }),
    );
  }
});

// TC32 — BookStore API GET /BookStore/v1/Book: a valid ISBN returns the correct book.
test('TC32 - a valid ISBN returns the correct book', async ({ bookStoreApi }) => {
  const catalogueRes = await bookStoreApi.getAllBooks();
  const { books } = (await catalogueRes.json()) as BooksListResponse;
  const expected = books.find((b) => b.isbn === KNOWN_ISBN);
  expect(expected).toBeDefined();

  const res = await bookStoreApi.getBookByIsbn(KNOWN_ISBN);
  expect(res.status()).toBe(200);

  const book = await res.json();
  expect(book).toMatchObject({ ...expected });
});

// TC33 — BookStore API GET /BookStore/v1/Book: an unknown ISBN returns 400.
test('TC33 - an unknown ISBN returns 400', async ({ bookStoreApi }) => {
  const res = await bookStoreApi.getBookByIsbn('0000000000000');
  expect(res.status()).toBe(400);
});

// TC34 — BookStore API POST /BookStore/v1/Books: a book can be added to an authorized user's collection.
test("TC34 - a book can be added to an authorized user's collection", { tag: '@smoke' }, async ({
  testUser,
  bookStoreApi,
  accountApi,
}) => {
  const res = await bookStoreApi.addBooksToCollection(
    testUser.userId,
    [KNOWN_ISBN],
    testUser.token,
  );
  expect(res.status()).toBe(201);

  const body = (await res.json()) as AddBookResponse;
  expect(body.books.some((b) => b.isbn === KNOWN_ISBN)).toBe(true);

  const userRes = await accountApi.getUser(testUser.userId, testUser.token);
  const userBody = await userRes.json();
  expect(userBody.books.some((b: { isbn: string }) => b.isbn === KNOWN_ISBN)).toBe(true);
});

// TC36 — BookStore API POST /BookStore/v1/Books: rejected without a valid token.
test('TC36 - POST books is rejected without a valid token', async ({
  testUser,
  bookStoreApi,
  accountApi,
}) => {
  const res = await bookStoreApi.addBooksToCollection(testUser.userId, [KNOWN_ISBN]);
  expect(res.status()).toBe(401);

  const body = (await res.json()) as ApiErrorResponse;
  expect(body.code).toBe('1200');

  const userRes = await accountApi.getUser(testUser.userId, testUser.token);
  const userBody = await userRes.json();
  expect(userBody.books).toHaveLength(0);
});

// TC37 — BookStore API DELETE /BookStore/v1/Book: a single book can be removed from the collection.
test('TC37 - a single book can be removed from the collection', async ({
  testUser,
  bookStoreApi,
  accountApi,
}) => {
  await bookStoreApi.addBooksToCollection(testUser.userId, [KNOWN_ISBN], testUser.token);

  const deleteRes = await bookStoreApi.deleteBook(KNOWN_ISBN, testUser.userId, testUser.token);
  expect(deleteRes.status()).toBe(204);

  const userRes = await accountApi.getUser(testUser.userId, testUser.token);
  const userBody = await userRes.json();
  expect(userBody.books.some((b: { isbn: string }) => b.isbn === KNOWN_ISBN)).toBe(false);
});
