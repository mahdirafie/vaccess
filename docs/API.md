# API.md — REST Contract

> The API prefix defaults to `/api` (`API_PREFIX`). Swagger is at `/docs`; `/` redirects there. This document separates **implemented** endpoints from the **target** contract. The frontend consumes the target; see `../ghazal-front/docs/API.md` for payload examples and client expectations.

## 1. Conventions

| Topic | Rule |
| --- | --- |
| Format | JSON, UTF-8 |
| Auth | httpOnly cookies `access_token`, `refresh_token`; no Authorization header |
| Success | `{ "success": true, "data": <payload> }` via interceptor |
| Error | `{ "statusCode", "message", "path", "timestamp" }` via filter |
| Error code | **Target:** add stable `code` (e.g. `SLOT_TAKEN`) |
| Pagination | `?cursor=&limit=25` → `{ items, pagination: { hasNextPage, nextCursor } }` |
| Timestamps | ISO-8601 UTC; `timestamptz` |
| Date-only query | `YYYY-MM-DD` interpreted in `Asia/Tehran` |
| IDs | ULID strings |
| Money | integer rial |
| Versioning | none today; `/api/v1` is **pending** |
| CORS | currently open; must be restricted (see [SECURITY.md](./SECURITY.md)) |

## 2. Implemented endpoints

### 2.1 Auth (`AuthModule`) — working

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/auth/{role}/request-otp` | public | `{ phone }`; generic response; dev returns `otp` |
| POST | `/api/auth/{role}/verify-otp` | public | `{ phone, otp }`; sets cookies; returns `{ user }` |
| POST | `/api/auth/refresh-token` | refresh cookie | Rotates refresh token; returns `{ user }` |
| POST | `/api/auth/logout` | refresh cookie | Revokes refresh token; clears cookies |
| GET | `/api/auth/me` | access cookie | Manager/resident: `{ role, result }` with populated buildings or pivots |

`{role}` ∈ `admin | barber | salon-owner | user` (`RolePath`, mapped to uppercase `RoleEnum`).

### 2.2 Building reference data (`BuildingModule`) — working

Public read-only lists for Iran provinces and cities (seeded from official division data).

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/building/provinces` | public | All provinces: `{ id, officialId, name, slug, telPrefix }[]` |
| GET | `/api/building/cities?provinceId=` | public | Cities in a province (ULID `provinceId`): `{ id, officialId, name, slug, provinceId }[]` |

Manager building registration (`POST /api/manager/create/manager-building`, `POST /api/manager/buildings`) expects `cityId` (city ULID from the lists above), not free-text city/province strings.

**Request OTP**

```json
{ "phone": "09121234567" }
```

Response:

```json
{
  "message": "If an account exists for this phone number, a verification code has been sent.",
  "expiresInSeconds": 120,
  "otp": "12345"
}
```

`otp` is present **only in development**. In production it is sent by SMS and omitted.

**Verify OTP**

```json
{ "phone": "09121234567", "otp": "12345" }
```

Response (cookies set):

```json
{ "success": true, "data": { "user": { "id": "01J...", "role": "USER" } } }
```

**Me** returns the JWT payload, not a profile:

```json
{ "success": true, "data": { "user": { "sub": "01J...", "role": "ADMIN", "type": "access" } } }
```

**Behavior**

- OTP request for an unregistered account returns the same generic message and sends nothing.
- A resend inside the cooldown returns `429`.
- Wrong/expired OTP returns `400`; attempts are capped.
- Barbers/owners must be linked to a salon or token creation fails (`400`).
- There is **no registration endpoint**; the `Signup` DTO is unused.

### 2.2 Plans (`PlanModule`) — implemented, **unauthenticated**

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST | `/api/plan` | **none** | Create plan |
| GET | `/api/plan` | **none** | List plans (newest first) |
| GET | `/api/plan/:id` | **none** | Get plan |
| PATCH | `/api/plan/:id` | **none** | Update plan |
| DELETE | `/api/plan/:id` | **none** | Delete plan |

Plan payload:

```json
{
  "title": "silver",
  "price": 300000,
  "maxBarbers": 5,
  "months": 6,
  "descriptions": ["Silver plan", "Up to 5 barbers"]
}
```

- `price` is integer rial; `months = 0` is used for the 7-day free plan.
- **Must move to `/api/admin/plans` and require `ADMIN`.**

