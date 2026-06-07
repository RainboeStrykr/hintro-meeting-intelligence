# Changelog

All notable implementation milestones for the Meeting Intelligence Service.

## [1.0.0] — 2026-06-06

### Added
- Project scaffolding: Express + TypeScript + Prisma + PostgreSQL
- JWT authentication (register/login)
- Meeting CRUD with transcript storage (JSON)
- AI meeting analysis via Groq (`llama-3.3-70b-versatile`)
- Citation grounding with 3-layer validation (prompt, schema, transcript cross-reference)
- Action item management with status tracking (PENDING / IN_PROGRESS / COMPLETED)
- Overdue action item detection endpoint
- Scheduled reminder job (node-cron) with Resend email integration
- 24-hour reminder deduplication
- Unified API response format with UUID trace IDs
- Structured logging with Pino
- Zod input validation on all request bodies
- Global error handler middleware
- Swagger/OpenAPI documentation at `/api/docs`
- Health check (`GET /health`) and evaluation (`GET /api/evaluation`) endpoints
- Unit tests (32) and integration test script (30 scenarios)
- Documentation: README, DECISIONS, CHECKLIST, AI_APPROACH, TESTING, CHANGELOG

### Changed
- Migrated AI provider from Google Gemini to Groq (quota issues with Gemini key)
- Added `DIRECT_URL` for Supabase-compatible Prisma migrations
- Added `GEMINI_MODEL` → `GROQ_MODEL` environment variable
- Improved AI error handling (429, 401, parse errors)
- Added `npm run test:integration` and `npm run reminders:run` scripts

### Fixed
- Supabase `prisma db push` hanging on connection pooler (port 6543) — resolved with direct connection on port 5432
- TypeScript compilation errors for Prisma JSON fields and Express query types
- Action items route ordering (`/overdue` before `/:id`)
