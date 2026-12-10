# TESTING.md — Test Strategy and Gates

> Tests exist (Jest) but coverage is thin: two suites, nine tests, covering the auth service and the root controller. Domain logic has no tests because it is not implemented. This file defines what must be tested as it is built.

## 1. Tooling

| Tool | Role |
| --- | --- |
| Jest 30 + `ts-jest` | Unit tests, `rootDir: src`, `*.spec.ts` |
| `@nestjs/testing` | Nest DI test modules |
| `supertest` | HTTP-level assertions (e2e) |
| GitHub Actions `ci.yml` | `npm test -- --runInBand`, then `npm run build` |

- `npm test` runs unit tests.
- `npm run test:cov` for coverage.
- `npm run test:e2e` targets `test/jest-e2e.json`; the `test/` directory does **not** exist yet — creating it is a task, not an assumption.

## 2. Current state

| Suite | Covers |
| --- | --- |
| `src/modules/auth/provider/auth.service.spec.ts` | OTP request/verify branches (mocked providers) |
| `src/app.controller.spec.ts` | Root redirect |

- No tests for plans, users, notifications, guards, or the global filter/interceptor.
- No integration/e2e tests, no database tests.
- Lint currently has pre-existing errors; CI does not run lint (it is commented out).

## 3. What must be tested

### 3.1 Pure logic (highest value, no DB)

- Phone normalization (`09`, `+98`, `0098`, bare `9`, invalid input).
- OTP: hash/compare, expiry, attempt cap, cooldown boundary.
- Slot generation: duration 15/30/45/60, weekday mapping (Saturday = 0), day boundaries, 14-day horizon, past/closed days, taken slots marked unavailable.
- Cutoff: cancel/reschedule allowed strictly before 4 hours; boundary at exactly 4h.
- Pricing: rial integers, plan totals, `months = 0` free plan semantics.
- Subscription entitlement: trial start at approval, expiry → hard gate, `maxBarbers`.

### 3.2 Services with mocked repositories

- Auth: missing account returns generic success; wrong role; pending/blocked account (target).
- Reservations: create validates active salon, assignment, horizon, availability; conflict → `409`.
- Reviews: one-per-user rule; rating aggregate.
- Plans/admin: authorization and ownership branches.
- Guards: no cookie → `401`; bad/expired token → `401`; wrong role → `403`; no roles required → pass.

### 3.3 HTTP / integration (e2e)

- Auth flow end-to-end with a test database or testcontainers: request OTP (dev), verify, cookies set, `me`, refresh rotation, logout.
- Public discovery returns only active, non-expired salons.
- Booking conflict under concurrency → one succeeds, one `409`.
- Owner A cannot read/modify Owner B's salon.
- Payment callback is verified and idempotent (with a fake gateway).
- Error envelope and status codes match [API.md](./API.md).

### 3.4 Database constraints

- Overlap constraint rejects a second reservation for the same barber/time.
- Partial unique index allows one active/trial subscription per salon.
- `branch.salon_id` consistency.

## 4. Test data

- Builders/factories for accounts, salons, branches, barbers, schedules, reservations, plans, subscriptions.
- Fixed clock injection for time-dependent logic; do not depend on the real `Date.now()` in assertions.
- Use `Asia/Tehran` explicitly when converting dates in tests.
- Never use production data or real phone numbers; use reserved/fake ranges.

## 5. Coverage expectations

- New pure logic: near-complete branch coverage.
- New service behavior: happy path + authorization + at least one error path.
- Do not chase a global percentage at the expense of meaningful tests; a number without assertions is worthless.
- Do not merge code that lowers coverage of a module you changed without justification.

## 6. CI gates

Target pipeline for every PR:

```bash
npm ci
npm run build
npx tsc --noEmit      # or rely on nest build; keep one
npm run lint          # currently commented out in CI; enable after fixing errors
npm test -- --runInBand
npm run test:e2e      # once the runner and a DB strategy exist
```

- The build and unit tests are the current hard gates.
- Enable lint in CI after the existing errors are fixed.
- Add e2e with a disposable database (service container) when the first real domain endpoint lands.

## 7. What not to do

- Do not assert on Prisma/MikroORM SQL strings or internal implementation details.
- Do not hit production or shared databases in tests.
- Do not “fix” a failing test by loosening the assertion without understanding the behavior.
- Do not claim tests passed when no runner or suite covers the change.

## 8. Related documents

- [CODING_STANDARDS.md](./CODING_STANDARDS.md)
- [DATABASE.md](./DATABASE.md)
- [API.md](./API.md)
- [.ai/TASKS.md](../.ai/TASKS.md)
