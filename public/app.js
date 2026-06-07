const API = '';

const state = {
  token: localStorage.getItem('token'),
  email: localStorage.getItem('email'),
  route: '',
  params: {},
  overdueCount: 0,
};

// ─── API ───────────────────────────────────────────────────────────────────

async function api(method, path, body) {
  const headers = { 'Content-Type': 'application/json' };
  if (state.token) headers['Authorization'] = `Bearer ${state.token}`;

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await res.json();
  if (!json.success) {
    throw new Error(json.error?.message || 'Request failed');
  }
  return json.data;
}

// ─── Utils ─────────────────────────────────────────────────────────────────

function toast(message, type = 'info') {
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = message;
  document.getElementById('toast-container').appendChild(el);
  setTimeout(() => el.remove(), 4000);
}

function esc(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

function fmtDate(iso) {
  return new Date(iso).toLocaleDateString('en-US', {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function parseRoute() {
  const hash = location.hash.slice(1) || '/dashboard';
  const parts = hash.split('/').filter(Boolean);
  state.route = parts[0] || 'dashboard';
  state.params = { id: parts[1] };
}

function navigate(route) {
  location.hash = route;
}

function highlightCitation(timestamp) {
  document.querySelectorAll('.transcript-line').forEach((el) => {
    el.classList.toggle('highlight', el.dataset.timestamp === timestamp);
  });
  const target = document.querySelector(`[data-timestamp="${timestamp}"]`);
  target?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

// ─── Auth ──────────────────────────────────────────────────────────────────

function logout() {
  state.token = null;
  state.email = null;
  localStorage.removeItem('token');
  localStorage.removeItem('email');
  navigate('/login');
}

// ─── Render helpers ────────────────────────────────────────────────────────

function insightSection(title, icon, iconClass, items, emptyText) {
  const content = items.length
    ? items.map((item) => `
        <div class="insight-card">
          <p>${esc(item.text)}</p>
          <div class="citations">
            ${item.citations.map((c) =>
              `<button type="button" class="citation-chip" onclick="highlightCitation('${esc(c.timestamp)}')">${esc(c.timestamp)}</button>`
            ).join('')}
          </div>
        </div>`).join('')
    : `<p class="empty-state" style="padding:1rem">${emptyText}</p>`;

  return `
    <div class="card">
      <div class="card-title">
        <span class="section-icon ${iconClass}">${icon}</span>
        ${title}
      </div>
      ${content}
    </div>`;
}

function shell(content, activeNav) {
  const nav = [
    { route: '/dashboard', label: 'Dashboard', icon: '📊' },
    { route: '/meetings', label: 'Meetings', icon: '📅' },
    { route: '/action-items', label: 'Action Items', icon: '✅', badge: state.overdueCount },
  ];

  return `
    <div class="shell">
      <aside class="sidebar">
        <div class="logo">
          <div class="logo-icon">H</div>
          <div>
            <h1>Hintro</h1>
            <span>Meeting Intelligence</span>
          </div>
        </div>
        ${nav.map((n) => `
          <button class="nav-link ${activeNav === n.route ? 'active' : ''}" onclick="navigate('${n.route}')">
            <span>${n.icon}</span> ${n.label}
            ${n.badge ? `<span class="nav-badge">${n.badge}</span>` : ''}
          </button>
        `).join('')}
        <div class="sidebar-footer">
          <div class="user-chip">
            <div class="user-avatar">${esc(state.email?.[0]?.toUpperCase() || '?')}</div>
            <div>
              <div style="font-weight:600;font-size:0.85rem">${esc(state.email)}</div>
              <button class="btn btn-ghost btn-sm" onclick="logout()" style="padding:0;margin-top:0.25rem">Sign out</button>
            </div>
          </div>
        </div>
      </aside>
      <main class="main">${content}</main>
    </div>`;
}

// ─── Pages ─────────────────────────────────────────────────────────────────

async function renderLogin() {
  return `
    <div class="auth-page">
      <div class="auth-card">
        <div class="logo">
          <div class="logo-icon">H</div>
          <div><h1>Hintro</h1><span>Meeting Intelligence Platform</span></div>
        </div>
        <p style="color:var(--text-muted);text-align:center;margin-bottom:1.5rem;font-size:0.9rem">
          Turn meeting transcripts into summaries, action items, and follow-ups — powered by AI.
        </p>
        <div class="auth-tabs">
          <button class="auth-tab active" id="tab-login" onclick="switchAuthTab('login')">Sign In</button>
          <button class="auth-tab" id="tab-register" onclick="switchAuthTab('register')">Create Account</button>
        </div>
        <form id="auth-form" onsubmit="handleAuth(event)">
          <div class="form-group">
            <label>Email address</label>
            <input type="email" name="email" required placeholder="you@company.com" />
          </div>
          <div class="form-group">
            <label>Password</label>
            <input type="password" name="password" required minlength="8" placeholder="At least 8 characters" />
          </div>
          <button type="submit" class="btn btn-primary btn-block" id="auth-submit">Sign In</button>
        </form>
        <p class="demo-hint">
          <strong>Demo tip:</strong> Create an account, add a meeting with a transcript, then click
          <em>Analyze with AI</em> to see grounded insights with source citations.
        </p>
      </div>
    </div>`;
}

let authMode = 'login';
window.switchAuthTab = (mode) => {
  authMode = mode;
  document.getElementById('tab-login').classList.toggle('active', mode === 'login');
  document.getElementById('tab-register').classList.toggle('active', mode === 'register');
  document.getElementById('auth-submit').textContent = mode === 'login' ? 'Sign In' : 'Create Account';
};

window.handleAuth = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const email = fd.get('email');
  const password = fd.get('password');
  const btn = document.getElementById('auth-submit');
  btn.disabled = true;

  try {
    if (authMode === 'register') {
      await api('POST', '/api/auth/register', { email, password });
      toast('Account created! Signing you in…', 'success');
    }
    const data = await api('POST', '/api/auth/login', { email, password });
    state.token = data.token;
    state.email = data.user.email;
    localStorage.setItem('token', data.token);
    localStorage.setItem('email', data.user.email);
    toast('Welcome back!', 'success');
    navigate('/dashboard');
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
  }
};

async function renderDashboard() {
  const [meetings, overdue] = await Promise.all([
    api('GET', '/api/meetings?limit=5'),
    api('GET', '/api/action-items/overdue'),
  ]);
  state.overdueCount = overdue.actionItems.length;

  const content = `
    <div class="page-header">
      <h2>Dashboard</h2>
      <p>Overview of your meetings and pending action items</p>
    </div>
    <div class="stats-grid">
      <div class="stat-card accent">
        <div class="label">Total Meetings</div>
        <div class="value">${meetings.pagination.total}</div>
      </div>
      <div class="stat-card warning">
        <div class="label">Overdue Items</div>
        <div class="value">${overdue.actionItems.length}</div>
      </div>
      <div class="stat-card success">
        <div class="label">AI Provider</div>
        <div class="value" style="font-size:1.25rem">Groq</div>
      </div>
    </div>
    <div class="two-col">
      <div class="card">
        <div class="card-title">Recent Meetings</div>
        ${meetings.meetings.length
          ? meetings.meetings.map((m) => `
            <button class="meeting-item" style="margin-bottom:0.5rem" onclick="navigate('/meetings/${m.id}')">
              <div>
                <h3>${esc(m.title)}</h3>
                <div class="meta">${fmtDate(m.meetingDate)} · ${m.participants.length} participants</div>
              </div>
              <span class="arrow">→</span>
            </button>`).join('')
          : '<div class="empty-state"><div class="icon">📅</div><p>No meetings yet. Create your first one!</p></div>'}
        <button class="btn btn-secondary btn-block" style="margin-top:1rem" onclick="navigate('/meetings')">View All Meetings</button>
      </div>
      <div class="card">
        <div class="card-title">⚠️ Overdue Action Items</div>
        ${overdue.actionItems.length
          ? overdue.actionItems.slice(0, 5).map((i) => `
            <div class="insight-card">
              <p><strong>${esc(i.task)}</strong></p>
              <div class="meta" style="font-size:0.85rem;color:var(--text-muted)">
                ${esc(i.assignee)} · Due ${fmtDate(i.dueDate)}
              </div>
            </div>`).join('')
          : '<div class="empty-state"><div class="icon">🎉</div><p>All caught up! No overdue items.</p></div>'}
      </div>
    </div>`;

  return shell(content, '/dashboard');
}

async function renderMeetings() {
  const data = await api('GET', '/api/meetings?limit=50');

  const content = `
    <div class="toolbar">
      <div class="page-header" style="margin:0">
        <h2>Meetings</h2>
        <p>Manage meeting transcripts and AI analysis</p>
      </div>
      <button class="btn btn-primary" onclick="showCreateMeeting()">+ New Meeting</button>
    </div>
    ${data.meetings.length
      ? `<div class="meeting-list">${data.meetings.map((m) => `
          <button class="meeting-item" onclick="navigate('/meetings/${m.id}')">
            <div>
              <h3>${esc(m.title)}</h3>
              <div class="meta">${fmtDate(m.meetingDate)} · ${esc(m.participants.join(', '))}</div>
            </div>
            <span class="arrow">→</span>
          </button>`).join('')}</div>`
      : `<div class="card empty-state">
          <div class="icon">📋</div>
          <p>No meetings yet. Click <strong>New Meeting</strong> to get started.</p>
          <button class="btn btn-secondary" style="margin-top:1rem" onclick="loadSampleMeeting()">Load Sample Meeting</button>
        </div>`}`;

  return shell(content, '/meetings');
}

window.showCreateMeeting = () => {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'create-modal';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>New Meeting</h3>
        <button class="btn btn-ghost" onclick="closeModal()">✕</button>
      </div>
      <form onsubmit="handleCreateMeeting(event)">
        <div class="form-group">
          <label>Meeting Title</label>
          <input name="title" required placeholder="e.g. Sprint Planning" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Meeting Date</label>
            <input name="meetingDate" type="datetime-local" required />
          </div>
          <div class="form-group">
            <label>Participants (comma-separated emails)</label>
            <input name="participants" required placeholder="alice@co.com, bob@co.com" />
          </div>
        </div>
        <div class="form-group">
          <label>Transcript</label>
          <div id="transcript-segments"></div>
          <button type="button" class="btn btn-secondary btn-sm" style="margin-top:0.5rem" onclick="addTranscriptRow()">+ Add line</button>
        </div>
        <div style="display:flex;gap:0.5rem;margin-top:1rem">
          <button type="button" class="btn btn-secondary" onclick="loadSampleTranscript()">Load sample</button>
          <button type="submit" class="btn btn-primary" style="flex:1">Create Meeting</button>
        </div>
      </form>
    </div>`;
  document.body.appendChild(modal);
  addTranscriptRow();
  addTranscriptRow();
};

window.closeModal = () => document.getElementById('create-modal')?.remove();

window.addTranscriptRow = (ts = '', speaker = '', text = '') => {
  const container = document.getElementById('transcript-segments');
  if (!container) return;
  const row = document.createElement('div');
  row.className = 'transcript-segment-form';
  row.innerHTML = `
    <input placeholder="00:01" value="${esc(ts)}" class="seg-time" />
    <input placeholder="Speaker" value="${esc(speaker)}" class="seg-speaker" />
    <input placeholder="What was said…" value="${esc(text)}" class="seg-text" />
    <button type="button" class="btn btn-ghost btn-sm" onclick="this.parentElement.remove()">✕</button>`;
  container.appendChild(row);
};

window.loadSampleTranscript = () => {
  document.getElementById('transcript-segments').innerHTML = '';
  addTranscriptRow('00:10', 'John', 'We should launch the product next Friday.');
  addTranscriptRow('00:20', 'Alice', 'I will prepare the release notes.');
  addTranscriptRow('00:35', 'Bob', 'Decision: we will use the blue color scheme for branding.');
  addTranscriptRow('00:50', 'Alice', 'Bob, can you schedule a follow-up with the design team?');
};

window.loadSampleMeeting = async () => {
  showCreateMeeting();
  document.querySelector('[name="title"]').value = 'Sprint Planning';
  document.querySelector('[name="participants"]').value = 'alice@example.com, bob@example.com';
  document.querySelector('[name="meetingDate"]').value = new Date().toISOString().slice(0, 16);
  loadSampleTranscript();
};

window.handleCreateMeeting = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const segments = [...document.querySelectorAll('.transcript-segment-form')].map((row) => ({
    timestamp: row.querySelector('.seg-time').value,
    speaker: row.querySelector('.seg-speaker').value,
    text: row.querySelector('.seg-text').value,
  })).filter((s) => s.timestamp && s.speaker && s.text);

  if (!segments.length) {
    toast('Add at least one transcript line', 'error');
    return;
  }

  try {
    const meeting = await api('POST', '/api/meetings', {
      title: fd.get('title'),
      participants: fd.get('participants').split(',').map((s) => s.trim()),
      meetingDate: new Date(fd.get('meetingDate')).toISOString(),
      transcript: segments,
    });
    closeModal();
    toast('Meeting created!', 'success');
    navigate(`/meetings/${meeting.id}`);
  } catch (err) {
    toast(err.message, 'error');
  }
};

async function renderMeetingDetail(id) {
  const meeting = await api('GET', `/api/meetings/${id}`);
  const analysis = meeting.analyses?.[0];

  const transcriptHtml = meeting.transcript.map((s) => `
    <div class="transcript-line" data-timestamp="${esc(s.timestamp)}">
      <span class="time">${esc(s.timestamp)}</span>
      <span class="speaker">${esc(s.speaker)}</span>
      <span>${esc(s.text)}</span>
    </div>`).join('');

  const analysisHtml = analysis ? `
    <div class="analysis-grid">
      ${insightSection('Summary', '📝', 'summary', analysis.summary, 'No summary generated')}
      ${insightSection('Action Items', '✅', 'actions', analysis.actionItems, 'No action items found')}
      ${insightSection('Decisions', '⚖️', 'decisions', analysis.decisions, 'No decisions recorded')}
      ${insightSection('Follow-up Suggestions', '💡', 'followups', analysis.followUpSuggestions, 'No follow-ups suggested')}
    </div>
    <p style="margin-top:1rem;font-size:0.8rem;color:var(--text-muted)">
      Click citation timestamps to highlight the source in the transcript.
    </p>` : '';

  const content = `
    <button class="btn btn-ghost" style="margin-bottom:1rem" onclick="navigate('/meetings')">← Back to Meetings</button>
    <div class="page-header">
      <h2>${esc(meeting.title)}</h2>
      <p>${fmtDate(meeting.meetingDate)} · ${meeting.participants.map(esc).join(', ')}</p>
    </div>
    <div class="analyze-banner">
      <div>
        <strong>AI Meeting Analysis</strong>
        <p>Extract summaries, action items, decisions, and follow-ups — every insight cites the transcript.</p>
      </div>
      <button class="btn btn-primary" id="analyze-btn" onclick="runAnalysis('${id}')">
        ${analysis ? '🔄 Re-analyze' : '✨ Analyze with AI'}
      </button>
    </div>
    <div class="two-col">
      <div class="card">
        <div class="card-title">📜 Transcript</div>
        <div class="transcript-block">${transcriptHtml}</div>
      </div>
      <div>
        ${analysis
          ? `<div class="card-title" style="margin-bottom:1rem">🤖 AI Insights</div>${analysisHtml}`
          : `<div class="card empty-state"><div class="icon">🤖</div><p>Click <strong>Analyze with AI</strong> to generate insights from this transcript.</p></div>`}
      </div>
    </div>
    ${meeting.actionItems?.length ? `
      <div class="card" style="margin-top:1.5rem">
        <div class="card-title">Linked Action Items (${meeting.actionItems.length})</div>
        <table class="action-table">
          <thead><tr><th>Task</th><th>Assignee</th><th>Due</th><th>Status</th></tr></thead>
          <tbody>${meeting.actionItems.map((i) => `
            <tr>
              <td>${esc(i.task)}</td>
              <td>${esc(i.assignee)}</td>
              <td>${fmtDate(i.dueDate)}</td>
              <td><span class="status-badge ${i.status}">${i.status.replace('_', ' ')}</span></td>
            </tr>`).join('')}</tbody>
        </table>
      </div>` : ''}`;

  return shell(content, '/meetings');
}

window.runAnalysis = async (id) => {
  const btn = document.getElementById('analyze-btn');
  btn.disabled = true;
  btn.textContent = 'Analyzing…';
  try {
    await api('POST', `/api/meetings/${id}/analyze`);
    toast('Analysis complete!', 'success');
    render();
  } catch (err) {
    toast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = '✨ Analyze with AI';
  }
};

async function renderActionItems() {
  const [items, overdue] = await Promise.all([
    api('GET', '/api/action-items?limit=50'),
    api('GET', '/api/action-items/overdue'),
  ]);
  state.overdueCount = overdue.actionItems.length;
  const overdueIds = new Set(overdue.actionItems.map((i) => i.id));

  const content = `
    <div class="toolbar">
      <div class="page-header" style="margin:0">
        <h2>Action Items</h2>
        <p>Track tasks, deadlines, and overdue reminders</p>
      </div>
      <button class="btn btn-primary" onclick="showCreateActionItem()">+ New Action Item</button>
    </div>
    ${overdue.actionItems.length ? `
      <div class="analyze-banner" style="border-color:var(--warning);background:var(--warning-soft)">
        <div>
          <strong>⚠️ ${overdue.actionItems.length} Overdue Item(s)</strong>
          <p>Reminder emails are sent automatically via Resend for overdue tasks.</p>
        </div>
      </div>` : ''}
    <div class="card" style="margin-top:1rem">
      <table class="action-table">
        <thead>
          <tr><th>Task</th><th>Assignee</th><th>Meeting</th><th>Due Date</th><th>Status</th></tr>
        </thead>
        <tbody>
          ${items.actionItems.length
            ? items.actionItems.map((i) => `
              <tr class="${overdueIds.has(i.id) ? 'overdue' : ''}">
                <td><strong>${esc(i.task)}</strong></td>
                <td>${esc(i.assignee)}</td>
                <td>${esc(i.meeting?.title || '—')}</td>
                <td>${fmtDate(i.dueDate)}</td>
                <td>
                  <select class="status-select" onchange="updateStatus('${i.id}', this.value)">
                    ${['PENDING', 'IN_PROGRESS', 'COMPLETED'].map((s) =>
                      `<option value="${s}" ${i.status === s ? 'selected' : ''}>${s.replace('_', ' ')}</option>`
                    ).join('')}
                  </select>
                </td>
              </tr>`).join('')
            : '<tr><td colspan="5" style="text-align:center;padding:2rem;color:var(--text-muted)">No action items yet</td></tr>'}
        </tbody>
      </table>
    </div>`;

  return shell(content, '/action-items');
}

window.updateStatus = async (id, status) => {
  try {
    await api('PATCH', `/api/action-items/${id}/status`, { status });
    toast('Status updated', 'success');
    if (status === 'COMPLETED') render();
  } catch (err) {
    toast(err.message, 'error');
    render();
  }
};

window.showCreateActionItem = async () => {
  const meetings = await api('GET', '/api/meetings?limit=50');
  if (!meetings.meetings.length) {
    toast('Create a meeting first', 'error');
    return;
  }

  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.id = 'create-modal';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>New Action Item</h3>
        <button class="btn btn-ghost" onclick="closeModal()">✕</button>
      </div>
      <form onsubmit="handleCreateActionItem(event)">
        <div class="form-group">
          <label>Task Description</label>
          <input name="task" required placeholder="e.g. Prepare release notes" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label>Assignee Email</label>
            <input name="assignee" type="email" required placeholder="person@company.com" />
          </div>
          <div class="form-group">
            <label>Due Date</label>
            <input name="dueDate" type="datetime-local" required />
          </div>
        </div>
        <div class="form-group">
          <label>Linked Meeting</label>
          <select name="meetingId" required>
            ${meetings.meetings.map((m) => `<option value="${m.id}">${esc(m.title)}</option>`).join('')}
          </select>
        </div>
        <button type="submit" class="btn btn-primary btn-block">Create Action Item</button>
      </form>
    </div>`;
  document.body.appendChild(modal);
};

window.handleCreateActionItem = async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    await api('POST', '/api/action-items', {
      task: fd.get('task'),
      assignee: fd.get('assignee'),
      dueDate: new Date(fd.get('dueDate')).toISOString(),
      meetingId: fd.get('meetingId'),
    });
    closeModal();
    toast('Action item created!', 'success');
    render();
  } catch (err) {
    toast(err.message, 'error');
  }
};

// ─── Router ────────────────────────────────────────────────────────────────

async function render() {
  parseRoute();
  const app = document.getElementById('app');
  app.innerHTML = '<div class="loading-screen"><div class="spinner"></div><p>Loading…</p></div>';

  try {
    if (!state.token || state.route === 'login') {
      if (state.token && state.route === 'login') navigate('/dashboard');
      app.innerHTML = state.token ? await renderDashboard() : await renderLogin();
      return;
    }

    let html;
    switch (state.route) {
      case 'dashboard': html = await renderDashboard(); break;
      case 'meetings':
        html = state.params.id ? await renderMeetingDetail(state.params.id) : await renderMeetings();
        break;
      case 'action-items': html = await renderActionItems(); break;
      default: html = await renderDashboard();
    }
    app.innerHTML = html;
  } catch (err) {
    if (err.message.includes('token') || err.message.includes('Unauthorized') || err.message.includes('authorization')) {
      logout();
      return;
    }
    app.innerHTML = shell(`<div class="card empty-state"><div class="icon">⚠️</div><p>${esc(err.message)}</p>
      <button class="btn btn-secondary" style="margin-top:1rem" onclick="render()">Retry</button></div>`, '/dashboard');
  }
}

window.navigate = navigate;
window.highlightCitation = highlightCitation;
window.logout = logout;
window.render = render;

window.addEventListener('hashchange', render);
render();
