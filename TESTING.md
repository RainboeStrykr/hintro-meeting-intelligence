# Testing Documentation

## Test Suites

### Unit Tests (Jest)

Run with `npm test`. **32 tests** across 6 files:

| File | Coverage |
|------|----------|
| `src/middleware/auth.test.ts` | JWT auth middleware — missing token, invalid token, valid token |
| `src/services/citationValidator.test.ts` | Citation validation — missing citations, empty arrays, invalid timestamps, full analysis validation |
| `src/services/actionItemService.test.ts` | Overdue detection — PENDING, IN_PROGRESS, COMPLETED, future dates |
| `src/utils/responseHelper.test.ts` | Unified response format — success and error envelopes |
| `src/validation/schemas.test.ts` | Zod schemas — email, password, meetings, action items, status enums |
| `src/middleware/validation.test.ts` | Zod error message formatting |

### Integration Tests

Run with `npm run test:integration`. **30 end-to-end API tests** against a running server:

| Category | Scenarios |
|----------|-----------|
| System | `/health`, `/api/evaluation` |
| Auth | Register, login, duplicate email, bad password, 401 on protected routes |
| Validation | Invalid meeting body returns 400 |
| Meetings | Create, list (paginated), get by ID, 404 on missing |
| AI Analysis | Groq analyze, citations on every insight, valid timestamps |
| Action Items | Create, status update, filter by status, overdue detection |
| Response Format | `traceId` on success, `error.code` on failure |

---

## Test Scenarios Executed

### Authentication
- [x] Register new user with valid email/password
- [x] Reject duplicate registration (409)
- [x] Login with valid credentials → JWT returned
- [x] Reject login with wrong password (401)
- [x] Reject protected routes without Bearer token (401)

### Meeting Management
- [x] Create meeting with transcript segments
- [x] List meetings with pagination (`page`, `limit`)
- [x] Get single meeting by ID with analyses and action items
- [x] Return 404 for non-existent meeting

### AI Analysis
- [x] Analyze transcript via Groq API
- [x] Response includes summary, actionItems, decisions, followUpSuggestions
- [x] Every insight has at least one citation with timestamp
- [x] Citations reference valid transcript timestamps only
- [x] Analysis persisted to `MeetingAnalysis` table
- [x] Reject analysis when citations are missing (unit test)

### Action Items
- [x] Create action item linked to meeting
- [x] Update status: PENDING → IN_PROGRESS → COMPLETED
- [x] Reject invalid status values (400)
- [x] Filter by status, assignee, meetingId
- [x] Overdue endpoint returns items where `status != COMPLETED` and `dueDate < now`

### Reminder Job
- [x] Cron job scheduled on server start
- [x] Manual trigger via `npm run reminders:run`
- [x] Finds overdue action items
- [x] Sends email via Resend API
- [x] Logs reminder to `Reminder` table
- [x] Skips items reminded within last 24 hours

### Error Handling
- [x] Invalid request bodies return 400 with `VALIDATION_ERROR`
- [x] Unhandled errors return 500 without crashing the server
- [x] All errors include unified `{ traceId, success, error }` format

---

## Edge Cases Considered

| Edge Case | Handling |
|-----------|----------|
| Empty transcript | Returns 400 before calling LLM |
| LLM returns JSON wrapped in markdown | Stripped by `parseAiResponse()` |
| LLM omits citations | Rejected with 422 `CITATION_ERROR` |
| Citation timestamp not in transcript | Rejected with 422 `CITATION_ERROR` |
| Completed items past due date | Excluded from overdue results |
| Duplicate reminder within 24h | Skipped, not re-sent |
| Resend sandbox email restrictions | Logged as error, job continues for other items |
| Groq rate limit | Returns 429 `AI_QUOTA_EXCEEDED` |
| Invalid JWT | Returns 401 `UNAUTHORIZED` |
| Action item for another user's meeting | Returns 404 |

---

## Limitations Discovered

1. **Resend sandbox** — Free tier only delivers to the account owner's verified email. Other assignee addresses return 403.
2. **Groq rate limits** — Free tier has per-minute request limits under load.
3. **No semantic citation validation** — Server validates timestamp existence but not whether the cited segment actually supports the insight text.
4. **Integration tests require running server** — `test:integration` expects the API at `localhost:3000`.
5. **No automated CI pipeline** — Tests are run manually (bonus milestone).
