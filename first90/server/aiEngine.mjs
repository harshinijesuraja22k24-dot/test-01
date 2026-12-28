import { createId, getDateOffset, getDayNumber, todayISO } from './store.mjs';

const DEPARTMENT_LIBRARY = {
  Engineering: {
    skills: [
      { name: 'System Architecture & Codebase Fluency', category: 'Technical', resources: ['Internal architecture RFCs', 'Designing Data-Intensive Applications (Ch. 1–3)', 'Pair debugging with tech lead'] },
      { name: 'CI/CD, Testing & Release Excellence', category: 'Execution', resources: ['Team deployment runbook', 'Incident postmortem archive', 'Shadow one on-call rotation'] },
      { name: 'Technical RFC Writing & Design Reviews', category: 'Communication', resources: ['Review 3 past accepted RFCs', 'Lead one small design critique', 'Staff Engineer communication guide'] },
      { name: 'Cross-Functional Product Alignment', category: 'Collaboration', resources: ['Weekly product-engineering sync', 'Customer call recording review', 'Roadmap prioritization walkthrough'] },
    ],
    phaseObjectives: {
      1: [
        'Complete local environment setup, CI pipelines, and ship a first production commit.',
        'Map core service boundaries, data flows, and incident escalation paths.',
        'Conduct listening tours with engineering peers, PM, designer, and QA partners.',
      ],
      2: [
        'Own and deliver a medium-sized feature end-to-end with telemetry and tests.',
        'Participate actively in PR reviews and propose two code quality or DX improvements.',
        'Author a technical design doc or RFC aligned with Q2/next-quarter priorities.',
      ],
      3: [
        'Lead a high-impact technical initiative from scoping through rollout and metrics review.',
        'Mentor newer engineers or document tribal knowledge into lasting onboarding guides.',
        'Present measurable reliability, performance, or velocity gains during Day 90 review.',
      ],
    },
    weeklyThemes: [
      'Setup, Access & First Commit',
      'Architecture & Codebase Deep Dive',
      'Observability, Testing & Team Norms',
      'Day 30 Check-In & First Bug/Feature Ship',
      'End-to-End Feature Ownership',
      'PR Reviews & Cross-Team Collaboration',
      'Technical Design Doc & Tradeoffs',
      'Day 60 Review & Reliability Win',
      'Leading Scoping & Execution',
      'Scaling Impact & Documentation',
      'Metrics Review & Stakeholder Demo',
      'Day 90 Retrospective & Growth Plan',
    ],
    stakeholders: [
      { name: 'Engineering Manager', role: 'Direct Manager', relationship: 'Manager', cadence: 'Weekly', focus: 'Role expectations, scope calibration & growth path' },
      { name: 'Onboarding Buddy', role: 'Senior Engineer', relationship: 'Peer', cadence: 'Weekly', focus: 'Repo conventions, dev tooling & hidden gotchas' },
      { name: 'Tech Lead / Staff Engineer', role: 'Technical Anchor', relationship: 'Mentor', cadence: 'Bi-weekly', focus: 'Architecture decisions & code review standards' },
      { name: 'Product Manager', role: 'Squad PM', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'User impact, roadmap sequencing & trade-offs' },
      { name: 'Product Designer', role: 'Design Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Interaction specs, accessibility & polish' },
    ],
    earlyWinIdeas: [
      'Fix a lingering high-friction onboarding doc gap and ship a first clean PR.',
      'Automate a repetitive manual QA or local setup step saving team time.',
      'Resolve a noisy alert or flaky test that slowed down sprint velocity.',
    ],
  },
  Product: {
    skills: [
      { name: 'Customer Discovery & Research Synthesis', category: 'Discovery', resources: ['Listen to 10 recent sales/CS call recordings', 'Continuous Discovery Habits', 'Join 3 live customer interviews'] },
      { name: 'Product Metrics & SQL/Analytics Fluency', category: 'Analytics', resources: ['Internal north-star KPI dashboard', 'Cohort retention workbook', 'Funnel drop-off audit'] },
      { name: 'Prioritization & Roadmap Storytelling', category: 'Strategy', resources: ['Previous 2 quarterly planning decks', 'PRD template & spec checklist', 'Executive narrative framing guide'] },
      { name: 'Cross-Functional Influence Without Authority', category: 'Leadership', resources: ['Stakeholder mapping matrix', 'Engineering kickoff best practices', 'Design critique facilitation'] },
    ],
    phaseObjectives: {
      1: [
        'Immerse in customer pain points via 10+ call recordings, support tickets, and user interviews.',
        'Audit the product funnel, activation metrics, and competitive landscape.',
        'Build trust with engineering, design, sales, and customer success counterparts.',
      ],
      2: [
        'Author and ship your first high-clarity PRD with defined success metrics.',
        'Lead sprint prioritization and refine the next-quarter opportunity backlog.',
        'Run a structured discovery sprint validating at least one key assumption.',
      ],
      3: [
        'Present a compelling 2-quarter product vision backed by evidence and ROI estimates.',
        'Drive measurable movement on a core adoption, retention, or revenue KPI.',
        'Establish repeatable feedback loops between GTM teams and product delivery.',
      ],
    },
    weeklyThemes: [
      'Product Tour & Metric Foundations',
      'Customer Listening & Support Signals',
      'Competitive Landscape & Strategy Context',
      'Day 30 Synthesis & Opportunity Map',
      'First PRD & Engineering Kickoff',
      'Discovery Interviews & Hypothesis Testing',
      'Roadmap Alignment & Tradeoff Review',
      'Day 60 Review & Launch Prep',
      'Feature Rollout & Telemetry Check',
      'Stakeholder Alignment & GTM Enablement',
      'Impact Readout & Strategy Proposal',
      'Day 90 Review & H2 Roadmap',
    ],
    stakeholders: [
      { name: 'VP / Director of Product', role: 'Direct Manager', relationship: 'Manager', cadence: 'Weekly', focus: 'Strategy alignment, autonomy & prioritization' },
      { name: 'Engineering Lead', role: 'Squad Tech Lead', relationship: 'Cross-Functional', cadence: 'Weekly', focus: 'Feasibility, scope shaping & delivery rhythm' },
      { name: 'Lead Product Designer', role: 'Design Partner', relationship: 'Cross-Functional', cadence: 'Weekly', focus: 'User journeys, research & prototype testing' },
      { name: 'Customer Success Lead', role: 'CS Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Churn risks, adoption blockers & expansion asks' },
      { name: 'Account Executive Lead', role: 'Sales Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Win/loss patterns & enterprise objections' },
    ],
    earlyWinIdeas: [
      'Publish a crisp Voice of the Customer synthesis memo across top 15 tickets.',
      'Close a long-standing analytics blind spot on a critical onboarding funnel step.',
      'Ship a lightweight quick-win UX/workflow improvement reducing support volume.',
    ],
  },
  Design: {
    skills: [
      { name: 'Design Systems & Component Governance', category: 'Craft', resources: ['Audit Figma token & component libraries', 'WCAG AA accessibility checklist', 'Pair with front-end engineer on handoff'] },
      { name: 'Product Thinking & Business Metric Alignment', category: 'Strategy', resources: ['Product north-star OKR deck', 'Conversion & retention flow audit', 'Articulating Design Decisions'] },
      { name: 'User Research & Usability Testing', category: 'Research', resources: ['Past research repository review', 'Run 5 moderated prototype sessions', 'Synthesis affinity mapping template'] },
      { name: 'Critique Facilitation & Executive Storytelling', category: 'Communication', resources: ['Weekly design crit cadence', 'Before/after case study template', 'Cross-functional design review checklist'] },
    ],
    phaseObjectives: {
      1: [
        'Audit the live product experience, design system maturity, and existing research insights.',
        'Shadow user interviews, support reviews, and engineering QA ceremonies.',
        'Build working rhythms with PM, engineering leads, and fellow designers.',
      ],
      2: [
        'Lead end-to-end design for a priority workflow from discovery through shipped QA.',
        'Contribute reusable patterns or documentation back to the design system.',
        'Establish tighter design-to-engineering handoff specs and critique habits.',
      ],
      3: [
        'Measure user and business impact of your shipped designs and iterate on insights.',
        'Shape future vision concepts to inform upcoming quarterly planning.',
        'Elevate team design quality through mentorship, reviews, or process playbooks.',
      ],
    },
    weeklyThemes: [
      'Product Audit & Design System Tour',
      'User Research & Customer Empathy',
      'Cross-Functional Rituals & Critique Norms',
      'Day 30 UX Heuristic Report',
      'First End-to-End Flow Exploration',
      'Prototyping & Usability Validation',
      'Engineering Handoff & QA Polish',
      'Day 60 Review & System Contribution',
      'Shipped Flow Measurement & Iteration',
      'Vision Concepts & North-Star Alignment',
      'Impact Storytelling & Case Study',
      'Day 90 Review & Design Leadership Plan',
    ],
    stakeholders: [
      { name: 'Head / Manager of Design', role: 'Direct Manager', relationship: 'Manager', cadence: 'Weekly', focus: 'Craft bar, career trajectory & scope alignment' },
      { name: 'Senior Product Manager', role: 'Squad PM', relationship: 'Cross-Functional', cadence: 'Weekly', focus: 'Problem framing, KPIs & launch timing' },
      { name: 'Frontend Tech Lead', role: 'Engineering Partner', relationship: 'Cross-Functional', cadence: 'Weekly', focus: 'Component architecture, polish & constraints' },
      { name: 'UX Researcher', role: 'Research Partner', relationship: 'Peer', cadence: 'Bi-weekly', focus: 'Usability cadence & insight repository' },
      { name: 'Design Systems Lead', role: 'System Owner', relationship: 'Mentor', cadence: 'Bi-weekly', focus: 'Token standards & accessibility patterns' },
    ],
    earlyWinIdeas: [
      'Deliver a prioritized UX heuristic audit identifying 5 fast polish fixes.',
      'Document missing Figma component variants saving engineering clarification cycles.',
      'Facilitate a crisp cross-functional user journey workshop aligning PM and Eng.',
    ],
  },
  Sales: {
    skills: [
      { name: 'ICP Mastery & Value-Based Discovery', category: 'Discovery', resources: ['Listen to 10 top-rep discovery calls', 'MEDDPICC qualification playbook', 'Customer ROI case studies'] },
      { name: 'Product Demo & Objection Handling', category: 'Execution', resources: ['Live demo certification rubric', 'Top 12 competitor battlecards', 'Record & review 2 mock demos'] },
      { name: 'Pipeline Hygiene & Forecast Accuracy', category: 'Operations', resources: ['CRM stage exit criteria guide', 'Weekly pipeline inspection cadence', 'Mutual action plan templates'] },
      { name: 'Executive Multi-Threading & Negotiation', category: 'Strategy', resources: ['Champion building workshop', 'Pricing & procurement approval flow', 'Executive briefing email kit'] },
    ],
    phaseObjectives: {
      1: [
        'Complete product certification, demo sign-off, and competitive battlecard fluency.',
        'Shadow 8+ discovery and closing calls with top-performing teammates.',
        'Build and prioritize your target account list with personalized outreach messaging.',
      ],
      2: [
        'Generate qualified pipeline through consistent outbound and warm intros.',
        'Run autonomous discovery, tailored demos, and build mutual action plans.',
        'Advance early opportunities into late-stage evaluation with manager coaching.',
      ],
      3: [
        'Close initial revenue milestones and hit ramp-quota targets cleanly.',
        'Maintain disciplined CRM hygiene and accurate weekly commit forecasting.',
        'Share winning talk tracks or competitive insights back with the broader sales team.',
      ],
    },
    weeklyThemes: [
      'Product, ICP & CRM Foundations',
      'Call Shadowing & Battlecards',
      'Mock Demo Certification & Account List',
      'Day 30 Pitch Review & Outreach Launch',
      'Pipeline Building & First Discoveries',
      'Tailored Demos & Champion Mapping',
      'Objection Handling & Deal Reviews',
      'Day 60 Pipeline & Forecast Audit',
      'Multi-Threading & Mutual Action Plans',
      'Negotiation & Closing Execution',
      'First Wins & Playbook Refinements',
      'Day 90 Quota Readout & Territory Plan',
    ],
    stakeholders: [
      { name: 'Sales Manager', role: 'Direct Manager', relationship: 'Manager', cadence: 'Weekly', focus: 'Pipeline coaching, deal strategy & ramp quota' },
      { name: 'Top-Performing AE', role: 'Onboarding Peer', relationship: 'Mentor', cadence: 'Weekly', focus: 'Winning talk tracks & internal shortcuts' },
      { name: 'Solutions Engineer', role: 'Technical Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Complex demos & technical objections' },
      { name: 'SDR Partner', role: 'Pipeline Partner', relationship: 'Cross-Functional', cadence: 'Weekly', focus: 'Target accounts & messaging feedback loops' },
      { name: 'Customer Success Manager', role: 'Handoff Partner', relationship: 'Cross-Functional', cadence: 'Monthly', focus: 'Customer proof points & clean onboarding handoffs' },
    ],
    earlyWinIdeas: [
      'Pass demo certification ahead of schedule with executive-ready storytelling.',
      'Re-engage a stalled closed-lost account into an active discovery meeting.',
      'Share a fresh competitor insight deck spotted across early prospect calls.',
    ],
  },
  Marketing: {
    skills: [
      { name: 'Brand Positioning & Messaging Architecture', category: 'Strategy', resources: ['Brand voice & style guide', 'Win/loss interview synthesis', 'Landing page messaging audit'] },
      { name: 'Demand Generation & Funnel Analytics', category: 'Analytics', resources: ['Attribution & CAC dashboard', 'Channel conversion benchmarks', 'Lifecycle email teardown'] },
      { name: 'Content Strategy & Launch Orchestration', category: 'Execution', resources: ['Editorial calendar & launch playbook', 'Top 5 performing asset analysis', 'Press & partner co-marketing kit'] },
      { name: 'Sales & Product Alignment', category: 'Collaboration', resources: ['Bi-weekly revenue sync', 'Sales enablement deck library', 'Customer advisory insights'] },
    ],
    phaseObjectives: {
      1: [
        'Audit existing channels, funnel performance, brand voice, and competitive positioning.',
        'Interview Sales, CS, and Product leads to capture true buyer objections and triggers.',
        'Deliver a crisp 30-day channel and messaging opportunity brief.',
      ],
      2: [
        'Launch your first end-to-end campaign or content initiative with clear KPIs.',
        'Optimize one high-leverage funnel conversion step via A/B testing.',
        'Establish transparent weekly reporting visible to GTM leadership.',
      ],
      3: [
        'Scale repeatable growth programs backed by early pipeline and conversion ROI.',
        'Lead a cross-functional product launch or marquee campaign.',
        'Present a next-quarter channel allocation and experimentation roadmap.',
      ],
    },
    weeklyThemes: [
      'Brand, Channels & Data Audit',
      'Buyer Empathy & Sales Interviews',
      'Competitive Messaging & Funnel Review',
      'Day 30 Audit & Quick-Win Proposal',
      'First Campaign Architecture & Launch',
      'A/B Testing & Asset Production',
      'Cross-Functional Enablement Sync',
      'Day 60 Performance Readout',
      'Optimization & Channel Scaling',
      'Marquee Launch Execution',
      'Attribution & ROI Synthesis',
      'Day 90 Review & Next-Quarter Growth Plan',
    ],
    stakeholders: [
      { name: 'Head of Marketing', role: 'Direct Manager', relationship: 'Manager', cadence: 'Weekly', focus: 'KPI ownership, brand bar & campaign priorities' },
      { name: 'Sales Leadership', role: 'Revenue Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Lead quality, enablement & pipeline targets' },
      { name: 'Product Marketing Peer', role: 'PMM Partner', relationship: 'Peer', cadence: 'Weekly', focus: 'Messaging consistency & launch calendar' },
      { name: 'Creative / Design Lead', role: 'Brand Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Visual assets & campaign turnaround' },
      { name: 'RevOps / Analytics Lead', role: 'Data Partner', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Attribution hygiene & dashboard tracking' },
    ],
    earlyWinIdeas: [
      'Refresh a top-traffic landing page headline/CTA driving higher conversion.',
      'Equip Sales with a 1-page competitive battlecard answering top 3 objections.',
      'Audit dormant email flows and uncover a quick pipeline re-engagement opportunity.',
    ],
  },
  General: {
    skills: [
      { name: 'Role Clarity & Core Domain Fluency', category: 'Core', resources: ['Company strategy & annual OKR deck', 'Internal wiki & SOP library', 'Key stakeholder listening notes'] },
      { name: 'Executive Communication & Structured Updates', category: 'Communication', resources: ['Weekly status template (Wins/Blockers/Next)', 'Pyramid Principle summary guide', 'Shadow a leadership readout'] },
      { name: 'Cross-Functional Collaboration', category: 'Collaboration', resources: ['Stakeholder mapping canvas', 'Project kickoff checklist', 'Meeting agenda & action-item habit'] },
      { name: 'Data-Driven Decision Making', category: 'Analytics', resources: ['Team KPI scorecard walkthrough', 'Root-cause 5-Whys analysis template', 'Quarterly business review archive'] },
    ],
    phaseObjectives: {
      1: [
        'Understand team goals, operating rhythms, core tools, and how success is measured.',
        'Complete structured listening conversations with your manager, peers, and key partners.',
        'Deliver your first reliable, visible contribution to build immediate credibility.',
      ],
      2: [
        'Take independent ownership of a meaningful core workflow or project.',
        'Identify and remove at least one recurring bottleneck, gap, or manual process.',
        'Actively share concise progress updates and solicit feedback mid-flight.',
      ],
      3: [
        'Demonstrate measurable business impact tied directly to team KPIs.',
        'Establish scalable documentation, playbooks, or rhythms that elevate others.',
        'Align with leadership on an ambitious Days 91–180 growth and career plan.',
      ],
    },
    weeklyThemes: [
      'Foundations, Tools & Role Expectations',
      'Team Context & Listening Tour',
      'Workflow Mastery & Early Contribution',
      'Day 30 Alignment & Feedback Check',
      'Independent Project Ownership',
      'Cross-Functional Execution',
      'Process Improvement Proposal',
      'Day 60 Progress & Impact Review',
      'Scaling Reliability & Visibility',
      'Mentoring, Docs & Knowledge Sharing',
      'KPI Readout & Executive Summary',
      'Day 90 Review & Next-90 Roadmap',
    ],
    stakeholders: [
      { name: 'Direct Manager', role: 'Hiring Manager', relationship: 'Manager', cadence: 'Weekly', focus: 'Expectations, priorities & continuous feedback' },
      { name: 'Onboarding Buddy', role: 'Go-To Peer', relationship: 'Peer', cadence: 'Weekly', focus: 'Unwritten norms, shortcuts & day-to-day questions' },
      { name: 'Key Cross-Functional Partner', role: 'Adjacent Team Lead', relationship: 'Cross-Functional', cadence: 'Bi-weekly', focus: 'Shared dependencies & handoff expectations' },
      { name: 'Skip-Level Leader', role: 'Department Leader', relationship: 'Executive', cadence: 'Monthly', focus: 'Big-picture strategy & long-term vision' },
      { name: 'Operations / People Partner', role: 'Support Partner', relationship: 'Cross-Functional', cadence: 'Monthly', focus: 'Policies, resources & onboarding feedback' },
    ],
    earlyWinIdeas: [
      'Create a clean FAQ or onboarding checklist from your fresh-eyes experience.',
      'Resolve a small recurring bottleneck that saves teammates time every week.',
      'Publish a crisp Day 30 observations memo highlighting opportunities and wins.',
    ],
  },
};

// Map additional departments gracefully onto closest rich template while preserving exact label
function getTemplate(department) {
  if (DEPARTMENT_LIBRARY[department]) return DEPARTMENT_LIBRARY[department];
  const map = {
    'Data & Analytics': 'Engineering',
    Operations: 'General',
    'Customer Success': 'Sales',
    Finance: 'General',
    'HR / People': 'General',
    Legal: 'General',
  };
  return DEPARTMENT_LIBRARY[map[department]] || DEPARTMENT_LIBRARY.General;
}

function levelMultiplier(level) {
  const map = {
    'Intern / Entry-Level': { scope: 'foundational tasks with guided feedback', leadershipVerb: 'Support and co-own', autonomy: 'guided' },
    'Mid-Level': { scope: 'end-to-end individual deliverables', leadershipVerb: 'Own and deliver', autonomy: 'independent' },
    Senior: { scope: 'complex initiatives across squad partners', leadershipVerb: 'Lead and elevate', autonomy: 'high-autonomy' },
    'Staff / Lead': { scope: 'multi-team systems and technical/functional standards', leadershipVerb: 'Architect and multiply', autonomy: 'strategic' },
    'Manager / Director': { scope: 'team operating rhythm, coaching, and KPI ownership', leadershipVerb: 'Align, coach, and scale', autonomy: 'executive' },
    Executive: { scope: 'organizational strategy, cross-functional alignment, and board-level outcomes', leadershipVerb: 'Set vision and transform', autonomy: 'executive' },
  };
  return map[level] || map['Mid-Level'];
}

export function generateOnboardingPlan(profile) {
  const dept = profile.department || 'General';
  const role = profile.jobTitle || 'Team Member';
  const company = profile.company || 'your company';
  const level = profile.experienceLevel || 'Mid-Level';
  const tmpl = getTemplate(dept);
  const lvl = levelMultiplier(level);

  const phases = [
    {
      id: 'phase-1',
      number: 1,
      range: 'Days 1–30',
      title: 'Learn & Immerse',
      subtitle: `Build deep context on ${company}, ${dept} priorities, and working norms`,
      color: '#2563EB',
      theme: 'Listen first, learn systems rapidly, earn early trust.',
      successCriteria: `Clear understanding of ${role} expectations, mapped key stakeholders, and at least 1 visible early win shipped.`,
      objectives: tmpl.phaseObjectives[1].map((text, idx) => ({
        id: createId('obj'),
        text,
        completed: false,
        kpi: idx === 0 ? 'Completed by Day 14' : idx === 1 ? 'Documented & shared' : '5+ stakeholder chats',
      })),
      deliverables: [
        `Day 30 Observations & Questions Memo for ${profile.managerName || 'your manager'}`,
        'Stakeholder Map & Communication Cadence Tracker',
        `1 completed quick-win deliverable (${tmpl.earlyWinIdeas[0].toLowerCase().replace(/\.$/, '')})`,
      ],
    },
    {
      id: 'phase-2',
      number: 2,
      range: 'Days 31–60',
      title: 'Contribute & Collaborate',
      subtitle: `Transition to ${lvl.autonomy} ownership of ${lvl.scope}`,
      color: '#0EA5E9',
      theme: 'Move from observer to reliable owner and collaborative force multiplier.',
      successCriteria: `On-time delivery of a core ${dept} initiative, proactive feedback loop active, and cross-functional trust established.`,
      objectives: tmpl.phaseObjectives[2].map((text, idx) => ({
        id: createId('obj'),
        text,
        completed: false,
        kpi: idx === 0 ? 'Shipped with measurable output' : idx === 1 ? '2+ improvements proposed' : 'Validated with stakeholders',
      })),
      deliverables: [
        'Primary 60-Day Project / Initiative Readout',
        'Process Improvement or Documentation Contribution',
        'Day 60 Mid-Point Manager Calibration Notes',
      ],
    },
    {
      id: 'phase-3',
      number: 3,
      range: 'Days 61–90',
      title: 'Lead & Own',
      subtitle: `${lvl.leadershipVerb} measurable outcomes and chart your next-90 trajectory`,
      color: '#1E3A8A',
      theme: 'Drive strategic impact, scale your influence, and present your Day 90 story.',
      successCriteria: `Quantified impact tied to ${company} OKRs, strong feedback ratings, and approved Days 91–180 roadmap.`,
      objectives: tmpl.phaseObjectives[3].map((text, idx) => ({
        id: createId('obj'),
        text,
        completed: false,
        kpi: idx === 0 ? 'Quantified business metric' : idx === 1 ? 'Shared across team' : 'Signed off in Day 90 review',
      })),
      deliverables: [
        'Day 90 Executive Impact Summary & Portfolio',
        'Playbook / Enablement Asset for Future New Hires',
        'Approved Days 91–180 Career Growth Roadmap',
      ],
    },
  ];

  return {
    generatedAt: new Date().toISOString(),
    summary: `Tailored ${level} ${role} onboarding plan for ${company} (${dept}), structured around ${lvl.scope}.`,
    phases,
  };
}

export function generateWeeklyChecklists(profile) {
  const dept = profile.department || 'General';
  const role = profile.jobTitle || 'Team Member';
  const company = profile.company || 'your company';
  const tmpl = getTemplate(dept);
  const startDate = profile.startDate || todayISO();

  const categories = ['Execution', 'Learning', 'Networking', 'Admin', 'Reflection'];

  const weekTasks = (weekNum) => {
    const phase = weekNum <= 4 ? 1 : weekNum <= 8 ? 2 : 3;
    const dueBase = (weekNum - 1) * 7;
    const baseItems = {
      1: [
        { title: `Complete IT access, core ${dept} tools & security setup`, category: 'Admin', priority: 'High', estMinutes: 60 },
        { title: `Align on 30-60-90 success metrics with ${profile.managerName || 'manager'}`, category: 'Networking', priority: 'High', estMinutes: 45 },
        { title: `Read ${company} mission, product overview & current quarterly OKRs`, category: 'Learning', priority: 'Medium', estMinutes: 90 },
        { title: 'Write Week 1 journal reflection & open questions list', category: 'Reflection', priority: 'Medium', estMinutes: 20 },
      ],
      2: [
        { title: `Schedule 30-min listening chats with 3 core ${dept} teammates`, category: 'Networking', priority: 'High', estMinutes: 90 },
        { title: `Deep-dive into core ${dept} workflows, dashboards & archives`, category: 'Learning', priority: 'High', estMinutes: 120 },
        { title: 'Identify one small friction point you can safely fix as an early win', category: 'Execution', priority: 'Medium', estMinutes: 45 },
        { title: 'Review key acronyms, processes & unwritten team norms with buddy', category: 'Learning', priority: 'Low', estMinutes: 30 },
      ],
      3: [
        { title: 'Ship or deliver your first small, low-risk scoped contribution', category: 'Execution', priority: 'High', estMinutes: 120 },
        { title: 'Meet 2 cross-functional partners to map handoffs & pain points', category: 'Networking', priority: 'Medium', estMinutes: 60 },
        { title: 'Shadow a recurring team ceremony or customer touchpoint', category: 'Learning', priority: 'Medium', estMinutes: 60 },
        { title: 'Document fresh-eyes onboarding improvements in team wiki', category: 'Execution', priority: 'Low', estMinutes: 45 },
      ],
      4: [
        { title: 'Draft concise Day 30 Observations & Early Wins memo', category: 'Reflection', priority: 'High', estMinutes: 60 },
        { title: 'Complete Day 30 calibration check-in with manager', category: 'Networking', priority: 'High', estMinutes: 45 },
        { title: 'Request candid first-month feedback & convert to 2 action items', category: 'Reflection', priority: 'High', estMinutes: 30 },
        { title: 'Confirm primary Phase 2 project scope & success metrics', category: 'Execution', priority: 'Medium', estMinutes: 45 },
      ],
      5: [
        { title: 'Break down your core Phase 2 initiative into weekly milestones', category: 'Execution', priority: 'High', estMinutes: 60 },
        { title: 'Share kickoff note outlining goals, timeline & risks', category: 'Networking', priority: 'High', estMinutes: 30 },
        { title: 'Advance skill goal #1 with focused practice or course module', category: 'Learning', priority: 'Medium', estMinutes: 90 },
        { title: 'Update stakeholder map with rapport status & next touchpoints', category: 'Networking', priority: 'Low', estMinutes: 20 },
      ],
      6: [
        { title: 'Deliver key midpoint milestone on core Phase 2 project', category: 'Execution', priority: 'High', estMinutes: 150 },
        { title: 'Solicit peer review/critique early before finalizing work', category: 'Networking', priority: 'Medium', estMinutes: 45 },
        { title: 'Share proactive async progress update (Status / Wins / Risks)', category: 'Execution', priority: 'Medium', estMinutes: 25 },
        { title: 'Log a concrete impact metric into Early Wins tracker', category: 'Reflection', priority: 'Low', estMinutes: 15 },
      ],
      7: [
        { title: `Propose a practical process, quality, or workflow upgrade for ${dept}`, category: 'Execution', priority: 'High', estMinutes: 90 },
        { title: 'Hold skip-level coffee chat sharing early insights & curiosity', category: 'Networking', priority: 'Medium', estMinutes: 30 },
        { title: 'Review peer feedback trends & close at least one growth loop', category: 'Learning', priority: 'Medium', estMinutes: 45 },
        { title: 'Prepare draft readout metrics ahead of Day 60 review', category: 'Reflection', priority: 'Medium', estMinutes: 45 },
      ],
      8: [
        { title: 'Complete Day 60 Impact Review with manager', category: 'Networking', priority: 'High', estMinutes: 45 },
        { title: 'Finalize & ship core Phase 2 deliverable cleanly', category: 'Execution', priority: 'High', estMinutes: 120 },
        { title: 'Quantify outcomes & capture testimonials or stakeholder quotes', category: 'Reflection', priority: 'Medium', estMinutes: 30 },
        { title: 'Define Phase 3 ownership stretch goal & visibility milestone', category: 'Execution', priority: 'High', estMinutes: 45 },
      ],
      9: [
        { title: `Kick off Phase 3 high-visibility ${role} initiative`, category: 'Execution', priority: 'High', estMinutes: 120 },
        { title: 'Drive cross-functional alignment around success criteria', category: 'Networking', priority: 'High', estMinutes: 60 },
        { title: 'Advance skill goal #2 & apply learnings directly on the job', category: 'Learning', priority: 'Medium', estMinutes: 90 },
        { title: 'Check progress against Day 60 manager feedback commitments', category: 'Reflection', priority: 'Medium', estMinutes: 25 },
      ],
      10: [
        { title: 'Document repeatable playbook, guide, or SOP for teammates', category: 'Execution', priority: 'High', estMinutes: 90 },
        { title: 'Support or mentor a peer with fresh context or pairing', category: 'Networking', priority: 'Medium', estMinutes: 45 },
        { title: 'Identify top 2–3 opportunities for Days 91–180 roadmap', category: 'Reflection', priority: 'Medium', estMinutes: 40 },
        { title: 'Audit stakeholder network for executive sponsors & allies', category: 'Networking', priority: 'Low', estMinutes: 25 },
      ],
      11: [
        { title: 'Compile quantitative KPI impact for your 90-day story', category: 'Execution', priority: 'High', estMinutes: 75 },
        { title: 'Share a demo or summary of key wins in team all-hands', category: 'Networking', priority: 'High', estMinutes: 45 },
        { title: 'Request structured Day 90 peer & cross-functional feedback', category: 'Reflection', priority: 'Medium', estMinutes: 30 },
        { title: 'Draft Days 91–180 career roadmap recommendations', category: 'Learning', priority: 'Medium', estMinutes: 60 },
      ],
      12: [
        { title: 'Deliver polished Day 90 Performance & Impact Review', category: 'Networking', priority: 'High', estMinutes: 60 },
        { title: 'Finalize & share your Days 91–180 career growth plan with manager', category: 'Execution', priority: 'High', estMinutes: 45 },
        { title: 'Celebrate key milestones & thank onboarding allies', category: 'Networking', priority: 'Medium', estMinutes: 30 },
        { title: 'Export 90-Day Summary report for your career brag doc', category: 'Reflection', priority: 'Low', estMinutes: 20 },
      ],
    };

    return (baseItems[weekNum] || []).map((item, idx) => ({
      id: createId('chk'),
      title: item.title,
      category: categories.includes(item.category) ? item.category : 'Execution',
      priority: item.priority,
      estMinutes: item.estMinutes,
      completed: false,
      dueDate: getDateOffset(startDate, dueBase + Math.min(4, idx + 1)),
      notes: '',
    }));
  };

  return Array.from({ length: 12 }, (_, idx) => {
    const weekNumber = idx + 1;
    const phase = weekNumber <= 4 ? 1 : weekNumber <= 8 ? 2 : 3;
    return {
      weekNumber,
      phase,
      title: tmpl.weeklyThemes[idx] || `Week ${weekNumber} Execution`,
      aiTip:
        phase === 1
          ? 'Ask high-context questions and take crisp notes—listening well now compounds speed for the entire year.'
          : phase === 2
            ? 'Over-communicate status proactively and share work-in-progress early to catch alignment gaps fast.'
            : 'Connect every deliverable back to business outcomes and frame proposals around next-quarter priorities.',
      items: weekTasks(weekNumber),
    };
  });
}

export function generateInitialTasks(profile) {
  const start = todayISO();
  return [
    {
      id: createId('tsk'),
      title: `Send welcome intro & coffee-chat note to ${profile.managerName || 'manager'}`,
      description: 'Confirm recurring 1:1 slot and share top 3 goals for your first month.',
      status: 'Todo',
      priority: 'High',
      category: 'Networking',
      phase: 1,
      dueDate: start,
      estMinutes: 20,
      completedAt: null,
    },
    {
      id: createId('tsk'),
      title: `Review ${profile.company || 'company'} strategy & current quarterly OKRs`,
      description: 'Capture key priorities, acronyms, and questions for your next 1:1.',
      status: 'In Progress',
      priority: 'High',
      category: 'Learning',
      phase: 1,
      dueDate: start,
      estMinutes: 45,
      completedAt: null,
    },
    {
      id: createId('tsk'),
      title: `Verify core ${profile.department || 'team'} workspace tools & permissions`,
      description: 'Ensure access to repo, docs, analytics, calendar, and messaging channels.',
      status: 'Todo',
      priority: 'Medium',
      category: 'Admin',
      phase: 1,
      dueDate: getDateOffset(start, 1),
      estMinutes: 30,
      completedAt: null,
    },
    {
      id: createId('tsk'),
      title: 'Draft your first quick-win hypothesis list',
      description: 'Note 2–3 small improvements you spotted with fresh eyes during week one.',
      status: 'Todo',
      priority: 'Medium',
      category: 'Execution',
      phase: 1,
      dueDate: getDateOffset(start, 2),
      estMinutes: 30,
      completedAt: null,
    },
  ];
}

export function generateLearningGoals(profile) {
  const tmpl = getTemplate(profile.department || 'General');
  const startDate = profile.startDate || todayISO();
  return tmpl.skills.map((s, idx) => ({
    id: createId('lrn'),
    skill: s.name,
    category: s.category,
    currentLevel: idx === 0 ? 2 : 1,
    targetLevel: 4,
    hoursLogged: 0,
    targetHours: idx < 2 ? 12 : 8,
    targetDate: getDateOffset(startDate, (idx + 1) * 20),
    status: idx === 0 ? 'In Progress' : 'Planned',
    aiRecommended: true,
    resources: s.resources.map((title) => ({ id: createId('res'), title, completed: false })),
    notes: `Recommended for ${profile.experienceLevel || 'Mid-Level'} ${profile.jobTitle || 'role'} in ${profile.department || 'team'}.`,
  }));
}

export function generateStakeholders(profile) {
  const tmpl = getTemplate(profile.department || 'General');
  return tmpl.stakeholders.map((st, idx) => ({
    id: createId('stk'),
    name: idx === 0 && profile.managerName ? profile.managerName : idx === 1 && profile.buddyName ? profile.buddyName : st.name,
    role: st.role,
    department: profile.department || 'Cross-Functional',
    relationship: st.relationship,
    cadence: st.cadence,
    status: idx === 0 ? 'Building' : 'Not Met',
    lastMet: '',
    goal: st.focus,
    notes: '',
  }));
}

export function generateInitialMeetings(profile) {
  const start = profile.startDate || todayISO();
  const manager = profile.managerName || 'Direct Manager';
  return [
    {
      id: createId('mtg'),
      title: `Weekly 1:1 with ${manager}`,
      type: 'Manager 1:1',
      attendee: manager,
      date: getDateOffset(todayISO(), 2),
      time: '10:00',
      durationMinutes: 30,
      location: 'Video Call / Zoom',
      reminder: '15 min before',
      status: 'Upcoming',
      agenda: [
        'Share top progress highlights since last sync',
        'Align on this week’s #1 priority outcome',
        'Review open questions or blockers',
        'Request 1 piece of directional feedback',
      ],
      notes: '',
    },
    {
      id: createId('mtg'),
      title: 'Day 30 Onboarding Check-In',
      type: 'Milestone Review',
      attendee: manager,
      date: getDateOffset(start, 29),
      time: '14:00',
      durationMinutes: 45,
      location: 'Conference Room / Video',
      reminder: '1 day before',
      status: 'Upcoming',
      agenda: [
        'Present Day 30 observations & listening tour insights',
        'Review early win impact & ramp velocity',
        'Confirm Phase 2 ownership project & success KPIs',
        'Calibrate feedback & communication cadence',
      ],
      notes: '',
    },
    {
      id: createId('mtg'),
      title: 'Day 60 Impact Review',
      type: 'Milestone Review',
      attendee: manager,
      date: getDateOffset(start, 59),
      time: '14:00',
      durationMinutes: 45,
      location: 'Conference Room / Video',
      reminder: '1 day before',
      status: 'Upcoming',
      agenda: [
        'Review core Phase 2 deliverables and outcomes',
        'Discuss cross-functional feedback themes',
        'Align on Phase 3 leadership stretch goals',
      ],
      notes: '',
    },
    {
      id: createId('mtg'),
      title: 'Day 90 Performance & Career Roadmap Review',
      type: 'Milestone Review',
      attendee: manager,
      date: getDateOffset(start, 89),
      time: '15:00',
      durationMinutes: 60,
      location: 'Executive Room / Video',
      reminder: '1 day before',
      status: 'Upcoming',
      agenda: [
        'Present quantified 90-day accomplishments',
        'Review growth against role expectations',
        'Align on personalized Days 91–180 roadmap',
      ],
      notes: '',
    },
  ];
}

export function generateInitialMilestones(profile) {
  const start = profile.startDate || todayISO();
  const tmpl = getTemplate(profile.department || 'General');
  return [
    {
      id: createId('ms'),
      title: 'First Visible Early Win',
      description: tmpl.earlyWinIdeas[0],
      type: 'Early Win',
      phase: 1,
      impactMetric: 'Saved team time / removed friction',
      visibility: 'Team',
      date: getDateOffset(start, 18),
      achieved: false,
      isSystemMilestone: true,
    },
    {
      id: createId('ms'),
      title: 'Day 30 Check-In Completed',
      description: `Complete structured listening memo and align with ${profile.managerName || 'manager'} on Phase 2 scope.`,
      type: 'Milestone',
      phase: 1,
      impactMetric: 'Aligned 30-60-90 scorecard',
      visibility: 'Manager',
      date: getDateOffset(start, 30),
      achieved: false,
      isSystemMilestone: true,
    },
    {
      id: createId('ms'),
      title: 'Core Project Shipped',
      description: `Deliver an end-to-end ${profile.department || 'team'} initiative demonstrating independent ownership.`,
      type: 'Early Win',
      phase: 2,
      impactMetric: 'Measured outcome vs baseline',
      visibility: 'Cross-Functional',
      date: getDateOffset(start, 55),
      achieved: false,
      isSystemMilestone: true,
    },
    {
      id: createId('ms'),
      title: 'Day 60 Impact Review',
      description: 'Receive mid-point calibration feedback and lock in Phase 3 stretch goals.',
      type: 'Milestone',
      phase: 2,
      impactMetric: 'On-track rating across core pillars',
      visibility: 'Manager',
      date: getDateOffset(start, 60),
      achieved: false,
      isSystemMilestone: true,
    },
    {
      id: createId('ms'),
      title: 'Process / Playbook Improvement',
      description: 'Document or automate a workflow improvement that compounds future team velocity.',
      type: 'Early Win',
      phase: 3,
      impactMetric: 'Adopted by 3+ teammates',
      visibility: 'Cross-Functional',
      date: getDateOffset(start, 78),
      achieved: false,
      isSystemMilestone: true,
    },
    {
      id: createId('ms'),
      title: 'Day 90 Executive Summary & Graduation',
      description: 'Present quantified 90-day outcomes and gain approval for Days 91–180 roadmap.',
      type: 'Milestone',
      phase: 3,
      impactMetric: 'Approved growth & impact plan',
      visibility: 'Leadership',
      date: getDateOffset(start, 90),
      achieved: false,
      isSystemMilestone: true,
    },
  ];
}

export function generateNext90Roadmap(workspace) {
  const profile = workspace.profile || {};
  const role = profile.jobTitle || 'Team Member';
  const dept = profile.department || 'General';
  const company = profile.company || 'your company';
  const level = profile.experienceLevel || 'Mid-Level';

  const growthFeedback = (workspace.feedback || [])
    .filter((f) => f.category === 'Growth Area' || f.sentiment === 'Constructive' || f.sentiment === 'Action Required')
    .slice(0, 2);
  const weakSkills = (workspace.learningGoals || [])
    .filter((g) => g.currentLevel < g.targetLevel)
    .slice(0, 2);

  const focusArea1 = weakSkills[0]?.skill || `Strategic ${dept} Architecture & Execution`;
  const focusArea2 = growthFeedback[0]?.actionItem || `Executive storytelling & cross-functional influence`;

  return {
    generatedAt: new Date().toISOString(),
    headline: `Days 91–180 Career Acceleration Roadmap for ${role}`,
    vision: `Transition from a high-performing new hire at ${company} into a recognized ${level} leader shaping ${dept} strategy and measurable outcomes.`,
    targetCompetencies: [
      { name: focusArea1, currentStage: 'Developing', targetStage: 'Proficient', rationale: 'Bridges your primary technical/domain gap from Days 1–90.' },
      { name: focusArea2, currentStage: 'Emerging', targetStage: 'Strong', rationale: 'Directly responds to your first-90 feedback themes.' },
      { name: 'Strategic Influence & Sponsorship', currentStage: 'Building', targetStage: 'Advocating', rationale: 'Expands visibility beyond your immediate squad.' },
    ],
    horizons: [
      {
        id: 'h-91-120',
        range: 'Days 91–120',
        title: 'Deepen Ownership & Raise the Bar',
        color: '#2563EB',
        items: [
          { id: createId('rm'), title: `Take full quarterly OKR ownership of a high-priority ${dept} stream`, category: 'Ownership', completed: false },
          { id: createId('rm'), title: `Close competency gap in: ${focusArea1}`, category: 'Skill Growth', completed: false },
          { id: createId('rm'), title: 'Establish a crisp bi-weekly executive-ready metrics update', category: 'Visibility', completed: false },
        ],
      },
      {
        id: 'h-121-150',
        range: 'Days 121–150',
        title: 'Multiply Impact Across Teams',
        color: '#0EA5E9',
        items: [
          { id: createId('rm'), title: 'Lead a cross-functional initiative spanning 2+ departments', category: 'Leadership', completed: false },
          { id: createId('rm'), title: 'Mentor a newer team member or onboard a peer effectively', category: 'Mentorship', completed: false },
          { id: createId('rm'), title: `Act on growth theme: ${focusArea2}`, category: 'Feedback', completed: false },
        ],
      },
      {
        id: 'h-151-180',
        range: 'Days 151–180',
        title: 'Elevate Visibility & Chart Next Level',
        color: '#1E3A8A',
        items: [
          { id: createId('rm'), title: 'Present a strategic 6-month proposal to department leadership', category: 'Strategy', completed: false },
          { id: createId('rm'), title: 'Build a formal sponsor relationship outside your direct reporting line', category: 'Sponsorship', completed: false },
          { id: createId('rm'), title: `Conduct 6-month promotion/leveling calibration against next-level rubric`, category: 'Career', completed: false },
        ],
      },
    ],
  };
}

export function generateWorkspaceForProfile(profile) {
  const plan = generateOnboardingPlan(profile);
  const weeklyChecklists = generateWeeklyChecklists(profile);
  const tasks = generateInitialTasks(profile);
  const learningGoals = generateLearningGoals(profile);
  const stakeholders = generateStakeholders(profile);
  const meetings = generateInitialMeetings(profile);
  const milestones = generateInitialMilestones(profile);

  const workspace = {
    profile: { ...profile },
    plan,
    weeklyChecklists,
    tasks,
    learningGoals,
    stakeholders,
    meetings,
    journal: [],
    feedback: [],
    milestones,
    chatHistory: [
      {
        id: createId('msg'),
        role: 'assistant',
        source: 'builtin',
        timestamp: new Date().toISOString(),
        content: `Welcome to **First90**, ${profile.fullName?.split(' ')[0] || 'there'}! 🎉\n\nI’ve built your personalized **30-60-90 day onboarding plan** for **${profile.jobTitle}** in **${profile.department}** at **${profile.company}**.\n\nHere’s what I recommend doing in your first 48 hours:\n1. Review **Phase 1 (Learn & Immerse)** inside your 30-60-90 Plan.\n2. Confirm your first **Manager 1:1** agenda in **Calendar & 1:1s**.\n3. Knock out today’s top priority task in **Daily Tasks**.\n\nAsk me anytime to prep for a 1:1, analyze your progress, suggest weekly activities, or coach you through a workplace challenge!`,
      },
    ],
    roadmap: null,
  };
  workspace.roadmap = generateNext90Roadmap(workspace);
  return workspace;
}

export function computeMetrics(workspace) {
  const profile = workspace.profile || {};
  const dayNumber = getDayNumber(profile.startDate);
  const currentWeek = Math.max(1, Math.min(12, Math.ceil(dayNumber / 7)));
  const currentPhase = dayNumber <= 30 ? 1 : dayNumber <= 60 ? 2 : 3;

  // Weekly checklist stats
  const allCheckItems = (workspace.weeklyChecklists || []).flatMap((w) => w.items || []);
  const completedCheckItems = allCheckItems.filter((i) => i.completed).length;
  const checklistPct = allCheckItems.length ? Math.round((completedCheckItems / allCheckItems.length) * 100) : 0;

  // Daily tasks stats
  const tasks = workspace.tasks || [];
  const completedTasks = tasks.filter((t) => t.status === 'Done').length;
  const taskPct = tasks.length ? Math.round((completedTasks / tasks.length) * 100) : 0;

  // Plan phase objectives stats
  const phases = (workspace.plan?.phases || []).map((p) => {
    const objs = p.objectives || [];
    const doneObjs = objs.filter((o) => o.completed).length;
    const wkItems = (workspace.weeklyChecklists || []).filter((w) => w.phase === p.number).flatMap((w) => w.items || []);
    const doneWk = wkItems.filter((i) => i.completed).length;
    const total = objs.length + wkItems.length;
    const done = doneObjs + doneWk;
    return {
      number: p.number,
      range: p.range,
      title: p.title,
      color: p.color,
      objectivesDone: doneObjs,
      objectivesTotal: objs.length,
      checklistDone: doneWk,
      checklistTotal: wkItems.length,
      percent: total ? Math.round((done / total) * 100) : 0,
    };
  });

  // Learning stats
  const learning = workspace.learningGoals || [];
  const totalLearningHours = learning.reduce((acc, g) => acc + (Number(g.hoursLogged) || 0), 0);
  const learningProgressPct = learning.length
    ? Math.round(
        (learning.reduce((acc, g) => acc + Math.min(1, (g.currentLevel - 0) / Math.max(1, g.targetLevel)), 0) /
          learning.length) *
          100,
      )
    : 0;

  // Stakeholders
  const stakeholders = workspace.stakeholders || [];
  const connectedStakeholders = stakeholders.filter((s) => s.status === 'Building' || s.status === 'Strong Ally').length;
  const networkingPct = stakeholders.length ? Math.round((connectedStakeholders / stakeholders.length) * 100) : 0;

  // Milestones / Early Wins
  const milestones = workspace.milestones || [];
  const achievedMilestones = milestones.filter((m) => m.achieved).length;
  const earlyWinsCount = milestones.filter((m) => m.type === 'Early Win' && m.achieved).length;
  const milestonePct = milestones.length ? Math.round((achievedMilestones / milestones.length) * 100) : 0;

  // Feedback
  const feedback = workspace.feedback || [];
  const positiveFeedback = feedback.filter((f) => f.sentiment === 'Positive').length;
  const resolvedFeedback = feedback.filter((f) => f.resolved).length;
  const feedbackPct = feedback.length ? Math.round(((positiveFeedback + resolvedFeedback) / (feedback.length * 1.6)) * 100) : 65;

  // Journal / Confidence
  const journal = [...(workspace.journal || [])].sort((a, b) => a.weekNumber - b.weekNumber);
  const avgConfidence = journal.length
    ? Number((journal.reduce((acc, j) => acc + (Number(j.confidence) || 3), 0) / journal.length).toFixed(1))
    : 0;

  // Overall Readiness Score (weighted across 5 pillars)
  const overallScore = Math.min(
    100,
    Math.round(
      checklistPct * 0.30 +
        taskPct * 0.20 +
        learningProgressPct * 0.15 +
        networkingPct * 0.15 +
        milestonePct * 0.20,
    ),
  );

  // Weekly velocity chart data
  const weeklyVelocity = (workspace.weeklyChecklists || []).map((w) => {
    const total = (w.items || []).length;
    const done = (w.items || []).filter((i) => i.completed).length;
    const journalEntry = journal.find((j) => j.weekNumber === w.weekNumber);
    return {
      week: `W${w.weekNumber}`,
      weekNumber: w.weekNumber,
      completed: done,
      total,
      percent: total ? Math.round((done / total) * 100) : 0,
      confidence: journalEntry ? journalEntry.confidence : null,
      energy: journalEntry ? journalEntry.energy : null,
    };
  });

  // Category distribution across daily tasks + completed weekly items
  const catMap = {};
  tasks.forEach((t) => {
    catMap[t.category || 'Execution'] = (catMap[t.category || 'Execution'] || 0) + 1;
  });
  const categoryBreakdown = Object.entries(catMap).map(([name, value]) => ({ name, value }));

  // Daily streak (simple deterministic streak from completed dates + active journal/tasks)
  const streak = Math.max(
    completedTasks > 0 ? Math.min(14, Math.max(1, completedTasks)) : 0,
    journal.length ? journal.length * 2 : 0,
  );

  return {
    dayNumber,
    currentWeek,
    currentPhase,
    overallScore,
    checklistPct,
    completedCheckItems,
    totalCheckItems: allCheckItems.length,
    taskPct,
    completedTasks,
    totalTasks: tasks.length,
    overdueTasks: tasks.filter((t) => t.status !== 'Done' && t.dueDate && t.dueDate < todayISO()).length,
    learningProgressPct,
    totalLearningHours,
    connectedStakeholders,
    totalStakeholders: stakeholders.length,
    networkingPct,
    achievedMilestones,
    totalMilestones: milestones.length,
    earlyWinsCount,
    milestonePct,
    positiveFeedback,
    totalFeedback: feedback.length,
    openFeedbackActions: feedback.filter((f) => !f.resolved && f.actionItem).length,
    feedbackScore: Math.min(100, feedbackPct),
    avgConfidence,
    streak,
    phases,
    weeklyVelocity,
    categoryBreakdown,
    upcomingMeetingsCount: (workspace.meetings || []).filter((m) => m.status === 'Upcoming' && m.date >= todayISO()).length,
  };
}

export function buildExecutiveSummary(workspace) {
  const m = computeMetrics(workspace);
  const profile = workspace.profile || {};
  const wins = (workspace.milestones || []).filter((ms) => ms.achieved);
  const feedbackPositive = (workspace.feedback || []).filter((f) => f.sentiment === 'Positive');
  const feedbackGrowth = (workspace.feedback || []).filter((f) => f.sentiment !== 'Positive');

  const pillars = [
    { name: 'Execution & Delivery', score: Math.round(m.checklistPct * 0.6 + m.taskPct * 0.4), benchmark: 75 },
    { name: 'Learning & Ramp', score: m.learningProgressPct, benchmark: 70 },
    { name: 'Relationships & Trust', score: m.networkingPct, benchmark: 75 },
    { name: 'Visibility & Early Wins', score: m.milestonePct, benchmark: 65 },
    { name: 'Feedback Integration', score: m.feedbackScore, benchmark: 70 },
  ];

  const strongest = [...pillars].sort((a, b) => b.score - a.score)[0];
  const watchArea = [...pillars].sort((a, b) => a.score - b.score)[0];

  const executiveNarrative =
    `By Day ${m.dayNumber} of 90 as ${profile.jobTitle} (${profile.experienceLevel}) in ${profile.department} at ${profile.company}, ` +
    `overall onboarding readiness stands at ${m.overallScore}%. ${wins.length} key milestones and early wins have been delivered, ` +
    `${m.completedCheckItems}/${m.totalCheckItems} weekly onboarding actions are complete, and ${m.connectedStakeholders}/${m.totalStakeholders} priority stakeholders are actively engaged. ` +
    `Momentum is strongest in ${strongest.name} (${strongest.score}%), while the highest-leverage opportunity for the remaining days is ${watchArea.name} (${watchArea.score}%).`;

  const talkingPoints = [
    `Highlight ${wins.length ? wins.slice(0, 2).map((w) => `"${w.title}"`).join(' and ') : 'your early learning velocity and stakeholder listening tour'}.`,
    `Share that you completed ${m.completedCheckItems} checklist milestones and logged ${m.totalLearningHours} focused learning hours.`,
    feedbackGrowth.length
      ? `Address how you are turning "${feedbackGrowth[0].title}" into concrete habits.`
      : 'Ask directly for one blind spot you can improve before the next milestone review.',
    `Walk through your Days 91–180 roadmap to confirm scope, visibility, and career growth alignment.`,
  ];

  const risksAndRecommendations = [];
  if (m.overdueTasks > 0) {
    risksAndRecommendations.push(`Clear ${m.overdueTasks} overdue daily task${m.overdueTasks > 1 ? 's' : ''} to protect execution credibility.`);
  }
  if (m.networkingPct < 60) {
    risksAndRecommendations.push('Schedule 2 stakeholder coffee chats this week—strong cross-functional trust accelerates project approvals.');
  }
  if (m.totalLearningHours < 6 && m.dayNumber > 14) {
    risksAndRecommendations.push('Block two 45-minute calendar slots for deliberate skill development to stay ahead of Phase 2 scope.');
  }
  if (m.openFeedbackActions > 0) {
    risksAndRecommendations.push(`Close out ${m.openFeedbackActions} open feedback action item${m.openFeedbackActions > 1 ? 's' : ''} before your next milestone check-in.`);
  }
  if (!risksAndRecommendations.length) {
    risksAndRecommendations.push('You are tracking strongly across core pillars—focus on quantifying impact metrics for your Day 90 showcase.');
  }

  return {
    generatedAt: new Date().toISOString(),
    dayNumber: m.dayNumber,
    overallScore: m.overallScore,
    pillars,
    executiveNarrative,
    topAccomplishments: wins.map((w) => ({
      title: w.title,
      impactMetric: w.impactMetric,
      phase: w.phase,
      visibility: w.visibility,
    })),
    positiveThemes: feedbackPositive.map((f) => f.title),
    growthThemes: feedbackGrowth.map((f) => f.title),
    talkingPoints,
    risksAndRecommendations,
    metrics: m,
  };
}

// Optional live external AI caller (Gemini / OpenAI) with graceful fallback
async function callExternalAI({ provider, model, apiKey, systemPrompt, userPrompt }) {
  if (!apiKey || provider === 'builtin') return null;

  if (provider === 'gemini') {
    const geminiModel = model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.7, maxOutputTokens: 900 },
      }),
    });
    if (!res.ok) throw new Error(`Gemini API returned ${res.status}`);
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
  }

  if (provider === 'openai') {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || 'gpt-4o-mini',
        temperature: 0.7,
        max_tokens: 900,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI API returned ${res.status}`);
    const data = await res.json();
    return data?.choices?.[0]?.message?.content?.trim() || null;
  }

  return null;
}

function buildContextBrief(workspace) {
  const p = workspace.profile || {};
  const m = computeMetrics(workspace);
  const openTasks = (workspace.tasks || []).filter((t) => t.status !== 'Done').slice(0, 5).map((t) => t.title);
  const nextMeeting = (workspace.meetings || []).find((mt) => mt.status === 'Upcoming' && mt.date >= todayISO());
  const recentFeedback = (workspace.feedback || []).slice(0, 3).map((f) => `${f.category}: ${f.title} (${f.sentiment})`);
  return [
    `Employee: ${p.fullName} — ${p.experienceLevel} ${p.jobTitle} in ${p.department} at ${p.company}`,
    `Progress: Day ${m.dayNumber}/90 (Week ${m.currentWeek}, Phase ${m.currentPhase}), Readiness Score ${m.overallScore}%`,
    `Checklist: ${m.completedCheckItems}/${m.totalCheckItems} (${m.checklistPct}%), Daily Tasks: ${m.completedTasks}/${m.totalTasks} (${m.overdueTasks} overdue)`,
    `Stakeholders connected: ${m.connectedStakeholders}/${m.totalStakeholders}, Early wins achieved: ${m.earlyWinsCount}, Learning hours: ${m.totalLearningHours}h`,
    `Avg Confidence: ${m.avgConfidence || 'Not logged yet'}/5`,
    openTasks.length ? `Open Tasks: ${openTasks.join('; ')}` : 'Open Tasks: None',
    nextMeeting ? `Next Meeting: ${nextMeeting.title} on ${nextMeeting.date} at ${nextMeeting.time}` : 'Next Meeting: None scheduled',
    recentFeedback.length ? `Recent Feedback: ${recentFeedback.join('; ')}` : 'Recent Feedback: None logged yet',
  ].join('\n');
}

export async function generateMentorReply({ message, workspace, aiConfig }) {
  const p = workspace.profile || {};
  const m = computeMetrics(workspace);
  const context = buildContextBrief(workspace);
  const systemPrompt = `You are First90 AI Mentor, a warm, crisp, executive-grade career coach guiding a new employee through their first 90 days at work. Use markdown bullets and bold highlights cleanly. Always ground advice in their real onboarding metrics and role context below. Keep responses concise (150–300 words) and actionable.\n\nLIVE CONTEXT:\n${context}`;

  if (aiConfig?.provider && aiConfig.provider !== 'builtin' && aiConfig.apiKey) {
    try {
      const liveText = await callExternalAI({
        provider: aiConfig.provider,
        model: aiConfig.model,
        apiKey: aiConfig.apiKey,
        systemPrompt,
        userPrompt: message,
      });
      if (liveText) return { content: liveText, source: aiConfig.provider };
    } catch {
      // Gracefully fall back to built-in intelligence
    }
  }

  // Intelligent built-in career AI engine tuned to live workspace state
  const q = message.toLowerCase();
  const firstName = p.fullName?.split(' ')[0] || 'there';
  const openTasks = (workspace.tasks || []).filter((t) => t.status !== 'Done');
  const overdue = openTasks.filter((t) => t.dueDate && t.dueDate < todayISO());
  const nextMtg = (workspace.meetings || []).find((mt) => mt.status === 'Upcoming' && mt.date >= todayISO());
  const unmet = (workspace.stakeholders || []).filter((s) => s.status === 'Not Met' || s.status === 'Intro Scheduled');
  const activeWeek = (workspace.weeklyChecklists || []).find((w) => w.weekNumber === m.currentWeek);
  const pendingWeekItems = (activeWeek?.items || []).filter((i) => !i.completed).slice(0, 3);
  const wins = (workspace.milestones || []).filter((ms) => ms.achieved);
  const growthFb = (workspace.feedback || []).filter((f) => f.sentiment !== 'Positive');

  let content = '';

  if (q.includes('1:1') || q.includes('meeting') || q.includes('prep') || q.includes('manager')) {
    content = `Here’s a sharp, executive-ready agenda for your ${nextMtg ? `**${nextMtg.title}** (${nextMtg.date})` : `next 1:1 with **${p.managerName || 'your manager'}**`}:\n\n` +
      `- **Progress Snapshot (2 min):** You’re on **Day ${m.dayNumber}/90** with **${m.overallScore}% readiness** and **${m.completedCheckItems}/${m.totalCheckItems}** checklist items complete.\n` +
      `- **Recent Wins:** ${wins.length ? `Highlight **${wins[0].title}** (${wins[0].impactMetric}).` : `Share key learnings from your Week ${m.currentWeek} focus on *${activeWeek?.title || 'onboarding foundations'}*.`}\n` +
      `- **Priority Calibration:** Confirm that *${openTasks[0]?.title || 'your core Phase deliverable'}* is still the highest-leverage use of your week.\n` +
      `- **Coaching Question to Ask:** *"What is one thing I could start doing differently this week to deliver at the top end of expectations for a ${p.experienceLevel} ${p.jobTitle}?"*`;
  } else if (q.includes('progress') || q.includes('analyze') || q.includes('status') || q.includes('score') || q.includes('risk')) {
    const statusLabel = m.overallScore >= 70 ? 'Ahead of pace' : m.overallScore >= 40 ? 'Solid momentum' : 'Early ramp stage';
    content = `**Progress Analysis — Day ${m.dayNumber} of 90 (${statusLabel})**\n\n` +
      `- **Overall Readiness:** **${m.overallScore}%** across execution, learning, networking, and milestones.\n` +
      `- **What’s Working Well:** ${m.completedCheckItems} checklist items finished, **${m.earlyWinsCount} early wins**, and **${m.connectedStakeholders}/${m.totalStakeholders}** stakeholders engaged.\n` +
      `- **Risks to Watch:**\n` +
      `  1. ${overdue.length ? `**${overdue.length} overdue daily task(s)** — clear *"${overdue[0].title}"* first.` : 'No overdue tasks — great execution discipline!'}\n` +
      `  2. ${unmet.length ? `**${unmet.length} key stakeholder(s) not yet building rapport** — consider booking a 20-min chat with *${unmet[0].name}*.` : 'Strong stakeholder coverage across your target map.'}\n` +
      `  3. ${m.totalLearningHours < 6 ? `**Learning hours are light (${m.totalLearningHours}h)** — protect two 45-min focus blocks this week.` : `Solid learning pace (**${m.totalLearningHours}h logged**).`}\n\n` +
      `**My #1 Recommendation for ${firstName}:** Pick one deliverable this week that has a clear *before → after* metric and share a brief update in your team channel.`;
  } else if (q.includes('week') || q.includes('recommend') || q.includes('activit') || q.includes('focus') || q.includes('today')) {
    content = `Here is your recommended focus plan for **Week ${m.currentWeek} (${activeWeek?.title || 'Core Execution'})**:\n\n` +
      (pendingWeekItems.length
        ? pendingWeekItems.map((i, idx) => `${idx + 1}. **${i.title}** *(${i.category} · ~${i.estMinutes} min)*`).join('\n')
        : `- All current Week ${m.currentWeek} items are complete! Advance one Phase ${m.currentPhase} objective or log your weekly reflection journal.`) +
      `\n\n**Bonus High-Leverage Move:** Send a crisp 3-bullet Friday update (*Shipped · Learned · Next Week*) to **${p.managerName || 'your manager'}** — it builds extraordinary trust at ${p.company}.`;
  } else if (q.includes('win') || q.includes('impact') || q.includes('visible') || q.includes('visibility')) {
    const tmpl = getTemplate(p.department);
    content = `Fast, high-credibility **early win ideas** tailored for a **${p.experienceLevel} ${p.jobTitle}** at **${p.company}**:\n\n` +
      tmpl.earlyWinIdeas.map((idea, i) => `${i + 1}. ${idea}`).join('\n') +
      `\n\n**Pro Tip:** Whenever you complete one, log it in **Early Wins** with a concrete metric (time saved, risk avoided, conversion lifted, or teammates unblocked) so it rolls straight into your **90-Day Summary**.`;
  } else if (q.includes('summary') || q.includes('day 30') || q.includes('day 60') || q.includes('day 90') || q.includes('review')) {
    const summary = buildExecutiveSummary(workspace);
    content = `**Draft Check-In Executive Summary (Day ${m.dayNumber}/90)**\n\n${summary.executiveNarrative}\n\n**Suggested Talking Points:**\n` +
      summary.talkingPoints.map((pt) => `- ${pt}`).join('\n');
  } else if (q.includes('imposter') || q.includes('overwhelm') || q.includes('stress') || q.includes('confidence') || q.includes('stuck') || q.includes('pushback')) {
    content = `It is completely normal to feel stretched during Day ${m.dayNumber} of a new ${p.jobTitle} role — especially at ${p.company} where you’re decoding context, relationships, and expectations all at once.\n\n` +
      `Try this **3-step reset**:\n` +
      `1. **Anchor in proof:** You’ve already completed **${m.completedCheckItems} checklist milestones**${wins.length ? ` and achieved **${wins.length} milestone(s)/win(s)**` : ''}. Track progress weekly, not hour-by-hour.\n` +
      `2. **Shrink the next step:** Pick *one* 30-minute task from your list (${openTasks[0] ? `*"${openTasks[0].title}"*` : 'a small learning note'}) and finish it completely.\n` +
      `3. **Convert doubt into curiosity:** Replace *"I should already know this"* with *"Who is the fastest person I can ask for 10 minutes of context?"* — people genuinely appreciate thoughtful questions in your first 90 days.`;
  } else if (q.includes('feedback') || q.includes('growth') || q.includes('career') || q.includes('promot') || q.includes('roadmap')) {
    content = `**Career & Growth Guidance for ${firstName} (${p.experienceLevel} → Next Level)**\n\n` +
      (growthFb.length
        ? `Your logged feedback highlights **${growthFb[0].title}** as a valuable growth lever. Turning that into visible action before Day 90 sends a strong coachability signal.\n\n`
        : `Because you haven’t logged constructive feedback yet, proactively ask 2 peers: *"What’s one thing I could make easier for our team?"*\n\n`) +
      `- **Scope Expansion:** In Phase ${m.currentPhase}, shift from asking *"What should I do?"* to proposing *"Here’s my recommendation and tradeoff—do you agree?"*\n` +
      `- **Visibility:** Tie your next milestone in **${p.department}** directly to a team OKR.\n` +
      `- **Sponsorship:** Aim to have 1 strong relationship with a skip-level leader or cross-functional director by Day 90.`;
  } else {
    content = `Great question, ${firstName}! Looking at your **Day ${m.dayNumber}/90** snapshot (**${m.overallScore}% readiness**, Phase ${m.currentPhase} as **${p.jobTitle}** at **${p.company}**):\n\n` +
      `- **Right now:** Focus on ${activeWeek?.title ? `**${activeWeek.title}**` : 'your core onboarding milestones'}${openTasks[0] ? `, starting with *"${openTasks[0].title}"*` : ''}.\n` +
      `- **Relationship leverage:** ${unmet.length ? `Consider reaching out to **${unmet[0].name}** (${unmet[0].role}) to deepen cross-functional alignment.` : `Maintain your strong stakeholder cadence with ${p.managerName || 'your manager'}.`}\n` +
      `- **Ask me specifically to:** *prep your next 1:1*, *analyze your progress & risks*, *suggest Week ${m.currentWeek} activities*, or *draft your Day ${m.dayNumber <= 35 ? 30 : m.dayNumber <= 65 ? 60 : 90} review summary*.`;
  }

  return { content, source: 'builtin' };
}

