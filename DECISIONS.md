# Architecture & Design Decisions

## Database: PostgreSQL + Prisma

**Choice:** PostgreSQL with Prisma ORM.

**Rationale:**
- PostgreSQL provides robust JSON column support for storing transcript arrays and analysis results natively.
- Prisma offers type-safe database access, auto-generated types, and straightforward migrations.
- The relational model fits well: users own meetings, meetings have analyses and action items, action items have reminders.

**Trade-offs:**
- Requires a running PostgreSQL instance (not embedded like SQLite).
- Prisma adds a build step (`prisma generate`) but eliminates raw SQL boilerplate and prevents type mismatches.

---

## Authentication: JWT (Bearer Token)

**Choice:** Stateless JWT authentication with bcrypt password hashing.

**Rationale:**
- JWT is standard for REST APIs and scales horizontally without server-side session storage.
- bcrypt with salt rounds provides secure password storage.
- Bearer token in the `Authorization` header is the conventional approach for API clients.

**Trade-offs:**
- Tokens cannot be revoked before expiry without a blocklist (not implemented for simplicity).
- 24-hour token expiry balances security and usability.
- No refresh token flow — acceptable for an MVP/assignment scope.

---

## LLM Provider: Groq

**Choice:** Groq (`llama-3.3-70b-versatile`) via `groq-sdk`.

**Rationale:**
- Groq offers fast inference with an OpenAI-compatible chat completions API.
- Generous free tier suitable for development and demos.
- Native `response_format: json_object` support for structured analysis output.

**Trade-offs:**
- Response parsing may still require stripping markdown fences as a fallback.
- Citation grounding is enforced via prompt engineering + server-side validation, not native grounding APIs.
- Model availability and rate limits depend on Groq's platform.

**Grounding Strategy:**
1. Explicit prompt instructions prohibiting invention of content.
2. Server-side validation that every insight has at least one citation with a timestamp.
3. Cross-reference validation that cited timestamps exist in the original transcript.
4. Rejection (422) of any analysis failing citation requirements.

---

## Email Provider: Resend

**Choice:** Resend for transactional email.

**Rationale:**
- Simple API with excellent developer experience.
- Generous free tier for development and demos.
- Native TypeScript SDK.

**Trade-offs:**
- Requires domain verification for production sending (sandbox `onboarding@resend.dev` works for testing).
- Single channel (email only) — no SMS or push notifications.
- SendGrid was considered but Resend has a cleaner API surface for this use case.

---

## Logging: Pino

**Choice:** Pino for structured JSON logging.

**Rationale:**
- High performance, low overhead.
- Native JSON output in production; pretty-print in development.
- Every log entry includes `traceId`, `method`, `path`, `statusCode` for observability.

**Trade-offs:**
- Less ecosystem tooling than Winston, but sufficient for this scope.

---

## Validation: Zod

**Choice:** Zod schemas with a reusable `validate` middleware.

**Rationale:**
- TypeScript-first with excellent inference.
- Composable schemas for nested objects (transcript segments, action items).
- Meaningful error messages returned in the unified error format.

**Trade-offs:**
- Runtime validation adds slight overhead, but prevents invalid data from reaching services.

---

## Cron Scheduling: node-cron

**Choice:** node-cron running in-process.

**Rationale:**
- Simple setup with no external job queue dependency.
- Configurable schedule via `CRON_SCHEDULE` env var.
- Suitable for single-instance deployments.

**Trade-offs:**
- Not suitable for multi-instance deployments without distributed locking (would need Redis + Bull for that).
- Job failures are logged but not retried automatically.

---

## Response Format: Unified Envelope

**Choice:** All responses wrapped in `{ traceId, success, data/error }`.

**Rationale:**
- Consistent client-side error handling.
- Trace IDs enable request correlation across logs and responses.
- Assignment requirement.

**Trade-offs:**
- Slightly more verbose than raw data responses, but improves debuggability.

---

## Architecture: Thin Routes, Fat Services

**Choice:** Route handlers delegate to service layer; no business logic in routes.

**Rationale:**
- Testable business logic independent of HTTP layer.
- Clear separation of concerns.
- Services can be reused by cron jobs without HTTP context.

**Trade-offs:**
- More files, but each file has a single responsibility.
