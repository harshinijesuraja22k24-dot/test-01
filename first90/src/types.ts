export interface AiSettings {
  provider: 'builtin' | 'gemini' | 'openai';
  model: string;
  hasApiKey: boolean;
}

export interface User {
  id: string;
  email: string;
  createdAt: string;
  onboardingComplete: boolean;
  isDemo?: boolean;
  aiSettings: AiSettings;
}

export interface Profile {
  fullName: string;
  email: string;
  jobTitle: string;
  department: string;
  company: string;
  industry: string;
  companySize: string;
  experienceLevel: string;
  startDate: string;
  workMode: string;
  managerName: string;
  managerEmail: string;
  buddyName: string;
  weeklyFocusHours: number;
  bio: string;
  primaryGoals: string[];
  onboardingComplete: boolean;
}

export interface PlanObjective {
  id: string;
  text: string;
  kpi: string;
  completed: boolean;
}

export interface PlanPhase {
  id: string;
  number: 1 | 2 | 3;
  range: string;
  title: string;
  subtitle: string;
  color: string;
  theme: string;
  successCriteria: string;
  objectives: PlanObjective[];
  deliverables: string[];
}

export interface OnboardingPlan {
  generatedAt: string;
  summary: string;
  phases: PlanPhase[];
}

export interface ChecklistItem {
  id: string;
  title: string;
  category: string;
  priority: 'High' | 'Medium' | 'Low';
  estMinutes: number;
  completed: boolean;
  dueDate: string;
  notes: string;
}

export interface WeeklyChecklist {
  weekNumber: number;
  phase: 1 | 2 | 3;
  title: string;
  aiTip: string;
  items: ChecklistItem[];
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  status: 'Todo' | 'In Progress' | 'Done';
  priority: 'High' | 'Medium' | 'Low';
  category: string;
  phase: number;
  dueDate: string;
  estMinutes: number;
  completedAt: string | null;
}

export interface LearningResource {
  id: string;
  title: string;
  completed: boolean;
}

export interface LearningGoal {
  id: string;
  skill: string;
  category: string;
  currentLevel: number;
  targetLevel: number;
  hoursLogged: number;
  targetHours: number;
  targetDate: string;
  status: 'Planned' | 'In Progress' | 'Completed';
  aiRecommended: boolean;
  resources: LearningResource[];
  notes: string;
}

export interface Stakeholder {
  id: string;
  name: string;
  role: string;
  department: string;
  relationship: 'Manager' | 'Peer' | 'Cross-Functional' | 'Mentor' | 'Executive' | 'Direct Report';
  cadence: 'Weekly' | 'Bi-weekly' | 'Monthly';
  status: 'Not Met' | 'Intro Scheduled' | 'Building' | 'Strong Ally';
  lastMet: string;
  goal: string;
  notes: string;
}

export interface Meeting {
  id: string;
  title: string;
  type: 'Manager 1:1' | 'Milestone Review' | 'Coffee Chat' | 'Cross-Functional' | 'Skip-Level';
  attendee: string;
  date: string;
  time: string;
  durationMinutes: number;
  location: string;
  reminder: string;
  status: 'Upcoming' | 'Completed' | 'Cancelled';
  agenda: string[];
  notes: string;
}

export interface JournalEntry {
  id: string;
  weekNumber: number;
  date: string;
  wins: string;
  learnings: string;
  challenges: string;
  nextFocus: string;
  confidence: number;
  energy: number;
  aiPolished: string;
}

export interface FeedbackEntry {
  id: string;
  date: string;
  source: string;
  category: 'Strength' | 'Growth Area' | 'Expectation' | 'Recognition' | 'Check-in';
  sentiment: 'Positive' | 'Constructive' | 'Action Required';
  checkpoint: string;
  title: string;
  notes: string;
  actionItem: string;
  resolved: boolean;
}

export interface Milestone {
  id: string;
  title: string;
  description: string;
  type: 'Early Win' | 'Milestone';
  phase: number;
  impactMetric: string;
  visibility: string;
  date: string;
  achieved: boolean;
  isSystemMilestone: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  source?: string;
  timestamp: string;
  content: string;
}

export interface RoadmapItem {
  id: string;
  title: string;
  category: string;
  completed: boolean;
}

export interface RoadmapHorizon {
  id: string;
  range: string;
  title: string;
  color: string;
  items: RoadmapItem[];
}

export interface Next90Roadmap {
  generatedAt: string;
  headline: string;
  vision: string;
  targetCompetencies: Array<{
    name: string;
    currentStage: string;
    targetStage: string;
    rationale: string;
  }>;
  horizons: RoadmapHorizon[];
}

export interface Workspace {
  profile: Profile;
  plan: OnboardingPlan;
  weeklyChecklists: WeeklyChecklist[];
  tasks: TaskItem[];
  learningGoals: LearningGoal[];
  stakeholders: Stakeholder[];
  meetings: Meeting[];
  journal: JournalEntry[];
  feedback: FeedbackEntry[];
  milestones: Milestone[];
  chatHistory: ChatMessage[];
  roadmap: Next90Roadmap;
}

export interface Metrics {
  dayNumber: number;
  currentWeek: number;
  currentPhase: number;
  overallScore: number;
  checklistPct: number;
  completedCheckItems: number;
  totalCheckItems: number;
  taskPct: number;
  completedTasks: number;
  totalTasks: number;
  overdueTasks: number;
  learningProgressPct: number;
  totalLearningHours: number;
  connectedStakeholders: number;
  totalStakeholders: number;
  networkingPct: number;
  achievedMilestones: number;
  totalMilestones: number;
  earlyWinsCount: number;
  milestonePct: number;
  positiveFeedback: number;
  totalFeedback: number;
  openFeedbackActions: number;
  feedbackScore: number;
  avgConfidence: number;
  streak: number;
  upcomingMeetingsCount: number;
  phases: Array<{
    number: number;
    range: string;
    title: string;
    color: string;
    objectivesDone: number;
    objectivesTotal: number;
    checklistDone: number;
    checklistTotal: number;
    percent: number;
  }>;
  weeklyVelocity: Array<{
    week: string;
    weekNumber: number;
    completed: number;
    total: number;
    percent: number;
    confidence: number | null;
    energy: number | null;
  }>;
  categoryBreakdown: Array<{ name: string; value: number }>;
}

export interface ExecutiveSummary {
  generatedAt: string;
  dayNumber: number;
  overallScore: number;
  pillars: Array<{ name: string; score: number; benchmark: number }>;
  executiveNarrative: string;
  topAccomplishments: Array<{ title: string; impactMetric: string; phase: number; visibility: string }>;
  positiveThemes: string[];
  growthThemes: string[];
  talkingPoints: string[];
  risksAndRecommendations: string[];
  metrics: Metrics;
}

export interface AppStatePayload {
  user: User;
  workspace: Workspace;
  metrics: Metrics;
  summary: ExecutiveSummary;
  token?: string;
}

export type NavRoute =
  | 'dashboard'
  | 'plan'
  | 'checklists'
  | 'tasks'
  | 'calendar'
  | 'learning'
  | 'relationships'
  | 'journal'
  | 'wins'
  | 'feedback'
  | 'mentor'
  | 'summary'
  | 'roadmap'
  | 'settings';
