import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  createId,
  decryptApiKey,
  encryptApiKey,
  getUserByEmail,
  hashPassword,
  readDb,
  sanitizeUser,
  signToken,
  todayISO,
  verifyPassword,
  verifyToken,
  writeDb,
} from './store.mjs';
import {
  analyzeFeedbackThemes,
  buildExecutiveSummary,
  computeMetrics,
  generateLearningGoals,
  generateMentorReply,
  generateNext90Roadmap,
  generateOnboardingPlan,
  generateWeeklyChecklists,
  generateWorkspaceForProfile,
  polishJournalEntry,
} from './aiEngine.mjs';
import { createDemoAccount, DEMO_EMAIL } from './demoSeed.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.join(__dirname, '..', 'dist');
const PORT = Number(process.env.PORT || 3001);

const app = express();
const IS_PROD = process.env.NODE_ENV === 'production';
app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(express.json({ limit: '2mb' }));

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Configurable CORS for split-origin & Capacitor Android deployments
const DEFAULT_CAPACITOR_ORIGINS = ['https://localhost', 'capacitor://localhost'];
const ALLOWED_ORIGINS = new Set([
  ...DEFAULT_CAPACITOR_ORIGINS,
  ...String(process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean),
]);
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (origin && ALLOWED_ORIGINS.has(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization,Accept');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
  }
  return next();
});

// Ensure demo account exists on first startup
function ensureDemoAccount() {
  const db = readDb();
  const existing = Object.values(db.users).find((u) => u.email.toLowerCase() === DEMO_EMAIL);
  if (!existing) {
    const { user, workspace } = createDemoAccount();
    db.users[user.id] = user;
    db.workspaces[user.id] = workspace;
    writeDb(db);
  }
}
ensureDemoAccount();

// Cookie & header token parsing
function parseCookies(cookieHeader) {
  const result = {};
  if (!cookieHeader) return result;
  cookieHeader.split(';').forEach((pair) => {
    const idx = pair.indexOf('=');
    if (idx === -1) return;
    const key = pair.slice(0, idx).trim();
    const val = decodeURIComponent(pair.slice(idx + 1).trim());
    result[key] = val;
  });
  return result;
}

function setAuthCookie(req, res, token) {
  const isHttps = IS_PROD && (req.secure || req.headers['x-forwarded-proto'] === 'https');
  res.cookie('first90_session', token, {
    httpOnly: true,
    sameSite: isHttps ? 'lax' : 'lax',
    secure: isHttps,
    maxAge: 1000 * 60 * 60 * 24 * 14,
    path: '/',
  });
}

function clearAuthCookie(req, res) {
  const isHttps = IS_PROD && (req.secure || req.headers['x-forwarded-proto'] === 'https');
  res.cookie('first90_session', '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps,
    maxAge: 0,
    path: '/',
  });
}

function getEffectiveAiConfig(user) {
  const provider = user?.aiSettings?.provider || 'builtin';
  if (provider === 'gemini') {
    return {
      provider: 'gemini',
      model: user.aiSettings.model || 'gemini-2.5-flash',
      apiKey: decryptApiKey(user.aiSettings.apiKeyEncrypted) || process.env.GEMINI_API_KEY || '',
    };
  }
  if (provider === 'openai') {
    return {
      provider: 'openai',
      model: user.aiSettings.model || 'gpt-4o-mini',
      apiKey: decryptApiKey(user.aiSettings.apiKeyEncrypted) || process.env.OPENAI_API_KEY || '',
    };
  }
  return { provider: 'builtin', model: 'first90-core-v1', apiKey: '' };
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const cookies = parseCookies(req.headers.cookie);
  const token = bearer || cookies.first90_session;
  const payload = verifyToken(token);
  if (!payload?.userId) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  const db = readDb();
  const user = db.users[payload.userId];
  const workspace = db.workspaces[payload.userId];
  if (!user || !workspace) {
    return res.status(401).json({ error: 'Session expired. Please sign in again.' });
  }
  req.user = user;
  req.workspace = workspace;
  req.db = db;
  return next();
}

