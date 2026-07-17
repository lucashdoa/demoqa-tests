import type { APIRequestContext, APIResponse } from '@playwright/test';

export class BookStoreApiClient {
  constructor(private readonly request: APIRequestContext) {}

  getAllBooks(): Promise<APIResponse> {
    return this.request.get('/BookStore/v1/Books');
  }

  getBookByIsbn(isbn: string): Promise<APIResponse> {
    return this.request.get('/BookStore/v1/Book', { params: { ISBN: isbn } });
  }

  addBooksToCollection(
    userId: string,
    isbns: string[],
    token?: string,
  ): Promise<APIResponse> {
    return this.request.post('/BookStore/v1/Books', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      data: {
        userId,
        collectionOfIsbns: isbns.map((isbn) => ({ isbn })),
      },
    });
  }

  deleteBook(isbn: string, userId: string, token: string): Promise<APIResponse> {
    return this.request.delete('/BookStore/v1/Book', {
      headers: { Authorization: `Bearer ${token}` },
      data: { isbn, userId },
    });
  }

  deleteAllBooksForUser(userId: string, token: string): Promise<APIResponse> {
    return this.request.delete('/BookStore/v1/Books', {
      headers: { Authorization: `Bearer ${token}` },
      params: { UserId: userId },
    });
  }
}
