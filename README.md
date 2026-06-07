# Meeting Intelligence Service

Production-ready REST API for meeting management, AI-powered transcript analysis, action item tracking, and automated email reminders.

## Tech Stack

- **Runtime:** Node.js + Express + TypeScript
- **Database:** PostgreSQL with Prisma ORM
- **Auth:** JWT (Bearer token)
- **AI:** Groq API (Llama models)
- **Email:** Resend
- **Scheduling:** node-cron
- **Validation:** Zod
- **Docs:** Swagger/OpenAPI
- **Logging:** Pino

## Prerequisites

- Node.js 18+
- PostgreSQL 14+
- API keys for Groq and Resend

## Setup

### 1. Clone and install dependencies

```bash
npm install
```

### 2. Configure environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|----------|-------------|
| `DATABASE_URL` | PostgreSQL connection string (use Supabase pooler port 6543 for runtime) |
| `DIRECT_URL` | Direct PostgreSQL connection for migrations (Supabase port 5432) |
| `JWT_SECRET` | Secret key for signing JWT tokens |
| `GROQ_API_KEY` | Groq API key |
| `GROQ_MODEL` | Groq model name (default: `llama-3.3-70b-versatile`) |
| `RESEND_API_KEY` | Resend API key for email |
| `RESEND_FROM_EMAIL` | Sender email address (must be verified in Resend) |
| `PORT` | Server port (default: 3000) |
| `CRON_SCHEDULE` | Cron expression for reminder job (default: hourly) |

### 3. Set up the database

```bash
npx prisma generate
npx prisma db push
```

### 4. Run the server

```bash
# Development (with hot reload)
npm run dev

# Production
npm run build
npm start
```

### 5. Run tests

```bash
npm test
```

## Web UI (Demo Dashboard)

A visual dashboard is included for non-technical users and evaluators.

Open **http://localhost:3000** in your browser.

Features:
- Sign up / sign in
- Create meetings with transcript editor (includes sample data loader)
- One-click **Analyze with AI** — view summaries, action items, decisions, and follow-ups
- Click citation timestamps to highlight the source in the transcript
- Manage action items with status tracking and overdue highlights

## API Documentation

Swagger UI is available at: **http://localhost:3000/api/docs**

## Endpoints Overview

### System
| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/health` | No | Health check |
| GET | `/api/evaluation` | No | Evaluation metadata |
| GET | `/api/docs` | No | Swagger UI |

### Authentication
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/auth/register` | Register with email + password |
| POST | `/api/auth/login` | Login, returns JWT token |

### Meetings (requires Bearer JWT)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/meetings` | Create meeting with transcript |
| GET | `/api/meetings` | List meetings (paginated) |
| GET | `/api/meetings/:id` | Get single meeting |
| POST | `/api/meetings/:id/analyze` | AI analysis with citations |

### Action Items (requires Bearer JWT)
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/action-items` | Create action item |
| PATCH | `/api/action-items/:id/status` | Update status |
| GET | `/api/action-items` | List with filters |
| GET | `/api/action-items/overdue` | Get overdue items |

## Response Format

All API responses follow a unified format:

**Success:**
```json
{
  "traceId": "uuid",
  "success": true,
  "data": {}
}
```

**Error:**
```json
{
  "traceId": "uuid",
  "success": false,
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message"
  }
}
```

## Quick Start Example

```bash
# Register
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Login
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@example.com","password":"password123"}'

# Create meeting (use token from login)
curl -X POST http://localhost:3000/api/meetings \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Sprint Planning",
    "participants": ["alice@example.com"],
    "meetingDate": "2025-06-01T10:00:00Z",
    "transcript": [
      {"timestamp": "00:01:00", "speaker": "Alice", "text": "We need to finish the report by Friday."}
    ]
  }'

# Analyze meeting
curl -X POST http://localhost:3000/api/meetings/<MEETING_ID>/analyze \
  -H "Authorization: Bearer <TOKEN>"
```

## Scheduled Jobs

The reminder cron job runs on the schedule defined by `CRON_SCHEDULE` (default: every hour). It:

1. Finds all overdue action items (status != COMPLETED, dueDate < now)
2. Sends reminder emails via Resend
3. Logs each reminder to the `Reminder` table
4. Skips items already reminded in the last 24 hours

For demo purposes, set `CRON_SCHEDULE=* * * * *` to run every minute.

Manually trigger the reminder job anytime:

```bash
npm run reminders:run
```

### Troubleshooting

**Groq API errors**
- Get a key from [console.groq.com](https://console.groq.com) (starts with `gsk_...`)
- If you see `429 rate limit`, wait a moment and retry
- Set `GROQ_MODEL=llama-3.3-70b-versatile` (default) or `llama-3.1-8b-instant` for faster responses

**Resend sandbox**
- On the free tier, emails can only be sent to your verified account email
- Set action item `assignee` to your Resend-verified email for testing
- For production, verify a domain at [resend.com/domains](https://resend.com/domains)

**Supabase migrations**
- Use `DIRECT_URL` on port 5432 for `prisma db push`
- Use `DATABASE_URL` on port 6543 (pooler) for runtime queries

## Project Structure

```
src/
  config/         # Swagger configuration
  jobs/           # Cron jobs (reminder)
  middleware/     # Auth, tracing, validation, error handler
  routes/         # Express route handlers
  services/       # Business logic
  types/          # TypeScript interfaces
  utils/          # Logger, response helper, Prisma client
  validation/     # Zod schemas
  app.ts          # Express app setup
  server.ts       # Entry point
prisma/
  schema.prisma   # Database schema
```

## Deployment

Deploy to any Node.js hosting platform. Suggested: [Render](https://render.com), [Railway](https://railway.app), or [Fly.io](https://fly.io).

### Render (recommended)

1. Push code to a public GitHub repository.
2. Create a new **Web Service** on Render, connect your repo.
3. Set build command: `npm install && npx prisma generate && npm run build`
4. Set start command: `npx prisma db push && npm start`
5. Add environment variables from `.env.example` (use Supabase `DATABASE_URL` + `DIRECT_URL`).
6. After deploy, your URLs will be:
   - API: `https://your-app.onrender.com`
   - Swagger: `https://your-app.onrender.com/api/docs`
   - Health: `https://your-app.onrender.com/health`
   - Evaluation: `https://your-app.onrender.com/api/evaluation`

7. Update these env vars with your real values:
   - `CANDIDATE_NAME`, `CANDIDATE_EMAIL`, `REPOSITORY_URL`, `DEPLOYED_URL`

### Pre-submission checklist

- [ ] GitHub repo is public
- [ ] App is deployed with a public URL
- [ ] `/health` returns `{ "status": "UP" }`
- [ ] `/api/evaluation` has your real name, email, repo, and deploy URL
- [ ] `/api/docs` is accessible publicly
- [ ] All env vars set on hosting platform

## License

MIT
