import type { Locator, Page } from '@playwright/test';

export class BooksPage {
  readonly page: Page;
  readonly searchBox: Locator;
  readonly rows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.searchBox = page.locator('#searchBox');
    this.rows = page.locator('table tbody tr');
  }

  async goto(): Promise<void> {
    await this.page.goto('/books', { waitUntil: 'load' });
  }

  async search(term: string): Promise<void> {
    await this.searchBox.fill(term);
  }

  titleLink(title: string): Locator {
    // The row's <span> id embeds the raw title (e.g. "see-book-Git Pocket
    // Guide"), which contains spaces and breaks as a CSS id selector, so it
    // must be matched via an attribute selector instead of `#see-book-...`.
    return this.page.locator(`span[id="see-book-${title}"]`).getByRole('link', { name: title });
  }

  async clickBookTitle(title: string): Promise<void> {
    await this.titleLink(title).click();
  }

  async rowCount(): Promise<number> {
    return this.rows.count();
  }
}
