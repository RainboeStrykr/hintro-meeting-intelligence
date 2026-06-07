/**
 * End-to-end API integration test script.
 * Run: npm run test:integration
 */
import dotenv from 'dotenv';
dotenv.config();

const BASE = process.env.API_BASE || 'http://localhost:3000';

interface ApiResponse<T = unknown> {
  traceId: string;
  success: boolean;
  data?: T;
  error?: { code: string; message: string };
}

let passed = 0;
let failed = 0;

function assert(condition: boolean, label: string, detail?: string) {
  if (condition) {
    console.log(`  PASS  ${label}`);
    passed++;
  } else {
    console.log(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
    failed++;
  }
}

async function request<T>(
  method: string,
  path: string,
  options: { body?: unknown; token?: string } = {}
): Promise<{ status: number; body: ApiResponse<T> }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (options.token) headers['Authorization'] = `Bearer ${options.token}`;

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const body = (await res.json()) as ApiResponse<T>;
  return { status: res.status, body };
}

async function main() {
  console.log(`\nIntegration tests against ${BASE}\n`);

  // --- System ---
  console.log('System Endpoints');
  const healthRes = await fetch(`${BASE}/health`);
  const health = (await healthRes.json()) as { status: string };
  assert(healthRes.status === 200 && health.status === 'UP', 'GET /health');

  const evalRes = await request('GET', '/api/evaluation');
  assert(evalRes.status === 200 && evalRes.body.success === true, 'GET /api/evaluation');
  assert(
    (evalRes.body.data as { externalIntegration: string }).externalIntegration === 'Resend Email',
    'GET /api/evaluation has Resend integration'
  );

  // --- Auth ---
  console.log('\nAuthentication');
  const testEmail = `integration-${Date.now()}@example.com`;
  const testPassword = 'testpass123';

  const regRes = await request('POST', '/api/auth/register', {
    body: { email: testEmail, password: testPassword },
  });
  assert(regRes.status === 201 && regRes.body.success === true, 'POST /api/auth/register');
  assert(!!regRes.body.traceId, 'Register response has traceId');

  const dupRes = await request('POST', '/api/auth/register', {
    body: { email: testEmail, password: testPassword },
  });
  assert(dupRes.status === 409, 'POST /api/auth/register rejects duplicate email');

  const loginRes = await request<{ token: string }>('POST', '/api/auth/login', {
    body: { email: testEmail, password: testPassword },
  });
  assert(loginRes.status === 200 && !!loginRes.body.data?.token, 'POST /api/auth/login');
  const token = loginRes.body.data!.token;

  const badLogin = await request('POST', '/api/auth/login', {
    body: { email: testEmail, password: 'wrongpassword' },
  });
  assert(badLogin.status === 401, 'POST /api/auth/login rejects bad password');

  const noAuth = await request('GET', '/api/meetings');
  assert(noAuth.status === 401, 'Protected routes reject missing token');

  // --- Validation ---
  console.log('\nValidation');
  const badMeeting = await request('POST', '/api/meetings', {
    token,
    body: { title: '', participants: ['bad-email'], meetingDate: 'invalid', transcript: [] },
  });
  assert(badMeeting.status === 400 && badMeeting.body.error?.code === 'VALIDATION_ERROR', 'POST /api/meetings rejects invalid body');

  // --- Meetings ---
  console.log('\nMeetings');
  const meetingRes = await request<{ id: string }>('POST', '/api/meetings', {
    token,
    body: {
      title: 'Integration Test Meeting',
      participants: ['alice@example.com', 'bob@example.com'],
      meetingDate: '2025-06-15T10:00:00Z',
      transcript: [
        { timestamp: '00:01:00', speaker: 'Alice', text: 'We agreed to launch the product next Monday.' },
        { timestamp: '00:02:30', speaker: 'Bob', text: 'Bob will prepare the marketing deck by Thursday.' },
        { timestamp: '00:04:00', speaker: 'Alice', text: 'Decision: we will use the blue color scheme for branding.' },
      ],
    },
  });
  assert(meetingRes.status === 201 && !!meetingRes.body.data?.id, 'POST /api/meetings');
  const meetingId = meetingRes.body.data!.id;

  const listRes = await request<{ meetings: unknown[]; pagination: { total: number } }>('GET', '/api/meetings?page=1&limit=10', { token });
  assert(listRes.status === 200 && listRes.body.data!.pagination.total >= 1, 'GET /api/meetings (paginated)');

  const getRes = await request<{ id: string; transcript: unknown[] }>('GET', `/api/meetings/${meetingId}`, { token });
  assert(getRes.status === 200 && getRes.body.data!.id === meetingId, 'GET /api/meetings/:id');
  assert(Array.isArray(getRes.body.data!.transcript) && getRes.body.data!.transcript.length === 3, 'Meeting has transcript');

  const notFound = await request('GET', '/api/meetings/00000000-0000-0000-0000-000000000099', { token });
  assert(notFound.status === 404, 'GET /api/meetings/:id returns 404 for missing meeting');

  // --- AI Analysis ---
  console.log('\nAI Analysis (Groq)');
  const analyzeRes = await request<{
    summary: { text: string; citations: { timestamp: string }[] }[];
    actionItems: { text: string; citations: { timestamp: string }[] }[];
    decisions: { text: string; citations: { timestamp: string }[] }[];
    followUpSuggestions: unknown[];
  }>('POST', `/api/meetings/${meetingId}/analyze`, { token });

  if (process.env.GROQ_API_KEY) {
    assert(analyzeRes.status === 200 && analyzeRes.body.success === true, 'POST /api/meetings/:id/analyze');
    const analysis = analyzeRes.body.data!;
    assert(analysis.summary.length > 0, 'Analysis has summary items');
    assert(
      analysis.summary.every((s) => s.citations?.length > 0),
      'All summary items have citations'
    );
    assert(
      analysis.summary.every((s) => s.citations.every((c) => typeof c.timestamp === 'string')),
      'All citations have timestamps'
    );
    const validTimestamps = ['00:01:00', '00:02:30', '00:04:00'];
    assert(
      analysis.summary.every((s) => s.citations.every((c) => validTimestamps.includes(c.timestamp))),
      'Citations reference valid transcript timestamps'
    );
  } else {
    console.log('  SKIP  AI analysis (GROQ_API_KEY not set)');
  }

  // --- Action Items ---
  console.log('\nAction Items');
  const overdueItem = await request<{ id: string; status: string }>('POST', '/api/action-items', {
    token,
    body: {
      task: 'Prepare marketing deck',
      assignee: 'bob@example.com',
      dueDate: '2024-01-01T17:00:00Z',
      meetingId,
    },
  });
  assert(overdueItem.status === 201 && overdueItem.body.data!.status === 'PENDING', 'POST /api/action-items');

  const futureItem = await request<{ id: string }>('POST', '/api/action-items', {
    token,
    body: {
      task: 'Review launch checklist',
      assignee: 'alice@example.com',
      dueDate: '2027-12-31T17:00:00Z',
      meetingId,
    },
  });
  assert(futureItem.status === 201, 'POST /api/action-items (future due date)');
  const actionItemId = overdueItem.body.data!.id;

  const statusRes = await request<{ status: string }>('PATCH', `/api/action-items/${actionItemId}/status`, {
    token,
    body: { status: 'IN_PROGRESS' },
  });
  assert(statusRes.status === 200 && statusRes.body.data!.status === 'IN_PROGRESS', 'PATCH /api/action-items/:id/status');

  const badStatus = await request('PATCH', `/api/action-items/${actionItemId}/status`, {
    token,
    body: { status: 'INVALID' },
  });
  assert(badStatus.status === 400, 'PATCH rejects invalid status');

  const filterRes = await request<{ actionItems: { status: string }[] }>(
    'GET',
    '/api/action-items?status=IN_PROGRESS',
    { token }
  );
  assert(
    filterRes.status === 200 && filterRes.body.data!.actionItems.every((i) => i.status === 'IN_PROGRESS'),
    'GET /api/action-items?status=IN_PROGRESS'
  );

  const overdueRes = await request<{ actionItems: { dueDate: string; status: string }[] }>(
    'GET',
    '/api/action-items/overdue',
    { token }
  );
  assert(overdueRes.status === 200, 'GET /api/action-items/overdue');
  assert(
    overdueRes.body.data!.actionItems.every((i) => i.status !== 'COMPLETED'),
    'Overdue items exclude COMPLETED'
  );
  assert(
    overdueRes.body.data!.actionItems.some((i) => new Date(i.dueDate) < new Date()),
    'Overdue items have past due dates'
  );

  // --- Response format ---
  console.log('\nResponse Format');
  assert(!!listRes.body.traceId, 'Success responses include traceId');
  assert(badLogin.body.success === false && !!badLogin.body.error?.code, 'Error responses include error.code');

  // --- Summary ---
  console.log(`\n${'='.repeat(40)}`);
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log(`${'='.repeat(40)}\n`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Integration test crashed:', err);
  process.exit(1);
});
