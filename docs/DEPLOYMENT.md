# DEPLOYMENT.md — Environments, Config, and Release

> The API ships as a Docker image and deploys over SSH via GitHub Actions. This document records the real pipeline and the gaps to close before production traffic.

## 1. Environments

| Env | Purpose | Notes |
| --- | --- | --- |
| Local | Development | `.env` + local PostgreSQL; `npm run start:dev` |
| CI | Build + unit tests | GitHub Actions, Node 24 |
| Production | Live | Docker image on GHCR, deployed over SSH; PostgreSQL external |

- The browser talks to the API through the **same origin** as the frontend (`/api/*` via Next rewrite or reverse proxy). Avoid exposing the API cross-origin.
- Swagger is at `/docs`; decide whether it is public in production (recommend restricting or auth-gating it).

## 2. Required environment variables

Validated by Joi in `src/config/env.validation.ts`. Keep `.env.example` in sync.

| Key | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | no | `development`\|`production`\|`test`; default `development` |
| `PORT` | no | default `3000` |
| `API_PREFIX` | no | default `api` |
| `DB_HOST` | yes (runtime) | PostgreSQL host |
| `DB_PORT` | no | default `5432` |
| `DB_NAME` | yes | database name |
| `DB_USER` | yes | least-privilege user |
| `DB_PASSWORD` | yes | secret |
| `OTP_EXPIRE_SECONDS` | no | default `120` |
| `OTP_MAX_ATTEMPTS` | no | default `5` |
| `OTP_RESEND_COOLDOWN_SECONDS` | no | default `60` |
| `TREZ_SMS_USERNAME` | **yes** | Trez panel login |
| `TREZ_SMS_PASSWORD` | **yes** | secret |
| `JWT_SECRET` | **yes** | long random secret |
| `JWT_ACCESS_EXPIRES_IN_MIN` | **yes** | short, e.g. 15 |
| `JWT_REFRESH_EXPIRES_IN_DAY` | **yes** | e.g. 30 |

Target additions (pending implementation): `OTP_SECRET`, `CORS_ORIGINS`, `PAYMENT_*`, `VAPID_*`, `PUBLIC_BASE_URL`.

- Joi `.unknown(true)` allows extra keys; do not rely on it to skip documentation.
- Some `DB_*` keys are not marked required in Joi but are needed at runtime; treat missing values as a startup failure.
- Never commit `.env`; inject secrets via the platform.

## 3. Build and run

```bash
npm ci
npm run build          # nest build -> dist/
npm run start:prod     # node dist/main
```

Docker (`dockerfile`):

```dockerfile
FROM node:24-alpine AS build
# npm ci → copy → nest build → npm prune --omit=dev
FROM node:24-alpine
# copy package.json, node_modules, dist; run as non-root `node`
CMD ["node","dist/main.js"]
```

- Multi-stage, non-root user, production deps only. Good baseline.
- No `HEALTHCHECK`; add one when the health endpoint exists.
- No `.dockerignore` review; ensure `.env`, `node_modules`, `dist`, tests are excluded from build context.

## 4. Database lifecycle

- **Migrations are the release artifact.** `src/database/migrations` is empty today; the schema is created from entities. Generate a baseline before the first real deploy.
- Run `migration:up` as a deploy step (or a pre-start job); never `db:update`, `db:drop`, `db:refresh`, or `migration:fresh` against production.
- Seeds (`seed:admins`, `seed:plans`) are idempotent but **not** part of normal deploys; run deliberately.
- Back up before destructive or large migrations; test on a production-like copy.
- The app uses `ensureDatabase: true`; do not grant the runtime user database-creation rights in production — create the DB out of band.

## 5. CI/CD (as configured)

`.github/workflows/ci.yml`:

1. **ci**: checkout → Node 24 → `npm ci` → `npm test -- --runInBand` → `npm run build`. Lint is commented out.
2. **image** (push to `main`): build and push `ghcr.io/<repo>:<sha>`.
3. **deploy** (after image): configure SSH from secrets, then run `/opt/nest-api/deploy.sh` on the server with `IMAGE_TAG`.

Required secrets: `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, `DEPLOY_HOST`, `DEPLOY_USER`. `GITHUB_TOKEN` covers GHCR.

`.github/workflows/node.js.yml` is a legacy workflow that builds/tests on Node 18/20/22. It duplicates CI and targets the same branch. **Decide one workflow**; do not keep two sources of truth.

## 6. Deployment topology

```text
https://ghazal.ir
  ├── /            → Next.js (ghazal-front)
  └── /api/*       → this API (reverse proxy or Next rewrite)
```

- One registrable origin keeps cookies `SameSite=Lax` and first-party.
- TLS terminates at the proxy; forward `X-Forwarded-*` and trust proxy settings correctly.
- Set `Secure` cookies (automatic under `NODE_ENV=production`); do not disable.
- Configure the payment return URL → frontend, callback URL → API.
- Restrict `/docs` if it should not be public.

## 7. Runtime hardening checklist

- [ ] CORS allowlist (currently open).
- [ ] `helmet` / security headers; disable `x-powered-by`.
- [ ] ValidationPipe `whitelist` + `forbidNonWhitelisted`.
- [ ] Global rate limiting + auth/booking/review/checkout limits.
- [ ] Health endpoint + Docker `HEALTHCHECK` + LB probe.
- [ ] `app.enableShutdownHooks()` and ORM close on SIGTERM.
- [ ] Structured logs + correlation ids; PII masking.
- [ ] Graceful migrations on deploy (expand/contract).
- [ ] Backups + restore drill.
- [ ] Least-privilege DB user.

## 8. Rollback

- Images are tagged by commit SHA; redeploy the previous tag.
- Prefer backward-compatible (expand/contract) migrations so a rollback does not orphan data.
- Never roll back by dropping columns. If a migration is irreversible, document the manual recovery.

## 9. Observability

- No metrics/tracing today. Target: request logs, error tracking, basic latency/error dashboards, and alerts on 5xx and auth failures.
- Add `/healthz` (liveness) and optionally `/readyz` (DB connectivity).
- Decision pending: hosted error tracking and logging stack.

## 10. Open questions

1. API versioning and public URL scheme.
2. Whether Swagger is public in production.
3. Migration execution: deploy step vs pre-start vs manual.
4. Secrets management (platform env vs vault).
5. Observability stack.
6. Node version policy (24 vs the legacy 18/20/22 matrix).
7. Which CI workflow is authoritative.

## 11. Related documents

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [SECURITY.md](./SECURITY.md)
- [DATABASE.md](./DATABASE.md)
- [TESTING.md](./TESTING.md)
- [DECISIONS.md](./DECISIONS.md)
