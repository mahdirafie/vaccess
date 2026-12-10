# AUTHENTICATION.md — OTP, Tokens, and Authorization

> Current behavior is implemented in `src/modules/auth`. Registration, approval status, and a full profile response are **missing**. See [API.md](./API.md) and [REQUIREMENTS.md](./REQUIREMENTS.md).

## 1. Model

- **Phone OTP only**; no passwords.
- Four roles: `ADMIN`, `BARBER`, `SALON_OWNER`, `USER`.
- Role-scoped URLs: `/auth/admin|barber|salon-owner|user/request-otp` and `/verify-otp`.
- Tokens are **httpOnly cookies** owned by the API: `access_token` and `refresh_token`.
- The client never stores tokens in JavaScript.
- Authorization is enforced by guards + service ownership checks.

## 2. Current flow

### 2.1 Request OTP

```text
POST /api/auth/{role}/request-otp { phone }
  → normalizePhone (09xxxxxxxxx)
  → find account by role + phone
  → if missing: generic success, send nothing
  → if cooldown active: 429
  → generate 5-digit code
  → store HMAC-SHA256(code) with expiry + lastSentAt
  → development: log + return otp
  → production: SMS.ir send; remove record on failure
```

- One OTP row per `(phone, role)`; a new request replaces the hash/expiry.
- Code: `randomInt(0, 100000)` padded to 5 digits.
- Hash key: `JWT_SECRET` (coupling; a separate `OTP_SECRET` is recommended).
- Response is identical for existing and missing accounts to prevent enumeration.
- Development OTP is returned in `otp`; **never** enable this in production.

### 2.2 Verify OTP

```text
POST /api/auth/{role}/verify-otp { phone, otp }
  → normalize + find account (barber/owner must have a salon)
  → load OTP row; reject if missing/expired/over attempts
  → timing-safe HMAC compare; increment attempts on mismatch
  → delete OTP on success
  → create access + refresh tokens
  → set cookies
  → return { user: { id, role, salonId? } }
```

### 2.3 Refresh

- Read `refresh_token` cookie; SHA-256 hash lookup in `refresh_tokens`.
- Reject if missing/expired/account gone.
- Issue a new access + refresh token, revoke the old record (rotation).
- Clear cookies on failure.

### 2.4 Logout

- Revoke the refresh token if present; clear both cookies.
- Access tokens remain valid until expiry; keep access lifetimes short.

### 2.5 Me

```text
GET /api/auth/me  (JwtAuthGuard)
→ { user: { sub, role, salonId?, type: 'access' } }
```

This is the **JWT payload**, not a profile. It has no name, phone, or status. The client currently has to normalize this shape.

## 3. Tokens and cookies

| Item | Current |
| --- | --- |
| Access token | JWT, `{ sub, role, salonId?, type: 'access' }`, default 15 min |
| Refresh token | 64 random bytes hex, SHA-256 stored, default 30 days |
| Cookie flags | `httpOnly`, `secure` in production, `sameSite: 'lax'`, `path: '/'` |
| Cookie names | `access_token`, `refresh_token` |
| Rotation | Old refresh token revoked on refresh |
| Revocation | Logout deletes the refresh row |

Do not decode the JWT in the frontend for authorization. Do not trust `salonId` from the token; re-check the resource.

## 4. Guards

```ts
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(RoleEnum.SALON_OWNER)
```

- `JwtAuthGuard`: reads `access_token`, verifies signature/expiry, validates `sub`, `role`, `type === 'access'`, attaches `request.user`.
- `RolesGuard`: reads `@Roles(...)` metadata; returns true when no roles are required.
- **Guards are opt-in.** A controller without `@UseGuards` is public. Audit every new route.
- `@User()` exposes the payload.

## 5. Role and account rules