### 2.3 Users (`UserModule`) — partial

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/user` | **none** | Cursor-paginated user list |

**Known defects:** unauthenticated, leaks user rows, cursor compares a numeric value to a ULID, filters reference non-existent properties (`industry`, `skill`, …), and the default route is too generic. Do not build on this.

### 2.4 Notifications (`NotificationModule`) — placeholder

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| POST/GET/PATCH/DELETE | `/api/notification...` | **none** | Returns placeholder strings; no persistence |

`Notification` is an empty class. Treat this module as a stub.

### 2.5 Documentation and root

| Method | Path | Description |
| --- | --- | --- |
| GET | `/` | `302` → `/docs` |
| GET | `/docs` | Swagger UI |

## 3. Target endpoints

> Payloads follow `../ghazal-front/docs/API.md`. This table is the implementation checklist.

### 3.1 Registration and profile

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/auth/{role}/register` | public | user/barber/salon-owner; barber/owner `PENDING` |
| GET | `/auth/me` | session | Full profile + `status` + `salonId` |
| PATCH | `/me/profile` | session | Name, optional gender |

### 3.2 Discovery

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/salons` | public | `q`, `city`, `neighborhood`, `gender`, `cursor`, `limit`, optional `bbox` |
| GET | `/salons/:salonId` | public | Salon + branches + barber summary + rating |
| GET | `/salons/:salonId/branches` | public | Branches |
| GET | `/branches/:branchId` | public | Branch + salon + barbers |
| GET | `/branches/:branchId/barbers` | public | Active barbers |
| GET | `/barbers/:barberId` | public | Profile + branches + rating |
| GET | `/barbers/:barberId/samples` | public | Portfolio |
| GET | `/barbers/:barberId/reviews` | public | Published reviews |

Only `ACTIVE`, non-expired salons appear. Gender is a soft filter.

### 3.3 Availability

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/availability` | public | `branchId`, `barberId`, `from`, `to` (≤14 days) |

Returns `{ timezone, days: [{ date, slots: [{ startAt, endAt, available }] }] }`. Slots are generated from schedules + duration; taken/past slots are `available: false`. No breaks/closures in v1.

### 3.4 Reservations

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/reservations` | USER | `{ branchId, barberId, startAt }`; `409 SLOT_TAKEN` |
| GET | `/me/reservations` | USER | Own reservations; `status`, cursor |
| GET | `/me/reservations/:id` | USER | Detail + `actions` |
| PATCH | `/me/reservations/:id/cancel` | USER | Until 4h before start |
| PATCH | `/me/reservations/:id/reschedule` | USER | `{ startAt }`, within cutoff |
| GET | `/barber/reservations` | BARBER | Own scope; `date`, `branchId` |
| PATCH | `/barber/reservations/:id` | BARBER | Status action (pending lifecycle) |
| GET | `/owner/reservations` | SALON_OWNER | Salon scope |
| PATCH | `/owner/reservations/:id/cancel` | SALON_OWNER | Policy pending |
| GET | `/admin/reservations` | ADMIN | Audit/search |

Creation must validate active salon, assignment, horizon, slot availability, and auth in one transaction.

### 3.5 Reviews

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| POST | `/barbers/:barberId/reviews` | USER | `{ score: 1..5, content }`; `409 REVIEW_EXISTS` |
| PATCH | `/me/reviews/:id` | USER | Edit own (proposed) |
| DELETE | `/me/reviews/:id` | USER | Delete own |
| GET | `/me/reviews` | USER | Own reviews |
| DELETE | `/admin/reviews/:id` | ADMIN | Remove abusive (proposed) |

### 3.6 Barber workspace

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET/PATCH | `/barber/profile` | BARBER | Name, bio, avatar, duration |
| GET | `/barber/branches` | BARBER | Assignments |
| GET/PUT | `/barber/schedule` | BARBER | Weekly hours for a branch |
| GET/POST/DELETE | `/barber/samples` | BARBER | Portfolio |
| GET | `/barber/reviews` | BARBER | Own reviews + aggregate |

### 3.7 Owner workspace

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET/PATCH | `/owner/salon` | SALON_OWNER | Salon profile |
| POST | `/owner/salon/submit` | SALON_OWNER | Submit for approval |
| CRUD | `/owner/branches` | SALON_OWNER | Branch management |
| GET/POST/PATCH/DELETE | `/owner/barbers` | SALON_OWNER | Invite/link/assign; `maxBarbers` |
| GET/PUT | `/owner/schedule` | SALON_OWNER | Manage a barber's hours |
| GET | `/owner/reviews` | SALON_OWNER | Reviews of the salon's barbers |
| GET | `/owner/subscription` | SALON_OWNER | Status/plan/expiry |
| POST | `/owner/subscription/checkout` | SALON_OWNER | Returns gateway redirect URL |
| GET | `/owner/subscription/payments` | SALON_OWNER | Payment history |

### 3.8 Admin

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/admin/salons?status=pending` | ADMIN | Approval queue |
| PATCH | `/admin/salons/:id/approve` | ADMIN | Starts 14-day trial |
| PATCH | `/admin/salons/:id/reject` | ADMIN | `{ reason }` |
| GET | `/admin/barbers?status=pending` | ADMIN | Approval queue |
| PATCH | `/admin/barbers/:id/approve` | ADMIN | Approve |
| PATCH | `/admin/barbers/:id/reject` | ADMIN | `{ reason }` |
| CRUD | `/admin/plans` | ADMIN | Plan management |
| GET | `/admin/subscriptions` | ADMIN | Inspect |
| GET | `/admin/payments` | ADMIN | Inspect |
| GET | `/admin/users` | ADMIN | Search |
| PATCH | `/admin/users/:id/block` | ADMIN | Block/unblock (proposed) |
| GET | `/admin/stats` | ADMIN | Counts (proposed) |

