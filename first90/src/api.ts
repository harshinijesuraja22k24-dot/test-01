import type { AppStatePayload, User } from './types';

const TOKEN_KEY = 'first90_token';
export const API_BASE = String(import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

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

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    credentials: 'include',
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) message = data.error;
    } catch {
      // ignore json parse errors
    }
    throw new Error(message);
  }
  return res.json();
}

export const api = {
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