| Role | Current constraints | Target |
| --- | --- | --- |
| `USER` | Account exists; no salon | Self-register `ACTIVE`; optional gender |
| `BARBER` | Must be linked to a salon (`ManyToOne`) | Self/owner onboarding, `PENDING` until approved, multi-branch |
| `SALON_OWNER` | Must be linked to a salon | Self-register `PENDING`, own salon(s), approval starts trial |
| `ADMIN` | Seeded; no salon needed | Seeded only; full platform scope |

- Pending accounts can authenticate in the target model but cannot use role features.
- Rejected/blocked accounts must be denied on protected routes, not only at login.
- A phone may exist in multiple role tables; login is always role-scoped.
- One active role session per browser is the proposed UX (cookies hold one role).

## 6. Current gaps

1. **No registration endpoint.** `Signup` DTO exists but is unused. OTP is only sent for existing accounts.
2. **No account status.** `PENDING`/`REJECTED`/`BLOCKED` cannot be represented.
3. **`me` is minimal.** No name, phone, status, or salon details.
4. **Barbers/owners require a salon at token creation.** This blocks onboarding before a salon exists.
5. **No route-level status check.** A token remains usable even if the account is later blocked (target: check status).
6. **CORS is open.** Any origin can call the API; cookies are still `SameSite=Lax`, but the API must restrict origins.
7. **No CSRF/origin validation.** Cookie auth + state-changing requests need an origin check (or a CSRF token) if the API is ever called cross-site.
8. **No rate limiting** beyond the OTP resend cooldown.
9. **OTP hash uses `JWT_SECRET`.** Rotating the JWT secret invalidates pending OTPs; use a dedicated secret.
10. **No session/device list**, no “logout all”, no refresh reuse detection.

## 7. Target registration and approval

```text
POST /api/auth/{role}/register { phone, firstName, lastName, ... }
  → normalize phone
  → verify OTP in a registration context (or verify then create)
  → USER: status ACTIVE
  → BARBER/SALON_OWNER: status PENDING
  → return session + status
```

- Admin approval sets `ACTIVE`.
- For a salon owner, approval also activates the salon and starts the **14-day trial**.
- Pending users land on a pending screen; role APIs return `403 ACCOUNT_PENDING`.
- The exact barber onboarding path (self-register vs owner invite vs both) is **pending**.

## 8. Target `me` response

```json
{
  "success": true,
  "data": {
    "id": "01J...",
    "role": "SALON_OWNER",
    "status": "PENDING",
    "firstName": "…",
    "lastName": "…",
    "phone": "0912…",
    "salonId": null
  }
}
```

- Never expose `otpHash`, `hashedToken`, or other secrets.
- The frontend uses `status` to route to `/pending` or `/blocked`.

## 9. Security controls

- Generic OTP responses, timing-safe comparison, attempt cap, expiry, resend cooldown.
- OTPs are logged/returned only in `development`.
- Refresh tokens are stored hashed and rotated; logout revokes.
- Cookies are httpOnly and `Secure` in production; HTTPS is mandatory.
- Phone numbers are PII; mask in logs and error reports.
- Validate/normalize phones with `UtilService.normalizePhone`.
- Add rate limiting per IP + phone for OTP request/verify.
- Consider `Origin` validation on state-changing routes and a strict CORS allowlist.

## 10. Open questions

1. Registration payload and OTP-vs-registration ordering.
2. Barber onboarding: self-register, owner invite, or both.
3. Pending-account token behavior (issue a limited token vs block login).
4. `me` shape and status source.
5. Refresh strategy for server-rendered clients (rotation + cookie persistence).
6. Multi-role accounts and role switching UX.
7. Session lifetime, idle timeout, “logout all”.
8. Admin login entry point (same endpoint vs separate).
9. CSRF strategy once the API is reachable cross-origin.

## 11. Related documents

- [API.md](./API.md)
- [DATABASE.md](./DATABASE.md)
- [SECURITY.md](./SECURITY.md)
- [DECISIONS.md](./DECISIONS.md)
