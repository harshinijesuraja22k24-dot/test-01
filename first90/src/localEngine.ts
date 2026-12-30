import type {
  AppStatePayload,
  ExecutiveSummary,
  FeedbackEntry,
  JournalEntry,
  LearningGoal,
  Meeting,
  Metrics,
  Milestone,
  Next90Roadmap,
  OnboardingPlan,
  Profile,
  Stakeholder,
  TaskItem,
  User,
  WeeklyChecklist,
  Workspace,
} from './types';
import { todayISO } from './utils';

const STORAGE_KEY = 'first90_local_workspace_v1';
const DEMO_EMAIL = 'demo@first90.app';

interface LocalDb {
  users: Record<string, User & { passwordDigest: string; salt: string }>;
  workspaces: Record<string, Workspace>;
  activeUserId: string | null;
}

function uid(prefix = 'id'): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${rand}`;
}

function dateOffset(baseDateStr: string, offsetDays: number): string {
  const base = baseDateStr ? new Date(`${baseDateStr}T00:00:00`) : new Date();
  if (Number.isNaN(base.getTime())) {
    const f = new Date();
    f.setDate(f.getDate() + offsetDays);
    return f.toISOString().slice(0, 10);
  }
  base.setDate(base.getDate() + offsetDays);
  return `${base.getFullYear()}-${String(base.getMonth() + 1).padStart(2, '0')}-${String(base.getDate()).padStart(2, '0')}`;
}

function dayNumberFromStart(startDateStr?: string): number {
  if (!startDateStr) return 1;
  const start = new Date(`${startDateStr}T00:00:00`);
  if (Number.isNaN(start.getTime())) return 1;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = Math.floor((today.getTime() - start.getTime()) / 86400000) + 1;
  return Math.max(1, Math.min(90, diff));
}

async function digestPassword(password: string, salt: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`${salt}:${password}`);
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 0;
  const s = `${salt}:${password}`;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return String(h);
}

const DEPT_LIB: Record<
  string,
  {
    skills: Array<{ name: string; category: string; resources: string[] }>;
    themes: string[];
    earlyWins: string[];
    objectives: Record<1 | 2 | 3, string[]>;
  }
> = {
  Engineering: {
    skills: [
      { name: 'System Architecture & Codebase Fluency', category: 'Technical', resources: ['Internal architecture RFCs', 'Designing Data-Intensive Applications', 'Pair debug with tech lead'] },
      { name: 'CI/CD, Testing & Release Excellence', category: 'Execution', resources: ['Team deployment runbook', 'Incident postmortem archive', 'Shadow on-call rotation'] },
      { name: 'Technical RFC Writing & Reviews', category: 'Communication', resources: ['Review 3 past RFCs', 'Lead one small design critique', 'Staff Eng writing guide'] },
      { name: 'Cross-Functional Product Alignment', category: 'Collaboration', resources: ['Product-Eng sync', 'Customer call recordings', 'Roadmap walkthrough'] },
    ],
    themes: ['Setup, Access & First Commit', 'Architecture Deep Dive', 'Testing & Team Norms', 'Day 30 Check-In & First Ship', 'Feature Ownership', 'PR Reviews & Collaboration', 'Technical Design Doc', 'Day 60 Review & Reliability', 'Leading Scoping & Execution', 'Scaling Impact & Docs', 'Metrics Review & Demo', 'Day 90 Retrospective'],
    earlyWins: ['Fix an onboarding doc gap and ship a clean first PR.', 'Automate a repetitive manual QA or local setup step.', 'Resolve a noisy alert or flaky test slowing sprint velocity.'],
    objectives: {
      1: ['Complete local dev setup, CI pipelines, and ship your first production commit.', 'Map core service boundaries, data flows, and incident escalation paths.', 'Run listening chats with engineering peers, PM, designer, and QA partners.'],
      2: ['Own and deliver a medium feature end-to-end with tests and telemetry.', 'Review PRs actively and propose two code quality or DX upgrades.', 'Author a technical design doc or RFC aligned with next-quarter goals.'],
      3: ['Lead a high-impact technical initiative from scoping through rollout.', 'Mentor teammates or turn tribal knowledge into onboarding guides.', 'Present measurable reliability or velocity gains at Day 90 review.'],
    },
  },
  Product: {
    skills: [
      { name: 'Customer Discovery & Synthesis', category: 'Discovery', resources: ['10 recent sales/CS calls', 'Continuous Discovery Habits', '3 live user interviews'] },
      { name: 'Product Metrics & Analytics Fluency', category: 'Analytics', resources: ['North-star KPI dashboard', 'Cohort retention workbook', 'Funnel drop-off audit'] },
      { name: 'Prioritization & Roadmap Storytelling', category: 'Strategy', resources: ['Past quarterly decks', 'PRD checklist', 'Executive narrative guide'] },
      { name: 'Cross-Functional Influence', category: 'Leadership', resources: ['Stakeholder mapping', 'Engineering kickoff guide', 'Design crit facilitation'] },
    ],
    themes: ['Product & Metrics Tour', 'Customer Listening', 'Competitive Context', 'Day 30 Opportunity Map', 'First PRD & Kickoff', 'Hypothesis Testing', 'Roadmap Alignment', 'Day 60 Launch Prep', 'Feature Rollout', 'GTM Enablement', 'Impact Readout', 'Day 90 Strategy Review'],
    earlyWins: ['Publish a concise Voice of the Customer memo across top 15 tickets.', 'Close an analytics blind spot on a critical funnel step.', 'Ship a lightweight UX improvement reducing support volume.'],
    objectives: {
      1: ['Listen to 10+ customer calls, support tickets, and user interviews.', 'Audit the product funnel, activation metrics, and competitors.', 'Build trust with engineering, design, sales, and CS partners.'],
      2: ['Author and ship your first clear PRD with measurable KPIs.', 'Lead sprint prioritization and refine next-quarter backlog.', 'Run a structured discovery sprint validating key assumptions.'],
      3: ['Present a 2-quarter product vision backed by evidence and ROI.', 'Drive measurable movement on adoption, retention, or revenue.', 'Establish repeatable GTM-to-product feedback loops.'],
    },
  },
  Design: {
    skills: [
      { name: 'Design Systems & Component Governance', category: 'Craft', resources: ['Audit Figma tokens & components', 'WCAG AA accessibility checklist', 'Pair with frontend lead'] },
      { name: 'Product Thinking & Business Metrics', category: 'Strategy', resources: ['North-star OKR deck', 'Conversion flow audit', 'Articulating Design Decisions'] },
      { name: 'User Research & Usability Testing', category: 'Research', resources: ['Research repository review', '5 moderated prototype tests', 'Affinity mapping template'] },
      { name: 'Critique & Executive Storytelling', category: 'Communication', resources: ['Weekly design crit cadence', 'Case study template', 'Review checklist'] },
    ],
    themes: ['Product & Design System Tour', 'User Research & Empathy', 'Critique & Team Rituals', 'Day 30 UX Heuristic Report', 'End-to-End Flow Exploration', 'Prototyping & Validation', 'Engineering Handoff & QA', 'Day 60 System Contribution', 'Shipped Flow Measurement', 'Vision Concepts', 'Impact Case Study', 'Day 90 Leadership Plan'],
    earlyWins: ['Deliver a prioritized UX heuristic audit with 5 fast polish fixes.', 'Document missing Figma variants saving engineering guesswork.', 'Facilitate a cross-functional user journey alignment workshop.'],
    objectives: {
      1: ['Audit the live product UX, design system maturity, and research insights.', 'Shadow user interviews, support reviews, and engineering QA.', 'Build tight working rhythms with PM, Eng leads, and designers.'],
      2: ['Lead end-to-end design for a priority workflow through shipped QA.', 'Contribute reusable patterns or docs back to the design system.', 'Sharpen design-to-engineering handoff specs and critique habits.'],
      3: ['Measure user and business impact of shipped designs and iterate.', 'Shape future vision concepts for upcoming quarterly planning.', 'Elevate design quality through reviews, mentorship, or playbooks.'],
    },
  },
  General: {
    skills: [
      { name: 'Role Clarity & Domain Fluency', category: 'Core', resources: ['Company strategy & OKR deck', 'Internal wiki & SOPs', 'Stakeholder notes'] },
      { name: 'Executive Communication', category: 'Communication', resources: ['3-bullet weekly update template', 'Pyramid Principle summary', 'Shadow leadership readout'] },
      { name: 'Cross-Functional Collaboration', category: 'Collaboration', resources: ['Stakeholder canvas', 'Project kickoff checklist', 'Action-item habit'] },
      { name: 'Data-Driven Decision Making', category: 'Analytics', resources: ['Team KPI scorecard', '5-Whys template', 'QBR archive'] },
    ],
    themes: ['Foundations & Role Goals', 'Team Context & Listening', 'Workflow Mastery', 'Day 30 Alignment Check', 'Independent Ownership', 'Cross-Functional Execution', 'Process Improvement', 'Day 60 Impact Review', 'Scaling Reliability', 'Docs & Knowledge Sharing', 'KPI Readout', 'Day 90 Review & Roadmap'],
    earlyWins: ['Create a crisp onboarding FAQ from your fresh-eyes experience.', 'Remove one recurring manual bottleneck saving teammates time.', 'Publish a concise Day 30 observations & wins memo.'],
    objectives: {
      1: ['Understand team goals, operating rhythms, core tools, and KPIs.', 'Complete listening chats with your manager, peers, and partners.', 'Deliver your first reliable, visible contribution early.'],
      2: ['Take independent ownership of a core workflow or project.', 'Identify and remove at least one recurring bottleneck or gap.', 'Share concise weekly updates and seek feedback mid-flight.'],
      3: ['Demonstrate measurable business impact tied to team OKRs.', 'Build scalable docs, playbooks, or rhythms that elevate others.', 'Align with leadership on an ambitious Days 91–180 roadmap.'],
    },
  },
};

function tmplFor(dept: string) {
  if (DEPT_LIB[dept]) return DEPT_LIB[dept];
  if (dept === 'Data & Analytics') return DEPT_LIB.Engineering;
  return DEPT_LIB.General;
}

function makePlan(p: Profile): OnboardingPlan {
  const t = tmplFor(p.department || 'General');
  return {
    generatedAt: new Date().toISOString(),
    summary: `Tailored ${p.experienceLevel} ${p.jobTitle} onboarding plan for ${p.company} (${p.department}).`,
    phases: ([1, 2, 3] as const).map((num) => ({
      id: `phase-${num}`,
      number: num,
      range: num === 1 ? 'Days 1–30' : num === 2 ? 'Days 31–60' : 'Days 61–90',
      title: num === 1 ? 'Learn & Immerse' : num === 2 ? 'Contribute & Collaborate' : 'Lead & Own',
      subtitle:
        num === 1
          ? `Build deep context on ${p.company}, ${p.department} priorities, and working norms`
          : num === 2
            ? 'Transition from learning into reliable, independent project ownership'
            : 'Drive measurable outcomes and chart your Days 91–180 growth roadmap',
      color: num === 1 ? '#2563EB' : num === 2 ? '#0EA5E9' : '#1E3A8A',
      theme:
        num === 1
          ? 'Listen first, learn systems rapidly, earn early trust.'
          : num === 2
            ? 'Move from observer to reliable owner and collaborator.'
            : 'Drive strategic impact and present your Day 90 story.',
      successCriteria:
        num === 1
          ? `Clear expectations for ${p.jobTitle}, key stakeholders mapped, and 1 early win shipped.`
          : num === 2
            ? `On-time delivery of a core ${p.department} initiative with proactive feedback loops.`
            : `Quantified impact tied to ${p.company} OKRs and approved next-90 roadmap.`,
      objectives: t.objectives[num].map((text, idx) => ({
        id: uid('obj'),
        text,
        completed: false,
        kpi: idx === 0 ? `Milestone ${num} target` : idx === 1 ? 'Documented & shared' : 'Reviewed with manager',
      })),
      deliverables:
        num === 1
          ? [`Day 30 Observations Memo for ${p.managerName || 'your manager'}`, 'Stakeholder Map & Cadence Tracker', t.earlyWins[0]]
          : num === 2
            ? ['Primary 60-Day Initiative Readout', 'Process or Documentation Upgrade', 'Day 60 Calibration Notes']
            : ['Day 90 Executive Impact Summary', 'Onboarding Playbook Contribution', 'Approved Days 91–180 Roadmap'],
    })),
  };
}

function makeChecklists(p: Profile): WeeklyChecklist[] {
  const t = tmplFor(p.department || 'General');
  const start = p.startDate || todayISO();
  return t.themes.map((title, idx) => {
    const wk = idx + 1;
    const phase = (wk <= 4 ? 1 : wk <= 8 ? 2 : 3) as 1 | 2 | 3;
    const due = (d: number) => dateOffset(start, idx * 7 + d);
    return {
      weekNumber: wk,
      phase,
      title,
      aiTip:
        phase === 1
          ? 'Ask thoughtful questions and document tribal knowledge—listening well compounds your speed all year.'
          : phase === 2
            ? 'Share work-in-progress early so alignment issues surface before delivery deadlines.'
            : 'Tie every project back to measurable team outcomes and next-quarter priorities.',
      items: [
        { id: uid('chk'), title: `Advance Week ${wk} core milestone: ${title}`, category: 'Execution', priority: 'High', estMinutes: 60, completed: false, dueDate: due(2), notes: '' },
        { id: uid('chk'), title: wk <= 4 ? `Meet 2 ${p.department} teammates or partners for context` : 'Sync with a cross-functional partner on shared goals', category: 'Networking', priority: 'Medium', estMinutes: 30, completed: false, dueDate: due(3), notes: '' },
        { id: uid('chk'), title: `Invest 45 min in ${p.jobTitle} skill development`, category: 'Learning', priority: 'Medium', estMinutes: 45, completed: false, dueDate: due(4), notes: '' },
        { id: uid('chk'), title: `Write Week ${wk} journal reflection & Friday update`, category: 'Reflection', priority: 'Low', estMinutes: 20, completed: false, dueDate: due(5), notes: '' },
      ],
    };
  });
}

function makeLearning(p: Profile): LearningGoal[] {
  const t = tmplFor(p.department || 'General');
  const start = p.startDate || todayISO();
  return t.skills.map((s, idx) => ({
    id: uid('lrn'),
    skill: s.name,
    category: s.category,
    currentLevel: idx === 0 ? 2 : 1,
    targetLevel: 4,
    hoursLogged: 0,
    targetHours: idx < 2 ? 12 : 8,
    targetDate: dateOffset(start, (idx + 1) * 20),
    status: idx === 0 ? 'In Progress' : 'Planned',
    aiRecommended: true,
    resources: s.resources.map((r) => ({ id: uid('res'), title: r, completed: false })),
    notes: `Recommended for ${p.experienceLevel} ${p.jobTitle}.`,
  }));
}

function makeRoadmap(ws: Workspace): Next90Roadmap {
  const p = ws.profile;
  const focusSkill = ws.learningGoals.find((g) => g.currentLevel < g.targetLevel)?.skill || `Strategic ${p.department} Execution`;
  const growthFb = ws.feedback.find((f) => f.sentiment !== 'Positive')?.actionItem || 'Executive storytelling & stakeholder influence';
  return {
    generatedAt: new Date().toISOString(),
    headline: `Days 91–180 Career Acceleration Roadmap for ${p.jobTitle}`,
    vision: `Grow from a standout new hire at ${p.company} into a high-trust ${p.experienceLevel} leader shaping ${p.department} outcomes.`,
    targetCompetencies: [
      { name: focusSkill, currentStage: 'Developing', targetStage: 'Proficient', rationale: 'Closes your highest-value skill gap from Days 1–90.' },
      { name: growthFb, currentStage: 'Emerging', targetStage: 'Strong', rationale: 'Directly responds to your logged coaching feedback.' },
      { name: 'Strategic Influence & Sponsorship', currentStage: 'Building', targetStage: 'Advocating', rationale: 'Expands visibility beyond your immediate squad.' },
    ],
    horizons: [
      {
        id: 'h-91-120',
        range: 'Days 91–120',
        title: 'Deepen Ownership & Raise the Bar',
        color: '#2563EB',
        items: [
          { id: uid('rm'), title: `Own a quarterly OKR stream for ${p.department}`, category: 'Ownership', completed: false },
          { id: uid('rm'), title: `Close competency gap in: ${focusSkill}`, category: 'Skill Growth', completed: false },
          { id: uid('rm'), title: 'Send crisp bi-weekly metrics updates to leadership', category: 'Visibility', completed: false },
        ],
      },
      {
        id: 'h-121-150',
        range: 'Days 121–150',
        title: 'Multiply Impact Across Teams',
        color: '#0EA5E9',
        items: [
          { id: uid('rm'), title: 'Lead a cross-functional initiative spanning 2+ teams', category: 'Leadership', completed: false },
          { id: uid('rm'), title: 'Mentor a peer or improve onboarding docs', category: 'Mentorship', completed: false },
          { id: uid('rm'), title: `Act on feedback goal: ${growthFb}`, category: 'Feedback', completed: false },
        ],
      },
      {
        id: 'h-151-180',
        range: 'Days 151–180',
        title: 'Elevate Visibility & Chart Next Level',
        color: '#1E3A8A',
        items: [
          { id: uid('rm'), title: 'Present a 6-month strategic proposal to leadership', category: 'Strategy', completed: false },
          { id: uid('rm'), title: 'Cultivate a sponsor outside your reporting line', category: 'Sponsorship', completed: false },
          { id: uid('rm'), title: 'Review next-level career expectations with manager', category: 'Career', completed: false },
        ],
      },
    ],
  };
}

function makeWorkspace(profile: Profile): Workspace {
  const start = profile.startDate || todayISO();
  const today = todayISO();
  const ws: Workspace = {
    profile,
    plan: makePlan(profile),
    weeklyChecklists: makeChecklists(profile),
    tasks: [
      { id: uid('tsk'), title: `Confirm recurring 1:1 with ${profile.managerName || 'manager'}`, description: 'Share top 3 goals for your first month.', status: 'Todo', priority: 'High', category: 'Networking', phase: 1, dueDate: today, estMinutes: 20, completedAt: null },
      { id: uid('tsk'), title: `Review ${profile.company} strategy & quarterly OKRs`, description: 'List open questions for your manager sync.', status: 'In Progress', priority: 'High', category: 'Learning', phase: 1, dueDate: today, estMinutes: 45, completedAt: null },
      { id: uid('tsk'), title: `Verify core ${profile.department} tools & permissions`, description: 'Docs, analytics, repos, calendar & messaging.', status: 'Todo', priority: 'Medium', category: 'Admin', phase: 1, dueDate: dateOffset(today, 1), estMinutes: 30, completedAt: null },
    ],
    learningGoals: makeLearning(profile),
    stakeholders: [
      { id: uid('stk'), name: profile.managerName || 'Direct Manager', role: 'Hiring Manager', department: profile.department, relationship: 'Manager', cadence: 'Weekly', status: 'Building', lastMet: '', goal: 'Role clarity, feedback & priorities', notes: '' },
      { id: uid('stk'), name: profile.buddyName || 'Onboarding Buddy', role: 'Go-To Peer', department: profile.department, relationship: 'Peer', cadence: 'Weekly', status: 'Not Met', lastMet: '', goal: 'Team norms, tooling & shortcuts', notes: '' },
      { id: uid('stk'), name: 'Cross-Functional Lead', role: 'Adjacent Partner', department: 'Cross-Functional', relationship: 'Cross-Functional', cadence: 'Bi-weekly', status: 'Not Met', lastMet: '', goal: 'Shared dependencies & handoffs', notes: '' },
      { id: uid('stk'), name: 'Skip-Level Leader', role: 'Department Director', department: profile.department, relationship: 'Executive', cadence: 'Monthly', status: 'Not Met', lastMet: '', goal: 'Big-picture strategy & visibility', notes: '' },
    ],
    meetings: [
      { id: uid('mtg'), title: `Weekly 1:1 with ${profile.managerName || 'Manager'}`, type: 'Manager 1:1', attendee: profile.managerName || 'Manager', date: dateOffset(today, 2), time: '10:00', durationMinutes: 30, location: 'Video Call', reminder: '15 min before', status: 'Upcoming', agenda: ['Share progress highlights', 'Align on top priority', 'Open questions'], notes: '' },
      { id: uid('mtg'), title: 'Day 30 Onboarding Check-In', type: 'Milestone Review', attendee: profile.managerName || 'Manager', date: dateOffset(start, 29), time: '14:00', durationMinutes: 45, location: 'Conference Room / Video', reminder: '1 day before', status: 'Upcoming', agenda: ['Present Day 30 memo', 'Review early win impact', 'Confirm Phase 2 project'], notes: '' },
      { id: uid('mtg'), title: 'Day 60 Impact Review', type: 'Milestone Review', attendee: profile.managerName || 'Manager', date: dateOffset(start, 59), time: '14:00', durationMinutes: 45, location: 'Conference Room / Video', reminder: '1 day before', status: 'Upcoming', agenda: ['Review Phase 2 deliverables', 'Discuss feedback themes'], notes: '' },
      { id: uid('mtg'), title: 'Day 90 Performance Review', type: 'Milestone Review', attendee: profile.managerName || 'Manager', date: dateOffset(start, 89), time: '15:00', durationMinutes: 60, location: 'Video Call', reminder: '1 day before', status: 'Upcoming', agenda: ['Present 90-day summary', 'Finalize Days 91–180 roadmap'], notes: '' },
    ],
    journal: [],
    feedback: [],
    milestones: [
      { id: uid('ms'), title: 'First Visible Early Win', description: tmplFor(profile.department).earlyWins[0], type: 'Early Win', phase: 1, impactMetric: 'Saved team time / removed friction', visibility: 'Team', date: dateOffset(start, 18), achieved: false, isSystemMilestone: true },
      { id: uid('ms'), title: 'Day 30 Check-In Completed', description: 'Complete listening memo and confirm Phase 2 scope.', type: 'Milestone', phase: 1, impactMetric: 'Aligned scorecard', visibility: 'Manager', date: dateOffset(start, 30), achieved: false, isSystemMilestone: true },
      { id: uid('ms'), title: 'Core Phase 2 Deliverable Shipped', description: `Own an end-to-end ${profile.department} initiative.`, type: 'Early Win', phase: 2, impactMetric: 'Measured outcome vs baseline', visibility: 'Cross-Functional', date: dateOffset(start, 55), achieved: false, isSystemMilestone: true },
      { id: uid('ms'), title: 'Day 60 Impact Review', description: 'Mid-point calibration with manager.', type: 'Milestone', phase: 2, impactMetric: 'On-track rating', visibility: 'Manager', date: dateOffset(start, 60), achieved: false, isSystemMilestone: true },
      { id: uid('ms'), title: 'Day 90 Executive Summary & Graduation', description: 'Present quantified impact and Days 91–180 plan.', type: 'Milestone', phase: 3, impactMetric: 'Approved growth plan', visibility: 'Leadership', date: dateOffset(start, 90), achieved: false, isSystemMilestone: true },
    ],
    chatHistory: [
      {
        id: uid('msg'),
        role: 'assistant',
        source: 'builtin',
        timestamp: new Date().toISOString(),
        content: `Welcome to **First90**, ${profile.fullName.split(' ')[0] || 'there'}! 🎉\n\nI’ve built your personalized **30-60-90 day onboarding plan** for **${profile.jobTitle}** in **${profile.department}** at **${profile.company}**.\n\nAsk me anytime to prep for a 1:1, analyze your progress, recommend weekly focus items, or coach you through workplace challenges.`,
      },
    ],
    roadmap: null as unknown as Next90Roadmap,
  };
  ws.roadmap = makeRoadmap(ws);
  return ws;
}

function makeDemo(): { user: User & { passwordDigest: string; salt: string }; ws: Workspace } {
  const today = todayISO();
  const startDate = dateOffset(today, -33);
  const profile: Profile = {
    fullName: 'Maya Lin',
    email: DEMO_EMAIL,
    jobTitle: 'Senior Product Designer',
    department: 'Design',
    company: 'CloudScale',
    industry: 'B2B Cloud SaaS',
    companySize: 'Growth (100–500)',
    experienceLevel: 'Senior',
    startDate,
    workMode: 'Hybrid',
    managerName: 'David Park',
    managerEmail: 'david.park@cloudscale.io',
    buddyName: 'Sofia Alvarez',
    weeklyFocusHours: 6,
    bio: 'Leading core workflow and design-system quality for CloudScale’s enterprise observability suite.',
    primaryGoals: ['Ship a visible early win', 'Build cross-functional trust', 'Influence Q2 product strategy'],
    onboardingComplete: true,
  };
  const ws = makeWorkspace(profile);
  ws.plan.phases[0].objectives.forEach((o) => { o.completed = true; });
  ws.plan.phases[1].objectives[0].completed = true;
  ws.weeklyChecklists.forEach((w) => {
    if (w.weekNumber <= 4) w.items.forEach((it) => { it.completed = true; });
    else if (w.weekNumber === 5) {
      w.items[0].completed = true;
      w.items[1].completed = true;
    }
  });
  ws.tasks = [
    { id: uid('tsk'), title: 'Share Billing Flow interactive prototype with Engineering', description: 'Walk through edge cases before sprint kickoff.', status: 'Todo', priority: 'High', category: 'Execution', phase: 2, dueDate: today, estMinutes: 45, completedAt: null },
    { id: uid('tsk'), title: 'Prepare Day 34 progress update for 1:1 with David', description: 'Highlight heuristic audit adoption and prototype timeline.', status: 'In Progress', priority: 'High', category: 'Meeting Prep', phase: 2, dueDate: today, estMinutes: 25, completedAt: null },
    { id: uid('tsk'), title: 'Complete WCAG AA contrast audit on DataTable component', description: 'Review badge tokens with Sofia.', status: 'Todo', priority: 'Medium', category: 'Learning', phase: 2, dueDate: dateOffset(today, 1), estMinutes: 40, completedAt: null },
    { id: uid('tsk'), title: 'Publish Day 30 UX Heuristic Report in Notion', description: 'Shared 8 prioritized usability wins with Product & Eng.', status: 'Done', priority: 'High', category: 'Execution', phase: 1, dueDate: dateOffset(today, -5), estMinutes: 90, completedAt: dateOffset(today, -5) },
    { id: uid('tsk'), title: 'Complete design system token onboarding workshop', description: 'Paired with Sofia on Figma variables.', status: 'Done', priority: 'Medium', category: 'Learning', phase: 1, dueDate: dateOffset(today, -12), estMinutes: 60, completedAt: dateOffset(today, -12) },
    { id: uid('tsk'), title: 'Run Day 30 alignment check-in with David Park', description: 'Green-lit Phase 2 Alerts Redesign ownership.', status: 'Done', priority: 'High', category: 'Meeting Prep', phase: 1, dueDate: dateOffset(today, -4), estMinutes: 45, completedAt: dateOffset(today, -4) },
  ];
  ws.learningGoals[0].currentLevel = 4; ws.learningGoals[0].hoursLogged = 9.5; ws.learningGoals[0].status = 'Completed';
  ws.learningGoals[0].resources.forEach((r) => { r.completed = true; });
  ws.learningGoals[1].currentLevel = 3; ws.learningGoals[1].hoursLogged = 6.5; ws.learningGoals[1].status = 'In Progress';
  ws.learningGoals[2].currentLevel = 3; ws.learningGoals[2].hoursLogged = 5; ws.learningGoals[2].status = 'In Progress';
  ws.stakeholders = [
    { id: uid('stk'), name: 'David Park', role: 'Head of Design', department: 'Design', relationship: 'Manager', cadence: 'Weekly', status: 'Strong Ally', lastMet: dateOffset(today, -4), goal: 'Scope calibration & sponsorship', notes: 'Values clear KPI linkage.' },
    { id: uid('stk'), name: 'Sofia Alvarez', role: 'Design Systems Lead', department: 'Design', relationship: 'Mentor', cadence: 'Weekly', status: 'Strong Ally', lastMet: dateOffset(today, -2), goal: 'Token governance & accessibility', notes: 'Great pairing partner.' },
    { id: uid('stk'), name: 'Marcus Chen', role: 'Senior Product Manager', department: 'Product', relationship: 'Cross-Functional', cadence: 'Weekly', status: 'Strong Ally', lastMet: dateOffset(today, -3), goal: 'Roadmap & launch KPIs', notes: 'Co-authoring Phase 2 brief.' },
    { id: uid('stk'), name: 'Priya Nair', role: 'Frontend Tech Lead', department: 'Engineering', relationship: 'Cross-Functional', cadence: 'Weekly', status: 'Building', lastMet: dateOffset(today, -6), goal: 'Component architecture & polish', notes: 'Fast PR previews.' },
    { id: uid('stk'), name: 'Jordan Lee', role: 'VP of Customer Success', department: 'Customer Success', relationship: 'Executive', cadence: 'Monthly', status: 'Intro Scheduled', lastMet: '', goal: 'Enterprise adoption blockers', notes: '' },
  ];
  ws.journal = [
    { id: uid('jrn'), weekNumber: 5, date: dateOffset(startDate, 33), wins: 'Shipped interactive Alerts Triage v1 prototype and aligned PM + Eng.', learnings: 'Early prototype critiques cut rework sharply.', challenges: 'Contrast gaps in legacy badge tokens.', nextFocus: 'Run 5 usability tests.', confidence: 5, energy: 5, aiPolished: '' },
    { id: uid('jrn'), weekNumber: 4, date: dateOffset(startDate, 27), wins: 'Presented Day 30 UX Heuristic Report; 6 of 8 items queued.', learnings: 'Framing UX fixes around support volume wins executive buy-in.', challenges: 'Keeping memos concise.', nextFocus: 'Kick off Alerts Triage redesign.', confidence: 4, energy: 4, aiPolished: '### Week 4 Executive Impact Summary\n- **Key Impact:** Delivered Day 30 UX Heuristic Report with 75% backlog adoption.\n- **Insight:** Connecting UX to support deflection accelerates buy-in.' },
    { id: uid('jrn'), weekNumber: 3, date: dateOffset(startDate, 20), wins: 'Fixed 3 navigation polish bugs and documented button states.', learnings: 'Annotated interaction specs speed up Eng.', challenges: 'Sprint freeze coordination.', nextFocus: 'Draft Day 30 report.', confidence: 4, energy: 5, aiPolished: '' },
    { id: uid('jrn'), weekNumber: 2, date: dateOffset(startDate, 13), wins: 'Completed 5 listening chats and shadowed 2 customer calls.', learnings: 'Users bounce between logs and alert rules.', challenges: 'Listening before redesigning.', nextFocus: 'Pick one quick win.', confidence: 3, energy: 4, aiPolished: '' },
    { id: uid('jrn'), weekNumber: 1, date: dateOffset(startDate, 6), wins: 'Finished setup early and mapped observability flows.', learnings: 'Learned live alert escalation.', challenges: 'Internal acronyms.', nextFocus: 'Start stakeholder chats.', confidence: 3, energy: 4, aiPolished: '' },
  ];
  ws.feedback = [
    { id: uid('fb'), date: dateOffset(today, -4), source: 'David Park (Manager)', category: 'Recognition', sentiment: 'Positive', checkpoint: 'Day 30', title: 'Exceptional clarity in Day 30 Heuristic Memo', notes: 'Prioritized effortlessly by customer pain and effort.', actionItem: 'Present top 3 insights at Design All-Hands', resolved: true },
    { id: uid('fb'), date: dateOffset(today, -4), source: 'David Park (Manager)', category: 'Growth Area', sentiment: 'Constructive', checkpoint: 'Day 30', title: 'Share work-in-progress even earlier in Slack', notes: 'Post rough sketches for faster alignment.', actionItem: 'Post rough Loom updates twice weekly', resolved: false },
    { id: uid('fb'), date: dateOffset(today, -6), source: 'Marcus Chen (PM)', category: 'Strength', sentiment: 'Positive', checkpoint: 'Ongoing', title: 'Strong business & metric framing', notes: 'Connected flows directly to MTTR and ticket deflection.', actionItem: '', resolved: true },
  ];
  ws.milestones = [
    { id: uid('ms'), title: 'Shipped 3 Navigation Quick-Win Fixes', description: 'Resolved breadcrumb, filter reset, and tooltip bugs.', type: 'Early Win', phase: 1, impactMetric: 'Closed 3 UX bugs in Week 3', visibility: 'Team', date: dateOffset(startDate, 19), achieved: true, isSystemMilestone: false },
    { id: uid('ms'), title: 'Day 30 UX Heuristic Report Adopted', description: '6 of 8 recommendations accepted into Q2 backlog.', type: 'Early Win', phase: 1, impactMetric: '75% roadmap adoption rate', visibility: 'Leadership', date: dateOffset(startDate, 27), achieved: true, isSystemMilestone: false },
    { id: uid('ms'), title: 'Day 30 Check-In Completed', description: 'Strong alignment with David Park; Phase 2 green-lit.', type: 'Milestone', phase: 1, impactMetric: 'Exceeding ramp expectations', visibility: 'Manager', date: dateOffset(startDate, 29), achieved: true, isSystemMilestone: true },
    { id: uid('ms'), title: 'Alerts Triage Redesign Shipped', description: 'End-to-end redesign with telemetry.', type: 'Early Win', phase: 2, impactMetric: 'Target: −25% time-to-acknowledge', visibility: 'Cross-Functional', date: dateOffset(startDate, 56), achieved: false, isSystemMilestone: true },
    { id: uid('ms'), title: 'Day 60 Impact Review', description: 'Mid-point calibration with David Park.', type: 'Milestone', phase: 2, impactMetric: 'On-track across all 5 pillars', visibility: 'Manager', date: dateOffset(startDate, 60), achieved: false, isSystemMilestone: true },
    { id: uid('ms'), title: 'Day 90 Executive Summary & Roadmap', description: 'Present quantified 90-day outcomes.', type: 'Milestone', phase: 3, impactMetric: 'Approved next-90 plan', visibility: 'Leadership', date: dateOffset(startDate, 90), achieved: false, isSystemMilestone: true },
  ];
  ws.chatHistory = [
    { id: uid('msg'), role: 'assistant', source: 'builtin', timestamp: new Date().toISOString(), content: `Welcome to **First90**, Maya! You’re on **Day ${dayNumberFromStart(startDate)} of 90** at **CloudScale**.\n\nPhase 1 is complete, your **Day 30 UX Heuristic Report** earned 75% roadmap adoption, and your confidence grew from **3 → 5**. Ask me to prep your next 1:1, analyze progress, or plan your week!` },
  ];
  ws.roadmap = makeRoadmap(ws);
  const user: User & { passwordDigest: string; salt: string } = {
    id: 'user_demo_maya',
    email: DEMO_EMAIL,
    createdAt: new Date(Date.now() - 33 * 86400000).toISOString(),
    onboardingComplete: true,
    isDemo: true,
    aiSettings: { provider: 'builtin', model: 'first90-core-v1', hasApiKey: false },
    salt: 'demo',
    passwordDigest: '',
  };
  return { user, ws };
}

function loadDb(): LocalDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalDb;
      if (parsed?.users && parsed?.workspaces) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  const { user, ws } = makeDemo();
  const db: LocalDb = { users: { [user.id]: user }, workspaces: { [user.id]: ws }, activeUserId: null };
  saveDb(db);
  return db;
}

function saveDb(db: LocalDb) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore quota errors
  }
}

function safeUser(u: User & { passwordDigest?: string; salt?: string }): User {
  const { passwordDigest: _d, salt: _s, ...rest } = u;
  return rest;
}

function calcMetrics(ws: Workspace): Metrics {
  const p = ws.profile;
  const dayNumber = dayNumberFromStart(p.startDate);
  const currentWeek = Math.max(1, Math.min(12, Math.ceil(dayNumber / 7)));
  const currentPhase = dayNumber <= 30 ? 1 : dayNumber <= 60 ? 2 : 3;
  const allChecks = ws.weeklyChecklists.flatMap((w) => w.items);
  const doneChecks = allChecks.filter((i) => i.completed).length;
  const checklistPct = allChecks.length ? Math.round((doneChecks / allChecks.length) * 100) : 0;
  const completedTasks = ws.tasks.filter((t) => t.status === 'Done').length;
  const taskPct = ws.tasks.length ? Math.round((completedTasks / ws.tasks.length) * 100) : 0;
  const phases = ws.plan.phases.map((ph) => {
    const objsDone = ph.objectives.filter((o) => o.completed).length;
    const wkItems = ws.weeklyChecklists.filter((w) => w.phase === ph.number).flatMap((w) => w.items);
    const wkDone = wkItems.filter((i) => i.completed).length;
    const tot = ph.objectives.length + wkItems.length;
    return {
      number: ph.number,
      range: ph.range,
      title: ph.title,
      color: ph.color,
      objectivesDone: objsDone,
      objectivesTotal: ph.objectives.length,
      checklistDone: wkDone,
      checklistTotal: wkItems.length,
      percent: tot ? Math.round(((objsDone + wkDone) / tot) * 100) : 0,
    };
  });
  const totalLearningHours = ws.learningGoals.reduce((a, g) => a + (Number(g.hoursLogged) || 0), 0);
  const learningProgressPct = ws.learningGoals.length
    ? Math.round((ws.learningGoals.reduce((a, g) => a + Math.min(1, g.currentLevel / Math.max(1, g.targetLevel)), 0) / ws.learningGoals.length) * 100)
    : 0;
  const connectedStakeholders = ws.stakeholders.filter((s) => s.status === 'Building' || s.status === 'Strong Ally').length;
  const networkingPct = ws.stakeholders.length ? Math.round((connectedStakeholders / ws.stakeholders.length) * 100) : 0;
  const achievedMilestones = ws.milestones.filter((m) => m.achieved).length;
  const earlyWinsCount = ws.milestones.filter((m) => m.type === 'Early Win' && m.achieved).length;
  const milestonePct = ws.milestones.length ? Math.round((achievedMilestones / ws.milestones.length) * 100) : 0;
  const positiveFeedback = ws.feedback.filter((f) => f.sentiment === 'Positive').length;
  const resolvedFeedback = ws.feedback.filter((f) => f.resolved).length;
  const feedbackScore = ws.feedback.length ? Math.min(100, Math.round(((positiveFeedback + resolvedFeedback) / (ws.feedback.length * 1.6)) * 100)) : 65;
  const sortedJournal = [...ws.journal].sort((a, b) => a.weekNumber - b.weekNumber);
  const avgConfidence = sortedJournal.length ? Number((sortedJournal.reduce((a, j) => a + (j.confidence || 3), 0) / sortedJournal.length).toFixed(1)) : 0;
  const overallScore = Math.min(100, Math.round(checklistPct * 0.3 + taskPct * 0.2 + learningProgressPct * 0.15 + networkingPct * 0.15 + milestonePct * 0.2));
  const catMap: Record<string, number> = {};
  ws.tasks.forEach((t) => { catMap[t.category || 'Execution'] = (catMap[t.category || 'Execution'] || 0) + 1; });

  return {
    dayNumber,
    currentWeek,
    currentPhase,
    overallScore,
    checklistPct,
    completedCheckItems: doneChecks,
    totalCheckItems: allChecks.length,
    taskPct,
    completedTasks,
    totalTasks: ws.tasks.length,
    overdueTasks: ws.tasks.filter((t) => t.status !== 'Done' && t.dueDate && t.dueDate < todayISO()).length,
    learningProgressPct,
    totalLearningHours,
    connectedStakeholders,
    totalStakeholders: ws.stakeholders.length,
    networkingPct,
    achievedMilestones,
    totalMilestones: ws.milestones.length,
    earlyWinsCount,
    milestonePct,
    positiveFeedback,
    totalFeedback: ws.feedback.length,
    openFeedbackActions: ws.feedback.filter((f) => !f.resolved && f.actionItem).length,
    feedbackScore,
    avgConfidence,
    streak: Math.max(completedTasks ? Math.min(14, Math.max(1, completedTasks)) : 0, sortedJournal.length * 2),
    upcomingMeetingsCount: ws.meetings.filter((m) => m.status === 'Upcoming' && m.date >= todayISO()).length,
    phases,
    weeklyVelocity: ws.weeklyChecklists.map((w) => {
      const done = w.items.filter((i) => i.completed).length;
      const j = sortedJournal.find((e) => e.weekNumber === w.weekNumber);
      return { week: `W${w.weekNumber}`, weekNumber: w.weekNumber, completed: done, total: w.items.length, percent: w.items.length ? Math.round((done / w.items.length) * 100) : 0, confidence: j ? j.confidence : null, energy: j ? j.energy : null };
    }),
    categoryBreakdown: Object.entries(catMap).map(([name, value]) => ({ name, value })),
  };
}

function calcSummary(ws: Workspace, m: Metrics): ExecutiveSummary {
  const wins = ws.milestones.filter((ms) => ms.achieved);
  const pillars = [
    { name: 'Execution & Delivery', score: Math.round(m.checklistPct * 0.6 + m.taskPct * 0.4), benchmark: 75 },
    { name: 'Learning & Ramp', score: m.learningProgressPct, benchmark: 70 },
    { name: 'Relationships & Trust', score: m.networkingPct, benchmark: 75 },
    { name: 'Visibility & Early Wins', score: m.milestonePct, benchmark: 65 },
    { name: 'Feedback Integration', score: m.feedbackScore, benchmark: 70 },
  ];
  const strongest = [...pillars].sort((a, b) => b.score - a.score)[0];
  const watch = [...pillars].sort((a, b) => a.score - b.score)[0];
  return {
    generatedAt: new Date().toISOString(),
    dayNumber: m.dayNumber,
    overallScore: m.overallScore,
    pillars,
    executiveNarrative: `By Day ${m.dayNumber} of 90 as ${ws.profile.jobTitle} (${ws.profile.experienceLevel}) in ${ws.profile.department} at ${ws.profile.company}, readiness stands at ${m.overallScore}%. ${wins.length} milestone(s) delivered, ${m.completedCheckItems}/${m.totalCheckItems} weekly actions done, and ${m.connectedStakeholders}/${m.totalStakeholders} stakeholders engaged. Strongest pillar: ${strongest.name} (${strongest.score}%); next lever: ${watch.name} (${watch.score}%).`,
    topAccomplishments: wins.map((w) => ({ title: w.title, impactMetric: w.impactMetric, phase: w.phase, visibility: w.visibility })),
    positiveThemes: ws.feedback.filter((f) => f.sentiment === 'Positive').map((f) => f.title),
    growthThemes: ws.feedback.filter((f) => f.sentiment !== 'Positive').map((f) => f.title),
    talkingPoints: [
      `Highlight ${wins.length ? wins.slice(0, 2).map((w) => `"${w.title}"`).join(' and ') : 'your early learning ramp'}.`,
      `Share ${m.completedCheckItems} checklist items finished and ${m.totalLearningHours}h of deliberate learning.`,
      'Confirm scope, success metrics, and top priorities for the next phase.',
      'Align on your Days 91–180 career growth roadmap.',
    ],
    risksAndRecommendations: [
      m.overdueTasks > 0 ? `Clear ${m.overdueTasks} overdue daily task(s) to maintain momentum.` : 'Execution rhythm is healthy — protect deep work blocks.',
      m.networkingPct < 60 ? 'Schedule 2 stakeholder coffee chats this week.' : 'Strong stakeholder coverage across your team.',
    ],
    metrics: m,
  };
}

function payload(db: LocalDb, userId: string): AppStatePayload {
  const user = db.users[userId];
  const workspace = db.workspaces[userId];
  if (!user || !workspace) throw new Error('Please sign in to continue.');
  const metrics = calcMetrics(workspace);
  const summary = calcSummary(workspace, metrics);
  return { user: safeUser(user), workspace, metrics, summary, token: `local_${userId}` };
}

function requireActive(): { db: LocalDb; userId: string; ws: Workspace } {
  const db = loadDb();
  const userId = db.activeUserId;
  if (!userId || !db.users[userId] || !db.workspaces[userId]) {
    throw new Error('Please sign in to access your workspace.');
  }
  return { db, userId, ws: db.workspaces[userId] };
}

function mentorReply(message: string, ws: Workspace, m: Metrics): string {
  const q = message.toLowerCase();
  const p = ws.profile;
  const first = p.fullName.split(' ')[0] || 'there';
  const openTasks = ws.tasks.filter((t) => t.status !== 'Done');
  const unmet = ws.stakeholders.filter((s) => s.status === 'Not Met' || s.status === 'Intro Scheduled');
  const activeWk = ws.weeklyChecklists.find((w) => w.weekNumber === m.currentWeek);
  const wins = ws.milestones.filter((ms) => ms.achieved);

  if (q.includes('1:1') || q.includes('meeting') || q.includes('prep') || q.includes('manager')) {
    return `Here’s a crisp agenda for your next 1:1 with **${p.managerName || 'your manager'}**:\n\n- **Progress Snapshot:** Day **${m.dayNumber}/90**, **${m.overallScore}% readiness**, ${m.completedCheckItems}/${m.totalCheckItems} weekly items complete.\n- **Wins:** ${wins.length ? `Highlight **${wins[0].title}** (${wins[0].impactMetric}).` : `Share learnings from Week ${m.currentWeek}.`}\n- **Priority Check:** Confirm *${openTasks[0]?.title || 'your core deliverable'}* is still the highest-leverage focus.\n- **Coaching Question:** *"What’s one habit I can sharpen this week to excel as a ${p.experienceLevel} ${p.jobTitle}?"*`;
  }
  if (q.includes('progress') || q.includes('analyze') || q.includes('risk') || q.includes('score')) {
    return `**Progress Analysis — Day ${m.dayNumber}/90**\n\n- **Readiness Score:** **${m.overallScore}%**\n- **Wins & Coverage:** ${m.earlyWinsCount} early win(s), ${m.connectedStakeholders}/${m.totalStakeholders} stakeholders engaged, ${m.totalLearningHours}h learning logged.\n- **Next Lever:** ${m.overdueTasks ? `Clear **${m.overdueTasks} overdue task(s)** first.` : unmet.length ? `Book a 20-min chat with **${unmet[0].name}**.` : `Quantify metrics for your next milestone check-in.`}`;
  }
  if (q.includes('week') || q.includes('focus') || q.includes('activit')) {
    const items = (activeWk?.items || []).filter((i) => !i.completed).slice(0, 3);
    return `**Recommended Focus — Week ${m.currentWeek} (${activeWk?.title || 'Core Execution'})**\n\n${items.length ? items.map((i, idx) => `${idx + 1}. **${i.title}** *(${i.category} · ~${i.estMinutes}m)*`).join('\n') : '- Week complete! Capture a reflection in your Weekly Journal.'}\n\nSend a brief 3-bullet Friday update (*Shipped · Learned · Next*) to **${p.managerName || 'your manager'}**.`;
  }
  if (q.includes('win') || q.includes('impact')) {
    return `**Tailored Early Win Ideas for ${p.jobTitle} at ${p.company}:**\n\n${tmplFor(p.department).earlyWins.map((w, i) => `${i + 1}. ${w}`).join('\n')}`;
  }
  return `Great question, ${first}! On **Day ${m.dayNumber}/90** (**${m.overallScore}% readiness**), focus on **${activeWk?.title || 'your core plan'}**${openTasks[0] ? `, starting with *"${openTasks[0].title}"*` : ''}. Ask me to *prep your 1:1*, *analyze progress*, *suggest Week ${m.currentWeek} activities*, or *draft your check-in summary*.`;
}

export const localApi = {
  health: async () => ({ status: 'ok', service: 'First90 Browser Workspace', environment: 'static' }),
  me: async () => {
    const { db, userId } = requireActive();
    return payload(db, userId);
  },
  demo: async () => {
    const db = loadDb();
    let demoUser = Object.values(db.users).find((u) => u.email === DEMO_EMAIL);
    if (!demoUser) {
      const created = makeDemo();
      db.users[created.user.id] = created.user;
      db.workspaces[created.user.id] = created.ws;
      demoUser = created.user;
    }
    db.activeUserId = demoUser.id;
    saveDb(db);
    return payload(db, demoUser.id);
  },
  login: async (body: { email: string; password: string }) => {
    const db = loadDb();
    const email = body.email.trim().toLowerCase();
    const u = Object.values(db.users).find((x) => x.email.toLowerCase() === email);
    if (!u) throw new Error('Account not found in this browser. Try "Create Account" or "Try Live Demo Workspace".');
    if (u.isDemo) {
      if (body.password !== 'DemoFirst90!') throw new Error('Invalid email or password.');
    } else {
      const digest = await digestPassword(body.password, u.salt);
      if (digest !== u.passwordDigest) throw new Error('Invalid email or password.');
    }
    db.activeUserId = u.id;
    saveDb(db);
    return payload(db, u.id);
  },
  register: async (body: Record<string, unknown>) => {
    const db = loadDb();
    const fullName = String(body.fullName || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (fullName.length < 2) throw new Error('Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Please enter a valid email address.');
    if (password.length < 6) throw new Error('Password must be at least 6 characters.');
    if (Object.values(db.users).some((x) => x.email.toLowerCase() === email)) {
      throw new Error('An account with this email already exists.');
    }
    const id = uid('usr');
    const salt = uid('s');
    const passwordDigest = await digestPassword(password, salt);
    const profile: Profile = {
      fullName,
      email,
      jobTitle: String(body.jobTitle || '').trim() || 'Product Analyst',
      department: String(body.department || '').trim() || 'General',
      company: String(body.company || '').trim() || 'Acme Corp',
      industry: String(body.industry || '').trim() || 'Technology',
      companySize: String(body.companySize || '').trim() || 'Growth (100–500)',
      experienceLevel: String(body.experienceLevel || '').trim() || 'Mid-Level',
      startDate: String(body.startDate || '') || todayISO(),
      workMode: String(body.workMode || 'Hybrid'),
      managerName: String(body.managerName || '').trim() || 'Your Manager',
      managerEmail: '',
      buddyName: String(body.buddyName || '').trim(),
      weeklyFocusHours: 5,
      bio: '',
      primaryGoals: ['Build role clarity', 'Ship an early win', 'Connect with stakeholders'],
      onboardingComplete: true,
    };
    db.users[id] = {
      id,
      email,
      createdAt: new Date().toISOString(),
      onboardingComplete: true,
      aiSettings: { provider: 'builtin', model: 'first90-core-v1', hasApiKey: false },
      salt,
      passwordDigest,
    };
    db.workspaces[id] = makeWorkspace(profile);
    db.activeUserId = id;
    saveDb(db);
    return payload(db, id);
  },
  logout: async () => {
    const db = loadDb();
    db.activeUserId = null;
    saveDb(db);
    return { ok: true };
  },
  updateProfile: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const { regeneratePlan, ...updates } = body;
    Object.assign(ws.profile, updates);
    if (regeneratePlan) {
      ws.plan = makePlan(ws.profile);
      ws.weeklyChecklists = makeChecklists(ws.profile);
      ws.learningGoals = makeLearning(ws.profile);
      ws.roadmap = makeRoadmap(ws);
    }
    saveDb(db);
    return payload(db, userId);
  },
  updateAiSettings: async (body: { provider: string; model?: string }) => {
    const { db, userId } = requireActive();
    db.users[userId].aiSettings = {
      provider: 'builtin',
      model: body.model || 'first90-core-v1',
      hasApiKey: false,
    };
    saveDb(db);
    return { user: safeUser(db.users[userId]) };
  },
  regeneratePlan: async (includeChecklists = true) => {
    const { db, userId, ws } = requireActive();
    ws.plan = makePlan(ws.profile);
    if (includeChecklists) ws.weeklyChecklists = makeChecklists(ws.profile);
    ws.roadmap = makeRoadmap(ws);
    saveDb(db);
    return payload(db, userId);
  },
  toggleObjective: async (objectiveId: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    for (const ph of ws.plan.phases) {
      const o = ph.objectives.find((x) => x.id === objectiveId);
      if (o) Object.assign(o, body);
    }
    saveDb(db);
    return payload(db, userId);
  },
  addObjective: async (phaseNumber: number, body: { text: string; kpi?: string }) => {
    const { db, userId, ws } = requireActive();
    const ph = ws.plan.phases.find((p) => p.number === phaseNumber);
    if (ph) ph.objectives.push({ id: uid('obj'), text: body.text, kpi: body.kpi || 'In progress', completed: false });
    saveDb(db);
    return payload(db, userId);
  },
  deleteObjective: async (objectiveId: string) => {
    const { db, userId, ws } = requireActive();
    ws.plan.phases.forEach((p) => { p.objectives = p.objectives.filter((o) => o.id !== objectiveId); });
    saveDb(db);
    return payload(db, userId);
  },
  addChecklistItem: async (weekNumber: number, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const w = ws.weeklyChecklists.find((x) => x.weekNumber === weekNumber);
    if (w) {
      w.items.push({
        id: uid('chk'),
        title: String(body.title || ''),
        category: String(body.category || 'Execution'),
        priority: (body.priority as 'High' | 'Medium' | 'Low') || 'Medium',
        estMinutes: Number(body.estMinutes) || 30,
        completed: false,
        dueDate: String(body.dueDate || todayISO()),
        notes: String(body.notes || ''),
      });
    }
    saveDb(db);
    return payload(db, userId);
  },
  updateChecklistItem: async (weekNumber: number, itemId: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const it = ws.weeklyChecklists.find((x) => x.weekNumber === weekNumber)?.items.find((i) => i.id === itemId);
    if (it) Object.assign(it, body);
    saveDb(db);
    return payload(db, userId);
  },
  deleteChecklistItem: async (weekNumber: number, itemId: string) => {
    const { db, userId, ws } = requireActive();
    const w = ws.weeklyChecklists.find((x) => x.weekNumber === weekNumber);
    if (w) w.items = w.items.filter((i) => i.id !== itemId);
    saveDb(db);
    return payload(db, userId);
  },
  aiSuggestChecklistItem: async (weekNumber: number) => {
    const { db, userId, ws } = requireActive();
    const w = ws.weeklyChecklists.find((x) => x.weekNumber === weekNumber);
    if (w) {
      w.items.push({
        id: uid('chk'),
        title: `Share a 3-bullet Week ${weekNumber} async update with ${ws.profile.managerName || 'your manager'}`,
        category: 'Networking',
        priority: 'Medium',
        estMinutes: 15,
        completed: false,
        dueDate: todayISO(),
        notes: 'AI-recommended activity',
      });
    }
    saveDb(db);
    return payload(db, userId);
  },
  addTask: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    ws.tasks.unshift({
      id: uid('tsk'),
      title: String(body.title || '').trim(),
      description: String(body.description || ''),
      status: (body.status as TaskItem['status']) || 'Todo',
      priority: (body.priority as TaskItem['priority']) || 'Medium',
      category: String(body.category || 'Execution'),
      phase: Number(body.phase) || 1,
      dueDate: String(body.dueDate || todayISO()),
      estMinutes: Number(body.estMinutes) || 30,
      completedAt: body.status === 'Done' ? todayISO() : null,
    });
    saveDb(db);
    return payload(db, userId);
  },
  updateTask: async (id: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const t = ws.tasks.find((x) => x.id === id);
    if (t) {
      Object.assign(t, body);
      if (body.status === 'Done') t.completedAt = todayISO();
      else if (body.status) t.completedAt = null;
    }
    saveDb(db);
    return payload(db, userId);
  },
  deleteTask: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.tasks = ws.tasks.filter((t) => t.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  addLearning: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    ws.learningGoals.unshift({
      id: uid('lrn'),
      skill: String(body.skill || ''),
      category: String(body.category || 'Core'),
      currentLevel: Number(body.currentLevel) || 1,
      targetLevel: Number(body.targetLevel) || 4,
      hoursLogged: Number(body.hoursLogged) || 0,
      targetHours: Number(body.targetHours) || 10,
      targetDate: String(body.targetDate || todayISO()),
      status: (body.status as LearningGoal['status']) || 'In Progress',
      aiRecommended: false,
      resources: Array.isArray(body.resources) ? body.resources.map((r) => ({ id: uid('res'), title: String(r), completed: false })) : [],
      notes: String(body.notes || ''),
    });
    saveDb(db);
    return payload(db, userId);
  },
  updateLearning: async (id: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const g = ws.learningGoals.find((x) => x.id === id);
    if (g) {
      Object.assign(g, body);
      if (g.currentLevel >= g.targetLevel) g.status = 'Completed';
    }
    saveDb(db);
    return payload(db, userId);
  },
  deleteLearning: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.learningGoals = ws.learningGoals.filter((x) => x.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  aiRecommendLearning: async () => {
    const { db, userId, ws } = requireActive();
    ws.learningGoals.push({
      id: uid('lrn'),
      skill: 'Executive Storytelling & Brief Writing',
      category: 'Leadership',
      currentLevel: 1,
      targetLevel: 4,
      hoursLogged: 0,
      targetHours: 8,
      targetDate: dateOffset(todayISO(), 30),
      status: 'Planned',
      aiRecommended: true,
      resources: [{ id: uid('res'), title: '3-bullet weekly update template', completed: false }],
      notes: `Recommended for ${ws.profile.jobTitle}.`,
    });
    saveDb(db);
    return payload(db, userId);
  },
  addMeeting: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    ws.meetings.push({
      id: uid('mtg'),
      title: String(body.title || ''),
      type: (body.type as Meeting['type']) || 'Manager 1:1',
      attendee: String(body.attendee || ws.profile.managerName || 'Manager'),
      date: String(body.date || todayISO()),
      time: String(body.time || '10:00'),
      durationMinutes: Number(body.durationMinutes) || 30,
      location: String(body.location || 'Video Call'),
      reminder: String(body.reminder || '15 min before'),
      status: 'Upcoming',
      agenda: Array.isArray(body.agenda) ? body.agenda.map(String) : ['Share progress', 'Align on priorities'],
      notes: String(body.notes || ''),
    });
    ws.meetings.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    saveDb(db);
    return payload(db, userId);
  },
  updateMeeting: async (id: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const m = ws.meetings.find((x) => x.id === id);
    if (m) Object.assign(m, body);
    saveDb(db);
    return payload(db, userId);
  },
  deleteMeeting: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.meetings = ws.meetings.filter((x) => x.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  addStakeholder: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    ws.stakeholders.push({
      id: uid('stk'),
      name: String(body.name || ''),
      role: String(body.role || 'Partner'),
      department: String(body.department || ws.profile.department),
      relationship: (body.relationship as Stakeholder['relationship']) || 'Peer',
      cadence: (body.cadence as Stakeholder['cadence']) || 'Bi-weekly',
      status: (body.status as Stakeholder['status']) || 'Not Met',
      lastMet: String(body.lastMet || ''),
      goal: String(body.goal || ''),
      notes: String(body.notes || ''),
    });
    saveDb(db);
    return payload(db, userId);
  },
  updateStakeholder: async (id: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const s = ws.stakeholders.find((x) => x.id === id);
    if (s) Object.assign(s, body);
    saveDb(db);
    return payload(db, userId);
  },
  deleteStakeholder: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.stakeholders = ws.stakeholders.filter((x) => x.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  saveJournal: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const weekNumber = Number(body.weekNumber) || 1;
    const entry: JournalEntry = {
      id: uid('jrn'),
      weekNumber,
      date: String(body.date || todayISO()),
      wins: String(body.wins || ''),
      learnings: String(body.learnings || ''),
      challenges: String(body.challenges || ''),
      nextFocus: String(body.nextFocus || ''),
      confidence: Math.max(1, Math.min(5, Number(body.confidence) || 4)),
      energy: Math.max(1, Math.min(5, Number(body.energy) || 4)),
      aiPolished: '',
    };
    const idx = ws.journal.findIndex((j) => j.weekNumber === weekNumber);
    if (idx >= 0) ws.journal[idx] = { ...ws.journal[idx], ...entry, id: ws.journal[idx].id };
    else ws.journal.push(entry);
    ws.journal.sort((a, b) => b.weekNumber - a.weekNumber);
    saveDb(db);
    return payload(db, userId);
  },
  deleteJournal: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.journal = ws.journal.filter((j) => j.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  polishJournal: async (id: string) => {
    const { db, userId, ws } = requireActive();
    const j = ws.journal.find((x) => x.id === id);
    const polished = j
      ? `### Week ${j.weekNumber} Executive Impact Summary\n- **Key Wins:** ${j.wins || 'Steady onboarding momentum.'}\n${j.learnings ? `- **Insights:** ${j.learnings}\n` : ''}${j.nextFocus ? `- **Next Week:** ${j.nextFocus}\n` : ''}- **Signal:** ${j.confidence}/5 confidence · ${j.energy}/5 energy.`
      : '';
    if (j) j.aiPolished = polished;
    saveDb(db);
    return { ...payload(db, userId), polished, source: 'builtin' };
  },
  addFeedback: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    ws.feedback.unshift({
      id: uid('fb'),
      date: String(body.date || todayISO()),
      source: String(body.source || ws.profile.managerName || 'Manager'),
      category: (body.category as FeedbackEntry['category']) || 'Strength',
      sentiment: (body.sentiment as FeedbackEntry['sentiment']) || 'Positive',
      checkpoint: String(body.checkpoint || 'Ongoing'),
      title: String(body.title || ''),
      notes: String(body.notes || ''),
      actionItem: String(body.actionItem || ''),
      resolved: Boolean(body.resolved),
    });
    saveDb(db);
    return payload(db, userId);
  },
  updateFeedback: async (id: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const f = ws.feedback.find((x) => x.id === id);
    if (f) Object.assign(f, body);
    saveDb(db);
    return payload(db, userId);
  },
  deleteFeedback: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.feedback = ws.feedback.filter((x) => x.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  analyzeFeedback: async () => {
    const { ws } = requireActive();
    const strengths = ws.feedback.filter((f) => f.sentiment === 'Positive').map((f) => f.title);
    const priorities = ws.feedback.filter((f) => f.sentiment !== 'Positive' && !f.resolved).map((f) => f.actionItem || f.title);
    return {
      summary: ws.feedback.length
        ? `Across **${ws.feedback.length} feedback note(s)**, **${strengths.length} strength(s)** stand out and **${priorities.length} growth action(s)** remain open.`
        : 'Log at least one feedback entry so AI can highlight themes.',
      strengths,
      priorities,
      source: 'builtin',
    };
  },
  addMilestone: async (body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    ws.milestones.unshift({
      id: uid('ms'),
      title: String(body.title || ''),
      description: String(body.description || ''),
      type: (body.type as Milestone['type']) || 'Early Win',
      phase: Number(body.phase) || 1,
      impactMetric: String(body.impactMetric || 'Measurable contribution'),
      visibility: String(body.visibility || 'Team'),
      date: String(body.date || todayISO()),
      achieved: body.achieved !== undefined ? Boolean(body.achieved) : true,
      isSystemMilestone: false,
    });
    saveDb(db);
    return payload(db, userId);
  },
  updateMilestone: async (id: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    const m = ws.milestones.find((x) => x.id === id);
    if (m) Object.assign(m, body);
    saveDb(db);
    return payload(db, userId);
  },
  deleteMilestone: async (id: string) => {
    const { db, userId, ws } = requireActive();
    ws.milestones = ws.milestones.filter((x) => x.id !== id);
    saveDb(db);
    return payload(db, userId);
  },
  regenerateRoadmap: async () => {
    const { db, userId, ws } = requireActive();
    ws.roadmap = makeRoadmap(ws);
    saveDb(db);
    return payload(db, userId);
  },
  toggleRoadmapItem: async (itemId: string, body: Record<string, unknown>) => {
    const { db, userId, ws } = requireActive();
    for (const h of ws.roadmap.horizons) {
      const it = h.items.find((i) => i.id === itemId);
      if (it) Object.assign(it, body);
    }
    saveDb(db);
    return payload(db, userId);
  },
  addRoadmapItem: async (horizonId: string, body: { title: string; category?: string }) => {
    const { db, userId, ws } = requireActive();
    const h = ws.roadmap.horizons.find((x) => x.id === horizonId);
    if (h) h.items.push({ id: uid('rm'), title: body.title, category: body.category || 'Growth', completed: false });
    saveDb(db);
    return payload(db, userId);
  },
  sendChat: async (message: string) => {
    const { db, userId, ws } = requireActive();
    const m = calcMetrics(ws);
    ws.chatHistory.push({ id: uid('msg'), role: 'user', timestamp: new Date().toISOString(), content: message });
    ws.chatHistory.push({ id: uid('msg'), role: 'assistant', source: 'builtin', timestamp: new Date().toISOString(), content: mentorReply(message, ws, m) });
    saveDb(db);
    return payload(db, userId);
  },
  clearChat: async () => {
    const { db, userId, ws } = requireActive();
    ws.chatHistory = [{ id: uid('msg'), role: 'assistant', source: 'builtin', timestamp: new Date().toISOString(), content: `Fresh chat started! Tracking Day ${calcMetrics(ws).dayNumber}/90 for **${ws.profile.jobTitle}**.` }];
    saveDb(db);
    return payload(db, userId);
  },
  downloadIcs: (meetingId: string, filename: string) => {
    const { ws } = requireActive();
    const m = ws.meetings.find((x) => x.id === meetingId);
    if (!m) throw new Error('Meeting not found.');
    const [hh, mm] = (m.time || '10:00').split(':').map((v) => v.padStart(2, '0'));
    const start = new Date(`${m.date}T${hh}:${mm}:00`);
    const end = new Date(start.getTime() + (m.durationMinutes || 30) * 60000);
    const fmt = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//First90//EN', 'BEGIN:VEVENT', `UID:${m.id}@first90.app`, `DTSTAMP:${fmt(new Date())}`, `DTSTART:${fmt(start)}`, `DTEND:${fmt(end)}`, `SUMMARY:${m.title}`, `LOCATION:${m.location || ''}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  },
};
