import type { AppStatePayload, User } from './types';

const TOKEN_KEY = 'first90_token';
const CUSTOM_API_URL_KEY = 'first90_api_url';

function normalizeUrl(raw: unknown): string {
  const value = String(raw || '').trim().replace(/\/+$/, '');
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function isNativeCapacitorApp(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as {
    Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string };
  };
  try {
    if (typeof win.Capacitor?.isNativePlatform === 'function') {
      return win.Capacitor.isNativePlatform();
    }
    const platform = win.Capacitor?.getPlatform?.();
    if (platform && platform !== 'web') return true;
  } catch {
    // ignore runtime probe errors
  }
  const { protocol, hostname } = window.location;
  return protocol === 'capacitor:' || (hostname === 'localhost' && window.location.port === '');
}

const BUILD_API_BASE = normalizeUrl(import.meta.env.VITE_API_URL);

export function getApiBase(): string {
  if (BUILD_API_BASE) return BUILD_API_BASE;
  if (isNativeCapacitorApp()) {
    try {
      const saved = normalizeUrl(localStorage.getItem(CUSTOM_API_URL_KEY));
      if (saved) return saved;
    } catch {
      // ignore storage errors
    }
  }
  return '';
}

export function setCustomApiBase(url: string): string {
  const normalized = normalizeUrl(url);
  if (url.trim() && !normalized) {
    throw new Error('Please enter a valid backend URL starting with https:// or http://.');
  }
  try {
    if (normalized) localStorage.setItem(CUSTOM_API_URL_KEY, normalized);
    else localStorage.removeItem(CUSTOM_API_URL_KEY);
  } catch {
    // ignore storage errors
  }
  return normalized;
}

export function isApiConfigured(): boolean {
  return Boolean(getApiBase()) || !isNativeCapacitorApp();
}

// Kept for convenience where read synchronously; prefer getApiBase() for runtime changes
export const API_BASE = BUILD_API_BASE;