export async function polishJournalEntry({ entry, profile, aiConfig }) {
  const systemPrompt = `You are an executive career coach. Turn this employee's weekly journal reflection into concise, polished, impact-focused bullet points ready for a manager 1:1 or performance brag doc. Return plain markdown bullets.`;
  const userPrompt = `Role: ${profile.jobTitle} at ${profile.company} (Week ${entry.weekNumber})\nWins: ${entry.wins}\nLearnings: ${entry.learnings}\nChallenges: ${entry.challenges}\nNext Focus: ${entry.nextFocus}`;

  if (aiConfig?.provider && aiConfig.provider !== 'builtin' && aiConfig.apiKey) {
    try {
      const liveText = await callExternalAI({
        provider: aiConfig.provider,
        model: aiConfig.model,
        apiKey: aiConfig.apiKey,
        systemPrompt,
        userPrompt,
      });
      if (liveText) return { polished: liveText, source: aiConfig.provider };
    } catch {
      // Fallback below
    }
  }

  const winsClean = (entry.wins || '').trim();
  const learnClean = (entry.learnings || '').trim();
  const challClean = (entry.challenges || '').trim();
  const nextClean = (entry.nextFocus || '').trim();

  const polished = [
    `### Week ${entry.weekNumber} Executive Impact Summary`,
    winsClean ? `- **Key Impact & Wins:** ${winsClean.replace(/\.$/, '')}.` : `- **Key Impact & Wins:** Maintained steady onboarding execution across Week ${entry.weekNumber} priorities.`,
    learnClean ? `- **Strategic Insights Gained:** ${learnClean.replace(/\.$/, '')}.` : null,
    challClean ? `- **Risks / Support Needed:** ${challClean.replace(/\.$/, '')} — proactively seeking alignment to stay unblocked.` : null,
    nextClean ? `- **Priority Focus Next Week:** ${nextClean.replace(/\.$/, '')}.` : null,
    `- **Confidence Signal:** ${entry.confidence || 4}/5 confidence · ${entry.energy || 4}/5 energy.`,
  ]
    .filter(Boolean)
    .join('\n');

  return { polished, source: 'builtin' };
}

