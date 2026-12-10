# TASKS.md — Backend Backlog and Execution Plan

> Single backlog for `ghazal-api`. A task is ready only when its dependencies are met, its acceptance criteria are testable, and the relevant docs exist. Update status here and log delivery in [CHANGELOG.md](./CHANGELOG.md).

## Status legend

| Tag | Meaning |
| --- | --- |
| `TODO` | Not started |
| `READY` | Dependencies met, can start |
| `DOING` | In progress |
| `BLOCKED` | Waiting on a decision or another task |
| `DONE` | Acceptance criteria met, checks run, docs updated |

Priority: **P0** unblocks everything, **P1** v1 critical path, **P2** v1 completeness, **P3** later.

---

## Now — first 10 tasks

Ordered. Do not start a later task while an earlier P0/P1 dependency is unmet. Product behavior that is still **Pending** in [DECISIONS.md](../docs/DECISIONS.md) must not be implemented as confirmed.

### B-01 — Make the build, lint, and CI trustworthy (P0, READY)

**Why:** the build passes and tests pass, but lint fails and CI does not run it. Everything else depends on a green baseline.

**Scope**

- Fix the 7 existing ESLint errors (`seed-plans.ts` formatting, `notification.service.ts` unused args, `sms.service.ts` unused vars, `create-plan.dto.ts` formatting).
- Enable the lint step in `.github/workflows/ci.yml`.
- Remove or disable the legacy `.github/workflows/node.js.yml` so there is one CI source of truth (it currently targets Node 18/20/22 and duplicates CI).
- Add `npx tsc --noEmit` to CI (or document that `nest build` is the type gate).

**Acceptance criteria**

- [ ] `npm run lint` exits 0.
- [ ] `npm test -- --runInBand` and `npm run build` pass.
- [ ] One authoritative workflow runs lint, test, and build.
- [ ] No behavior changes.

**Risks:** lint `--fix` may reformat unrelated files; review the diff.

---

### B-02 — Harden the HTTP boundary (P0, READY)

**Why:** the API is currently open by default and unsafe to expose.

**Scope**

- Restrict CORS to a `CORS_ORIGINS` allowlist (remove bare `app.enableCors()`).
- `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`.
- Add `helmet`; disable `x-powered-by`.
- Add `/healthz` (liveness, no secrets) and `app.enableShutdownHooks()` + ORM close.
- Add global rate limiting (`@nestjs/throttler`) and stricter limits on OTP endpoints.
- Protect `PlanController` and `UserController` (or remove `GET /user` until it is rebuilt).

**Acceptance criteria**

- [ ] Requests from unknown origins are rejected; known origin works.
- [ ] Unknown/extra body fields return `400`.
- [ ] `/healthz` returns `200 { "status": "ok" }` without a DB dependency.
- [ ] `/api/plan` mutations require `ADMIN`; `GET /user` is not public.
- [ ] SIGTERM closes the server and ORM cleanly.
- [ ] Security headers present on responses.
- [ ] Lint, tests, build pass; docs updated.

**Risks:** CORS/validation tightening can break existing manual clients; document allowed origins in [DEPLOYMENT.md](../docs/DEPLOYMENT.md).

---

### B-03 — Baseline migration and schema discipline (P0, READY)

**Why:** there are no migrations; production schema cannot be reproduced from source control.

**Scope**

- Generate a baseline migration from the current entities and verify it creates an empty database.
- Add a short `docs/DATABASE.md` note on how to create/apply migrations.
- Ensure `migration:up` is the documented release step; `db:update` stays local-only.
- Replace placeholder admin phone numbers in `seed-admins.ts` with a documented, non-production value or require an env override.

**Acceptance criteria**

- [ ] Fresh database + `migration:up` = current entity schema.
- [ ] `migration:pending` is empty afterwards.
- [ ] Seed scripts remain idempotent.
- [ ] No `db:reset` against shared data.

**Risks:** the current entities include scaffolding tables (schedules/samples/comments) that will be replaced; a baseline captures today’s reality, which is acceptable.

---

### B-04 — Account model: status, gender enum, salon decoupling (P1, BLOCKED on decisions)

**Why:** registration, approval, blocking, and correct ownership all depend on it.

**Scope**

- Add `AccountStatus` (`PENDING|ACTIVE|REJECTED|BLOCKED`) to users, barbers, and salon owners.
- Convert `gender` to `MALE|FEMALE` on users/salons; remove it from barbers.
- Remove `salon` relations from `Admin`, `User`, and `RefreshToken`.
- Add barber profile fields (`bio`, `avatarUrl`, `slotDurationMinutes`) and remove single-salon `ManyToOne`.
- Migration: backfill existing rows to `ACTIVE`.

