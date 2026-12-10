# TECH_STACK.md — Dependencies and Versions

> The stack is intentionally small. Every dependency is an operational and security cost. Add one only with a real need, a maintained release, and an entry in [DECISIONS.md](./DECISIONS.md).

## 1. Runtime and language

| Concern | Choice | Version | Notes |
| --- | --- | --- | --- |
| Runtime | Node.js | 24 (CI/Docker); 18/20/22 legacy workflow | Keep one policy; see [DEPLOYMENT.md](./DEPLOYMENT.md) §5 |
| Language | TypeScript | ^5.7 | `nodenext`, decorators, `strictNullChecks`, `noImplicitAny` |
| Framework | NestJS | ^11 | Express platform |
| Package manager | npm | lockfile committed | `npm ci` in CI/Docker |

## 2. Core libraries

| Concern | Library | Version | Why |
| --- | --- | --- | --- |
| ORM | `@mikro-orm/core`, `postgresql`, `nestjs`, `migrations` | 6.6 | Typed entities, Unit of Work, migrations, request context |
| Database | PostgreSQL | — | Relational integrity, `timestamptz`, exclusion constraints |
| Config | `@nestjs/config` + `joi` | ^12 / ^18 | Namespaced config + startup validation |
| Validation | `class-validator`, `class-transformer` | ^0.15 / ^0.5 | DTO validation/transformation |
| Auth | `@nestjs/jwt` | ^12 | Access-token signing/verification |
| Cookies | `cookie-parser` | ^1.4 | Parse httpOnly auth cookies |
| SMS | `@nestjs/axios` → SMS.ir | ^12 | OTP delivery (and later notifications) |
| Docs | `@nestjs/swagger` | ^11 | Swagger UI at `/docs` |
| IDs | `ulid` | ^3 | Sortable `char(26)` primary keys |
| Reactive | `rxjs` | ^7 | Nest internals |
| Reflection | `reflect-metadata` | ^0.2 | Decorators |

## 3. Tooling

| Concern | Tool |
| --- | --- |
| Build | `@nestjs/cli` (`nest build`) |
| Unit tests | Jest 30 + `ts-jest` + `@nestjs/testing` |
| HTTP tests | `supertest` (once the e2e runner exists) |
| Lint | ESLint 9 + `typescript-eslint` (type-checked) |
| Format | Prettier 3 |
| CI/CD | GitHub Actions → GHCR → SSH deploy |
| Container | Multi-stage `node:24-alpine`, non-root |

## 4. Proposed additions (not approved yet)

Do not install these until the corresponding decision is confirmed.

| Need | Candidate | Decision | Notes |
| --- | --- | --- | --- |
| Security headers | `helmet` | Proposed (D-121) | Standard, low risk |
| Rate limiting | `@nestjs/throttler` | Proposed (D-121) | In-memory first; Redis later |
| Scheduled jobs | `@nestjs/schedule` **or** BullMQ + Redis | Pending (D-123) | Pick one; do not add both |
| Payment | Zarinpal / IDPay / Zibal SDK | Pending (D-126) | Prefer plain HTTP over a heavy SDK |
| Push | `web-push` (VAPID) | Proposed | Standard for browser push |
| Uploads | S3-compatible SDK or local storage | Pending (D-127) | Validate type/size; no public write |
| Structured logs | `pino` / `nestjs-pino` | Pending (D-131) | Mask PII |
| Error tracking | Sentry (or equivalent) | Pending (D-131) | Server-side only |
| API client types | OpenAPI generator | Pending | Consume Swagger from `ghazal-front` |

## 5. Dependency policy

1. Prefer the platform/standard library over a package.
2. One library per concern; do not run two schedulers, two ORMs, or two validators.
3. Check maintenance, release recency, license, and transitive weight.
4. Pin exact versions for ORM/driver packages; use caret for stable tooling.
5. Security-sensitive packages (auth, crypto, payments) need a decision entry.
6. Remove unused dependencies; do not leave scaffolding packages behind.
7. Never add a package that ships secrets or telemetry by default.

## 6. Version and upgrade policy

- Node major: follow active LTS; the CI matrix must agree. Remove the legacy workflow before diverging.
- NestJS/MikroORM majors: upgrade deliberately with tests, not incidentally.
- `npm audit` before release; do not auto-merge major upgrades.
- Keep `package-lock.json` committed and use `npm ci` everywhere.

## 7. What we deliberately do not use

- No GraphQL, microservices, or message broker in v1 (D-102, D-123).
- No second ORM or query builder.
- No client-side authority over price/role/availability.
- No in-memory production state for jobs or sessions that must survive a restart.

## 8. Related documents

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [SECURITY.md](./SECURITY.md)
- [DECISIONS.md](./DECISIONS.md)
