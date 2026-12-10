# SECURITY.md — Threats and Controls

> The API is the trust boundary. The browser is untrusted, the client never has authority over price, role, ownership, availability, or payment state. This file lists the current posture, the controls required, and where the gaps are.

## 1. Assets

- Phone numbers and account identity (PII).
- OTP codes and their hashes.
- JWT secrets, access/refresh tokens and their hashes.
- Payment authority/ref ids and subscription state.
- Reservation integrity (no double booking).
- Admin actions and approvals.

## 2. Trust boundaries

```text
Untrusted: browser, query params, headers, uploads, payment redirects
Semi-trusted: SMS.ir, payment gateway (verify server-side)
Trusted: API process, PostgreSQL
```

- Never trust `salonId`/`role` from the JWT as proof of ownership; re-check the resource.
- Never trust a “payment successful” browser return; verify with the gateway and/or callback.
- Never trust client-supplied price, duration, or slot availability.

## 3. Current posture (as implemented)

| Area | State |
| --- | --- |
| Transport | Assumes HTTPS in production (`secure` cookies); no HSTS/redirect enforced. |
| CORS | `app.enableCors()` with **no allowlist** — any origin. **Must restrict.** |
| CSRF | Cookie auth; no explicit origin check or CSRF token. |
| Security headers | No `helmet`. |
| Validation | `ValidationPipe({ transform: true })`; **no `whitelist`/`forbidNonWhitelisted`**. |
| Rate limiting | OTP resend cooldown only; no global/IP/route limiter. |
| OTP | Hashed (HMAC-SHA256), expiry, attempt cap, generic responses, timing-safe compare. Keyed with `JWT_SECRET`. |
| Tokens | httpOnly cookies, `SameSite=Lax`, `Secure` in prod; refresh hashed + rotated + revoked. |
| Authorization | Opt-in `JwtAuthGuard` + `RolesGuard`; ownership checks only where implemented. |
| Plan CRUD / `GET /user` | **Unauthenticated.** |
| Secrets in logs | OTPs logged in development only; verify production path. |
| Uploads | Not implemented. |
| DB | Entities only; no migrations and no constraints for overlap yet. |

## 4. Controls (target)

### Authentication

- OTP: generic responses, expiry, attempt cap, resend cooldown, per-IP + per-phone throttle.
- Separate `OTP_SECRET` from `JWT_SECRET` (rotation independence). — pending
- Access token ≤ 15 min; refresh rotated on every use; reuse detection optional.
- Logout revokes refresh; “logout all” optional.
- Check account `status` on every protected route (`PENDING`/`REJECTED`/`BLOCKED` → 403).

### Session and CSRF

- Cookies: `httpOnly`, `Secure` (prod), `SameSite=Lax`, `Path=/`, no `Domain` unless needed.
- Keep the browser on one origin (frontend rewrite or reverse proxy), so cookies are first-party.
- Restrict CORS to an explicit allowlist; never `*` with credentials.
- Validate `Origin`/`Referer` on state-changing requests, or adopt a CSRF token if any cross-site flow is introduced.
- Consider `__Host-` cookie prefix in production.

### Authorization

- Every non-public route: `@UseGuards(JwtAuthGuard, RolesGuard)`.
- Ownership enforced in services with a DB lookup: owner → own salon(s); barber → own assignments; user → own reservations/reviews.
- Admin routes under `/admin` with `ADMIN` role; plan mutations moved there.
- Ownership/role checks are tested, not assumed.

### Input and output

- Targeted DTO validation with bounds; reject unknown fields (`whitelist` + `forbidNonWhitelisted`).
- Normalize phones before lookup and storage.
- Output DTOs for public endpoints; never serialize entities with `phone`, `otpHash`, `hashedToken`, or internal flags.
- Reject SVG and executable uploads; validate type, size, and dimensions; store outside the web root or in object storage; serve with safe `Content-Type`/`Content-Disposition`.

### Payments

- Checkout is server-created; the amount is derived from the plan, never from the client.
- Callback is verified (signature/authority + amount + order) before activating a subscription.
- Idempotent: one payment → one activation; retries cannot double-extend.
- A browser return URL alone never activates anything.

### Data integrity

- Reservation overlap prevented by a DB constraint (exclusion or unique + transaction), not only an application check.
- One active/trial subscription enforced by a partial unique index.
- Branch/salon consistency enforced by FK or service invariant + test.
- Multi-entity writes in transactions.

### Infrastructure

- Add `helmet`, disable `x-powered-by`, set HSTS behind HTTPS.
- Global rate limit + stricter limits on auth/booking/review/checkout.
- Health endpoint for the load balancer; graceful shutdown.
- Structured logs with correlation ids; mask PII; never log secrets.
- Database least privilege; no superuser in the app.
- Backups and restore drills; migration review.

## 5. Threat list (STRIDE, abbreviated)

| Threat | Example | Control |
| --- | --- | --- |
| Spoofing | Stolen/forged token | httpOnly cookies, short access, rotation, verify signature |
| Tampering | Client sends price/role/slot | Server derives price/role/slot; ignore client authority |
| Repudiation | Owner denies cancellation | Status + actor recorded on reservation |
| Information disclosure | `GET /user` leaks rows; JWT decode in client | Auth + output DTOs; no server authz in client |
| Denial of service | OTP/booking spam | Rate limits, cooldown, bounded ranges |
| Elevation of privilege | Owner edits another salon; pending account uses role API | Ownership DB check + status check |
| Double booking | Concurrent requests | DB constraint + transaction |
| Payment forgery | Fake success redirect | Verify callback server-side; idempotent activation |
| Account enumeration | OTP reveals existence | Generic responses |
| Upload abuse | SVG/script upload | Type allowlist, size caps, safe serving |

## 6. Secrets and configuration

- Secrets only via environment; never commit `.env` or keys.
- `JWT_SECRET` must be long and random in production; rotate deliberately.
- SMS and payment keys are server-only; never in the frontend bundle.
- Validate env at startup (Joi) and fail closed on missing required values.
- Least-privilege database credentials.

## 7. PII, retention, and audit

- Phones are PII: mask in logs/exports; do not expose in public endpoints.
- OTP and refresh hashes are secrets; never log or return them.
- Retention for reservations, notifications, payments, and audit logs is **pending**.
- Account deletion/export is **pending**; do not promise it until implemented.
- Privileged actions (approve/reject/block/plan change) should be audited. — pending

## 8. Open questions

1. CSRF strategy (origin check vs token) given the chosen same-origin topology.
2. Rate-limit storage (in-memory vs Redis) and thresholds.
3. Upload storage and moderation pipeline.
4. Payment gateway and its signature/callback contract.
5. PII retention and deletion policy.
6. Audit-log scope and retention.
7. Whether the API is ever exposed cross-origin (mobile/admin clients).

## 9. Related documents

- [AUTHENTICATION.md](./AUTHENTICATION.md)
- [API.md](./API.md)
- [DATABASE.md](./DATABASE.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [DECISIONS.md](./DECISIONS.md)