**Acceptance criteria**

- [ ] Enum values match `docs/DATABASE.md`.
- [ ] No entity has a salon FK where the product does not need one.
- [ ] Pending/blocked accounts cannot use role APIs (enforced in B-05).
- [ ] Migration is additive/backfilled and tested.

**Blocked by:** barber onboarding path (D-128), branch-level gender (product pending).

---

### B-05 — Registration and approval flow (P1, BLOCKED on D-128)

**Why:** OTP works only for existing accounts; barbers/owners cannot onboard.

**Scope**

- `POST /auth/{role}/register` with OTP verification in a registration context.
- `USER` → `ACTIVE`; `BARBER`/`SALON_OWNER` → `PENDING`.
- Admin approve/reject endpoints with a reason; approval sets `ACTIVE`.
- Enforce `status` on protected routes (`403 ACCOUNT_PENDING/BLOCKED`), not only at login.
- Expand `GET /auth/me` to return profile + `status` + `salonId`.
- Owner approval activates the salon and starts the 14-day trial.

**Acceptance criteria**

- [ ] Register → login → `me` returns the correct status for each role.
- [ ] Pending accounts get `403` on role APIs, with a stable code.
- [ ] Approval/rejection is auditable (at minimum actor + timestamp).
- [ ] Response DTOs never include phones of other users or secrets.
- [ ] Tests cover registration, pending gate, approval, and blocked login.

**Blocked by:** D-128 (onboarding path), D-129 (lifecycle only where relevant).

---

### B-06 — Salons, branches, and assignments (P1, READY after B-03)

**Why:** the booking primitive is branch + barber, and the current model is single-address/single-salon.

**Scope**

- Real `salons` module: owner-scoped CRUD, status (`DRAFT|PENDING|ACTIVE|REJECTED|SUSPENDED`), `approvedAt`.
- `branches` entity + owner CRUD (address, city, neighborhood, numeric lat/lng, phone).
- `barber_branches` join with `INVITED|ACTIVE|REMOVED`; enforce `maxBarbers` from the subscription.
- Migrate existing salon address/lat/long into a default branch; backfill `barber_branches` from `barbers.salon_id`.
- Public discovery endpoints (`/salons`, `/salons/:id`, `/branches/:id`, `/branches/:id/barbers`, `/barbers/:id`), active-only.
- Activate and uniquely route the `salon`, `barber`, and `salon-owner` modules (rename `user.*` files/classes).

**Acceptance criteria**

- [ ] Owner A cannot read/update Owner B’s salon or branch.
- [ ] Discovery excludes non-active and hard-gated salons.
- [ ] Coordinates are numeric; validation rejects out-of-range lat/lng.
- [ ] `maxBarbers` is enforced on assignment.
- [ ] Entities are registered in `AppModule`; routes are unique.

---

### B-07 — Schedules and availability (P1, BLOCKED on B-06)

**Why:** the core booking experience needs server-generated slots.

**Scope**

- Replace the `schedules` scaffold with `(barberId, branchId, weekday 0..6, startTime, endTime)`.
- `GET/PUT /barber/schedule` and owner equivalent.
- `GET /availability?branchId=&barberId=&from=&to=` generating slots from schedule + `slotDurationMinutes`.
- Horizon 14 days; past/closed days empty; taken slots `available: false`.
- Timezone: store/return UTC; interpret date-only input in `Asia/Tehran`; weekday `0 = Saturday`.

**Acceptance criteria**

- [ ] Slot boundaries are correct for 15/30/45/60 and across DST-free Tehran time.
- [ ] No slots before “now”, beyond 14 days, or on unscheduled days.
- [ ] Taken reservations are excluded/marked unavailable.
- [ ] Pure slot logic is unit-tested with a fixed clock.

**Blocked by:** D-129 (lifecycle affects which statuses hold a slot).

---

### B-08 — Reservations: create, list, cancel, reschedule (P1, BLOCKED on B-07 and D-129)

**Why:** the product’s core transaction.

**Scope**

- Add `branchId`, `status`, `canceledAt`, `endAt` to reservations; remove the single-salon assumption where needed.
- `POST /reservations` validates active salon, barber assignment, horizon, availability, and auth in one transaction.
- Overlap prevention at the DB level (exclusion constraint or unique + transaction); `409 SLOT_TAKEN`.
- Client list/detail with server-provided `actions` (`canCancel`, `canReschedule`).
- Cancel/reschedule until 4 hours before start; barber/owner scopes.
- Idempotency for create where practical.

