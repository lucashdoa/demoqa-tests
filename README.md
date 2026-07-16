# DemoQA Book Store — Test Automation Framework

A Playwright + TypeScript framework covering **UI** and **API** test automation for the
[DemoQA Book Store](https://demoqa.com/books) application and its
[Swagger-documented REST API](https://demoqa.com/swagger).

## Project Overview

### Purpose

This repository demonstrates a maintainable, well-documented UI + API automation
framework built against a real, publicly available application, following the standard
QA lifecycle: **explore → design test cases → automate the highest-value subset**.

### Scope

Test design started with manual exploration of the live application and its API,
producing a 39-case catalogue (20 UI, 19 API) in
[`test-plan-and-test-cases.xlsx`](./test-plan-and-test-cases.xlsx), with a companion
[`test-execution-report.docx`](./test-execution-report.docx) for manual-execution
sign-off. This repository automates all **13 Critical** and **14 High**-priority cases
from that catalogue — the ones considered non-negotiable, or highest-value, for release
confidence:

| Layer | Test Case | Priority | Spec file | What it verifies |
|---|---|---|---|---|
| UI | TC1 | Critical | `tests/ui/book-list.spec.ts` | Book list loads all catalogue books with correct columns |
| UI | TC2 | High | `tests/ui/book-list.spec.ts` | Search filters the book list by title |
| UI | TC5 | Critical | `tests/ui/book-list.spec.ts` | Clicking a book title navigates to its detail page |
| UI | TC6 | Critical | `tests/ui/book-detail.spec.ts` | Detail page displays all expected fields |
| UI | TC8 | High | `tests/ui/book-detail.spec.ts` | Anonymous user does not see the collection button |
| UI | TC9 | Critical | `tests/ui/login.spec.ts` | Successful login with valid credentials |
| UI | TC10 | High | `tests/ui/login.spec.ts` | Login fails with invalid username or password |
| UI | TC13 | Critical | `tests/ui/collection.spec.ts` | Logged-in user can add a book to their collection |
| UI | TC15 | Critical | `tests/ui/collection.spec.ts` | Profile lists only the current user's collection |
| UI | TC16 | High | `tests/ui/collection.spec.ts` | Deleting a single book removes it from the collection |
| UI | TC17 | High | `tests/ui/collection.spec.ts` | "Delete All Books" clears the entire collection |
| UI | TC19 | High | `tests/ui/collection.spec.ts` | Logout ends the session |
| UI | TC20 | High | `tests/ui/collection.spec.ts` | Direct navigation to `/profile` while logged out does not show an authenticated view |
| API | TC21 | Critical | `tests/api/account.spec.ts` | `POST /Account/v1/User` creates a user |
| API | TC22 | High | `tests/api/account.spec.ts` | `POST /Account/v1/User` rejects a duplicate username |
| API | TC24 | Critical | `tests/api/account.spec.ts` | `POST /Account/v1/GenerateToken` returns a usable token |
| API | TC25 | High | `tests/api/account.spec.ts` | `POST /Account/v1/GenerateToken` returns a Failed status without a 4xx for bad credentials |
| API | TC26 | High | `tests/api/account.spec.ts` | `POST /Account/v1/Authorized` reports true for valid credentials |
| API | TC28 | High | `tests/api/account.spec.ts` | `GET /Account/v1/User/{UUID}` returns the profile with books when authorized |
| API | TC29 | Critical | `tests/api/account.spec.ts` | `GET /Account/v1/User/{UUID}` rejects requests without a valid token |
| API | TC30 | High | `tests/api/account.spec.ts` | `DELETE /Account/v1/User/{UUID}` lets a user delete their own account |
| API | TC31 | Critical | `tests/api/bookstore.spec.ts` | `GET /BookStore/v1/Books` returns the full catalogue with correct schema |
| API | TC32 | Critical | `tests/api/bookstore.spec.ts` | `GET /BookStore/v1/Book` returns the correct book for a given ISBN |
| API | TC33 | High | `tests/api/bookstore.spec.ts` | `GET /BookStore/v1/Book` returns 400 for an unknown ISBN |
| API | TC34 | Critical | `tests/api/bookstore.spec.ts` | `POST /BookStore/v1/Books` adds a book for an authorized user |
| API | TC36 | Critical | `tests/api/bookstore.spec.ts` | `POST /BookStore/v1/Books` rejects requests without a valid token |
| API | TC37 | High | `tests/api/bookstore.spec.ts` | `DELETE /BookStore/v1/Book` removes a single book from the collection |

**Out of scope for automation:** the `/register` UI flow is gated by a live Google
reCAPTCHA widget and cannot be reliably automated; test users are instead provisioned
directly through `POST /Account/v1/User`, which has no CAPTCHA. This is documented as a
risk (R1) in the test plan.

## Technical Decisions

### Tools & libraries

- **[Playwright Test](https://playwright.dev/)** for both UI (`page`) and API
  (`request`/`APIRequestContext`) automation — one test runner, one config, one
  reporting pipeline, instead of stitching together a separate HTTP client.
- **TypeScript** for compile-time safety on API response shapes and page objects.

### Framework architecture

```
types/       Shared TypeScript interfaces for API request/response bodies
api-clients/ Thin REST client wrappers (AccountApiClient, BookStoreApiClient)
pages/       Page Object Models (BooksPage, BookDetailPage, LoginPage, ProfilePage)
fixtures/    Custom Playwright fixtures (test-data setup/teardown, DI)
utils/       Test data generation (unique usernames/passwords)
tests/
  ui/        UI specs, one file per page/flow
  api/       API specs, one file per resource
```

`tests/` holds only spec files. Everything specs depend on — page objects, API
clients, fixtures, types, test-data utilities — lives in its own top-level directory
rather than a catch-all `src/`, so each concern is easy to find and `tests/` stays a
pure test-script directory.

### Design patterns

- **Page Object Model** for the UI layer: every page exposes locators and small
  behaviours (`login()`, `addToCollection()`), keeping selectors in one place. DemoQA
  reuses the same HTML `id` on multiple elements (e.g. `userName-value` appears on
  every book-detail field, `submit` is shared by Logout/Delete Account/Delete All
  Books). Page objects scope locators to a parent wrapper or use accessible role/name
  instead of raw `id` selectors so tests stay resilient to this.
- **Facade / Adapter** over the raw HTTP layer: `AccountApiClient` and
  `BookStoreApiClient` are thin wrappers, not a full SDK — each method maps 1:1 to an
  endpoint and returns the raw Playwright `APIResponse`, so tests assert on status code
  and body independently. This matters because DemoQA's `GenerateToken`/`Authorized`
  endpoints return **HTTP 200 even on failed auth** (`status: "Failed"` in the body) — a
  hidden-status-in-body quirk that a "throw on non-2xx" client would mask.
- **Dependency Injection via Playwright fixtures** (`fixtures/index.ts`): `test.extend()`
  acts as the DI container. Instead of a test `new`-ing up an `AccountApiClient` or
  `LoginPage` itself, it declares what it needs as destructured fixture parameters
  (`async ({ accountApi, testUser }, ...) => {}`) and Playwright resolves, constructs,
  and injects each dependency on demand — tests stay decoupled from *how* a collaborator
  is built, only *that* it's available. The same mechanism gives every fixture a
  guaranteed teardown phase (the code after `await use(...)`), which is what makes
  cleanup reliable regardless of pass/fail:
  - `accountApi` / `bookStoreApi` — API clients bound to the run's `request` context.
  - `testUser` — provisions a unique user via the API before the test and deletes it
    afterward, regardless of pass/fail. This is how UI tests get valid credentials
    without touching the CAPTCHA-gated register form. It doubles as an **Object Mother**:
    tests ask for a ready-to-use, fully authenticated user rather than assembling one
    from lower-level API calls themselves.
  - `loggedInPage` — a `page` that is already logged in and sitting on `/profile`,
    removing login boilerplate from tests that only care about post-login behaviour.
- **Factory functions** for test data (`utils/testData.ts`): `uniqueUsername()` and
  `validPassword()` generate fresh, collision-free values on every call (DemoQA rejects
  reused usernames with a 409 and enforces password complexity), so tests never share
  or hardcode credentials that could collide across parallel runs.
- **Two Playwright projects**, `ui` and `api`, sharing one config: `ui` launches
  Chromium, `api` never launches a browser (Playwright only instantiates fixtures a
  test actually uses), so the API suite runs in seconds.
- **Data-driven assertions over hardcoded fixtures**: where practical, tests fetch
  ground truth from the API (e.g. the full catalogue, or a specific ISBN's fields) and
  assert the UI/another endpoint matches it, rather than hardcoding book titles/authors
  that could drift if DemoQA's seed data changes.

### Assumptions & noteworthy quirks

- The book catalogue is shared, public, seed data — tests avoid mutating it and only
  create/delete their own throwaway users and collection entries.
- `POST /BookStore/v1/Books` requires the ISBN to not already exist in the target
  user's collection; each test uses a freshly created user, so this can't collide
  across runs.
- The "Add to collection" button fires an async `POST /BookStore/v1/Books` that can be
  aborted by an immediate navigation; `BookDetailPage.addToCollection()` waits for that
  response before returning.
- The logout button's accessible name is inconsistently "Logout" (empty collection) vs.
  "Log out" (non-empty collection) depending on app state — `ProfilePage.logoutButton`
  matches both via a case-insensitive regex.
- The book detail page's "Website" field is styled to look like a link but is plain
  text, not an anchor tag — it's asserted as a text value, not a `link` role.
- `POST /Account/v1/Authorized` reports `false` for a brand-new user's correct
  credentials until a token has been generated for that user at least once via
  `POST /Account/v1/GenerateToken` — checked by requesting a token before Authorized in
  the test flow (the `testUser` fixture already does this as part of setup).
- Deleting a book (or all books) from `/profile` succeeds server-side immediately
  (verified via the underlying `DELETE` response), but the table only re-renders after
  a page reload, not in-place. `ProfilePage.deleteBook()`/`deleteAllBooks()` account for
  this. Likewise, a book added to a user's collection via the API *after* that user is
  already logged in in the browser won't appear in `/profile` even after navigating
  there again — the UI seeds its book list from state captured at login. Tests that add
  books via the API always do so before logging in through the UI.

## Execution Instructions

### Installation

```bash
npm install
npx playwright install chromium
```

(If `npx playwright install --with-deps` is unavailable in your environment because it
needs `sudo`, installing just the browser binary as above is sufficient — DemoQA needs
no special OS-level browser dependencies beyond what's already on most desktop Linux/
macOS/Windows setups.)

### Configuration

Both UI and API tests default to `https://demoqa.com`. To point at a different
environment, set `UI_BASE_URL`/`API_BASE_URL` as shell environment variables when
invoking a script — no config file or extra dependency needed:

```bash
UI_BASE_URL=https://staging.example.com API_BASE_URL=https://staging.example.com npm test
```

### Running tests

```bash
npm test              # run everything (ui + api projects)
npm run test:ui       # UI tests only, headless Chromium
npm run test:api      # API tests only, no browser
npm run test:headed   # UI tests with a visible browser window
npm run report        # open the last HTML report
npm run typecheck     # tsc --noEmit
```

Test artifacts (traces, screenshots, videos on failure) are written to
`test-results/`, and the HTML report to `playwright-report/`; both are gitignored.
