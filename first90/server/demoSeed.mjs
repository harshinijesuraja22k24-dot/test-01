import { createId, getDateOffset, hashPassword, todayISO } from './store.mjs';
import { generateNext90Roadmap, generateWorkspaceForProfile } from './aiEngine.mjs';

export const DEMO_EMAIL = 'demo@first90.app';
export const DEMO_PASSWORD = 'DemoFirst90!';

export function createDemoAccount() {
  const userId = 'user_demo_maya';
  const startDate = getDateOffset(todayISO(), -33); // Day 34 of 90 (Week 5, Phase 2)

  const profile = {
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

  const user = {
    id: userId,
    email: DEMO_EMAIL,
    passwordHash: hashPassword(DEMO_PASSWORD),
    createdAt: new Date(Date.now() - 33 * 86400000).toISOString(),
    onboardingComplete: true,
    isDemo: true,
    aiSettings: {
      provider: 'builtin',
      model: 'first90-core-v1',
      apiKeyEncrypted: '',
    },
  };

  const ws = generateWorkspaceForProfile(profile);

  // Mark Phase 1 objectives completed, 1st objective of Phase 2 in progress
  ws.plan.phases[0].objectives.forEach((o) => { o.completed = true; });
  ws.plan.phases[1].objectives[0].completed = true;

  // Complete weeks 1–4 fully, week 5 partially
  ws.weeklyChecklists.forEach((w) => {
    if (w.weekNumber <= 4) {
      w.items.forEach((it) => { it.completed = true; });
    } else if (w.weekNumber === 5) {
      w.items[0].completed = true;
      w.items[1].completed = true;
    }
  });

  // Rich Daily Tasks
  const today = todayISO();
  ws.tasks = [
    { id: createId('tsk'), title: 'Share Billing Flow interactive prototype with Engineering', description: 'Walk through edge cases and confirm responsive token states before sprint kickoff.', status: 'Todo', priority: 'High', category: 'Execution', phase: 2, dueDate: today, estMinutes: 45, completedAt: null },
    { id: createId('tsk'), title: 'Prepare Day 34 progress update for 1:1 with David', description: 'Highlight heuristic audit adoption and Phase 2 prototype timeline.', status: 'In Progress', priority: 'High', category: 'Meeting Prep', phase: 2, dueDate: today, estMinutes: 25, completedAt: null },
    { id: createId('tsk'), title: 'Complete WCAG AA contrast audit on DataTable component', description: 'Check badge tokens and disabled button legibility with Sofia.', status: 'Todo', priority: 'Medium', category: 'Learning', phase: 2, dueDate: getDateOffset(today, 1), estMinutes: 40, completedAt: null },
    { id: createId('tsk'), title: 'Book coffee chat with VP of Customer Success', description: 'Gather enterprise onboarding friction stories for Q2 discovery.', status: 'Todo', priority: 'Medium', category: 'Networking', phase: 2, dueDate: getDateOffset(today, 2), estMinutes: 15, completedAt: null },
    { id: createId('tsk'), title: 'Follow up with PM on alert triage success metrics', description: 'Confirm target baseline for time-to-resolve workflow.', status: 'Todo', priority: 'Low', category: 'Execution', phase: 2, dueDate: getDateOffset(today, -1), estMinutes: 20, completedAt: null },
    { id: createId('tsk'), title: 'Publish Day 30 UX Heuristic Report in Notion', description: 'Shared prioritized list of 8 usability wins with Product & Eng.', status: 'Done', priority: 'High', category: 'Execution', phase: 1, dueDate: getDateOffset(today, -5), estMinutes: 90, completedAt: getDateOffset(today, -5) },
    { id: createId('tsk'), title: 'Complete design system token onboarding workshop', description: 'Paired with Sofia on Figma variables and Tailwind theme bridge.', status: 'Done', priority: 'Medium', category: 'Learning', phase: 1, dueDate: getDateOffset(today, -12), estMinutes: 60, completedAt: getDateOffset(today, -12) },
    { id: createId('tsk'), title: 'Shadow 3 enterprise customer feedback sessions', description: 'Captured recurring navigation confusion in alerts dashboard.', status: 'Done', priority: 'High', category: 'Networking', phase: 1, dueDate: getDateOffset(today, -16), estMinutes: 90, completedAt: getDateOffset(today, -16) },
    { id: createId('tsk'), title: 'Run Day 30 alignment check-in with David Park', description: 'Received strong feedback and green-lit Phase 2 scope.', status: 'Done', priority: 'High', category: 'Meeting Prep', phase: 1, dueDate: getDateOffset(today, -4), estMinutes: 45, completedAt: getDateOffset(today, -4) },
  ];

  // Rich Learning Progress
  ws.learningGoals[0].currentLevel = 4; ws.learningGoals[0].hoursLogged = 9.5; ws.learningGoals[0].status = 'Completed';
  ws.learningGoals[0].resources[0].completed = true; ws.learningGoals[0].resources[1].completed = true; ws.learningGoals[0].resources[2].completed = true;
  ws.learningGoals[1].currentLevel = 3; ws.learningGoals[1].hoursLogged = 6.5; ws.learningGoals[1].status = 'In Progress';
  ws.learningGoals[1].resources[0].completed = true; ws.learningGoals[1].resources[1].completed = true;
  ws.learningGoals[2].currentLevel = 3; ws.learningGoals[2].hoursLogged = 5; ws.learningGoals[2].status = 'In Progress';
  ws.learningGoals[2].resources[0].completed = true;
  ws.learningGoals[3].currentLevel = 2; ws.learningGoals[3].hoursLogged = 2.5; ws.learningGoals[3].status = 'In Progress';

  // Rich Stakeholders
  ws.stakeholders = [
    { id: createId('stk'), name: 'David Park', role: 'Head of Design', department: 'Design', relationship: 'Manager', cadence: 'Weekly', status: 'Strong Ally', lastMet: getDateOffset(today, -4), goal: 'Scope calibration, executive craft bar & sponsorship', notes: 'Values crisp visual narratives and clear KPI linkage.' },
    { id: createId('stk'), name: 'Sofia Alvarez', role: 'Design Systems Lead', department: 'Design', relationship: 'Mentor', cadence: 'Weekly', status: 'Strong Ally', lastMet: getDateOffset(today, -2), goal: 'Token governance & accessibility patterns', notes: 'Huge help accelerating Figma-to-code handoffs.' },
    { id: createId('stk'), name: 'Marcus Chen', role: 'Senior Product Manager', department: 'Product', relationship: 'Cross-Functional', cadence: 'Weekly', status: 'Strong Ally', lastMet: getDateOffset(today, -3), goal: 'Problem framing, roadmap sequencing & launch KPIs', notes: 'Co-authoring Phase 2 Alerts Redesign discovery brief.' },
    { id: createId('stk'), name: 'Priya Nair', role: 'Frontend Tech Lead', department: 'Engineering', relationship: 'Cross-Functional', cadence: 'Weekly', status: 'Building', lastMet: getDateOffset(today, -6), goal: 'Component architecture & polish constraints', notes: 'Appreciate her quick PR previews during design QA.' },
    { id: createId('stk'), name: 'Elena Rostova', role: 'Staff UX Researcher', department: 'Design', relationship: 'Peer', cadence: 'Bi-weekly', status: 'Building', lastMet: getDateOffset(today, -8), goal: 'Usability test cadence & research repository', notes: 'Planning 5 customer sessions for Week 6.' },
    { id: createId('stk'), name: 'Jordan Lee', role: 'VP of Customer Success', department: 'Customer Success', relationship: 'Executive', cadence: 'Monthly', status: 'Intro Scheduled', lastMet: '', goal: 'Enterprise adoption blockers & expansion feedback', notes: 'Requested brief async context before chat.' },
    { id: createId('stk'), name: 'Tomas Rivera', role: 'VP of Engineering', department: 'Engineering', relationship: 'Executive', cadence: 'Monthly', status: 'Not Met', lastMet: '', goal: 'Strategic engineering quality & visibility', notes: 'Introduce after Phase 2 prototype review.' },
  ];

  // Rich Meetings
  ws.meetings = [
    { id: createId('mtg'), title: 'Weekly 1:1 with David Park', type: 'Manager 1:1', attendee: 'David Park', date: getDateOffset(today, 1), time: '10:30', durationMinutes: 30, location: 'Zoom · Room A', reminder: '15 min before', status: 'Upcoming', agenda: ['Share Billing Flow prototype readiness', 'Discuss WCAG audit findings & quick wins', 'Align on presenting at Design All-Hands Week 7'], notes: '' },
    { id: createId('mtg'), title: 'Alerts Redesign Prototype Critique', type: 'Cross-Functional', attendee: 'Marcus Chen & Priya Nair', date: getDateOffset(today, 3), time: '14:00', durationMinutes: 45, location: 'Hybrid · Studio 3', reminder: '1 hour before', status: 'Upcoming', agenda: ['Walk through v2 triage flow', 'Confirm frontend effort estimates', 'Finalize usability test script'], notes: '' },
    { id: createId('mtg'), title: 'Skip-Level Intro: VP Customer Success', type: 'Coffee Chat', attendee: 'Jordan Lee', date: getDateOffset(today, 5), time: '11:00', durationMinutes: 30, location: 'Google Meet', reminder: '15 min before', status: 'Upcoming', agenda: ['Learn top 3 enterprise churn friction areas', 'Share early UX heuristic findings', 'Offer ongoing design review loop'], notes: '' },
    { id: createId('mtg'), title: 'Day 60 Impact Review', type: 'Milestone Review', attendee: 'David Park', date: getDateOffset(startDate, 59), time: '15:00', durationMinutes: 45, location: 'Studio 1 / Zoom', reminder: '1 day before', status: 'Upcoming', agenda: ['Review shipped Phase 2 UX deliverables', 'Assess cross-functional feedback trends', 'Confirm Phase 3 leadership stretch scope'], notes: '' },
    { id: createId('mtg'), title: 'Day 90 Performance & Career Review', type: 'Milestone Review', attendee: 'David Park', date: getDateOffset(startDate, 89), time: '14:00', durationMinutes: 60, location: 'Executive Boardroom', reminder: '1 day before', status: 'Upcoming', agenda: ['Present quantified 90-day impact summary', 'Finalize Days 91–180 roadmap', 'Review level expectations'], notes: '' },
    { id: createId('mtg'), title: 'Day 30 Onboarding Check-In', type: 'Milestone Review', attendee: 'David Park', date: getDateOffset(startDate, 29), time: '14:00', durationMinutes: 45, location: 'Zoom', reminder: '1 day before', status: 'Completed', agenda: ['Walk through Day 30 Heuristic Memo', 'Review first-month feedback'], notes: 'Super positive session! David praised clarity of the heuristic audit and approved full ownership of the Alerts Redesign.' },
  ];

  // Weekly Achievement Journal (W1–W5 showing authentic confidence curve)
  ws.journal = [
    { id: createId('jrn'), weekNumber: 1, date: getDateOffset(startDate, 6), wins: 'Completed all dev & Figma setup ahead of schedule and mapped the core observability product flows.', learnings: 'Learned how enterprise alert escalation actually behaves during live incidents.', challenges: 'Lots of internal acronyms and legacy component variants to decode.', nextFocus: 'Start stakeholder listening chats with PM, Eng, and Research.', confidence: 3, energy: 4, aiPolished: '' },
    { id: createId('jrn'), weekNumber: 2, date: getDateOffset(startDate, 13), wins: 'Completed 5 listening chats and shadowed 2 customer calls, uncovering recurring triage friction.', learnings: 'Users spend 40% of time bouncing between logs and alert rules.', challenges: 'Balancing deep listening time with urge to start redesigning immediately.', nextFocus: 'Audit top 10 UX rough edges and pick one quick win to ship.', confidence: 3, energy: 4, aiPolished: '' },
    { id: createId('jrn'), weekNumber: 3, date: getDateOffset(startDate, 20), wins: 'Fixed 3 navigation polish bugs and documented missing button states in the Figma library.', learnings: 'Engineering strongly prefers annotated interaction specs over static frames.', challenges: 'Coordinating across two squads during sprint freeze.', nextFocus: 'Draft the Day 30 Heuristic Report and prep for check-in.', confidence: 4, energy: 5, aiPolished: '' },
    { id: createId('jrn'), weekNumber: 4, date: getDateOffset(startDate, 27), wins: 'Presented Day 30 UX Heuristic Report to Product & Design leadership; 6 of 8 recommendations queued.', learnings: 'Framing design improvements around support-ticket volume gets instant executive buy-in.', challenges: 'Keeping memo brief enough for busy VPs.', nextFocus: 'Kick off Phase 2 Alerts Triage redesign end-to-end.', confidence: 4, energy: 4, aiPolished: '### Week 4 Executive Impact Summary\n- **Key Impact & Wins:** Delivered Day 30 UX Heuristic Report with 75% roadmap adoption (6/8 fixes queued).\n- **Strategic Insights Gained:** Tying UX recommendations directly to support volume accelerates leadership buy-in.\n- **Priority Focus Next Week:** Kick off Phase 2 Alerts Triage redesign with PM & Engineering.' },
    { id: createId('jrn'), weekNumber: 5, date: getDateOffset(startDate, 33), wins: 'Shipped interactive Alerts Triage v1 prototype and aligned PM + Eng on success metrics.', learnings: 'Early prototype critiques cut rework loops dramatically.', challenges: 'Accessibility audit revealed subtle contrast issues in legacy badge tokens.', nextFocus: 'Run 5 usability tests with Elena and lock handoff specs.', confidence: 5, energy: 5, aiPolished: '' },
  ];

  // Manager & Peer Feedback
  ws.feedback = [
    { id: createId('fb'), date: getDateOffset(today, -4), source: 'David Park (Manager)', category: 'Recognition', sentiment: 'Positive', checkpoint: 'Day 30', title: 'Exceptional clarity in Day 30 UX Heuristic Memo', notes: 'Best-structured first-month audit I have seen this year—prioritized effortlessly by customer pain and effort.', actionItem: 'Present top 3 insights at Design All-Hands', resolved: true },
    { id: createId('fb'), date: getDateOffset(today, -6), source: 'Marcus Chen (PM)', category: 'Strength', sentiment: 'Positive', checkpoint: 'Ongoing', title: 'Strong business & metric framing', notes: 'Immediately connected UX flows to ticket deflection and MTTR instead of pure aesthetics.', actionItem: '', resolved: true },
    { id: createId('fb'), date: getDateOffset(today, -4), source: 'David Park (Manager)', category: 'Growth Area', sentiment: 'Constructive', checkpoint: 'Day 30', title: 'Share work-in-progress even earlier in Slack', notes: 'Don’t wait for polished Figma boards—posting rough sketches invites faster Eng alignment.', actionItem: 'Post rough prototype Loom updates twice weekly', resolved: false },
    { id: createId('fb'), date: getDateOffset(today, -9), source: 'Priya Nair (Eng Lead)', category: 'Expectation', sentiment: 'Action Required', checkpoint: 'Ongoing', title: 'Include dark-mode token specs during handoff', notes: 'Helps frontend avoid guesswork on alert severity badges.', actionItem: 'Add token mapping table to Billing & Alerts specs', resolved: false },
    { id: createId('fb'), date: getDateOffset(today, -14), source: 'Sofia Alvarez (Buddy)', category: 'Strength', sentiment: 'Positive', checkpoint: 'Ongoing', title: 'Fast contributor to design system hygiene', notes: 'Documented 4 missing states without waiting to be asked.', actionItem: '', resolved: true },
  ];

  // Milestones & Early Wins
  ws.milestones = [
    { id: createId('ms'), title: 'Shipped 3 Navigation Quick-Win Polish Fixes', description: 'Resolved high-friction breadcrumb, filter reset, and tooltip bugs flagged in onboarding.', type: 'Early Win', phase: 1, impactMetric: 'Closed 3 long-standing UX bugs in Week 3', visibility: 'Team', date: getDateOffset(startDate, 19), achieved: true, isSystemMilestone: false },
    { id: createId('ms'), title: 'Day 30 UX Heuristic Report Adopted', description: 'Authored prioritized audit of core observability product; 6 of 8 recommendations accepted into Q2 backlog.', type: 'Early Win', phase: 1, impactMetric: '75% roadmap adoption rate', visibility: 'Leadership', date: getDateOffset(startDate, 27), achieved: true, isSystemMilestone: false },
    { id: createId('ms'), title: 'Day 30 Check-In Completed', description: 'Strong alignment with David Park; green-lit independent ownership of Alerts Redesign.', type: 'Milestone', phase: 1, impactMetric: 'Exceeding early ramp expectations', visibility: 'Manager', date: getDateOffset(startDate, 29), achieved: true, isSystemMilestone: true },
    { id: createId('ms'), title: 'Design System Badge Documentation', description: 'Standardized severity badge tokens and hover/focus states in Figma library.', type: 'Early Win', phase: 1, impactMetric: 'Unblocked 2 frontend squads', visibility: 'Cross-Functional', date: getDateOffset(startDate, 22), achieved: true, isSystemMilestone: false },
    { id: createId('ms'), title: 'Alerts Triage Redesign Shipped', description: 'End-to-end redesign of CloudScale’s core alert triage workflow with telemetry.', type: 'Early Win', phase: 2, impactMetric: 'Target: −25% time-to-acknowledge', visibility: 'Cross-Functional', date: getDateOffset(startDate, 56), achieved: false, isSystemMilestone: true },
    { id: createId('ms'), title: 'Day 60 Impact Review', description: 'Mid-point calibration with David Park and cross-functional feedback synthesis.', type: 'Milestone', phase: 2, impactMetric: 'On-track across all 5 pillars', visibility: 'Manager', date: getDateOffset(startDate, 60), achieved: false, isSystemMilestone: true },
    { id: createId('ms'), title: 'Day 90 Executive Case Study & Roadmap', description: 'Present quantified 90-day product impact and gain approval for Days 91–180 roadmap.', type: 'Milestone', phase: 3, impactMetric: 'Approved next-90 career plan', visibility: 'Leadership', date: getDateOffset(startDate, 90), achieved: false, isSystemMilestone: true },
  ];

  ws.chatHistory = [
    {
      id: createId('msg'),
      role: 'assistant',
      source: 'builtin',
      timestamp: new Date(Date.now() - 86400000 * 3).toISOString(),
      content: `Welcome to **First90**, Maya! You’re currently on **Day 34 of 90** at **CloudScale** — right in the sweet spot of **Phase 2: Contribute & Collaborate**. 🎉\n\nYour momentum is genuinely impressive: Phase 1 is wrapped, your **Day 30 UX Heuristic Report** earned 75% backlog adoption, and your confidence trend climbed from **3 → 5**. Let me know if you want to prep for tomorrow’s 1:1 with David or close out your open feedback items.`,
    },
    {
      id: createId('msg'),
      role: 'user',
      timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
      content: 'Prep me for my next 1:1 with David Park',
    },
    {
      id: createId('msg'),
      role: 'assistant',
      source: 'builtin',
      timestamp: new Date(Date.now() - 86400000 * 2).toISOString(),
      content: `Here’s a sharp agenda for your upcoming **Weekly 1:1 with David Park**:\n\n- **Momentum Snapshot (2 min):** Share that Week 5 is underway and **3 early wins** are already logged, including **75% adoption** on your UX Heuristic Memo.\n- **Show Rough Progress Early:** Directly demonstrate David’s Day 30 feedback by sharing a **2-min Loom of your Alerts Triage WIP** *before* it’s polished.\n- **Token Spec Alignment:** Mention you’re adding dark-mode token specs for Priya’s frontend handoff.\n- **Coaching Question:** *"As I ramp into Phase 2 ownership, where would you love to see me speak up more in cross-functional product reviews?"*`,
    },
  ];

  ws.roadmap = generateNext90Roadmap(ws);
  return { user, workspace: ws };
}
