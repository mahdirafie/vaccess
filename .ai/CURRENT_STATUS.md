# CURRENT_STATUS.md — Repository State

> Snapshot for agents. Update after each meaningful change. Last updated: 2026-12-03.

## 1. Phase

**Documentation baseline written; domain implementation not started.**

The API is a partial foundation: authentication, plans, and a user list exist and run. The product domain (salons, branches, barbers, schedules, availability, reservations, reviews, subscriptions lifecycle, payments, notifications) is scaffolding or missing.

## 2. Checks

| Check | Result | Notes |
| --- | --- | --- |
| `npm run build` | **passes** | `nest build` succeeds today. |
| `npm test -- --runInBand` | **passes** | 2 suites, 9 tests (`auth.service.spec.ts`, `app.controller.spec.ts`). |
| `npm run lint` | **fails** | 7 errors: formatting in `seed-plans.ts`/`create-plan.dto.ts`, unused args/vars in `notification.service.ts`/`sms.service.ts`. |
| `npx tsc --noEmit` | not part of CI | `nest build` is the current type gate. |
| Migrations | **none** | `src/database/migrations` is empty; schema comes from entities. |

## 3. What exists

### Documentation

| Area | Files |
| --- | --- |
| Product | `docs/PROJECT.md`, `docs/REQUIREMENTS.md` |
| Architecture | `docs/ARCHITECTURE.md`, `docs/TECH_STACK.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/AUTHENTICATION.md` |
| Engineering | `docs/CODING_STANDARDS.md`, `docs/SECURITY.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md` |
| Decisions | `docs/DECISIONS.md` |
| Operating | `.ai/TASKS.md`, `.ai/CURRENT_STATUS.md`, `.ai/CHANGELOG.md` |

### Code

| Area | State |
| --- | --- |
| Bootstrap | `main.ts`: CORS **open**, RequestContext, filter/interceptor, cookie-parser, `ValidationPipe({ transform })` **without whitelist**, prefix `/api`, Swagger `/docs`. |
| Registered modules | `UserModule`, `AuthModule`, `UtilModule`, `NotificationModule`, `PlanModule`. |
| Auth | OTP (HMAC-SHA256, expiry, attempts, cooldown), JWT access + opaque refresh in httpOnly cookies, rotation, logout, minimal `me`. **No registration.** |
| Plans | CRUD at `/plan`, **unauthenticated**; integer rial; `months = 0` free plan. |
| Users | `GET /user` list, **unauthenticated**; cursor bug (numeric vs ULID). |
| Notifications | `Notification` is an empty class; controller returns placeholders; SMS.ir adapter works for OTP. |
| Domain scaffolds | `admin`, `barber`, `comment`, `reservation`, `salon`, `salon-owner`, `sample`, `schedule`, `skill`, `subscription` — copied `user.*` modules, `@Controller('user')`, **not imported** in `AppModule`. |
| Entities | Picked up by glob, so scaffold tables are part of the ORM metadata. |
| Database | PostgreSQL via MikroORM; `BaseEntity` ULID `char(26)` + `createdAt`; `ensureDatabase: true`; migrations extension configured but **no migration files**. |
| Seeding | `seed:admins` (sample phones — replace before production), `seed:plans` (free + bronze/silver/gold). Idempotent. |
| CI/CD | `.github/workflows/ci.yml` (Node 24: test + build; lint commented out; image → GHCR; SSH deploy). Legacy `node.js.yml` also exists (Node 18/20/22). |
| Container | Multi-stage `node:24-alpine`, non-root, production deps only; no `HEALTHCHECK`. |

## 4. Schema reality (current)

`admins`, `users`, `salon_owners`, `barbers`, `salons`, `schedules`, `reservations`, `comments`, `samples`, `skills`, `plans`, `subscriptions`, `otps`, `refresh_tokens`. `notifications` has no table (empty entity).

Known defects (details in [../docs/DATABASE.md](../docs/DATABASE.md) §2):

- No `branches`, `barber_branches`, `reviews`, `payments`, `push_subscriptions`.
- `barbers.salon_id` single-salon; `salons` single address; lat/long are `text`.
- `schedules`, `samples`, `comments`, `subscriptions` are the wrong shape.
- No reservation status/branch; no overlap constraint.
- No account status; boolean `gender` on users/salons/barbers.
- `admins`/`users`/`refresh_tokens` carry an unnecessary `salon` FK.

## 5. Contract status

[docs/API.md](../docs/API.md) and [docs/DATABASE.md](../docs/DATABASE.md) describe the **target**. They intentionally differ from the current code (contract-first, D-109). Do not assume an endpoint exists because it is documented.

## 6. Security posture (short)

- **Must fix before exposure:** open CORS, unauthenticated `/plan` and `/user`, validation without whitelist, no security headers, no rate limiting, no registration/status gate.
- Auth primitives (OTP hashing, httpOnly cookies, rotation) are sound; OTP secret is coupled to `JWT_SECRET`.
- No migrations or DB constraints for overlap/entitlement yet.

Details: [../docs/SECURITY.md](../docs/SECURITY.md).

## 7. Blockers / open decisions

Reservation lifecycle, payment gateway, barber onboarding, upload storage, notification events/timing, branch-level gender, versioning, public identifiers, background-job strategy, observability, admin/audit scope. See [../docs/DECISIONS.md](../docs/DECISIONS.md).

## 8. Next step

Start with **B-01** (green lint/CI) and **B-02** (harden the HTTP boundary), then **B-03** (baseline migration). Do not build domain features on an open, unmigrated base. See [TASKS.md](./TASKS.md).

## 9. Related documents

- [TASKS.md](./TASKS.md)
- [CHANGELOG.md](./CHANGELOG.md)
- [../docs/ARCHITECTURE.md](../docs/ARCHITECTURE.md)
- [../docs/REQUIREMENTS.md](../docs/REQUIREMENTS.md)