### 3.9 Notifications

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/notifications` | session | Feed; `cursor`, `unreadOnly` |
| PATCH | `/notifications/:id/read` | session | Mark read |
| PATCH | `/notifications/read-all` | session | Mark all |
| GET | `/notifications/unread-count` | session | Badge |
| POST/DELETE | `/notifications/push/subscriptions` | session | Register/unregister |

### 3.10 Payments

| Method | Path | Auth | Notes |
| --- | --- | --- | --- |
| GET | `/payments/callback` | gateway | Verify server-side; activate subscription; redirect |

Never mark a payment successful based on a browser return URL.

### 3.11 Uploads

`POST /barber/samples` may accept `multipart/form-data` or issue a pre-signed URL. Limits/storage are pending. Validate type/size server-side.

## 4. Error taxonomy (target)

| Status | Code examples | Meaning |
| --- | --- | --- |
| 400 | `VALIDATION`, `OTP_INVALID`, `OTP_EXPIRED` | Bad input / OTP |
| 401 | `AUTH_REQUIRED`, `TOKEN_INVALID` | No/invalid session |
| 403 | `FORBIDDEN`, `ACCOUNT_PENDING`, `SALON_INACTIVE`, `PLAN_LIMIT` | Authenticated but not allowed |
| 404 | `NOT_FOUND` | Missing resource |
| 409 | `SLOT_TAKEN`, `REVIEW_EXISTS`, `ALREADY_SUBSCRIBED` | Conflict |
| 422 | `VALIDATION` (+ `fields`) | Field errors |
| 429 | `RATE_LIMITED`, `OTP_COOLDOWN` | Retry later |
| 500 | `INTERNAL` | Generic; log server-side |

Today only `statusCode` + `message` exist. Add `code` without breaking the envelope.

## 5. Contract rules

- Do not rename existing cookies, role values, or routes without updating the client.
- Never trust `salonId` from the JWT; re-check ownership.
- Return `actions` (`canCancel`, `canReschedule`) so the client does not duplicate cutoff logic.
- Use cursor pagination; do not return unbounded lists.
- Public endpoints must filter out non-active/expired salons.
- Keep Swagger DTOs accurate; generate frontend types from it.

## 6. Open questions

1. API versioning (`/api` vs `/api/v1`).
2. Stable error-code list.
3. Reservation lifecycle/status values.
4. Review edit/one-per-user/moderation.
5. Payment gateway and callback contract.
6. `bbox` support for maps.
7. Upload limits/storage.
8. Registration/invite flow.
9. Notification transport (polling vs SSE).
10. Public identifiers: ULID vs slug.

## 7. Related documents

- [DATABASE.md](./DATABASE.md)
- [AUTHENTICATION.md](./AUTHENTICATION.md)
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DECISIONS.md](./DECISIONS.md)
- Frontend contract: `../ghazal-front/docs/API.md`