**Acceptance criteria**

- [ ] Concurrent identical bookings: one `201`, one `409`.
- [ ] Cutoff boundary at exactly 4h behaves as specified.
- [ ] Users cannot read/modify others’ reservations.
- [ ] `actions` reflect the same policy the API enforces.
- [ ] Tests cover conflicts, cutoff, ownership, and status transitions.

**Blocked by:** D-129 (status values and who may cancel).

---

### B-09 — Trial, subscriptions, and hard gate (P1, READY after B-06)

**Why:** monetization and visibility depend on it.

**Scope**

- Replace `Subscription.isActive` with `status` (`TRIAL|ACTIVE|EXPIRED|CANCELED`); add a partial unique index for one active/trial per salon.
- Start a 14-day trial at salon approval; expose owner status/expiry.
- Public discovery and booking reject expired/suspended salons (hard gate).
- Admin inspection of subscriptions.
- Enforce `maxBarbers` (shared with B-06).

**Acceptance criteria**

- [ ] Approval starts a trial that ends 14 days later.
- [ ] Expired salons are hidden and unbookable; no bypass via direct ids.
- [ ] One active/trial subscription per salon (DB-enforced).
- [ ] `maxBarbers` cannot be exceeded.
- [ ] Tests cover trial start, expiry gate, and limit.

**Pending:** grace period, extension, refunds, proration (do not implement as confirmed).

---

### B-10 — Payments (P1, BLOCKED on D-126)

**Why:** the hard gate needs a way to pay.

**Scope**

- `payments` table (amount rial, gateway, authority, refId, status, paidAt).
- `POST /owner/subscription/checkout` creates a server-priced payment and returns a gateway redirect.
- `GET /payments/callback` verifies the gateway response, then activates/extends the subscription idempotently.
- Owner payment history; admin inspection.
- Never trust the browser return URL; verify amount and authority.

**Acceptance criteria**

- [ ] Amount is derived from the plan, not the request.
- [ ] Replaying a callback cannot double-extend a subscription.
- [ ] Failed/canceled payments leave the salon gated.
- [ ] Secrets stay server-side; no gateway keys in responses.
- [ ] Tests use a fake gateway adapter.

**Blocked by:** D-126 (gateway choice).

---

## Next wave (P2)

| ID | Task | Notes |
| --- | --- | --- |
| B-11 | Reviews (barber-only) | `reviews` table, one-per-user pending D-025; aggregate rating; admin removal pending. |
| B-12 | Portfolio + uploads | `samples.imageUrl`/caption; storage + validation pending D-127. |
| B-13 | In-app notifications | Real `Notification` entity, read state, unread count; remove placeholder controller. |
| B-14 | Browser push | VAPID keys, `push_subscriptions`, delivery; event list pending (product D-032). |
| B-15 | SMS notification fan-out | Beyond OTP: booking confirmations/reminders; retry/cost controls. |
| B-16 | Background jobs | Reminders, auto-complete/no-show, expiry, reconciliation; D-123. |
| B-17 | Admin panel APIs | Approval queue, stats, block users, audit log; D-130. |
| B-18 | Pagination repair | Rewrite cursor paging with ULID-safe cursors; shared helper. |
| B-19 | Error codes | Add stable `code` (+ `fields`) without breaking the envelope. |
| B-20 | API versioning | Decide `/api` vs `/api/v1` (D-124) before public launch. |
| B-21 | E2E test harness | `test/jest-e2e.json`, disposable DB (service container), auth + booking flows. |
| B-22 | Observability | `/healthz`, structured logs, error tracking, dashboards (D-131). |

## Definition of done (every task)

- `npm run build`, `npm test -- --runInBand`, and `npm run lint` pass.
- New behavior has tests (unit for pure logic, e2e for HTTP boundaries).
- Swagger and `.env.example` updated.
- [DATABASE.md](../docs/DATABASE.md) + migration for schema changes; [API.md](../docs/API.md) for contract changes.
- [CHANGELOG.md](./CHANGELOG.md) updated; [CURRENT_STATUS.md](./CURRENT_STATUS.md) reflects reality.
- No secrets, no destructive DB commands against shared data.

## Related documents

- [../docs/DECISIONS.md](../docs/DECISIONS.md)
- [../docs/API.md](../docs/API.md)
- [../docs/DATABASE.md](../docs/DATABASE.md)
- [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)