export async function analyzeFeedbackThemes({ feedback, profile, aiConfig }) {
  if (!feedback || feedback.length === 0) {
    return {
      summary: 'Log at least one manager or peer feedback note so First90 AI can identify patterns, strengths, and concrete growth priorities.',
      strengths: [],
      priorities: ['Proactively ask your manager for 1 strength and 1 growth focus in your next 1:1.'],
      source: 'builtin',
    };
  }

  const strengths = feedback.filter((f) => f.sentiment === 'Positive').map((f) => f.title);
  const actions = feedback.filter((f) => f.sentiment !== 'Positive' && !f.resolved).map((f) => f.actionItem || f.title);

  if (aiConfig?.provider && aiConfig.provider !== 'builtin' && aiConfig.apiKey) {
    try {
      const liveText = await callExternalAI({
        provider: aiConfig.provider,
        model: aiConfig.model,
        apiKey: aiConfig.apiKey,
        systemPrompt: 'Analyze employee onboarding feedback and give a concise executive synthesis (strengths, growth themes, next action).',
        userPrompt: JSON.stringify(feedback.map((f) => ({ category: f.category, sentiment: f.sentiment, title: f.title, notes: f.notes, resolved: f.resolved }))),
      });
      if (liveText) return { summary: liveText, strengths, priorities: actions, source: aiConfig.provider };
    } catch {
      // Fallback
    }
  }

  const posCount = strengths.length;
  const openCount = actions.length;
  const summary =
    `Across **${feedback.length} feedback record${feedback.length > 1 ? 's' : ''}** for ${profile.jobTitle} at ${profile.company}, ` +
    `**${posCount} positive recognition theme${posCount === 1 ? '' : 's'}** highlight strong momentum` +
    (strengths.length ? ` (especially *${strengths.slice(0, 2).join(', ')}*)` : '') +
    `. There ${openCount === 1 ? 'is' : 'are'} **${openCount} open growth action${openCount === 1 ? '' : 's'}** ready to close before your next milestone check-in.`;

  return {
    summary,
    strengths: strengths.slice(0, 4),
    priorities: actions.slice(0, 4),
    source: 'builtin',
  };
}
