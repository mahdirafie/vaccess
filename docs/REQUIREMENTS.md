# REQUIREMENTS.md — Backend Obligations

> Status tags: **I** implemented, **P** partial, **M** missing, **Q** pending decision.
> “Implemented” means the behavior exists and is reachable; scaffolding classes do not count. Update this file when behavior changes.

## 0. Global contract

| ID | Requirement | Status |
| --- | --- | --- |
| G-1 | API prefix `/api` (configurable); root `/` redirects to `/docs`. | I |
| G-2 | Success responses use `{ success: true, data }`. | I |
| G-3 | Errors use `{ statusCode, message, path, timestamp }` and never leak stack traces. | I |
| G-4 | Errors include a stable machine-readable `code`. | M |
| G-5 | Timestamps are `timestamptz` (UTC); Tehran conversion happens at display. | I |
| G-6 | Money is integer rial. | I |
| G-7 | IDs are ULID `char(26)`. | I |
| G-8 | Lists use cursor pagination with `limit`/`cursor` and `{ items, pagination }`. | P |
| G-9 | The backend is authoritative for availability, price, role, ownership, entitlement. | P |
| G-10 | Swagger documents every route and DTO. | P |

## 1. Authentication and accounts

| ID | Requirement | Status |
| --- | --- | --- |
| AUTH-1 | OTP request/verify for four roles at `/auth/{role}/...`. | I |
| AUTH-2 | OTP is 5 digits, HMAC-SHA256 hashed, expires, and enforces max attempts. | I |
| AUTH-3 | Resend cooldown returns `429`. | I |
| AUTH-4 | OTP responses do not reveal whether an account exists. | I |
| AUTH-5 | Access/refresh JWTs are httpOnly, `SameSite=Lax`, `Secure` in production. | I |
| AUTH-6 | Refresh rotates and revokes the previous token. | I |
| AUTH-7 | Logout revokes the refresh token and clears cookies. | I |
| AUTH-8 | `GET /auth/me` returns the current identity. | P (JWT payload only) |
| AUTH-9 | Client self-registration creates an `ACTIVE` account. | M |
| AUTH-10 | Barber/owner self-registration creates a `PENDING` account. | M |
| AUTH-11 | Pending accounts can authenticate but cannot use role features. | M |
| AUTH-12 | Admin accounts are seeded/invited only. | I |
| AUTH-13 | Phone normalization accepts `09`, `+98`, `0098`, and bare `9`. | I |
| AUTH-14 | One active role session per browser (proposal). | Q |
| AUTH-15 | Rate limiting beyond OTP cooldown (login, review, booking). | M |

## 2. Accounts and profiles

| ID | Requirement | Status |
| --- | --- | --- |
| ACC-1 | Accounts have status: `PENDING`, `ACTIVE`, `REJECTED`, `BLOCKED`. | M |
| ACC-2 | Clients may store optional gender (`MALE`/`FEMALE`), not boolean. | M |
| ACC-3 | Barbers have bio, avatar, slot duration, and status. | M |
| ACC-4 | Admin, user, and refresh-token records must not reference a salon. | M (schema currently does) |
| ACC-5 | Public profiles expose only safe fields; phone numbers are not public. | M |

## 3. Salons, branches, barbers

| ID | Requirement | Status |
| --- | --- | --- |
| SAL-1 | A salon owner can create/update their salon and submit it for approval. | M |
| SAL-2 | A salon has one or more branches (address, city, neighborhood, lat/lng, phone). | M |
| SAL-3 | A barber can be assigned to multiple branches, including across salons. | M |
| SAL-4 | Barbers can have portfolio samples with an image URL and caption. | M |
| SAL-5 | Public discovery returns active salons/branches only, never hard-gated ones. | M |
| SAL-6 | Discovery supports text, city/neighborhood, gender soft filter, pagination. | M |
| SAL-7 | Salon/branch/barber public detail endpoints exist. | M |
| SAL-8 | Gender is stored on user and salon only; never on barber. | M (barbers currently have boolean gender) |

