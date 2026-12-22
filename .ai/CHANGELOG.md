# CHANGELOG.md — Delivery History

> Newest first. Record documentation, architecture, and implementation changes. Keep entries short: what changed, why, and any contract impact.

## 2026-12-22 — Iran provinces and cities (building module)

**Added**

- `Province` and `City` entities; `Building.city` is now a FK to `City` (province via `city.province`).
- `GET /api/building/provinces` and `GET /api/building/cities?provinceId=` (public).
- `seed:iran-locations` (31 provinces, 1481 cities from `sajaddp/list-of-cities-in-Iran` v3.1.2).

**Changed**

- Manager building DTOs use `cityId` instead of `city` / `provice` text fields.

## 2026-12-22 — `GET /auth/me` response shape

**Changed**

- `GET /api/auth/me` now returns `{ role, result }` where `result` is the manager or resident entity (with populated `buildings` or `pivots`), matching the building-management frontend parser.

## 2026-12-03 — Backend documentation baseline

**Added**

- `docs/PROJECT.md` — backend role, responsibilities, consumers, stack, current phase, success criteria, glossary.
- `docs/REQUIREMENTS.md` — backend obligations with I/P/M/Q status across auth, accounts, salons/branches, schedules/availability, reservations, reviews, billing, notifications, admin, media, and non-functional requirements.
- `docs/ARCHITECTURE.md` — principles, request lifecycle, module catalog (registered vs scaffold vs target), layering, auth, envelopes, pagination, config, DB, background work, caching, deployment topology, known deviations.
- `docs/TECH_STACK.md` — runtime, core libraries, tooling, proposed additions with decision links, dependency/upgrade policy.
- `docs/DATABASE.md` — current schema with defects, target model, migration phases, integrity checklist, seeding, privacy.
- `docs/API.md` — implemented vs target endpoints, envelopes, errors, contract rules, open questions.
- `docs/AUTHENTICATION.md` — OTP/token flow, cookies, guards, role rules, current gaps, target registration/approval, `me` shape, security controls.
- `docs/CODING_STANDARDS.md` — TypeScript, naming, module structure, controllers/services/repositories, entities, DTOs, responses/errors, logging, tests, Definition of Done.
- `docs/SECURITY.md` — assets, trust boundaries, current posture, target controls, STRIDE threat list, secrets, PII/retention, open questions.
- `docs/TESTING.md` — current coverage, what must be tested (pure logic, services, e2e, constraints), test data, CI gates.
- `docs/DEPLOYMENT.md` — environments, env vars, Docker, DB lifecycle, CI/CD pipeline, topology, hardening checklist, rollback, observability.
- `docs/DECISIONS.md` — backend decision log (D-101 … D-131): authority, modular monolith, migrations, auth, same-origin, branches, availability, billing, reviews, notifications, guards, error codes, security, jobs, pending choices.
- `.ai/TASKS.md` — first 10 backend tasks (B-01 … B-10) with acceptance criteria, next wave, DoD.
- `.ai/CURRENT_STATUS.md` — build/test/lint reality, code and schema state, security posture, blockers, next step.
- `.ai/CHANGELOG.md` — this file.

**Notes / corrections**

- The backend **builds** today; earlier frontend docs claiming `salon.entity.ts` breaks the build are stale. The entity was simplified to a single-address model and compiles, but is still not the target branch model.
- Tests pass (2 suites, 9 tests); lint fails with 7 pre-existing errors.
- Confirmed there are no migrations and that most domain modules are unregistered `user.*` scaffolds.

**Decisions captured (backend)**

- The API is the authority for authorization, availability, pricing, entitlement, and lifecycle.
- Keep the NestJS modular monolith, MikroORM, ULID ids, and integer-rial money.
- Release via migrations; `db:update` is local-only.
- Same-origin topology; restrict CORS; harden validation/headers/rate limits.
- Branch + barber booking; server-generated slots; account status checked per request.
- DB-enforced reservation overlap; server-verified idempotent payments.

**Pending (not implemented as confirmed)**

- Reservation lifecycle, payment gateway, barber onboarding, upload storage, notification events/timing, branch-level gender, versioning, public identifiers, job strategy, observability, admin/audit scope, trial grace/refund rules.
