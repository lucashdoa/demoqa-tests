import type { Locator, Page } from '@playwright/test';

export class ProfilePage {
  readonly page: Page;
  readonly rows: Locator;
  // Scoped under #books-wrapper because "userName-value" is an id reused
  // elsewhere on the page (e.g. inside individual book detail fields).
  readonly userNameValue: Locator;
  readonly logoutButton: Locator;
  readonly deleteAllBooksButton: Locator;
  readonly loggedOutMessage: Locator;
  // Both the single-book and delete-all confirmations reuse this same modal.
  private readonly confirmDialogOkButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.rows = page.locator('table tbody tr');
    this.userNameValue = page.locator('#books-wrapper #userName-value');
    // DemoQA renders this button's label inconsistently ("Logout" when the
    // collection is empty, "Log out" once it has books), so match either.
    this.logoutButton = page.getByRole('button', { name: /log ?out/i });
    this.deleteAllBooksButton = page.getByRole('button', { name: 'Delete All Books' });
    this.loggedOutMessage = page.getByText(/currently you are not logged into/i);
    this.confirmDialogOkButton = page.locator('#closeSmallModal-ok');
  }

  async goto(): Promise<void> {
    await this.page.goto('/profile', { waitUntil: 'load' });
  }

  bookTitleCell(title: string): Locator {
    return this.page.locator(`span[id="see-book-${title}"]`);
  }

  deleteBookButton(isbn: string): Locator {
    return this.page.locator(`span[id="delete-record-${isbn}"]`);
  }

  async rowCount(): Promise<number> {
    return this.rows.count();
  }

  async deleteBook(isbn: string): Promise<void> {
    await this.deleteBookButton(isbn).click();
    await this.confirmDialogOkButton.click();
  }

  async deleteAllBooks(): Promise<void> {
    await this.deleteAllBooksButton.click();
    await this.confirmDialogOkButton.click();
    // The delete succeeds server-side immediately, but the table doesn't
    // re-render until the page is reloaded.
    await this.page.reload({ waitUntil: 'load' });
  }
}
