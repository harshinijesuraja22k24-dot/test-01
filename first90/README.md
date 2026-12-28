# First90 — Your First 90 Days at Work

A modern, full-stack, AI-powered employee onboarding and career development SaaS platform built with **React 19, TypeScript, Tailwind CSS v4, Recharts, and Express 5**.

## Features

1. **User Registration & Profiles** — Salted `scrypt` password hashing, signed HTTP-only session tokens, profile editor, and multi-user isolation.
2. **Role Personalization** — Job title suggestions, department, company, size, industry, work mode, experience level, manager, buddy, and Day 1 start date.
3. **Auto-Generated 30-60-90 Day Plans** — Role- and level-tailored phases (*Learn & Immerse*, *Contribute & Collaborate*, *Lead & Own*) with CRUD objectives and one-click AI regeneration.
4. **12-Week Onboarding Checklists** — Interactive week-by-week execution tracker synced to your start date, with AI activity suggestions.
5. **Daily Task Management** — Full CRUD tasks, search, priority/status filters, overdue warnings, and completion streaks.
6. **Learning Goals & Skill Recommendations** — Proficiency sliders, hours logging, resource checklists, and AI skill recommendations.
7. **Manager Meeting Scheduling & Reminders** — Interactive monthly calendar, agenda editor, meeting notes, reminder flags, Day 30/60/90 reviews, and `.ics` calendar export.
8. **Workplace Relationships & Networking** — Stakeholder map, rapport stages, interaction logging, and one-click coffee-chat scheduling.
9. **Weekly Achievement Journal** — Structured Friday reflections, confidence/energy trends, AI executive summary polisher, and one-click promotion to Early Wins.
10. **AI Career Mentor** — Context-aware chat coach reading live onboarding metrics, supporting built-in intelligence or optional live **Google Gemini** / **OpenAI** API keys (encrypted server-side with AES-256-GCM).
11. **Manager & Peer Feedback Tracking** — Sentiment tracking, action items, one-click conversion to daily tasks, and AI pattern analysis.
12. **Performance Dashboard & Analytics** — Executive readiness ring, velocity area chart, phase bar chart, category donut chart, and confidence/energy line chart.
13. **Early Wins & Milestones** — Quantified impact gallery with phase/type filters and celebration state.
14. **90-Day Performance Summary** — Auto-compiled executive report with 5-pillar benchmark chart, Print/PDF stylesheet, clipboard copy, and `.md` export.
15. **Personalized Next-90-Day Career Roadmap** — Adaptive Days 91–180 roadmap driven by your real feedback themes, skill gaps, and role level.

## Quick Start

```powershell
cd first90
npm.cmd install
npm.cmd run dev
```

- Web app: http://localhost:5173
- API server: http://localhost:3001

### Production Build

```powershell
npm.cmd run build
npm.cmd start
```

Serves both the built SPA and API on http://localhost:3001.

### Demo Workspace

Click **Try Live Demo Workspace** on the sign-in screen (or use `demo@first90.app` / `DemoFirst90!`) to explore **Maya Lin**, Senior Product Designer at CloudScale on **Day 34 of 90**.

### Optional Live LLM Integration

By default, First90 runs its fast built-in context-aware AI engine with **no API key required**. To connect **Google Gemini** or **OpenAI**, open **Profile & Settings → AI Mentor Engine** in the app (keys are encrypted with AES-256-GCM on the server). You can also provide `GEMINI_API_KEY` or `OPENAI_API_KEY` environment variables.
