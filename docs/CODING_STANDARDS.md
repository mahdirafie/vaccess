# CODING_STANDARDS.md — Conventions

> Language, style, structure, and definition of done for `ghazal-api`. The API is a security boundary: prefer explicit, boring, testable code.

## 1. TypeScript

- `tsconfig.json`: `nodenext`, `target: ES2023`, `strictNullChecks`, `noImplicitAny`, `isolatedModules`, decorators enabled.
- `strict` is **not** fully on yet (`strictBindCallApply` only). Target: consider enabling `strict` once the scaffolding is cleaned; do not fight it by adding `any`.
- Prefer `unknown` + narrow over `any`. Avoid `any` in shared code.
- Use `import type` for type-only imports.
- No `@ts-ignore`/`@ts-expect-error` without a comment explaining why and a linked issue.
- Avoid non-null assertions (`!`) on values that can legitimately be absent; handle the absence.
- Do not use `enum` for DB/JSON values unless it is a real ORM enum; prefer `as const` unions for wire values so they stay ergonomic and safe.
- Return explicit types on public service methods where the shape matters.

## 2. Formatting and linting

- Prettier: single quotes, trailing commas, 2-space indent (`.prettierrc`).
- ESLint: `typescript-eslint` recommended type-checked + Prettier plugin.
- `npm run lint` applies fixes (`--fix`). Run it before committing; the repo currently has a few pre-existing lint errors — do not add new ones, and fix them if you touch the file.
- Do not disable rules inline without a reason.

## 3. Naming

| Kind | Convention | Example |
| --- | --- | --- |
| Files | kebab-case + suffix | `auth.service.ts`, `verify-otp.dto.ts` |
| Classes | PascalCase + role suffix | `AuthService`, `PlanController` |
| Methods | camelCase, verb-first | `findOneByPhoneOrFail` |
| DB tables | plural snake_case | `refresh_tokens` |
| DB columns | snake_case | `started_at` |
| DTOs | PascalCase + `Dto` | `CreatePlanDto` |
| Enums | PascalCase; members uppercase | `ReservationStatus.CONFIRMED` |
| Route paths | lowercase, kebab/plural nouns | `/auth/salon-owner/request-otp`, `/reservations` |
| Query params | camelCase | `?barberId=&cursor=` |
| Literal/code values | SCREAMING_SNAKE | `SLOT_TAKEN`, `PENDING` |

- One module per domain directory. Controllers, services, repositories, DTOs, and entities are separate files.
- Name a module's files after the module, not `user.*`. The copied scaffolds violate this; rename when activating.

## 4. Module structure

```text
modules/<domain>/
  <domain>.module.ts
  <domain>.controller.ts
  <domain>.service.ts
  <domain>.repository.ts
  dto/*.dto.ts
  entities/*.entity.ts
```

- Register the module in `src/app.module.ts` and its entities in `MikroOrmModule.forFeature([...])`.
- Unique route per controller. Never duplicate `@Controller('user')`.
- Export providers only when another module consumes them.
- Keep controllers thin: bind, guard, delegate. Put rules in services.

## 5. Controllers

- Use `@ApiTags` and Swagger decorators on every route and DTO.
- Bind with DTOs and `ValidationPipe`; never read raw `req.body` fields.
- Use `@UseGuards(JwtAuthGuard, RolesGuard)` and `@Roles(...)` on protected routes. **A route with no guards is public** — audit it.
- Use `@User()` for the authenticated payload; do not re-verify tokens manually.
- Return data; let `ResponseInterceptor` wrap it. Do not build `{ success }` by hand.
- Throw Nest HTTP exceptions; never return error objects.

## 6. Services

- Own use cases, authorization checks, transactions, and mapping.
- Re-check ownership/assignment in the database. The JWT `salonId` is a hint, not proof.
- Use `em.transactional()` for multi-entity writes (booking, approval, payment).
- Keep pure logic (slot generation, cutoff, price) in small functions that are unit-testable without HTTP or a database.
- Do not call SMS or payment providers inline on the request path without a timeout and error handling; decide sync vs async explicitly.

## 7. Repositories and ORM

