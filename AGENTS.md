# AGENTS.md

Instructions for AI coding agents working in this repository.

This API is the backend for **Ghazal (غزل)**, an Iran-only salon and barber
booking platform. The web client lives in the sibling repository
`../ghazal-front`. The product requirements are owned by that repository; this
repository implements them. When code and docs disagree, stop and reconcile —
do not guess.

## Read before you work

| If the task is about… | Read first |
| --- | --- |
| Product scope, backend responsibilities | [docs/PROJECT.md](docs/PROJECT.md) |
| What must be implemented, with status | [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md) |
| Modules, layers, request lifecycle, deviations | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| Dependencies and versions | [docs/TECH_STACK.md](docs/TECH_STACK.md) |
| Entities, constraints, migrations | [docs/DATABASE.md](docs/DATABASE.md) |
| Endpoints and payloads | [docs/API.md](docs/API.md) |
| OTP, tokens, roles, authorization | [docs/AUTHENTICATION.md](docs/AUTHENTICATION.md) |
| Style, naming, typing, Definition of Done | [docs/CODING_STANDARDS.md](docs/CODING_STANDARDS.md) |
| Threats and controls | [docs/SECURITY.md](docs/SECURITY.md) |
| Tests and CI gates | [docs/TESTING.md](docs/TESTING.md) |
| Environments, env vars, release | [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |
| Why a decision was made | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Current backlog / status | [.ai/TASKS.md](.ai/TASKS.md), [.ai/CURRENT_STATUS.md](.ai/CURRENT_STATUS.md) |

**Reality check:** the build and tests currently pass, lint fails on a small set
of pre-existing errors, and there are **no migrations**. Most domain modules are
unregistered scaffolding. Do not assume an endpoint exists because
[docs/API.md](docs/API.md) describes it — check the module registration in
`src/app.module.ts` and [.ai/CURRENT_STATUS.md](.ai/CURRENT_STATUS.md).

## Project overview

`ghazal-api` (package name `api2`) is a NestJS 11 backend for a salon/barber
management product. It uses:

- **NestJS 11** (Express platform) with TypeScript in `nodenext` module mode.
- **MikroORM 6** with the **PostgreSQL** driver.
- **OTP + JWT cookie authentication** for four account types: admin, barber,
  salon owner, and customer.
- **Swagger** at `/docs`; the root path redirects there.
- **Jest** for unit tests, **ESLint + Prettier** for style, **GitHub Actions**
  for CI/CD and Docker image deploys.

Global API prefix is `api` (configurable via `API_PREFIX`), so routes look like
`/api/auth/user/request-otp`. The root `GET /` is excluded from the prefix and
redirects to `/docs`.

## Commands

```bash
npm install            # install dependencies
npm run start:dev      # run with watch mode
npm run start:debug    # run with debugger + watch
npm run build          # nest build -> dist/
npm run start:prod     # node dist/main

npm run lint           # eslint with --fix
npm run format         # prettier --write on src/ and test/

npm test               # jest (all *.spec.ts under src/)
npm run test:watch
npm run test:cov
npm run test:e2e       # uses test/jest-e2e.json (test/ may not exist yet)
```

### Database

```bash
npm run db:create      # create schema
npm run db:update      # update schema from entities
npm run db:drop        # drop schema
npm run db:refresh     # drop + create
npm run db:reset       # drop + create + migrate + seed (DESTRUCTIVE)
npm run db:seed        # seed admins and plans

npm run migration:create -- <name>
npm run migration:up
npm run migration:down
npm run migration:list
npm run migration:pending
npm run migration:fresh
```

`src/config/mikro-orm.config.js` (used by the MikroORM CLI) delegates to
`dist/config/mikro-orm.config.js`. **Run `npm run build` before any `db:*` or
`migration:*` command** unless you are using a script that already builds
(`seed:admins`, `seed:plans`, …).

There is no Docker Compose database file; PostgreSQL must be running and
configured through `.env`.

## Environment

Copy `.env.example` to `.env` and fill in the values. Required/validated keys
are declared in `src/config/env.validation.ts` (Joi):

- `NODE_ENV`, `PORT`, `API_PREFIX`
- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `OTP_EXPIRE_SECONDS`, `OTP_MAX_ATTEMPTS`, `OTP_RESEND_COOLDOWN_SECONDS`
- `SMS_IR_API_KEY`, `SMS_IR_OTP_TEMPLATE_ID`
- `JWT_SECRET`, `JWT_ACCESS_EXPIRES_IN_MIN`, `JWT_REFRESH_EXPIRES_IN_DAY`

Never commit `.env`. Read config through `ConfigService` (typically
`getOrThrow`); do not read `process.env` in application code. Config namespaces
live in `src/config/*.config.ts` and are loaded in `src/app.module.ts`.

In `development`, OTP SMS is not sent; the code is logged and returned in the
`otp` field of the response. In production it is sent via SMS and never
returned.

## Repository layout

```text
src/
  main.ts                     # bootstrap: CORS, RequestContext, filters, pipes
  app.module.ts               # root module + registered feature modules
  app.controller.ts           # GET / -> redirect /docs
  common/
    entity/base.entity.ts     # abstract BaseEntity (ULID id + createdAt)
    exeptions/                # global exception filter
    interceptors/             # success response envelope
  config/                     # app, jwt, swagger, MikroORM, env validation
  database/
    migrations/               # MikroORM migrations (currently empty)
    seeders/                  # idempotent seed scripts run from dist/
  modules/
    auth/                     # OTP, tokens, guards, decorators, role enums
    notification/             # SMS.ir integration
    plan/                     # full CRUD example module
    user/                     # user entity + cursor-paginated list endpoint
    admin|barber|salon|salon-owner|comment|reservation|sample|schedule|skill|subscription/
                              # domain entities + placeholder user.* CRUD modules
docs/                         # product, architecture, API, DB, security, ops docs
.ai/                          # TASKS.md, CURRENT_STATUS.md, CHANGELOG.md
```

Each domain module follows this shape:

```text
modules/<name>/
  <name>.module.ts
  <name>.controller.ts
  <name>.service.ts
  <name>.repository.ts
  dto/*.dto.ts
  entities/*.entity.ts
```

Some modules (`barber`, `comment`, `reservation`, `salon`, `salon-owner`,
`sample`, `schedule`, `skill`, `subscription`) currently use the generic
`user.module.ts` / `user.controller.ts` / `user.service.ts` /
`user.repository.ts` template and are **not imported in `AppModule`**. They are
scaffolding: all their controllers use `@Controller('user')` and duplicate the
user list endpoint. If you activate or extend one, rename its files/classes to
the module name, give it a unique route, import it in `AppModule`, and register
its entities with `MikroOrmModule.forFeature([...])`.

## Code conventions

### Formatting and linting

- Prettier: single quotes, trailing commas, 2-space indentation
  (`.prettierrc`).
- ESLint uses typed `typescript-eslint` rules. `any` is allowed but prefer
  precise types. Avoid floating promises (`void` an intentionally unawaited
  call). Run `npm run lint` and `npm run format` before finishing.
- Import ordering is not enforced, but follow the existing pattern: framework
  imports first, then local imports. Use `import type` for type-only imports.

### Modules and dependency injection

- Register feature modules in `src/app.module.ts`; being under `src/modules`
  is not enough.
- Repositories are `@Injectable()` classes extending
  `EntityRepository<Entity>` from `@mikro-orm/postgresql`. Provide them in the
  module and make entities available with
  `MikroOrmModule.forFeature([Entity])`.
- Services inject repositories; controllers stay thin and delegate.
- Use `EntityManager` from `@mikro-orm/postgresql` for cross-entity work.
- Export providers from a module only when another module needs them.

### Entities

- Extend `BaseEntity` (`src/common/entity/base.entity.ts`), which supplies a
  ULID string `id` (`char(26)`) and `createdAt` (`timestamptz`).
- Declare `[OptionalProps]` for fields with defaults/optional values so
  MikroORM's `em.create` types accept partial data.
- Use explicit `tableName` (plural snake_case) and explicit column types where
  it matters (`timestamptz`, `smallint`, `json`, `char(26)`).
- Phone numbers are 11-character strings, normalized to Iranian `09xxxxxxxxx`
  format via `UtilService.normalizePhone`.
- Relations use `ManyToOne`/`OneToOne`; use `deleteRule: 'cascade'` where the
  existing schema does. Add `@Unique`/`@Check` constraints at the entity level
  rather than only in SQL.
- Entities are discovered by glob: `dist/**/*.entity.js` at runtime and
  `src/**/*.entity.ts` for TS tooling, so any new `*.entity.ts` is picked up
  automatically after a build.

### DTOs and validation

- Use `class-validator` decorators and `class-transformer` for query/body DTOs.
- A global `ValidationPipe({ transform: true })` is enabled. Convert query
  strings with `@Type(() => Number)` before numeric validators.
- Add `@ApiProperty` / `@ApiParam` Swagger decorators to DTOs and routes so
  `/docs` stays accurate.
- List endpoints use cursor pagination: `cursor?: string`, `limit = 25`
  (`@Min(1) @Max(100)`), returning
  `{ items, pagination: { hasNextPage, nextCursor } }`. Repositories clamp the
  limit and fetch `limit + 1` to detect the next page.

### Responses and errors

- `ResponseInterceptor` wraps all successful controller returns as
  `{ success: true, data: <returned value> }`. Do not wrap manually.
- `GlobalExceptionFilter` formats errors as
  `{ statusCode, message, path, timestamp }` and can accept an object message
  from `HttpException`.
- Throw Nest HTTP exceptions (`BadRequestException`, `NotFoundException`,
  `UnauthorizedException`, etc.) with clear messages.
- MikroORM's `RequestContext` is created for every request in `main.ts`;
  `registerRequestContext` is disabled in the ORM config. Do not re-enable it
  without removing the middleware.

### Authentication and authorization

- `JwtAuthGuard` reads the `access_token` httpOnly cookie, verifies the JWT, and
  attaches the payload to `request.user`. Use `@User()` to access it.
- `RolesGuard` reads `@Roles(...)` metadata. Use
  `@UseGuards(JwtAuthGuard, RolesGuard)` on protected routes.
- `RoleEnum` values are uppercase database/JWT values (`ADMIN`, `BARBER`,
  `SALON_OWNER`, `USER`). `RolePath` values are lowercase URL values
  (`admin`, `barber`, `salon-owner`, `user`) mapped through
  `ROLE_PATH_TO_ROLE`.
- Barbers and salon owners must be linked to a salon; token creation fails
  otherwise.
- OTPs are hashed with HMAC-SHA256 (`JWT_SECRET`), expire, enforce a resend
  cooldown, and are deleted after a successful verification. Never log OTPs in
  production.
- Refresh tokens are random 64-byte hex values stored as SHA-256 hashes,
  rotated on refresh, and revoked on logout. Cookies are `httpOnly`,
  `sameSite: 'lax'`, and `secure` in production.
- Login responses are intentionally generic to avoid account enumeration.

### Database changes

- After changing entities, generate a migration
  (`npm run migration:create -- <name>`) and apply it (`npm run migration:up`).
  Use `db:update` only for local prototyping.
- Migrations live under `src/database/migrations` and compile to
  `dist/database/migrations`.
- Seeders are standalone scripts: build first, initialize `MikroORM` from
  `src/config/mikro-orm.config`, use `orm.em.fork()`, find-or-create records so
  reruns are idempotent, always `await orm.close(true)` in `finally`, and set
  `process.exitCode = 1` on failure. Add a matching `seed:*` script when
  introducing a new seeder.
- Keep monetary/quantity values as integer columns; plan prices are stored as
  integers (rial).

### Tests

- Jest looks for `src/**/*.spec.ts` (`rootDir: src`). Colocate specs next to
  the code they test.
- Unit tests mock `ConfigService`, `HttpService`, `JwtService`, repositories,
  and `EntityManager` as shown in
  `src/modules/auth/provider/auth.service.spec.ts`; avoid connecting to a real
  database in unit tests.
- Cover authorization branches, validation edge cases, and error paths, not
  just happy paths.
- CI (`.github/workflows/ci.yml`) runs `npm test -- --runInBand` then
  `npm run build` on Node 24. Lint is currently commented out and fails locally
  on pre-existing errors — fix errors in files you touch, and do not add new
  ones. The legacy `node.js.yml` workflow also builds and tests on Node
  18/20/22; treat it as disposable and do not add APIs unavailable in Node 18
  until it is removed.

### API and documentation

- Add `@ApiTags` to controllers and Swagger decorators to new endpoints/DTOs.
- Swagger UI is served at `/docs` and is built from
  `src/config/swagger.config.ts`. Its title/description are stale; update them
  when touching the config.
- Keep README and `.env.example` updated when adding routes or required
  environment variables.
- Update the owning doc when behavior or contracts change:
  [docs/API.md](docs/API.md), [docs/DATABASE.md](docs/DATABASE.md),
  [docs/REQUIREMENTS.md](docs/REQUIREMENTS.md), [docs/DECISIONS.md](docs/DECISIONS.md).
  Log delivery in [.ai/CHANGELOG.md](.ai/CHANGELOG.md) and refresh
  [.ai/CURRENT_STATUS.md](.ai/CURRENT_STATUS.md).
- Respect the status tags: **Confirmed**, **Proposed**, **Pending**. Do not
  implement a pending decision as if it were confirmed.

## Guardrails for agents

- Do not commit `.env`, credentials, `dist/`, or `node_modules/`.
- Do not run `db:reset`, `db:drop`, `db:refresh`, or `migration:fresh` against
  a database that may contain user data without explicit confirmation.
- Do not rename existing public routes, cookies, role values, or columns
  without checking clients; these are part of the API contract.
- Do not delete or overwrite unfamiliar work. Check `git status` and
  `git diff` first; `ghazal.code-workspace` is user-local and untracked.
- Prefer small, focused changes that follow the existing module pattern.
- After changes, at minimum run `npm run build`, the relevant tests, and
  `npm run lint` (or explain why a check could not be run).
