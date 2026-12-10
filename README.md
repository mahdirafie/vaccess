# Ghazal API

Backend API for **غزل (Ghazal)**, an Iran-only salon and barber booking platform.
Built with NestJS 11, MikroORM 6, and PostgreSQL. The web client lives in the
sibling repository `../ghazal-front`.

- Persian-first product; timestamps stored in UTC and displayed as Jalali in
  `Asia/Tehran`; money stored as integer **rial**.
- Phone OTP authentication with JWT access/refresh tokens in **httpOnly
  cookies**.
- API prefix `/api` (configurable); Swagger at `/docs`.

## Status

This repository is a **partial foundation**, not a finished backend:

- Working: auth (OTP, refresh, logout, `me`), plans CRUD, a user list, and the
  SMS.ir adapter.
- Scaffolding/missing: salons, branches, barbers, schedules, availability,
  reservations, reviews, subscription lifecycle, payments, notifications.
- No database migrations yet; the schema is created from entities in local
  development.
- The build and tests pass; lint currently fails on a few pre-existing errors.

See [`.ai/CURRENT_STATUS.md`](./.ai/CURRENT_STATUS.md) for the exact state and
[`.ai/TASKS.md`](./.ai/TASKS.md) for the execution plan. The target contract is
in [`docs/API.md`](./docs/API.md) and [`docs/DATABASE.md`](./docs/DATABASE.md);
do not assume an endpoint exists because it is documented.

## Documentation

| Topic | Document |
| --- | --- |
| Product and backend responsibilities | [docs/PROJECT.md](./docs/PROJECT.md) |
| Requirements and status | [docs/REQUIREMENTS.md](./docs/REQUIREMENTS.md) |
| Architecture and modules | [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) |
| Dependencies and versions | [docs/TECH_STACK.md](./docs/TECH_STACK.md) |
| Data model and migrations | [docs/DATABASE.md](./docs/DATABASE.md) |
| REST contract | [docs/API.md](./docs/API.md) |
| OTP, tokens, authorization | [docs/AUTHENTICATION.md](./docs/AUTHENTICATION.md) |
| Coding standards | [docs/CODING_STANDARDS.md](./docs/CODING_STANDARDS.md) |
| Security | [docs/SECURITY.md](./docs/SECURITY.md) |
| Testing | [docs/TESTING.md](./docs/TESTING.md) |
| Deployment | [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) |
| Decisions | [docs/DECISIONS.md](./docs/DECISIONS.md) |
| Agent rules | [AGENTS.md](./AGENTS.md) |

## Setup

Install dependencies:

```bash
npm install
```

Copy `.env.example` to `.env` and configure the database and secrets. All
required variables are validated at startup by `src/config/env.validation.ts`;
see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md) §2 for the full list.

## Database

Migrations are the intended release mechanism, but there are **none yet**.
For local development the schema can be created from entities:

```bash
npm run build          # the MikroORM CLI reads dist/
npm run db:create
npm run db:update      # local prototyping only
```

> **Warning:** `db:reset`, `db:drop`, `db:refresh`, and `migration:fresh`
> destroy data. Never run them against a shared or production database.

Seed admins and plans (idempotent):

```bash
npm run seed:admins
npm run seed:plans
```

Replace the sample admin phone numbers in `src/database/seeders/seed-admins.ts`
before any real deployment.

## Run

Development:

```bash
npm run start:dev
```

Production:

```bash
npm run build
npm run start:prod
```

## Checks

```bash
npm run build
npm test -- --runInBand
npm run lint
```

`npm run lint` applies fixes and currently reports pre-existing errors; see
[`.ai/CURRENT_STATUS.md`](./.ai/CURRENT_STATUS.md).

## Swagger

API documentation is served at:

```text
/docs
```

The root `/` redirects there.

## Authentication

Authentication is OTP-based. The same two endpoints are available for every
account type, selected through the `:role` path parameter:

| Role | Value |
| --- | --- |
| Admin | `admin` |
| Barber | `barber` |
| Salon owner | `salon-owner` |
| User (customer) | `user` |

### Request a code

```http
POST /api/auth/{role}/request-otp
Content-Type: application/json

{ "phone": "09121234567" }
```

The response is intentionally generic so it does not reveal whether an account
exists. A code is only sent for registered accounts.

In `development` mode no SMS is sent; the generated code is included in the
`otp` field of the response and logged by the server. In `production` the code
is delivered via SMS and never returned in the response.

### Verify a code

```http
POST /api/auth/{role}/verify-otp
Content-Type: application/json

{ "phone": "09121234567", "otp": "12345" }
```

On success the access and refresh tokens are set as `httpOnly` cookies and the
authenticated account is returned.

### Session endpoints

| Method | Path | Description |
| --- | --- | --- |
| POST | `/api/auth/refresh-token` | Rotates the refresh token and issues a new access token |
| POST | `/api/auth/logout` | Revokes the refresh token and clears cookies |
| GET | `/api/auth/me` | Returns the current access-token payload |

OTP settings are configured with `OTP_EXPIRE_SECONDS`,
`OTP_MAX_ATTEMPTS`, and `OTP_RESEND_COOLDOWN_SECONDS`. See
[`.env.example`](./.env.example) for all required environment variables.

## API contract notes

- Successful responses are wrapped as `{ "success": true, "data": ... }`.
- Errors are `{ "statusCode", "message", "path", "timestamp" }`.
- Protected routes read the `access_token` cookie; there is no Authorization
  header and no token in JavaScript storage.
- Never trust the client for role, salon ownership, price, or slot availability.

Details: [docs/API.md](./docs/API.md) and
[docs/AUTHENTICATION.md](./docs/AUTHENTICATION.md).
