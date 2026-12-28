import React, { useState } from 'react';
import {
  User as UserIcon,
  Sparkles,
  Save,
  ShieldCheck,
  RefreshCw,
} from 'lucide-react';
import type { AppStatePayload, User, Workspace } from '../types';
import { api } from '../api';
import { Badge, Button, Card, InputField, PageHeader, SelectField, TextAreaField } from '../components/UI';
import { DEPARTMENTS, EXPERIENCE_LEVELS } from '../utils';

export function SettingsView({
  user,
  workspace,
  onUpdate,
  onUserUpdate,
  notify,
}: {
  user: User;
  workspace: Workspace;
  onUpdate: (payload: AppStatePayload) => void;
  onUserUpdate: (u: User) => void;
  notify: (msg: string, type?: 'success' | 'error' | 'info') => void;
}) {
  const p = workspace.profile;
  const [fullName, setFullName] = useState(p.fullName);
  const [jobTitle, setJobTitle] = useState(p.jobTitle);
  const [department, setDepartment] = useState(p.department);
  const [company, setCompany] = useState(p.company);
  const [industry, setIndustry] = useState(p.industry || '');
  const [companySize, setCompanySize] = useState(p.companySize || 'Growth (100–500)');
  const [experienceLevel, setExperienceLevel] = useState(p.experienceLevel);
  const [startDate, setStartDate] = useState(p.startDate);
  const [workMode, setWorkMode] = useState(p.workMode || 'Hybrid');
  const [managerName, setManagerName] = useState(p.managerName || '');
  const [managerEmail, setManagerEmail] = useState(p.managerEmail || '');
  const [buddyName, setBuddyName] = useState(p.buddyName || '');
  const [bio, setBio] = useState(p.bio || '');
  const [regenerateOnSave, setRegenerateOnSave] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // AI provider settings
  const [provider, setProvider] = useState<'builtin' | 'gemini' | 'openai'>(user.aiSettings.provider);
  const [model, setModel] = useState(user.aiSettings.model);
  const [apiKey, setApiKey] = useState('');
  const [savingAi, setSavingAi] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !jobTitle.trim() || !company.trim()) {
      notify('Name, job title, and company are required.', 'error');
      return;
    }
    setSavingProfile(true);
    try {
      const payload = await api.updateProfile({
        fullName: fullName.trim(),
        jobTitle: jobTitle.trim(),
        department,
        company: company.trim(),
        industry: industry.trim(),
        companySize,
        experienceLevel,
        startDate,
        workMode,
        managerName: managerName.trim(),
        managerEmail: managerEmail.trim(),
        buddyName: buddyName.trim(),
        bio: bio.trim(),
        regeneratePlan: regenerateOnSave,
      });
      onUpdate(payload);
      setRegenerateOnSave(false);
      notify(regenerateOnSave ? 'Profile saved & AI 30-60-90 plan regenerated!' : 'Employee profile updated!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAi = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAi(true);
    try {
      const res = await api.updateAiSettings({ provider, model, apiKey: apiKey.trim() || undefined });
      onUserUpdate(res.user);
      setApiKey('');
      notify('AI engine settings saved securely!');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save AI settings', 'error');
    } finally {
      setSavingAi(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Profile & Settings"
        subtitle="Manage your employee role details, onboarding start date, and optional live AI provider."
        badge={user.isDemo ? <Badge tone="amber">Demo Account</Badge> : <Badge tone="emerald">Account Verified</Badge>}
      />

      <div className="grid lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-7">
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div className="pb-3 border-b border-slate-100 flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-bold text-slate-900">Employee Profile & Role</h2>
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <InputField label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
              <InputField label="Email (Account ID)" value={user.email} disabled className="opacity-70" />
            </div>

            <div className="grid sm:grid-cols-2 gap-3.5">
              <InputField label="Job Title" value={jobTitle} onChange={(e) => setJobTitle(e.target.value)} required />
              <InputField label="Company" value={company} onChange={(e) => setCompany(e.target.value)} required />
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <SelectField label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
                {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </SelectField>
              <SelectField label="Experience Level" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
                {EXPERIENCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
              </SelectField>
              <SelectField label="Work Mode" value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
                <option value="On-site">On-site</option>
              </SelectField>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <InputField label="Start Date (Day 1)" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              <InputField label="Industry" placeholder="e.g., B2B SaaS" value={industry} onChange={(e) => setIndustry(e.target.value)} />
              <SelectField label="Company Size" value={companySize} onChange={(e) => setCompanySize(e.target.value)}>
                <option value="Startup (1–50)">Startup (1–50)</option>
                <option value="Growth (100–500)">Growth (100–500)</option>
                <option value="Mid-Market (500–2,000)">Mid-Market (500–2k)</option>
                <option value="Enterprise (2,000+)">Enterprise (2k+)</option>
              </SelectField>
            </div>

            <div className="grid sm:grid-cols-3 gap-3.5">
              <InputField label="Manager Name" value={managerName} onChange={(e) => setManagerName(e.target.value)} />
              <InputField label="Manager Email" type="email" value={managerEmail} onChange={(e) => setManagerEmail(e.target.value)} />
              <InputField label="Onboarding Buddy" value={buddyName} onChange={(e) => setBuddyName(e.target.value)} />
            </div>

            <TextAreaField label="Role Mission / Bio" rows={3} placeholder="Short summary of your scope and 90-day focus..." value={bio} onChange={(e) => setBio(e.target.value)} />

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50/60 border border-blue-100 cursor-pointer">
              <input
                type="checkbox"
                checked={regenerateOnSave}
                onChange={(e) => setRegenerateOnSave(e.target.checked)}
                className="mt-0.5 accent-blue-600"
              />
              <span className="text-xs text-slate-700 leading-relaxed">
                <strong className="text-blue-800 inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" />Regenerate 30-60-90 Plan & Checklists</strong> when saving (use if you switched job titles or departments).
              </span>
            </label>

            <Button type="submit" disabled={savingProfile}>
              <Save className="w-4 h-4" />
              {savingProfile ? 'Saving...' : 'Save Profile Changes'}
            </Button>
          </form>
        </Card>

        <div className="lg:col-span-5 space-y-5">
          <Card>
            <form onSubmit={handleSaveAi} className="space-y-4">
              <div className="pb-3 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-600" />
                  <h2 className="text-base font-bold text-slate-900">AI Mentor Engine</h2>
                </div>
                <Badge tone={user.aiSettings.provider === 'builtin' ? 'blue' : 'emerald'}>
                  {user.aiSettings.provider === 'builtin' ? 'Built-in' : 'Connected'}
                </Badge>
              </div>

              <SelectField
                label="AI Provider"
                value={provider}
                onChange={(e) => {
                  const pVal = e.target.value as 'builtin' | 'gemini' | 'openai';
                  setProvider(pVal);
                  setModel(pVal === 'gemini' ? 'gemini-2.5-flash' : pVal === 'openai' ? 'gpt-4o-mini' : 'first90-core-v1');
                }}
              >
                <option value="builtin">First90 Built-In AI (Works Instantly — No Key Required)</option>
                <option value="gemini">Google Gemini API (Live LLM)</option>
                <option value="openai">OpenAI API (Live LLM)</option>
              </SelectField>

              {provider !== 'builtin' && (
                <>
                  <InputField label="Model Name" value={model} onChange={(e) => setModel(e.target.value)} />
                  <InputField
                    label="API Key (stored encrypted server-side)"
                    type="password"
                    placeholder={user.aiSettings.hasApiKey ? '•••••••• (saved — paste to replace)' : 'Paste your API key'}
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                  />
                </>
              )}

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>API keys are encrypted with AES-256-GCM on the server and never sent back to the browser. If no key is provided or a call fails, First90 smoothly uses its built-in context-aware AI engine.</span>
              </div>

              <Button type="submit" variant="secondary" className="w-full" disabled={savingAi}>
                <Save className="w-4 h-4" />
                {savingAi ? 'Saving...' : 'Save AI Settings'}
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
