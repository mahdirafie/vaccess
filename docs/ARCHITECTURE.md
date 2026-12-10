# ARCHITECTURE.md — Backend Architecture

> Scope: `ghazal-api`. The web client is in `../ghazal-front`. Contracts live in [API.md](./API.md) and [DATABASE.md](./DATABASE.md); decisions in [DECISIONS.md](./DECISIONS.md).

## 1. Principles

1. **The API is the authority.** Authorization, availability, pricing, entitlement, and lifecycle are decided here.
2. **Thin controllers, rich services.** Controllers validate/route; services own use cases; repositories own queries.
3. **One module per domain.** Register it in `AppModule`, give it a unique route, and export only what others need.
4. **Explicit contracts.** DTOs + Swagger + stable errors; no leaking ORM entities with hidden fields.
5. **Schema via migrations.** Entities describe the model; migrations are the deployment artifact.
6. **Fail closed.** Missing session, role, ownership, active subscription → deny.
7. **Small, testable units.** Pure slot/price logic in services with unit tests; integration tests for HTTP boundaries.

## 2. System context

```text
Browser (ghazal-front)
  │  same-origin /api/*  (Next rewrite or reverse proxy)
  ▼
NestJS API  ──▶ PostgreSQL (MikroORM)
  │
  ├─ SMS.ir (OTP, later notifications)
  ├─ Payment gateway (redirect + server callback)
  └─ Object storage (portfolio images; target)
```

- The browser never talks to the API cross-origin in the supported setup; cookies stay first-party.
- In production, put the app and API behind one registrable domain (reverse proxy `/api` → Nest).
- Swagger is at `/docs`; the root `/` redirects there. The API prefix defaults to `/api`.

## 3. Runtime bootstrap

`src/main.ts` currently:

1. Creates the Nest app and enables CORS (`app.enableCors()` — **open; must be restricted**).
2. Creates a MikroORM `RequestContext` per request.
3. Registers `GlobalExceptionFilter` and `ResponseInterceptor`.
4. Enables `cookie-parser`.
5. Enables `ValidationPipe({ transform: true })` (**no whitelist; must be hardened**).
6. Sets the global prefix from `API_PREFIX` (root `/` excluded).
7. Configures Swagger and listens on `0.0.0.0:PORT`.

ORM config disables `registerRequestContext` because `main.ts` owns it. Do not enable both.

## 4. Request lifecycle

```text
HTTP request
  → cookie-parser
  → RequestContext (MikroORM)
  → ValidationPipe (transform)
  → route guards (JwtAuthGuard, RolesGuard)
  → controller
  → service
  → repository / EntityManager
  → ResponseInterceptor ({ success, data })
  → GlobalExceptionFilter on throw ({ statusCode, message, path, timestamp })
```

- Guards are **opt-in per route**. A route without `@UseGuards` is public.
- `@User()` returns the JWT payload (`sub`, `role`, `salonId?`, `type`).
- The interceptor wraps every successful return; do not wrap manually.

## 5. Module catalog

### Registered in `AppModule`

| Module | State | Notes |
| --- | --- | --- |
| `AuthModule` | Working | OTP, refresh, logout, `me`, guards |
| `UserModule` | Partial | `GET /user` list; pagination is broken for ULIDs |
| `PlanModule` | Working but unsafe | CRUD at `/plan`; **no auth** |
| `NotificationModule` | Scaffold | SMS adapter works; controller returns placeholder strings |
| `UtilModule` | Working | Phone normalization |

### Present but **not registered**

`admin`, `barber`, `comment`, `reservation`, `salon`, `salon-owner`, `sample`, `schedule`, `skill`, `subscription`.

All of these are copies of the user module: files are named `user.*`, classes are `UserModule`/`UserController`/`UserService`, and every controller uses `@Controller('user')`. Importing one as-is would duplicate the route and break startup. Treat them as **scaffolding**, not features.

Entities are picked up by glob (`dist/**/*.entity.js`), so these tables/relations are part of the ORM metadata even though the modules are inactive.

### Target modules

```text
auth          OTP, tokens, guards, account status
users         client profile + admin user management
salons        salon profile, approval, ownership
branches      branch CRUD, map data
barbers       profile, assignments, portfolio
schedules     weekly hours per barber+branch
availability  generated slots (read-only)
reservations  create/list/cancel/reschedule/lifecycle
reviews       barber reviews + aggregates
plans         admin CRUD, public active list
subscriptions trial, status, hard gate, checkout
payments      gateway callback, history
notifications in-app feed, read state, push subscriptions
admin         approvals, moderation, stats
```

## 6. Layering rules

| Layer | May do | Must not do |
| --- | --- | --- |
| Controller | Bind DTOs, guards, Swagger, delegate | Business logic, direct ORM queries |
| Service | Use cases, authorization context, transactions, mapping | HTTP objects, manual response wrapping |
| Repository | Reusable queries, pagination | Business decisions, request state |
| Entity | Persistence mapping, constraints | HTTP/business logic |
| DTO | Validation/transformation, Swagger | Persistence logic |

- Cross-entity writes use `EntityManager` and a transaction (`em.transactional`).
- Never expose an entity that contains `phone`, `otpHash`, `hashedToken`, or internal flags.
- Return response DTOs/view models for public endpoints.

## 7. Authentication and authorization