## 4. Schedules and availability

| ID | Requirement | Status |
| --- | --- | --- |
| SCH-1 | Weekly recurring hours per barber + branch (weekday 0 = Saturday). | M (entity is a copied user scaffold) |
| SCH-2 | Per-barber slot duration: 15, 30, 45, or 60 minutes. | M |
| SCH-3 | Availability endpoint returns generated slots for a branch/barber/date range. | M |
| SCH-4 | Booking horizon is 14 days; past/closed days return no slots. | M |
| SCH-5 | Taken and past slots are reported as unavailable. | M |
| SCH-6 | Concurrent bookings cannot double-book a barber. | M |
| SCH-7 | Schedule changes affect future availability only. | M |
| SCH-8 | No breaks, vacations, or one-off closures in v1. | Q (product-confirmed v1 scope) |

## 5. Reservations

| ID | Requirement | Status |
| --- | --- | --- |
| RES-1 | Reservation targets branch + barber + start time and stores derived end time. | P (entity exists without status/branch) |
| RES-2 | Creation validates salon active, barber assigned, slot available, horizon, and auth. | M |
| RES-3 | A taken slot returns `409` with a stable code. | M |
| RES-4 | Clients can list and read their own reservations with server-provided allowed actions. | M |
| RES-5 | Clients can cancel/reschedule up to 4 hours before start. | M |
| RES-6 | Barbers/owners can list reservations in their scope. | M |
| RES-7 | Barber/owner cancellation and no-show policy. | Q |
| RES-8 | Reservation lifecycle (instant confirm, completion, no-show) is defined. | Q |
| RES-9 | No client payment, deposit, or booking fee. | I (nothing exists) |

## 6. Reviews

| ID | Requirement | Status |
| --- | --- | --- |
| REV-1 | Reviews target barbers only. | M (comments are salon-level) |
| REV-2 | Any logged-in client may review any barber (no completed reservation required). | M |
| REV-3 | Score 1–5 plus text; published immediately (proposed). | M |
| REV-4 | One review per user per barber, editable (proposed). | Q |
| REV-5 | Aggregate rating is derived from published reviews. | M |
| REV-6 | Admin can remove abusive reviews (proposed). | Q |

## 7. Plans, subscriptions, payments

| ID | Requirement | Status |
| --- | --- | --- |
| SUB-1 | Plan fields: `title`, `price` (rial), `maxBarbers`, `months`, `descriptions`. | I |
| SUB-2 | Plan CRUD is admin-only. | M (currently public and unauthenticated) |
| SUB-3 | 14-day trial starts at admin approval. | M |
| SUB-4 | One active/trial subscription per salon. | M |
| SUB-5 | Expired subscription hard-gates the salon (hidden + unbookable). | M |
| SUB-6 | `maxBarbers` is enforced when adding barbers. | M |
| SUB-7 | Online payment through an Iranian gateway; backend verifies callback. | M |
| SUB-8 | Owners can view status/expiry/payment history; admins can inspect all. | M |
| SUB-9 | Trial extension, grace period, refunds, proration. | Q |
| SUB-10 | Gateway selection. | Q |

## 8. Notifications

| ID | Requirement | Status |
| --- | --- | --- |
| NOT-1 | SMS OTP delivery via SMS.ir. | I |
| NOT-2 | Persisted in-app notifications with read state. | M (`Notification` is an empty class) |
| NOT-3 | Unread count and mark-one/mark-all-read. | M |
| NOT-4 | Browser push subscriptions (VAPID) and delivery. | M |
| NOT-5 | Event fan-out: booking confirmed/reminder/canceled/rescheduled, review request, approval result, subscription expiry. | Q (proposed) |
| NOT-6 | Retry policy, quiet hours, SMS cost controls. | Q |

## 9. Admin

