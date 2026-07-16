import type { Locator, Page } from '@playwright/test';

type DetailField =
  | 'ISBN'
  | 'title'
  | 'subtitle'
  | 'author'
  | 'publisher'
  | 'pages'
  | 'description'
  | 'website';

export class BookDetailPage {
  readonly page: Page;

  constructor(page: Page) {
    this.page = page;
  }

  async goto(isbn: string): Promise<void> {
    await this.page.goto(`/books?search=${isbn}`, { waitUntil: 'load' });
  }

  // Every field value on this page is rendered as a <label> reusing the same
  // id ("userName-value"), so the only reliable way to read a specific
  // field is to scope the lookup inside its own "<field>-wrapper" container.
  private fieldWrapper(field: DetailField): Locator {
    return this.page.locator(`#${field}-wrapper`);
  }

  async fieldValue(field: DetailField): Promise<string> {
    return (await this.fieldWrapper(field).locator('.col-md-9 label').innerText()).trim();
  }

  get addToCollectionButton(): Locator {
    return this.page.getByRole('button', { name: 'Add To Your Collection' });
  }

  get backToBookStoreButton(): Locator {
    return this.page.getByRole('button', { name: 'Back To Book Store' });
  }

  async addToCollection(): Promise<void> {
    // The click fires an async POST /BookStore/v1/Books; navigating away
    // before it resolves can abort the request, so wait for the response.
    const responsePromise = this.page.waitForResponse(
      (res) => res.url().includes('/BookStore/v1/Books') && res.request().method() === 'POST',
    );
    await this.addToCollectionButton.click();
    await responsePromise;
  }
}