- OTP endpoints are role-scoped: `/auth/user|barber|salon-owner|admin/...`.
- `JwtAuthGuard` reads `access_token`, verifies the JWT, and attaches the payload.
- `RolesGuard` reads `@Roles(...)`.
- Ownership is enforced in services: owner → their salon(s); barber → own assignments; client → own records.
- The JWT `salonId` is a hint, not proof. Re-check the resource’s owner/assignment in the database.
- Target: account `status` (`PENDING`/`ACTIVE`/`REJECTED`/`BLOCKED`) is checked on protected routes, not only at login.

Details: [AUTHENTICATION.md](./AUTHENTICATION.md).

## 8. Response and error conventions

Success (interceptor):

```json
{ "success": true, "data": { } }
```

Error (filter):

```json
{
  "statusCode": 409,
  "message": "Slot already booked",
  "path": "/api/reservations",
  "timestamp": "2026-01-01T12:00:00.000Z"
}
```

Target: add a stable `code` (e.g. `SLOT_TAKEN`, `PLAN_LIMIT`, `REVIEW_EXISTS`) and field errors for `422`. The frontend maps status + code; do not change messages casually.

## 9. Pagination

Contract: `?cursor=<opaque>&limit=25` → `{ items, pagination: { hasNextPage, nextCursor } }`.

- `limit` is clamped to 1–100.
- Fetch `limit + 1` to compute `hasNextPage`.
- Cursor must encode a sortable key. **Current user repository compares `Number(cursor)` against a ULID `char(26)` id — incorrect.** Use the ULID string with a stable sort (`id ASC`) or an opaque encoded cursor.
- Do not expose offset pagination for feeds.

## 10. Configuration

- All config goes through `ConfigService`; do not read `process.env` in application code.
- Joi validates env at startup (`src/config/env.validation.ts`).
- Namespaces: `app` (environment, port, prefix), `jwt` (secret).
- Add every new required variable to `.env.example`, Joi, and [DEPLOYMENT.md](./DEPLOYMENT.md).

## 11. Database and migrations

- MikroORM with PostgreSQL; entities extend `BaseEntity` (ULID + `createdAt`).
- `ensureDatabase: true` creates the database, not the schema.
- `db:update` is for local prototyping only. Releases use migrations.
- `src/database/migrations` is currently **empty**; the schema has been created from entities. Generate a baseline migration before production.
- Seeders are idempotent scripts compiled to `dist/database/seeders`.

Details: [DATABASE.md](./DATABASE.md).

## 12. Background work

No scheduler/queue is installed. Target jobs:

- reservation reminders;
- auto-complete/no-show transitions;
- trial/subscription expiry and hard gate;
- payment reconciliation;
- notification fan-out and retries.

Options: `@nestjs/schedule` for simple cron, BullMQ/Redis for durable jobs. Decision pending; do not add both.

## 13. Caching

No caching layer exists. Rules:

- Never cache personalized or availability data without an explicit key including barber/branch/date.
- Cache public salon/branch lists only with a documented invalidation strategy.
- Prefer correct queries and indexes before adding Redis.
- If Redis is introduced, document it in [DECISIONS.md](./DECISIONS.md).

## 14. Deployment topology

```text
https://ghazal.ir
  ├── /            → Next.js (ghazal-front)
  └── /api/*       → NestJS (this repo)
```

- One origin keeps cookies `SameSite=Lax` and avoids CORS.
- The Next client may rewrite `/api` to the API; alternatively Nginx routes `/api` directly. Either way, the browser sees one origin.
- Cookies are host-only; do not set `Domain` unless the topology requires it.
- Configure the payment return URL to the frontend and the callback URL to the API.

Details: [DEPLOYMENT.md](./DEPLOYMENT.md).

## 15. Known deviations (must be fixed)

1. `admin`, `barber`, `comment`, `reservation`, `salon`, `salon-owner`, `sample`, `schedule`, `skill`, `subscription` are inactive scaffolds with duplicate `user` controllers.
2. `Admin`, `User`, and `RefreshToken` have a `salon` relation that the product does not require.
3. `Barber` has `ManyToOne Salon` and boolean `gender`; target is multi-branch and no barber gender.
4. `Schedule` stores name/phone instead of weekday/start/end.
5. `Reservation` has no branch, status, or cutoff metadata.
6. `Comment` is salon-level and tied to a reservation; target is barber-level review.
7. `Sample` has no image URL/caption and depends on `Skill`.
8. `Subscription` uses `isActive`; target is `TRIAL|ACTIVE|EXPIRED|CANCELED`.
9. `Notification` is empty; controller is placeholder.
10. `Plan` CRUD and `GET /user` are unauthenticated.
11. CORS is open; validation lacks whitelist; no security headers/rate limit.
12. Pagination compares numeric cursor to ULID.
13. Swagger title/description are stale (“cyberyan API”).
14. No migrations, no health endpoint, no graceful shutdown.

## 16. Non-goals

- No UI, RSC, or browser state in this repo.
- No client-side slot generation.
- No service catalog in v1.
- No microservices/GraphQL unless a decision entry approves it.
- No ad-hoc SQL outside migrations.

## 17. Related documents

- [API.md](./API.md)
- [TECH_STACK.md](./TECH_STACK.md)
- [DATABASE.md](./DATABASE.md)
- [AUTHENTICATION.md](./AUTHENTICATION.md)
- [SECURITY.md](./SECURITY.md)
- [TESTING.md](./TESTING.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [DECISIONS.md](./DECISIONS.md)
