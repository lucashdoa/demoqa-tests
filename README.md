# DemoQA Book Store — Test Automation Framework

A Playwright + TypeScript framework covering **UI** and **API** test automation for the
[DemoQA Book Store](https://demoqa.com/books) application and its
[Swagger-documented REST API](https://demoqa.com/swagger).

## Project Overview

### Purpose

A UI + API automation framework built against a real, public application, following the
standard QA lifecycle: **explore → design test cases → automate the highest-value
subset**.

### Scope

Exploration of the app and API, performed by both me and the AI assistant (Claude Code with model Sonnet 4.6), produced a 39-case catalogue (20 UI, 19 API)
documented in [`Test Plan and Test Cases`](https://docs.google.com/spreadsheets/d/1OTyspuK5hgdinetkSSXM_rhM7glcaxED/edit?gid=1648128230#gid=1648128230). The critical and high priority tests were reviewed and manually executed before starting any automation work. Check the [`Test Execution Report`](https://docs.google.com/document/d/1gCixrqMmS8uzxZtXGGmAld1WYClJCkYY/edit?usp=sharing&ouid=111761604274586771404&rtpof=true&sd=true) for execution status (passed/failed) and screenshot evidence. All **13
Critical** and **14 High**-priority cases from that catalogue are automated here:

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

**Out of scope:** `/register` is gated by a live Google reCAPTCHA widget, so it isn't
automated — test users are provisioned via `POST /Account/v1/User` instead (no CAPTCHA).
Documented as Risk R1 in the test plan. Also, Medium and Low priority tests were left out for this initial solution due to time constraints.

## Technical Decisions

### Tools & libraries

- **[Playwright Test](https://playwright.dev/)** for both UI (`page`) and API
  (`request`/`APIRequestContext`) — one runner, one config, one report, instead of a
  separate HTTP client.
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

`tests/` holds only spec files; everything else lives in its own top-level directory
instead of a catch-all `src/`, so each concern is easy to find.

### Design patterns

- **Page Object Model**: every page exposes locators and small behaviours (`login()`,
  `addToCollection()`), keeping selectors in one place. DemoQA reuses the same HTML `id`
  on multiple elements (e.g. `userName-value` on every book-detail field, `submit`
  shared by Logout/Delete Account/Delete All Books), so page objects scope locators to a
  parent wrapper or use accessible role/name instead of raw `id`.
- **Facade / Adapter**: `AccountApiClient`/`BookStoreApiClient` are thin wrappers, not a
  full SDK — each method maps 1:1 to an endpoint and returns the raw `APIResponse`, so
  tests assert on status and body independently. This matters because
  `GenerateToken`/`Authorized` return **HTTP 200 even on failed auth** (`status:
  "Failed"` in the body) — a "throw on non-2xx" client would mask that.
- **Dependency Injection via Playwright fixtures** (`fixtures/index.ts`): `test.extend()`
  is the DI container. A test declares what it needs as destructured parameters (`async
  ({ accountApi, testUser }, ...) => {}`) instead of constructing an `AccountApiClient`
  or `LoginPage` itself; Playwright resolves and injects each one, and guarantees
  teardown via the code after `await use(...)`.
  - `accountApi` / `bookStoreApi` — API clients bound to the run's `request` context.
  - `testUser` — provisions a unique user via the API and deletes it afterward
    regardless of pass/fail, so UI tests get valid credentials without the
    CAPTCHA-gated register form. Doubles as an **Object Mother**: tests get a
    ready-to-use user instead of assembling one from lower-level calls.
  - `loggedInPage` — a `page` already logged in and sitting on `/profile`, removing
    login boilerplate.
- **Factory functions** for test data (`utils/testData.ts`): `uniqueUsername()`/
  `validPassword()` generate fresh, collision-free values per call (DemoQA rejects
  reused usernames with 409 and enforces password complexity), so tests never share or
  hardcode credentials.
- **Two Playwright projects**, `ui` and `api`, one config: `ui` launches Chromium, `api`
  never launches a browser (fixtures are only instantiated on demand), so the API suite
  runs in seconds.
- **Data-driven assertions**: where practical, tests fetch ground truth from the API
  (e.g. the catalogue, or a specific ISBN's fields) and assert against it, rather than
  hardcoding book titles/authors that could drift if the seed data changes.

### Assumptions

- Parallel execution was implemented with AI assistance but was not thoroughly reviewed. It seems to not be causing flakyness but it would be worth to double check if it was a priority for the exercise solution and if there was more time to work on it.
- Same thing as above for CI execution. Initial implementation was done with AI-assistance but was not thoroughly tested and reviewed since it was not mentioned as a priority in the exercise description. m state captured at login — tests add books before logging in through the UI.

## Execution Instructions

### Installation

```bash
npm install
npx playwright install chromium
```

(`npx playwright install --with-deps` needs `sudo`; if that's unavailable, the browser
binary alone is enough — DemoQA needs no extra OS-level dependencies.)

### Configuration

Both projects default to `https://demoqa.com`. Point at a different environment via env
vars — no config file needed:

```bash
UI_BASE_URL=https://staging.example.com API_BASE_URL=https://staging.example.com npm test
```

### Running tests

```bash
npm test              # run everything (ui + api projects)
npm run test:smoke    # smoke suite only — see below
npm run test:ui       # UI tests only, headless Chromium
npm run test:api      # API tests only, no browser
npm run test:headed   # UI tests with a visible browser window
npm run report        # open the last HTML report
npm run typecheck     # tsc --noEmit
```

### Smoke suite

10 of the 27 tests are tagged `@smoke` (5 UI, 5 API) — a fast, broad check that the app
and API are fundamentally working: catalogue browsing, navigation, login, the core
add-to-collection write path, and an auth guard, plus the API equivalents (create user,
generate token, reject without a token, catalogue schema, add a book). Runs in ~30s.

```bash
npm run test:smoke                        # both projects
npx playwright test --project=ui --grep @smoke   # UI-only smoke
```

Tags are set via Playwright's `test(title, { tag: '@smoke' }, fn)` option, so
`--grep @smoke` filters by tag regardless of project.

### Continuous Integration

[`.github/workflows/smoke.yml`](./.github/workflows/smoke.yml) runs the smoke suite on
every push to `main`/`dev` and on pull requests into `main` (plus manual triggers via
`workflow_dispatch`). It installs dependencies with `npm ci`, installs the Chromium
browser, runs `npm run test:smoke`, and uploads the HTML report as a build artifact.

Test artifacts (traces, screenshots, videos) go to `test-results/`; the HTML report to
`playwright-report/` — both gitignored.
