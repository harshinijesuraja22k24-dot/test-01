import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Compass,
  Calendar,
  TrendingUp,
  Bot,
  ShieldCheck,
} from 'lucide-react';
import { api, getApiBase, isApiConfigured, isNativeCapacitorApp, setCustomApiBase, setStoredToken } from '../api';
import type { AppStatePayload } from '../types';
import { DEPARTMENTS, EXPERIENCE_LEVELS, JOB_SUGGESTIONS, todayISO } from '../utils';
import { Button, InputField, SelectField } from './UI';

export function AuthView({ onAuthenticated }: { onAuthenticated: (payload: AppStatePayload) => void }) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<1 | 2>(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [serverPanelOpen, setServerPanelOpen] = useState(() => !isApiConfigured());
  const [serverUrlInput, setServerUrlInput] = useState(() => getApiBase());
  const [serverStatus, setServerStatus] = useState('');
  const [serverTesting, setServerTesting] = useState(false);

  const isNative = isNativeCapacitorApp();
  const hasApiConfig = isApiConfigured();

  const handleSaveServerUrl = async () => {
    setError('');
    setServerStatus('');
    let normalized = '';
    try {
      normalized = setCustomApiBase(serverUrlInput);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid backend server URL.');
      return;
    }
    if (!normalized) {
      setServerStatus('Cleared saved server URL.');
      return;
    }
    setServerTesting(true);
    try {
      const h = await api.health();
      setServerStatus(`Connected to ${h.service || 'First90 API'} (${h.status}).`);
      setServerPanelOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not verify backend server health.');
    } finally {
      setServerTesting(false);
    }
  };

  // Login form
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Register + onboarding form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [department, setDepartment] = useState('Engineering');
  const [jobTitle, setJobTitle] = useState('');
  const [company, setCompany] = useState('');
  const [experienceLevel, setExperienceLevel] = useState('Mid-Level');
  const [companySize, setCompanySize] = useState('Growth (100–500)');
  const [workMode, setWorkMode] = useState('Hybrid');
  const [startDate, setStartDate] = useState(todayISO());
  const [managerName, setManagerName] = useState('');
  const [buddyName, setBuddyName] = useState('');

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!loginEmail.trim() || !loginPassword) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const payload = await api.login({ email: loginEmail.trim(), password: loginPassword });
      if (payload.token) setStoredToken(payload.token);
      onAuthenticated(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError('');
    setLoading(true);
    try {
      const payload = await api.demo();
      if (payload.token) setStoredToken(payload.token);
      onAuthenticated(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load demo workspace.');
    } finally {
      setLoading(false);
    }
  };

  const goStep2 = () => {
    setError('');
    if (fullName.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid work or personal email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setStep(2);
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!jobTitle.trim() || !company.trim()) {
      setError('Please enter your job title and company name so AI can build your plan.');
      return;
    }
    setLoading(true);
    try {
      const payload = await api.register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        department,
        jobTitle: jobTitle.trim(),
        company: company.trim(),
        experienceLevel,
        companySize,
        workMode,
        startDate,
        managerName: managerName.trim(),
        buddyName: buddyName.trim(),
      });
      if (payload.token) setStoredToken(payload.token);
      onAuthenticated(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  const suggestions = JOB_SUGGESTIONS[department] || JOB_SUGGESTIONS.General;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F4F7FB]">
      {/* Left Hero Panel */}
      <div className="lg:w-[48%] hero-gradient text-white p-8 sm:p-12 lg:p-14 flex flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-24 -right-24 w-80 h-80 bg-sky-400/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-blue-300/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 backdrop-blur flex items-center justify-center">
              <Compass className="w-5 h-5 text-sky-300" />
            </div>
            <div>
              <span className="font-display font-extrabold text-xl tracking-tight">First90</span>
              <span className="block text-[11px] uppercase tracking-[0.18em] text-sky-200 font-medium">AI Career Launchpad</span>
            </div>
          </div>

          <div className="mt-12 lg:mt-16 max-w-lg">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-medium text-sky-100 mb-6">
              <Sparkles className="w-3.5 h-3.5 text-sky-300" />
              Your First 90 Days at Work — Reimagined
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold leading-[1.12] tracking-tight">
              Turn your new role into a standout first quarter.
            </h1>
            <p className="mt-4 text-blue-100/90 text-sm sm:text-base leading-relaxed">
              First90 builds a personalized 30-60-90 day onboarding plan, week-by-week checklists, manager 1:1 agendas, early win tracking, and an AI career mentor tailored to your exact job title and company.
            </p>
          </div>

          <div className="mt-10 grid sm:grid-cols-2 gap-3.5 max-w-lg">
            {[
              { icon: Sparkles, title: 'AI 30-60-90 Plan', desc: 'Auto-generated by role, dept & level' },
              { icon: Calendar, title: '1:1s & Checklists', desc: '12-week cadence & meeting prep' },
              { icon: Bot, title: 'AI Career Mentor', desc: 'Context-aware coaching 24/7' },
              { icon: TrendingUp, title: 'Executive Reports', desc: '90-day summary & next-90 roadmap' },
            ].map((f) => (
              <div key={f.title} className="rounded-xl bg-white/10 border border-white/15 p-3.5 backdrop-blur-sm">
                <f.icon className="w-4 h-4 text-sky-300 mb-2" />
                <p className="text-sm font-semibold text-white">{f.title}</p>
                <p className="text-xs text-blue-100/80 mt-0.5">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 mt-10 pt-6 border-t border-white/15 flex items-center justify-between text-xs text-blue-100/80">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-sky-300" />
            Private workspace · All progress saved persistently
          </div>
          <span className="hidden sm:inline">Days 1 → 90 → 180</span>
        </div>
      </div>

      {/* Right Auth Card Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 subtle-grid">
        <div className="w-full max-w-md bg-white border border-[#E2EAF4] rounded-3xl p-7 sm:p-8 soft-shadow">
          {/* Mode Toggle */}
          <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${mode === 'login' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setStep(1); setError(''); }}
              className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all cursor-pointer ${mode === 'register' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Create Account
            </button>
          </div>

          {isNative && !hasApiConfig && !serverPanelOpen && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-medium text-amber-800">
              Backend server URL is not set in this Android build.{' '}
              <button type="button" onClick={() => setServerPanelOpen(true)} className="underline font-semibold cursor-pointer">
                Configure Server URL
              </button>
            </div>
          )}

          {serverStatus && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
              {serverStatus}
            </div>
          )}

          {error && (
            <div className="mb-4 px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {isNative && serverPanelOpen && (
            <div className="mb-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-slate-800">Server Connection (Android)</p>
                {hasApiConfig && (
                  <button type="button" onClick={() => setServerPanelOpen(false)} className="text-[11px] text-slate-500 hover:text-slate-700 cursor-pointer">
                    Close
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed">
                Enter your deployed First90 backend URL (HTTPS, e.g. <code>https://your-service.onrender.com</code>). Do not use <code>localhost</code> on a physical phone.
              </p>
              <InputField
                placeholder="https://your-first90-server.example.com"
                value={serverUrlInput}
                onChange={(e) => setServerUrlInput(e.target.value)}
              />
              <Button type="button" size="sm" variant="secondary" className="w-full" onClick={handleSaveServerUrl} disabled={serverTesting}>
                {serverTesting ? 'Checking Server...' : 'Save & Test Connection'}
              </Button>
            </div>
          )}

          {mode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Welcome back</h2>
                <p className="text-xs text-slate-500 mt-1">Sign in to continue your 90-day onboarding journey.</p>
              </div>
              <InputField
                label="Email Address"
                type="email"
                placeholder="you@company.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                required
              />
              <InputField
                label="Password"
                type="password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                required
              />
              <Button type="submit" className="w-full" size="lg" disabled={loading}>
                {loading ? 'Signing in...' : 'Sign In to First90'}
                <ArrowRight className="w-4 h-4" />
              </Button>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center text-xs"><span className="bg-white px-3 text-slate-400">or explore instantly</span></div>
              </div>

              <button
                type="button"
                onClick={handleDemo}
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl border border-blue-200 bg-blue-50/70 hover:bg-blue-50 text-left transition-colors cursor-pointer group"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold text-blue-800 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-blue-600" />
                      Try Live Demo Workspace
                    </p>
                    <p className="text-xs text-blue-600/80 mt-0.5">Maya Lin · Sr. Product Designer at CloudScale (Day 34/90)</p>
                  </div>
                  <ArrowRight className="w-4 h-4 text-blue-600 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </form>
          ) : step === 1 ? (
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-xl font-bold text-slate-900">Create your profile</h2>
                  <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Step 1 of 2</span>
                </div>
                <p className="text-xs text-slate-500">Next, tell us about your new role so AI generates your plan.</p>
              </div>
              <InputField
                label="Full Name"
                placeholder="Jordan Taylor"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
              <InputField
                label="Work or Personal Email"
                type="email"
                placeholder="jordan@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
              <InputField
                label="Password"
                type="password"
                placeholder="At least 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <Button type="button" className="w-full" size="lg" onClick={goStep2}>
                Continue to Role Setup
                <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <h2 className="text-xl font-bold text-slate-900">Personalize your role</h2>
                  <span className="text-xs font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">Step 2 of 2</span>
                </div>
                <p className="text-xs text-slate-500">We’ll automatically build your 30-60-90 plan, 12-week checklists & learning roadmap.</p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Department" value={department} onChange={(e) => setDepartment(e.target.value)}>
                  {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </SelectField>
                <SelectField label="Experience Level" value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
                  {EXPERIENCE_LEVELS.map((l) => <option key={l} value={l}>{l}</option>)}
                </SelectField>
              </div>

              <div>
                <InputField
                  label="Job Title"
                  placeholder="e.g. Product Manager"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  required
                />
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  {suggestions.slice(0, 4).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setJobTitle(s)}
                      className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-slate-600 transition-colors cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InputField label="Company" placeholder="Acme Corp" value={company} onChange={(e) => setCompany(e.target.value)} required />
                <InputField label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <InputField label="Manager Name" placeholder="Optional" value={managerName} onChange={(e) => setManagerName(e.target.value)} />
                <InputField label="Buddy / Mentor" placeholder="Optional" value={buddyName} onChange={(e) => setBuddyName(e.target.value)} />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <SelectField label="Work Mode" value={workMode} onChange={(e) => setWorkMode(e.target.value)}>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Remote">Remote</option>
                  <option value="On-site">On-site</option>
                </SelectField>
                <SelectField label="Company Size" value={companySize} onChange={(e) => setCompanySize(e.target.value)}>
                  <option value="Startup (1–50)">Startup (1–50)</option>
                  <option value="Growth (100–500)">Growth (100–500)</option>
                  <option value="Mid-Market (500–2,000)">Mid-Market (500–2k)</option>
                  <option value="Enterprise (2,000+)">Enterprise (2k+)</option>
                </SelectField>
              </div>

              <div className="flex gap-2.5 pt-2">
                <Button type="button" variant="outline" onClick={() => setStep(1)}>
                  <ArrowLeft className="w-4 h-4" />
                  Back
                </Button>
                <Button type="submit" className="flex-1" size="lg" disabled={loading}>
                  {loading ? 'Generating AI Plan...' : 'Launch My First90 Plan'}
                  <CheckCircle2 className="w-4 h-4" />
                </Button>
              </div>
            </form>
          )}

          {isNative && !serverPanelOpen && (
            <div className="mt-5 pt-4 border-t border-slate-100 text-center">
              <button
                type="button"
                onClick={() => setServerPanelOpen(true)}
                className="text-xs text-slate-500 hover:text-blue-700 font-medium cursor-pointer"
              >
                {getApiBase() ? `Connected server: ${getApiBase()} · Change` : 'Configure Backend Server URL'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
