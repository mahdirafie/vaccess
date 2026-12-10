# PROJECT.md — Backend Product Context

> This repository is the **API and data authority** for Ghazal. The web client lives in the sibling repository `../ghazal-front`. Product expectations are defined there; this repository implements them. See [ARCHITECTURE.md](./ARCHITECTURE.md), [API.md](./API.md), and [DATABASE.md](./DATABASE.md).

## 1. What Ghazal is

**Ghazal (غزل)** is an Iran-only salon and barber booking platform. Clients discover salons and branches, choose a barber, and reserve a fixed time slot. Barbers publish weekly hours and portfolio work. Salon owners manage branches and subscriptions. Admins approve businesses and operate the marketplace.

The product is Persian-first, RTL, Jalali, `Asia/Tehran`, and prices are displayed in Toman. The API stores timestamps in UTC and money as integer **rial**.

## 2. Backend responsibilities

The API is the final authority for:

- **Identity and sessions:** phone OTP, JWT access/refresh cookies, role-scoped accounts.
- **Authorization:** role, ownership (`salonId`, `barberId`), and account status on every request.
- **Marketplace data:** salons, branches, barbers, assignments, portfolio metadata.
- **Availability:** weekly schedules, per-barber slot duration, generated slots, overlap prevention.
- **Reservations:** creation, conflict handling, cutoff enforcement, lifecycle transitions.
- **Reviews:** barber-level reviews, one-per-user rule, aggregates, moderation.
- **Monetization:** plans, 14-day trial, subscription status, hard gate, payment callbacks.
- **Notifications:** in-app records, browser push subscriptions, SMS delivery.
- **Admin operations:** approvals, plan/subscription/payment inspection, user moderation.
- **Integrity:** transactions, constraints, indexes, migrations, auditability.

## 3. Non-goals

- Rendering UI or managing browser state.
- Generating slots or prices in the client (the client must fetch them).
- Client booking fees or deposits. Only salons pay.
- Multi-country, multi-language, multi-currency, or non-Iranian providers.
- Service catalogs, per-service duration, or per-service pricing in v1.
- Chat, loyalty, coupons, or marketing automation in v1.
- Database work in `ghazal-front`; this repository owns schema and migrations.

## 4. Consumers

| Consumer | Status | Notes |
| --- | --- | --- |
| Web client (`ghazal-front`) | Active | Same-origin `/api/*` via Next rewrite; httpOnly cookies |
| Swagger UI | Active | `/docs`; useful for manual inspection and type generation |
| Future mobile/admin clients | Planned | Must use the same cookie-based contract |
| Payment gateway | Planned | Server-to-server callback; never trust the browser |

## 5. Stack snapshot

| Concern | Choice |
| --- | --- |
| Runtime | Node.js 24 (CI/Docker), NestJS 11, Express |
| Language | TypeScript, `nodenext`, strict null checks |
| ORM | MikroORM 6 + PostgreSQL |
| Auth | OTP + JWT access/refresh in httpOnly cookies |
| SMS | SMS.ir |
| Docs | Swagger at `/docs` (`@nestjs/swagger`) |
| IDs | ULID (`char(26)`) |
| API prefix | `/api` (configurable via `API_PREFIX`) |
| Tests | Jest |

## 6. Current phase

The repository is a **partial foundation**:

- Auth, plans, a user list, and the SMS adapter exist.
- The build passes and the auth test suite passes.
- Most domain modules are copied scaffolding that is not registered in `AppModule`.
- Salon/branch/barber/schedule/reservation/review/subscription/payment/notification domain behavior is **not implemented**.
- There are no migrations yet; the schema is created from entities via MikroORM commands.
- Lint currently fails on a small set of errors; see [.ai/CURRENT_STATUS.md](../.ai/CURRENT_STATUS.md).

## 7. Success criteria

- Every endpoint enforces authentication, role, ownership, and account status.
- Slot generation and overlap prevention are correct under concurrency.
- Trial, hard gate, and `maxBarbers` cannot be bypassed.
- Payment callbacks are verified server-side; the browser cannot mark a payment successful.
- Errors are stable, typed, and safe to display.
- The schema is migration-driven and reproducible.
- Tests cover auth, availability, booking, billing, and authorization.

## 8. Glossary

| Term | Meaning |
| --- | --- |
| Salon | Business entity; owns branches; carries the gender filter. |
| Branch | Physical location; the map pin and booking location. |
| Barber | Professional account; may serve multiple branches. |
| Slot | Backend-generated bookable interval from schedule + duration. |
| Reservation | Client booking of branch + barber + start time. |
| Plan | Subscription package: price (rial), `maxBarbers`, `months`. |
| Trial | 14 free days that start when an admin approves the salon. |
| Hard gate | Expired salon is hidden and unbookable until it pays. |
| Role path | Lowercase URL segment: `admin`, `barber`, `salon-owner`, `user`. |

## 9. Related documents

- Architecture: [ARCHITECTURE.md](./ARCHITECTURE.md)
- Requirements and status: [REQUIREMENTS.md](./REQUIREMENTS.md)
- API: [API.md](./API.md)
- Data model: [DATABASE.md](./DATABASE.md)
- Decisions: [DECISIONS.md](./DECISIONS.md)
