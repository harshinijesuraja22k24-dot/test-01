import React from 'react';

export const DEPARTMENTS = [
  'Engineering',
  'Product',
  'Design',
  'Sales',
  'Marketing',
  'Data & Analytics',
  'Operations',
  'Customer Success',
  'Finance',
  'HR / People',
  'Legal',
  'General',
];

export const EXPERIENCE_LEVELS = [
  'Intern / Entry-Level',
  'Mid-Level',
  'Senior',
  'Staff / Lead',
  'Manager / Director',
  'Executive',
];

export const JOB_SUGGESTIONS: Record<string, string[]> = {
  Engineering: ['Software Engineer', 'Frontend Engineer', 'Backend Engineer', 'Full-Stack Engineer', 'Staff Engineer', 'Engineering Manager'],
  Product: ['Product Manager', 'Senior Product Manager', 'Associate Product Manager', 'Product Owner', 'Group Product Manager'],
  Design: ['Product Designer', 'Senior Product Designer', 'UX Researcher', 'Design Systems Lead', 'Design Manager'],
  Sales: ['Account Executive', 'Enterprise AE', 'Sales Development Rep', 'Solutions Engineer', 'Sales Manager'],
  Marketing: ['Growth Marketer', 'Product Marketing Manager', 'Content Strategist', 'Demand Gen Manager', 'Marketing Lead'],
  'Data & Analytics': ['Data Analyst', 'Data Scientist', 'Analytics Engineer', 'BI Developer', 'Data Manager'],
  Operations: ['Operations Manager', 'Chief of Staff', 'Business Ops Analyst', 'Program Manager', 'RevOps Lead'],
  'Customer Success': ['Customer Success Manager', 'Implementation Specialist', 'Technical Account Manager', 'CS Lead'],
  Finance: ['Financial Analyst', 'FP&A Manager', 'Accountant', 'Controller', 'Finance Lead'],
  'HR / People': ['People Partner', 'Talent Acquisition Specialist', 'HR Coordinator', 'L&D Manager'],
  Legal: ['Corporate Counsel', 'Legal Operations Manager', 'Privacy Analyst'],
  General: ['Business Analyst', 'Project Coordinator', 'Team Lead', 'Specialist'],
};

export function todayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function initials(name?: string): string {
  if (!name) return 'F9';
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() || '')
    .join('');
}

export function daysUntil(dateStr: string): number {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(`${dateStr}T00:00:00`).getTime();
  if (Number.isNaN(target)) return 999;
  return Math.round((target - today) / 86400000);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/markdown;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// Safe lightweight Markdown renderer using pure React nodes (zero raw HTML injection)
function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return React.createElement('strong', { key: idx, className: 'font-semibold text-slate-900' }, part.slice(2, -2));
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return React.createElement('em', { key: idx, className: 'italic' }, part.slice(1, -1));
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return React.createElement('code', { key: idx, className: 'px-1 py-0.5 rounded bg-blue-50 text-blue-800 text-[0.85em] font-mono' }, part.slice(1, -1));
    }
    return part;
  });
}

export function SimpleMarkdown({ content, className = '' }: { content: string; className?: string }) {
  const lines = (content || '').split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];
  let listType: 'ul' | 'ol' | null = null;

  const flushList = (keyPrefix: string) => {
    if (!listItems.length) return;
    if (listType === 'ol') {
      elements.push(React.createElement('ol', { key: `${keyPrefix}-ol`, className: 'list-decimal pl-5 space-y-1 my-1.5' }, listItems));
    } else {
      elements.push(React.createElement('ul', { key: `${keyPrefix}-ul`, className: 'list-disc pl-5 space-y-1 my-1.5' }, listItems));
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(`empty-${idx}`);
      return;
    }
    if (line.startsWith('### ')) {
      flushList(`h3-${idx}`);
      elements.push(React.createElement('h4', { key: idx, className: 'font-semibold text-slate-900 mt-2 mb-1 text-sm' }, renderInline(line.slice(4))));
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      if (listType === 'ol') flushList(`switch-${idx}`);
      listType = 'ul';
      listItems.push(React.createElement('li', { key: idx, className: 'leading-relaxed' }, renderInline(line.slice(2))));
      return;
    }
    const olMatch = line.match(/^\d+\.\s+(.*)$/);
    if (olMatch) {
      if (listType === 'ul') flushList(`switch-${idx}`);
      listType = 'ol';
      listItems.push(React.createElement('li', { key: idx, className: 'leading-relaxed' }, renderInline(olMatch[1])));
      return;
    }
    flushList(`p-${idx}`);
    elements.push(React.createElement('p', { key: idx, className: 'leading-relaxed my-1' }, renderInline(line)));
  });

  flushList('end');
  return React.createElement('div', { className: `text-sm text-slate-700 space-y-1 ${className}` }, elements);
}