function workspacePayload(user, workspace) {
  return {
    user: sanitizeUser(user),
    workspace,
    metrics: computeMetrics(workspace),
    summary: buildExecutiveSummary(workspace),
  };
}

// ---------- Health ----------
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    service: 'First90 API',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// ---------- Auth ----------
app.post('/api/auth/register', (req, res) => {
  const { fullName, email, password, jobTitle, department, company, experienceLevel, startDate, managerName, buddyName, workMode, companySize, industry } = req.body || {};

  const trimmedName = String(fullName || '').trim();
  const trimmedEmail = String(email || '').trim().toLowerCase();
  const trimmedPassword = String(password || '');

  if (trimmedName.length < 2) return res.status(400).json({ error: 'Please enter your full name.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return res.status(400).json({ error: 'Please enter a valid email address.' });
  if (trimmedPassword.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (getUserByEmail(trimmedEmail)) return res.status(409).json({ error: 'An account with this email already exists.' });

  const db = readDb();
  const userId = createId('usr');
  const profile = {
    fullName: trimmedName,
    email: trimmedEmail,
    jobTitle: String(jobTitle || '').trim() || 'Product Analyst',
    department: String(department || '').trim() || 'General',
    company: String(company || '').trim() || 'Acme Corp',
    industry: String(industry || '').trim() || 'Technology',
    companySize: String(companySize || '').trim() || 'Growth (100–500)',
    experienceLevel: String(experienceLevel || '').trim() || 'Mid-Level',
    startDate: startDate || todayISO(),
    workMode: workMode || 'Hybrid',
    managerName: String(managerName || '').trim() || 'Your Manager',
    managerEmail: '',
    buddyName: String(buddyName || '').trim() || '',
    weeklyFocusHours: 5,
    bio: '',
    primaryGoals: ['Build strong role clarity', 'Ship an early win', 'Connect with key stakeholders'],
    onboardingComplete: Boolean(jobTitle && company),
  };

  const user = {
    id: userId,
    email: trimmedEmail,
    passwordHash: hashPassword(trimmedPassword),
    createdAt: new Date().toISOString(),
    onboardingComplete: profile.onboardingComplete,
    aiSettings: {
      provider: 'builtin',
      model: 'first90-core-v1',
      apiKeyEncrypted: '',
    },
  };

  const workspace = generateWorkspaceForProfile(profile);
  db.users[userId] = user;
  db.workspaces[userId] = workspace;
  writeDb(db);

  const token = signToken({ userId });
  setAuthCookie(req, res, token);
  return res.status(201).json({ ...workspacePayload(user, workspace), token });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const user = getUserByEmail(email);
  if (!user || !verifyPassword(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }
  const db = readDb();
  const token = signToken({ userId: user.id });
  setAuthCookie(req, res, token);
  return res.json({ ...workspacePayload(user, db.workspaces[user.id]), token });
});

app.post('/api/auth/demo', (req, res) => {
  ensureDemoAccount();
  const db = readDb();
  const user = Object.values(db.users).find((u) => u.email.toLowerCase() === DEMO_EMAIL);
  if (!user) return res.status(500).json({ error: 'Demo account unavailable' });
  const token = signToken({ userId: user.id });
  setAuthCookie(req, res, token);
  return res.json({ ...workspacePayload(user, db.workspaces[user.id]), token });
});

app.post('/api/auth/logout', (req, res) => {
  clearAuthCookie(req, res);
  res.json({ ok: true });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- Profile & AI Settings ----------
app.put('/api/profile', requireAuth, (req, res) => {
  const { regeneratePlan = false, ...updates } = req.body || {};
  const allowed = [
    'fullName', 'jobTitle', 'department', 'company', 'industry', 'companySize',
    'experienceLevel', 'startDate', 'workMode', 'managerName', 'managerEmail',
    'buddyName', 'weeklyFocusHours', 'bio', 'primaryGoals', 'onboardingComplete',
  ];
  allowed.forEach((key) => {
    if (updates[key] !== undefined) {
      req.workspace.profile[key] = updates[key];
    }
  });
  if (updates.onboardingComplete !== undefined) {
    req.user.onboardingComplete = Boolean(updates.onboardingComplete);
  }
  if (regeneratePlan) {
    const fresh = generateWorkspaceForProfile(req.workspace.profile);
    req.workspace.plan = fresh.plan;
    req.workspace.weeklyChecklists = fresh.weeklyChecklists;
    req.workspace.learningGoals = fresh.learningGoals;
    req.workspace.roadmap = generateNext90Roadmap(req.workspace);
    if (!req.workspace.stakeholders.length) {
      req.workspace.stakeholders = fresh.stakeholders;
    }
  }
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.put('/api/settings/ai', requireAuth, (req, res) => {
  const { provider, model, apiKey } = req.body || {};
  const allowedProviders = ['builtin', 'gemini', 'openai'];
  if (!allowedProviders.includes(provider)) {
    return res.status(400).json({ error: 'Unsupported AI provider.' });
  }
  req.user.aiSettings = req.user.aiSettings || {};
  req.user.aiSettings.provider = provider;
  req.user.aiSettings.model = model || (provider === 'gemini' ? 'gemini-2.5-flash' : provider === 'openai' ? 'gpt-4o-mini' : 'first90-core-v1');
  if (typeof apiKey === 'string' && apiKey.trim()) {
    req.user.aiSettings.apiKeyEncrypted = encryptApiKey(apiKey.trim());
  } else if (provider === 'builtin') {
    req.user.aiSettings.apiKeyEncrypted = '';
  }
  writeDb(req.db);
  res.json({ user: sanitizeUser(req.user) });
});

// ---------- 30-60-90 Plan ----------
app.post('/api/plan/regenerate', requireAuth, (req, res) => {
  const { includeChecklists } = req.body || {};
  req.workspace.plan = generateOnboardingPlan(req.workspace.profile);
  if (includeChecklists) {
    req.workspace.weeklyChecklists = generateWeeklyChecklists(req.workspace.profile);
  }
  req.workspace.roadmap = generateNext90Roadmap(req.workspace);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/plan/objectives/:objectiveId', requireAuth, (req, res) => {
  const { objectiveId } = req.params;
  let found = null;
  for (const phase of req.workspace.plan.phases) {
    const obj = phase.objectives.find((o) => o.id === objectiveId);
    if (obj) {
      if (req.body.completed !== undefined) obj.completed = Boolean(req.body.completed);
      if (req.body.text !== undefined && String(req.body.text).trim()) obj.text = String(req.body.text).trim();
      if (req.body.kpi !== undefined) obj.kpi = String(req.body.kpi).trim();
      found = obj;
      break;
    }
  }
  if (!found) return res.status(404).json({ error: 'Objective not found' });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.post('/api/plan/phases/:phaseNumber/objectives', requireAuth, (req, res) => {
  const num = Number(req.params.phaseNumber);
  const phase = req.workspace.plan.phases.find((p) => p.number === num);
  if (!phase) return res.status(404).json({ error: 'Phase not found' });
  const text = String(req.body?.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Objective text is required.' });
  phase.objectives.push({
    id: createId('obj'),
    text,
    kpi: String(req.body?.kpi || '').trim() || 'In progress',
    completed: false,
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/plan/objectives/:objectiveId', requireAuth, (req, res) => {
  const { objectiveId } = req.params;
  req.workspace.plan.phases.forEach((p) => {
    p.objectives = p.objectives.filter((o) => o.id !== objectiveId);
  });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- Weekly Checklists ----------
app.post('/api/checklists/:weekNumber/items', requireAuth, (req, res) => {
  const weekNum = Number(req.params.weekNumber);
  const week = req.workspace.weeklyChecklists.find((w) => w.weekNumber === weekNum);
  if (!week) return res.status(404).json({ error: 'Week not found' });
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Checklist title is required.' });
  week.items.push({
    id: createId('chk'),
    title,
    category: req.body?.category || 'Execution',
    priority: req.body?.priority || 'Medium',
    estMinutes: Number(req.body?.estMinutes) || 30,
    completed: false,
    dueDate: req.body?.dueDate || todayISO(),
    notes: String(req.body?.notes || ''),
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/checklists/:weekNumber/items/:itemId', requireAuth, (req, res) => {
  const weekNum = Number(req.params.weekNumber);
  const week = req.workspace.weeklyChecklists.find((w) => w.weekNumber === weekNum);
  const item = week?.items.find((i) => i.id === req.params.itemId);
  if (!item) return res.status(404).json({ error: 'Checklist item not found' });
  ['title', 'category', 'priority', 'estMinutes', 'completed', 'dueDate', 'notes'].forEach((k) => {
    if (req.body[k] !== undefined) item[k] = req.body[k];
  });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/checklists/:weekNumber/items/:itemId', requireAuth, (req, res) => {
  const weekNum = Number(req.params.weekNumber);
  const week = req.workspace.weeklyChecklists.find((w) => w.weekNumber === weekNum);
  if (!week) return res.status(404).json({ error: 'Week not found' });
  week.items = week.items.filter((i) => i.id !== req.params.itemId);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.post('/api/checklists/:weekNumber/ai-suggest', requireAuth, (req, res) => {
  const weekNum = Number(req.params.weekNumber);
  const week = req.workspace.weeklyChecklists.find((w) => w.weekNumber === weekNum);
  if (!week) return res.status(404).json({ error: 'Week not found' });
  const p = req.workspace.profile;
  const suggestionPool = [
    { title: `Share a 3-bullet Week ${weekNum} async update with ${p.managerName || 'your manager'}`, category: 'Networking', priority: 'Medium', estMinutes: 15 },
    { title: `Review one recent ${p.department} win or postmortem for context`, category: 'Learning', priority: 'Medium', estMinutes: 30 },
    { title: `Unblock a cross-functional partner on a shared dependency`, category: 'Execution', priority: 'High', estMinutes: 45 },
    { title: `Capture 1 quantified outcome or quote into your brag journal`, category: 'Reflection', priority: 'Low', estMinutes: 15 },
  ];
  const existingTitles = new Set(week.items.map((i) => i.title.toLowerCase()));
  const pick = suggestionPool.find((s) => !existingTitles.has(s.title.toLowerCase())) || suggestionPool[0];
  week.items.push({
    id: createId('chk'),
    ...pick,
    completed: false,
    dueDate: todayISO(),
    notes: 'AI-recommended activity',
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

// ---------- Daily Tasks ----------
app.post('/api/tasks', requireAuth, (req, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Task title is required.' });
  const task = {
    id: createId('tsk'),
    title,
    description: String(req.body?.description || '').trim(),
    status: req.body?.status || 'Todo',
    priority: req.body?.priority || 'Medium',
    category: req.body?.category || 'Execution',
    phase: Number(req.body?.phase) || 1,
    dueDate: req.body?.dueDate || todayISO(),
    estMinutes: Number(req.body?.estMinutes) || 30,
    completedAt: req.body?.status === 'Done' ? todayISO() : null,
  };
  req.workspace.tasks.unshift(task);
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/tasks/:id', requireAuth, (req, res) => {
  const task = req.workspace.tasks.find((t) => t.id === req.params.id);
  if (!task) return res.status(404).json({ error: 'Task not found' });
  ['title', 'description', 'status', 'priority', 'category', 'phase', 'dueDate', 'estMinutes'].forEach((k) => {
    if (req.body[k] !== undefined) task[k] = req.body[k];
  });
  if (req.body.status === 'Done') task.completedAt = todayISO();
  else if (req.body.status) task.completedAt = null;
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/tasks/:id', requireAuth, (req, res) => {
  req.workspace.tasks = req.workspace.tasks.filter((t) => t.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- Learning Goals ----------
app.post('/api/learning', requireAuth, (req, res) => {
  const skill = String(req.body?.skill || '').trim();
  if (!skill) return res.status(400).json({ error: 'Skill name is required.' });
  req.workspace.learningGoals.unshift({
    id: createId('lrn'),
    skill,
    category: req.body?.category || 'Core',
    currentLevel: Number(req.body?.currentLevel) || 1,
    targetLevel: Number(req.body?.targetLevel) || 4,
    hoursLogged: Number(req.body?.hoursLogged) || 0,
    targetHours: Number(req.body?.targetHours) || 10,
    targetDate: req.body?.targetDate || todayISO(),
    status: req.body?.status || 'In Progress',
    aiRecommended: false,
    resources: (req.body?.resources || []).map((r) => (typeof r === 'string' ? { id: createId('res'), title: r, completed: false } : r)),
    notes: String(req.body?.notes || ''),
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/learning/:id', requireAuth, (req, res) => {
  const goal = req.workspace.learningGoals.find((g) => g.id === req.params.id);
  if (!goal) return res.status(404).json({ error: 'Learning goal not found' });
  ['skill', 'category', 'currentLevel', 'targetLevel', 'hoursLogged', 'targetHours', 'targetDate', 'status', 'notes', 'resources'].forEach((k) => {
    if (req.body[k] !== undefined) goal[k] = req.body[k];
  });
  if (goal.currentLevel >= goal.targetLevel) goal.status = 'Completed';
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/learning/:id', requireAuth, (req, res) => {
  req.workspace.learningGoals = req.workspace.learningGoals.filter((g) => g.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.post('/api/learning/ai-recommend', requireAuth, (req, res) => {
  const fresh = generateLearningGoals(req.workspace.profile);
  const existingNames = new Set(req.workspace.learningGoals.map((g) => g.skill.toLowerCase()));
  const extras = [
    { skill: 'Executive Storytelling & Brief Writing', category: 'Leadership', resources: ['Minto Pyramid Principle summary', '3-bullet weekly update template'] },
    { skill: 'AI Workflow Productivity & Automation', category: 'Modern Skills', resources: ['Drafting PRDs/memos with AI review', 'Building reusable prompt playbooks'] },
    { skill: 'Stakeholder Negotiation & Prioritization', category: 'Influence', resources: ['Tradeoff matrix template', 'Crucial Conversations key takeaways'] },
  ];
  const candidate = fresh.find((f) => !existingNames.has(f.skill.toLowerCase())) || extras.find((e) => !existingNames.has(e.skill.toLowerCase()));
  if (candidate) {
    req.workspace.learningGoals.push({
      id: createId('lrn'),
      skill: candidate.skill,
      category: candidate.category,
      currentLevel: 1,
      targetLevel: 4,
      hoursLogged: 0,
      targetHours: 8,
      targetDate: todayISO(),
      status: 'Planned',
      aiRecommended: true,
      resources: candidate.resources.map((r) => (typeof r === 'string' ? { id: createId('res'), title: r, completed: false } : r)),
      notes: `AI-recommended next skill for ${req.workspace.profile.jobTitle}.`,
    });
  }
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

// ---------- Meetings ----------
app.post('/api/meetings', requireAuth, (req, res) => {
  const title = String(req.body?.title || '').trim();
  const date = String(req.body?.date || '').trim();
  if (!title || !date) return res.status(400).json({ error: 'Meeting title and date are required.' });
  const meeting = {
    id: createId('mtg'),
    title,
    type: req.body?.type || 'Manager 1:1',
    attendee: String(req.body?.attendee || req.workspace.profile.managerName || 'Manager').trim(),
    date,
    time: req.body?.time || '10:00',
    durationMinutes: Number(req.body?.durationMinutes) || 30,
    location: String(req.body?.location || 'Video Call').trim(),
    reminder: req.body?.reminder || '15 min before',
    status: req.body?.status || 'Upcoming',
    agenda: Array.isArray(req.body?.agenda) ? req.body.agenda.filter(Boolean) : ['Share progress highlights', 'Align on priorities', 'Open questions'],
    notes: String(req.body?.notes || ''),
  };
  req.workspace.meetings.push(meeting);
  req.workspace.meetings.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/meetings/:id', requireAuth, (req, res) => {
  const mtg = req.workspace.meetings.find((m) => m.id === req.params.id);
  if (!mtg) return res.status(404).json({ error: 'Meeting not found' });
  ['title', 'type', 'attendee', 'date', 'time', 'durationMinutes', 'location', 'reminder', 'status', 'agenda', 'notes'].forEach((k) => {
    if (req.body[k] !== undefined) mtg[k] = req.body[k];
  });
  req.workspace.meetings.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/meetings/:id', requireAuth, (req, res) => {
  req.workspace.meetings = req.workspace.meetings.filter((m) => m.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// Export single meeting as .ics
app.get('/api/meetings/:id/ics', requireAuth, (req, res) => {
  const mtg = req.workspace.meetings.find((m) => m.id === req.params.id);
  if (!mtg) return res.status(404).json({ error: 'Meeting not found' });
  const dateClean = mtg.date.replace(/-/g, '');
  const [hh, mm] = (mtg.time || '10:00').split(':').map((v) => String(v).padStart(2, '0'));
  const start = new Date(`${mtg.date}T${hh}:${mm}:00`);
  const end = new Date(start.getTime() + (mtg.durationMinutes || 30) * 60000);
  const fmt = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//First90//Onboarding//EN',
    'BEGIN:VEVENT',
    `UID:${mtg.id}@first90.app`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${mtg.title}`,
    `LOCATION:${mtg.location || ''}`,
    `DESCRIPTION:${(mtg.agenda || []).join('\\n')}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="first90-${dateClean}.ics"`);
  res.send(ics);
});

// ---------- Stakeholders / Relationships ----------
app.post('/api/stakeholders', requireAuth, (req, res) => {
  const name = String(req.body?.name || '').trim();
  if (!name) return res.status(400).json({ error: 'Stakeholder name is required.' });
  req.workspace.stakeholders.push({
    id: createId('stk'),
    name,
    role: String(req.body?.role || '').trim() || 'Partner',
    department: String(req.body?.department || req.workspace.profile.department || 'General').trim(),
    relationship: req.body?.relationship || 'Peer',
    cadence: req.body?.cadence || 'Bi-weekly',
    status: req.body?.status || 'Not Met',
    lastMet: req.body?.lastMet || '',
    goal: String(req.body?.goal || '').trim(),
    notes: String(req.body?.notes || '').trim(),
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/stakeholders/:id', requireAuth, (req, res) => {
  const st = req.workspace.stakeholders.find((s) => s.id === req.params.id);
  if (!st) return res.status(404).json({ error: 'Stakeholder not found' });
  ['name', 'role', 'department', 'relationship', 'cadence', 'status', 'lastMet', 'goal', 'notes'].forEach((k) => {
    if (req.body[k] !== undefined) st[k] = req.body[k];
  });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/stakeholders/:id', requireAuth, (req, res) => {
  req.workspace.stakeholders = req.workspace.stakeholders.filter((s) => s.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- Weekly Journal ----------
app.post('/api/journal', requireAuth, (req, res) => {
  const weekNumber = Number(req.body?.weekNumber) || 1;
  const entry = {
    id: createId('jrn'),
    weekNumber,
    date: req.body?.date || todayISO(),
    wins: String(req.body?.wins || '').trim(),
    learnings: String(req.body?.learnings || '').trim(),
    challenges: String(req.body?.challenges || '').trim(),
    nextFocus: String(req.body?.nextFocus || '').trim(),
    confidence: Math.max(1, Math.min(5, Number(req.body?.confidence) || 4)),
    energy: Math.max(1, Math.min(5, Number(req.body?.energy) || 4)),
    aiPolished: String(req.body?.aiPolished || ''),
  };
  if (!entry.wins && !entry.learnings) {
    return res.status(400).json({ error: 'Please add at least one win or learning.' });
  }
  const existingIdx = req.workspace.journal.findIndex((j) => j.weekNumber === weekNumber);
  if (existingIdx >= 0) {
    req.workspace.journal[existingIdx] = { ...req.workspace.journal[existingIdx], ...entry, id: req.workspace.journal[existingIdx].id };
  } else {
    req.workspace.journal.push(entry);
  }
  req.workspace.journal.sort((a, b) => b.weekNumber - a.weekNumber);
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/journal/:id', requireAuth, (req, res) => {
  req.workspace.journal = req.workspace.journal.filter((j) => j.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.post('/api/journal/:id/polish', requireAuth, async (req, res) => {
  const entry = req.workspace.journal.find((j) => j.id === req.params.id);
  if (!entry) return res.status(404).json({ error: 'Journal entry not found' });
  const result = await polishJournalEntry({
    entry,
    profile: req.workspace.profile,
    aiConfig: getEffectiveAiConfig(req.user),
  });
  entry.aiPolished = result.polished;
  writeDb(req.db);
  res.json({ ...workspacePayload(req.user, req.workspace), polished: result.polished, source: result.source });
});

// ---------- Feedback ----------
app.post('/api/feedback', requireAuth, (req, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Feedback headline is required.' });
  req.workspace.feedback.unshift({
    id: createId('fb'),
    date: req.body?.date || todayISO(),
    source: String(req.body?.source || req.workspace.profile.managerName || 'Manager').trim(),
    category: req.body?.category || 'Strength',
    sentiment: req.body?.sentiment || 'Positive',
    checkpoint: req.body?.checkpoint || 'Ongoing',
    title,
    notes: String(req.body?.notes || '').trim(),
    actionItem: String(req.body?.actionItem || '').trim(),
    resolved: Boolean(req.body?.resolved),
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/feedback/:id', requireAuth, (req, res) => {
  const fb = req.workspace.feedback.find((f) => f.id === req.params.id);
  if (!fb) return res.status(404).json({ error: 'Feedback entry not found' });
  ['date', 'source', 'category', 'sentiment', 'checkpoint', 'title', 'notes', 'actionItem', 'resolved'].forEach((k) => {
    if (req.body[k] !== undefined) fb[k] = req.body[k];
  });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/feedback/:id', requireAuth, (req, res) => {
  req.workspace.feedback = req.workspace.feedback.filter((f) => f.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.post('/api/feedback/ai-analyze', requireAuth, async (req, res) => {
  const analysis = await analyzeFeedbackThemes({
    feedback: req.workspace.feedback,
    profile: req.workspace.profile,
    aiConfig: getEffectiveAiConfig(req.user),
  });
  res.json(analysis);
});

// ---------- Milestones & Early Wins ----------
app.post('/api/milestones', requireAuth, (req, res) => {
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Title is required.' });
  req.workspace.milestones.unshift({
    id: createId('ms'),
    title,
    description: String(req.body?.description || '').trim(),
    type: req.body?.type || 'Early Win',
    phase: Number(req.body?.phase) || 1,
    impactMetric: String(req.body?.impactMetric || '').trim() || 'Delivered measurable progress',
    visibility: req.body?.visibility || 'Team',
    date: req.body?.date || todayISO(),
    achieved: req.body?.achieved !== undefined ? Boolean(req.body.achieved) : true,
    isSystemMilestone: false,
  });
  writeDb(req.db);
  res.status(201).json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/milestones/:id', requireAuth, (req, res) => {
  const ms = req.workspace.milestones.find((m) => m.id === req.params.id);
  if (!ms) return res.status(404).json({ error: 'Milestone not found' });
  ['title', 'description', 'type', 'phase', 'impactMetric', 'visibility', 'date', 'achieved'].forEach((k) => {
    if (req.body[k] !== undefined) ms[k] = req.body[k];
  });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/milestones/:id', requireAuth, (req, res) => {
  req.workspace.milestones = req.workspace.milestones.filter((m) => m.id !== req.params.id);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- Next-90 Roadmap ----------
app.post('/api/roadmap/regenerate', requireAuth, (req, res) => {
  req.workspace.roadmap = generateNext90Roadmap(req.workspace);
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.patch('/api/roadmap/items/:itemId', requireAuth, (req, res) => {
  let updated = false;
  for (const h of req.workspace.roadmap?.horizons || []) {
    const it = h.items.find((i) => i.id === req.params.itemId);
    if (it) {
      if (req.body.completed !== undefined) it.completed = Boolean(req.body.completed);
      if (req.body.title !== undefined && String(req.body.title).trim()) it.title = String(req.body.title).trim();
      updated = true;
      break;
    }
  }
  if (!updated) return res.status(404).json({ error: 'Roadmap item not found' });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.post('/api/roadmap/horizons/:horizonId/items', requireAuth, (req, res) => {
  const h = (req.workspace.roadmap?.horizons || []).find((hz) => hz.id === req.params.horizonId);
  if (!h) return res.status(404).json({ error: 'Horizon not found' });
  const title = String(req.body?.title || '').trim();
  if (!title) return res.status(400).json({ error: 'Title is required.' });
  h.items.push({
    id: createId('rm'),
    title,
    category: req.body?.category || 'Growth',
    completed: false,
  });
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- AI Mentor Chat ----------
app.post('/api/ai/chat', requireAuth, async (req, res) => {
  const message = String(req.body?.message || '').trim();
  if (!message) return res.status(400).json({ error: 'Message cannot be empty.' });

  req.workspace.chatHistory.push({
    id: createId('msg'),
    role: 'user',
    timestamp: new Date().toISOString(),
    content: message,
  });

  const reply = await generateMentorReply({
    message,
    workspace: req.workspace,
    aiConfig: getEffectiveAiConfig(req.user),
  });

  req.workspace.chatHistory.push({
    id: createId('msg'),
    role: 'assistant',
    source: reply.source,
    timestamp: new Date().toISOString(),
    content: reply.content,
  });

  if (req.workspace.chatHistory.length > 60) {
    req.workspace.chatHistory = req.workspace.chatHistory.slice(-60);
  }
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

app.delete('/api/ai/chat', requireAuth, (req, res) => {
  req.workspace.chatHistory = [
    {
      id: createId('msg'),
      role: 'assistant',
      source: 'builtin',
      timestamp: new Date().toISOString(),
      content: `Fresh conversation started! I’m tracking your live Day ${computeMetrics(req.workspace).dayNumber}/90 progress for **${req.workspace.profile.jobTitle}** at **${req.workspace.profile.company}**. How can I help right now?`,
    },
  ];
  writeDb(req.db);
  res.json(workspacePayload(req.user, req.workspace));
});

// ---------- JSON 404 for unknown API routes ----------
app.all('/api/{*splat}', (_req, res) => {
  return res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------- Production Static Serving ----------
if (fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('/{*splat}', (req, res) => {
    if (req.path.startsWith('/api/')) return res.status(404).json({ error: 'API endpoint not found.' });
    return res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

// ---------- Global JSON Error Handler ----------
app.use((err, req, res, _next) => {
  if (res.headersSent) return;
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Invalid JSON request payload.' });
  }
  if (err?.type === 'entity.too.large') {
    return res.status(413).json({ error: 'Request payload is too large.' });
  }
  console.error(`[API Error] ${req.method} ${req.path}:`, err?.message || err);
  if (req.path.startsWith('/api/')) {
    return res.status(err?.status || 500).json({
      error: 'Unexpected server error. Please try again shortly.',
    });
  }
  return res.status(err?.status || 500).json({ error: 'Unexpected server error.' });
});

app.listen(PORT, () => {
  console.log(`First90 API server running on http://localhost:${PORT}`);
});
