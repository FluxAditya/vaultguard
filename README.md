# VaultGuard ? Banking Reliability Lab

A custom Playwright + TypeScript portfolio project testing a self-contained banking simulator. It checks a concrete problem: transfers must move the right amount exactly once, keep balances consistent, reject unauthorized accounts, and recover from service failures.

## Run the demo

Requires Node.js 20+.

```powershell
cd "D:\Backend project\vaultguard"
npm ci
npx playwright install chromium firefox
npm start
```

Open http://127.0.0.1:4190, create an account (password at least 10 characters), sign in and transfer simulated money from checking to savings. Stop with Ctrl+C. New customers receive $1,000 checking and $500 savings. All data is in memory and disappears when the server stops.

## Run automation

```powershell
npm run typecheck
npm test
npm run report
```

Playwright starts the local server automatically. Tests create unique customers so parallel tests do not share balances. `npm run test:ui` opens the interactive test runner; `npm run test:api` runs API tests; `npm run test:smoke` runs the tagged critical scenarios. Chromium, Firefox and an emulated mobile viewport execute the UI suite. Mobile emulation is not a real-device test.

## Structure

- `demo/`: local HTTP API and browser application, no third-party banking service required.
- `tests/fixtures/`: API account setup with unique data per test.
- `tests/pages/`: reusable browser interactions and balance assertions.
- `tests/e2e/`: registration, authentication, transfer, validation, recovery and logout tests.
- `tests/api/`: money integrity, idempotency, concurrency and account isolation tests.
- `playwright.config.ts`: browser projects, retries and evidence collection.
- `.github/workflows/tests.yml`: CI with downloadable HTML/JUnit reports, screenshots, videos and traces.

## Design

Amounts use integer cents. An idempotency key identifies a transfer: replaying it returns the same result; reusing it for a different payload returns 409. The UI retains that key on a failed request. A session cookie identifies the customer; account IDs are resolved only inside that customer's account collection. Transfers and their history entry are applied together without asynchronous work between validation and mutation in this single-process simulator.

This is a test lab, not real banking software. It does not implement persistent database transactions, distributed concurrency, real payments, MFA, rate limiting, password recovery, session expiry or regulatory controls. Passwords are hashed with scrypt. Local HTTP cookies intentionally lack Secure; deployment security would require further work. No external credentials or paid services are needed.

## CI and environments

Publish this folder as the repository root so its workflow and package lock are found. CI installs dependencies and browsers, checks TypeScript and runs all projects. `BASE_URL` can target another instance of this exact simulator; it disables automatic local server startup. It cannot target an arbitrary banking website without adapting API routes and page objects. `.env.example` documents configuration; variables must be exported explicitly.

## Resume example

**VaultGuard ? Banking Automation | Playwright, TypeScript, API testing, GitHub Actions**

- Built a banking automation lab covering customer registration, authenticated transfers, transaction history and failure recovery.
- Verified balance integrity, account isolation and transfer idempotency with API tests, including concurrent duplicate requests.
- Added reusable page objects, isolated test fixtures, desktop/mobile browser coverage and CI failure evidence.

Use passing results you have personally verified. Read `docs/test-plan.md` and `docs/interview-guide.md` to explain the design; do not claim production banking experience from this simulator.

## Local verification

TypeScript validation passed. API, Chromium desktop and mobile-emulation tests were exercised locally. Firefox is configured but crashed at browserContext.newPage in this Windows environment, including a single-worker reproduction. Its results are not verified; CI should provide an independent run. To run the locally working projects:

```powershell
node node_modules/@playwright/test/cli.js test --project=api --project=chromium --project=mobile --workers=2
```

The lost-response scenario commits a transfer, replaces the response with a 504, then retries and checks that the account was debited only once.