export function getStoredToken(): string {
  try {
    return localStorage.getItem(TOKEN_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredToken(token: string) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 0) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function isLikelyHtml(text: string): boolean {
  const sample = text.trimStart().slice(0, 120).toLowerCase();
  return sample.startsWith('<!doctype html') || sample.startsWith('<html') || sample.startsWith('<head') || sample.startsWith('<body');
}

function statusFallbackMessage(status: number): string {
  if (status === 400) return 'Please check the information you entered and try again.';
  if (status === 401) return 'Your session has expired or your credentials are invalid. Please sign in again.';
  if (status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'The requested service endpoint was not found. Please check the backend server URL.';
  if (status === 408 || status === 504) return 'The server took too long to respond. Please try again in a moment.';
  if (status === 409) return 'This record already exists. Please review your details and try again.';
  if (status === 413) return 'The request data is too large. Please shorten your input and try again.';
  if (status === 429) return 'Too many requests right now. Please wait a moment and try again.';
  if (status >= 500) return 'The First90 server is temporarily unavailable. Please try again shortly.';
  return `Request failed with status ${status}. Please try again.`;
}

function parseJsonSafely<T>(rawText: string, contentType: string, status: number): T {
  const trimmed = rawText.trim();
  const expectsJson = contentType.toLowerCase().includes('application/json');

  if (!trimmed) {
    if (status === 204 || status === 205) {
      return {} as T;
    }
    throw new ApiError('The server returned an empty response. Please try again.', status);
  }

  if (isLikelyHtml(trimmed)) {
    throw new ApiError(
      isNativeCapacitorApp() && !getApiBase()
        ? 'No backend server URL is configured for this Android app. Open Server Settings on the sign-in screen and enter your deployed First90 HTTPS backend URL.'
        : 'Received a web page instead of API data. Please verify your deployed backend URL (VITE_API_URL) and try again.',
      status,
    );
  }

  if (!expectsJson && !(trimmed.startsWith('{') || trimmed.startsWith('['))) {
    throw new ApiError('The server returned an unexpected response format instead of JSON. Please try again.', status);
  }

  try {
    return JSON.parse(trimmed) as T;
  } catch {
    throw new ApiError('The server returned an invalid data response. Please try again shortly.', status);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const base = getApiBase();
  if (!base && isNativeCapacitorApp()) {
    throw new ApiError(
      'Backend server URL is not configured in this Android build. Enter your deployed First90 server URL (https://...) in Server Connection below.',
      0,
    );
  }

  const token = getStoredToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      ...options,
      credentials: 'include',
      headers,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('The request timed out. Please check your connection and try again.', 0);
    }
    throw new ApiError(
      base
        ? `Unable to reach the First90 server at ${base}. Please check your internet connection and verify the server is running.`
        : 'Unable to reach the First90 server. Please check your internet connection and try again.',
      0,
    );
  }

  const contentType = res.headers.get('content-type') || '';
  let rawText = '';
  try {
    rawText = await res.text();
  } catch {
    throw new ApiError('Connection was interrupted while reading the server response. Please try again.', res.status);
  }

  if (!res.ok) {
    const trimmed = rawText.trim();
    let errorMessage = '';
    if (trimmed && !isLikelyHtml(trimmed)) {
      if (contentType.toLowerCase().includes('application/json') || trimmed.startsWith('{')) {
        try {
          const data = JSON.parse(trimmed) as { error?: unknown; message?: unknown };
          if (typeof data?.error === 'string' && data.error.trim()) {
            errorMessage = data.error.trim();
          } else if (typeof data?.message === 'string' && data.message.trim()) {
            errorMessage = data.message.trim();
          }
        } catch {
          // fall through to clean status message
        }
      }
    }
    if (!errorMessage && isLikelyHtml(trimmed) && isNativeCapacitorApp() && !base) {
      errorMessage = 'No backend server URL is configured for this Android app.';
    }
    throw new ApiError(errorMessage || statusFallbackMessage(res.status), res.status);
  }

  return parseJsonSafely<T>(rawText, contentType, res.status);
}

export async function downloadMeetingIcs(meetingId: string, filename = 'first90-meeting.ics'): Promise<void> {
  const base = getApiBase();
  if (!base && isNativeCapacitorApp()) {
    throw new ApiError('Backend server URL is not configured in this Android app.', 0);
  }
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`${base}/api/meetings/${meetingId}/ics`, {
      credentials: 'include',
      headers,
    });
  } catch {
    throw new ApiError('Unable to download the calendar file. Please check your internet connection.', 0);
  }

  if (!res.ok) {
    throw new ApiError(statusFallbackMessage(res.status), res.status);
  }

  const contentType = res.headers.get('content-type') || '';
  const body = await res.text();
  if (isLikelyHtml(body) || (!contentType.includes('text/calendar') && !body.includes('BEGIN:VCALENDAR'))) {
    throw new ApiError('The server did not return a valid calendar (.ics) file.', res.status);
  }

  const blob = new Blob([body], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const api = {
  // Health
  health: () => request<{ status: string; service: string; environment?: string }>('/api/health'),

  // Auth
  me: () => request<AppStatePayload>('/api/auth/me'),
  login: (body: { email: string; password: string }) => request<AppStatePayload>('/api/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  register: (body: Record<string, unknown>) => request<AppStatePayload>('/api/auth/register', { method: 'POST', body: JSON.stringify(body) }),
  demo: () => request<AppStatePayload>('/api/auth/demo', { method: 'POST' }),
  logout: () => request<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),

  // Profile & Settings
  updateProfile: (body: Record<string, unknown>) => request<AppStatePayload>('/api/profile', { method: 'PUT', body: JSON.stringify(body) }),
  updateAiSettings: (body: { provider: string; model?: string; apiKey?: string }) =>
    request<{ user: User }>('/api/settings/ai', { method: 'PUT', body: JSON.stringify(body) }),

  // Plan
  regeneratePlan: (includeChecklists = true) =>
    request<AppStatePayload>('/api/plan/regenerate', { method: 'POST', body: JSON.stringify({ includeChecklists }) }),
  toggleObjective: (objectiveId: string, body: Record<string, unknown>) =>
    request<AppStatePayload>(`/api/plan/objectives/${objectiveId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addObjective: (phaseNumber: number, body: { text: string; kpi?: string }) =>
    request<AppStatePayload>(`/api/plan/phases/${phaseNumber}/objectives`, { method: 'POST', body: JSON.stringify(body) }),
  deleteObjective: (objectiveId: string) =>
    request<AppStatePayload>(`/api/plan/objectives/${objectiveId}`, { method: 'DELETE' }),

  // Checklists
  addChecklistItem: (weekNumber: number, body: Record<string, unknown>) =>
    request<AppStatePayload>(`/api/checklists/${weekNumber}/items`, { method: 'POST', body: JSON.stringify(body) }),
  updateChecklistItem: (weekNumber: number, itemId: string, body: Record<string, unknown>) =>
    request<AppStatePayload>(`/api/checklists/${weekNumber}/items/${itemId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteChecklistItem: (weekNumber: number, itemId: string) =>
    request<AppStatePayload>(`/api/checklists/${weekNumber}/items/${itemId}`, { method: 'DELETE' }),
  aiSuggestChecklistItem: (weekNumber: number) =>
    request<AppStatePayload>(`/api/checklists/${weekNumber}/ai-suggest`, { method: 'POST' }),

  // Tasks
  addTask: (body: Record<string, unknown>) => request<AppStatePayload>('/api/tasks', { method: 'POST', body: JSON.stringify(body) }),
  updateTask: (id: string, body: Record<string, unknown>) => request<AppStatePayload>(`/api/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteTask: (id: string) => request<AppStatePayload>(`/api/tasks/${id}`, { method: 'DELETE' }),

  // Learning
  addLearning: (body: Record<string, unknown>) => request<AppStatePayload>('/api/learning', { method: 'POST', body: JSON.stringify(body) }),
  updateLearning: (id: string, body: Record<string, unknown>) => request<AppStatePayload>(`/api/learning/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteLearning: (id: string) => request<AppStatePayload>(`/api/learning/${id}`, { method: 'DELETE' }),
  aiRecommendLearning: () => request<AppStatePayload>('/api/learning/ai-recommend', { method: 'POST' }),

  // Meetings
  addMeeting: (body: Record<string, unknown>) => request<AppStatePayload>('/api/meetings', { method: 'POST', body: JSON.stringify(body) }),
  updateMeeting: (id: string, body: Record<string, unknown>) => request<AppStatePayload>(`/api/meetings/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteMeeting: (id: string) => request<AppStatePayload>(`/api/meetings/${id}`, { method: 'DELETE' }),

  // Stakeholders
  addStakeholder: (body: Record<string, unknown>) => request<AppStatePayload>('/api/stakeholders', { method: 'POST', body: JSON.stringify(body) }),
  updateStakeholder: (id: string, body: Record<string, unknown>) => request<AppStatePayload>(`/api/stakeholders/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteStakeholder: (id: string) => request<AppStatePayload>(`/api/stakeholders/${id}`, { method: 'DELETE' }),

  // Journal
  saveJournal: (body: Record<string, unknown>) => request<AppStatePayload>('/api/journal', { method: 'POST', body: JSON.stringify(body) }),
  deleteJournal: (id: string) => request<AppStatePayload>(`/api/journal/${id}`, { method: 'DELETE' }),
  polishJournal: (id: string) =>
    request<AppStatePayload & { polished: string; source: string }>(`/api/journal/${id}/polish`, { method: 'POST' }),

  // Feedback
  addFeedback: (body: Record<string, unknown>) => request<AppStatePayload>('/api/feedback', { method: 'POST', body: JSON.stringify(body) }),
  updateFeedback: (id: string, body: Record<string, unknown>) => request<AppStatePayload>(`/api/feedback/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteFeedback: (id: string) => request<AppStatePayload>(`/api/feedback/${id}`, { method: 'DELETE' }),
  analyzeFeedback: () =>
    request<{ summary: string; strengths: string[]; priorities: string[]; source: string }>('/api/feedback/ai-analyze', { method: 'POST' }),

  // Milestones / Early Wins
  addMilestone: (body: Record<string, unknown>) => request<AppStatePayload>('/api/milestones', { method: 'POST', body: JSON.stringify(body) }),
  updateMilestone: (id: string, body: Record<string, unknown>) => request<AppStatePayload>(`/api/milestones/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  deleteMilestone: (id: string) => request<AppStatePayload>(`/api/milestones/${id}`, { method: 'DELETE' }),

  // Next-90 Roadmap
  regenerateRoadmap: () => request<AppStatePayload>('/api/roadmap/regenerate', { method: 'POST' }),
  toggleRoadmapItem: (itemId: string, body: Record<string, unknown>) =>
    request<AppStatePayload>(`/api/roadmap/items/${itemId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  addRoadmapItem: (horizonId: string, body: { title: string; category?: string }) =>
    request<AppStatePayload>(`/api/roadmap/horizons/${horizonId}/items`, { method: 'POST', body: JSON.stringify(body) }),

  // AI Mentor Chat
  sendChat: (message: string) => request<AppStatePayload>('/api/ai/chat', { method: 'POST', body: JSON.stringify({ message }) }),
  clearChat: () => request<AppStatePayload>('/api/ai/chat', { method: 'DELETE' }),
};