| ID | Requirement | Status |
| --- | --- | --- |
| ADM-1 | Approve/reject salon owners, salons, and barbers with a reason. | M |
| ADM-2 | Approve starts the salon trial. | M |
| ADM-3 | Manage plans. | I (needs auth + `/admin` route) |
| ADM-4 | Inspect subscriptions and payments. | M |
| ADM-5 | Search/block users. | Q |
| ADM-6 | Remove abusive reviews. | Q |
| ADM-7 | Dashboard counts (pending, active, expiring). | Q |
| ADM-8 | Audit log for privileged actions. | Q |

## 10. Media

| ID | Requirement | Status |
| --- | --- | --- |
| MED-1 | Validate upload type (JPEG/PNG/WebP), size, and dimensions. | M |
| MED-2 | Store images in object storage or a controlled path; return URLs. | M |
| MED-3 | Reject SVG/executable content; never serve uploads inline unsafely. | M |
| MED-4 | Moderation before/after publish. | Q |

## 11. Non-functional requirements

### Correctness and integrity

- **NFR-C1 (M)** Database constraints prevent overlapping reservations per barber.
- **NFR-C2 (M)** `branch.salon_id` matches `reservation.salon_id`.
- **NFR-C3 (M)** Subscription/trial state has a single source of truth.
- **NFR-C4 (P)** Transactions wrap multi-entity writes (booking, payment, approval).
- **NFR-C5 (M)** Idempotency for reservation creation and checkout.

### Security

- **NFR-S1 (P)** Every protected route uses `JwtAuthGuard` + `RolesGuard`.
- **NFR-S2 (M)** Ownership checks are explicit; JWT `salonId` is never trusted alone.
- **NFR-S3 (M)** CORS is restricted to known origins.
- **NFR-S4 (M)** Security headers (helmet) and HTTPS-only cookies in production.
- **NFR-S5 (M)** ValidationPipe uses `whitelist`/`forbidNonWhitelisted`.
- **NFR-S6 (M)** Rate limiting on OTP, reviews, bookings, checkout.
- **NFR-S7 (P)** OTPs are never logged in production.

### Reliability

- **NFR-R1 (M)** Health endpoint for the load balancer.
- **NFR-R2 (M)** Graceful shutdown (`app.enableShutdownHooks()`, ORM close).
- **NFR-R3 (M)** Timeouts and retries for SMS and payment calls.
- **NFR-R4 (M)** Structured logs with correlation IDs and masked PII.

### Performance

- **NFR-P1 (M)** Availability queries use indexes and bounded date ranges.
- **NFR-P2 (M)** List endpoints are paginated; no unbounded `findAll`.
- **NFR-P3 (M)** Public discovery endpoints have a documented cache policy.

### Maintainability

- **NFR-M1 (P)** `strict` TypeScript; no implicit `any`.
- **NFR-M2 (M)** Every module is registered or clearly marked as scaffolding.
- **NFR-M3 (M)** Migrations reproduce the schema; `db:update` is not a release step.
- **NFR-M4 (P)** Tests cover critical logic and authorization.
- **NFR-M5 (M)** Swagger and README match the routes.

## 12. Open questions

1. Reservation lifecycle and status values.
2. Barber onboarding: self-register, owner invite, or both.
3. Payment gateway and callback ownership.
4. Trial extension, grace period, refunds, proration.
5. Review fine print (one per user, editing, moderation, replies).
6. Upload storage and moderation.
7. Branch-level vs salon-level gender.
8. Notification event list, reminder timing, quiet hours.
9. Admin powers and audit requirements.
10. API versioning and public URL identifiers.
11. Retention/deletion policy for PII and payments.
12. Whether an owner can own multiple salons.

Resolve in [DECISIONS.md](./DECISIONS.md). Do not implement an open item as if confirmed.

## 13. Related documents

- API surface: [API.md](./API.md)
- Data model: [DATABASE.md](./DATABASE.md)
- Auth detail: [AUTHENTICATION.md](./AUTHENTICATION.md)
- Backlog: [.ai/TASKS.md](../.ai/TASKS.md)