- Repositories extend `EntityRepository<Entity>` from `@mikro-orm/postgresql`.
- Reusable queries and pagination belong here; business decisions do not.
- Always paginate lists. Clamp `limit` to 1–100 and fetch `limit + 1`.
- **Cursor must match the sort key type.** Do not compare `Number(cursor)` to a ULID string.
- Entities describe persistence only; no business logic in entities.
- Use `em.fork()` in seeders/jobs; do not share an `EntityManager` across requests.

## 8. Entities and schema

- Extend `BaseEntity` (ULID `char(26)` + `createdAt` `timestamptz`).
- Declare explicit `tableName`, column types, and `[OptionalProps]` for defaults.
- Add `@Unique`/`@Check`/index decorators at the entity level.
- Money is integer rial; never float.
- Coordinates are numeric, not text.
- Every schema change ships with a MikroORM migration. `db:update` is local-only.
- Expand → backfill → contract. Never drop a column in the same deploy that stops using it.

## 9. DTOs and validation

- `class-validator` for shape and bounds; `class-transformer` for query/body coercion (`@Type(() => Number)`).
- Target `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true })`; unknown fields must be rejected, not ignored.
- Enforce bounds (`@Min`, `@Max`, `@Length`, `@IsEnum`) rather than trusting strings.
- Iranian phone numbers: accept `09…`, `+98…`, `0098…`, bare `9…`, normalize via `UtilService.normalizePhone`.
- Do not accept client-supplied price, role, ownership, or slot availability.

## 10. Responses and errors

- Success: `{ success: true, data }` via the interceptor.
- Error: `{ statusCode, message, path, timestamp }` via the filter.
- Target: add a stable `code` and optional `fields` for validation errors. Do not change existing messages casually; the client maps them.
- Never leak stack traces, SQL, phone numbers, tokens, or OTP hashes in responses.
- Use the right status: `400` shape, `401` session, `403` permission/status, `404` missing, `409` conflict, `422` field errors, `429` rate limit.

## 11. Authentication code

- Tokens live only in httpOnly cookies; never return them in JSON for the browser.
- Access tokens are short-lived; refresh tokens are hashed, rotated, and revocable.
- OTPs are hashed, expire, enforce attempts and cooldown; never log them in production.
- Check account `status` on protected routes (target), not only at login.
- See [AUTHENTICATION.md](./AUTHENTICATION.md).

## 12. Logging and observability

- Use Nest's `Logger` or a structured logger; never `console.log` in committed code.
- Mask phone numbers and identifiers in logs where required.
- Do not log OTPs, tokens, secrets, or full request bodies with PII.
- Include enough context to debug (route, actor id, resource id) without leaking data.

## 13. Tests

- Jest, specs colocated under `src/**/*.spec.ts`.
- Unit-test pure logic and service branches with mocked repositories/providers; do not hit a real DB in unit tests.
- Cover authorization branches and error paths, not only happy paths.
- See [TESTING.md](./TESTING.md).

## 14. Git and review hygiene

- Do not commit `.env`, credentials, `dist/`, `node_modules/`, coverage, or logs.
- Do not commit commented-out code or debug statements.
- Keep changes scoped; put unrelated findings in `.ai/TASKS.md`.
- Do not rename routes, cookies, roles, or columns without checking `ghazal-front`; they are part of the contract.

## 15. Definition of done

- `npm run build` passes.
- Relevant Jest tests pass (`npm test`); new logic has tests.
- `npm run lint` has no **new** errors (fix existing ones in touched files).
- Swagger reflects new routes/DTOs.
- `.env.example` and [DEPLOYMENT.md](./DEPLOYMENT.md) updated for new variables.
- [DATABASE.md](./DATABASE.md) updated, with a migration for schema changes.
- [API.md](./API.md) and [REQUIREMENTS.md](./REQUIREMENTS.md) updated when behavior changes.
- [.ai/CHANGELOG.md](../.ai/CHANGELOG.md) has an entry; [.ai/CURRENT_STATUS.md](../.ai/CURRENT_STATUS.md) reflects reality.

## 16. Related documents

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [AUTHENTICATION.md](./AUTHENTICATION.md)
- [DATABASE.md](./DATABASE.md)
- [SECURITY.md](./SECURITY.md)
- [TESTING.md](./TESTING.md)
