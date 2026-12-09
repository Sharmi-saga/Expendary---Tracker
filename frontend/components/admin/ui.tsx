'use client';

import React from 'react';
import Link from 'next/link';
import { X, ArrowRightCircle } from 'lucide-react';

// ---------- formatting ----------
export const fmtDate = (d?: string | Date | null) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const fmtDateTime = (d?: string | Date | null) =>
  d
    ? new Date(d).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
    : '—';

export const fmtNum = (n?: number | null) => (n ?? 0).toLocaleString('en-US', { maximumFractionDigits: 0 });

export const fmtMoney = (n?: number | null, currency = 'LKR') => `${currency} ${fmtNum(n)}`;

export const timeAgo = (d?: string | Date | null) => {
  if (!d) return 'never';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} d ago`;
  return fmtDate(d);
};

export const errMsg = (e: any) => {
  const m = e?.response?.data?.message;
  return Array.isArray(m) ? m.join(', ') : m || 'Something went wrong';
};

export const ACTION_LABELS: Record<string, string> = {
  login: 'Logged in',
  'user.create': 'Created user',
  'user.update': 'Edited user',
  'user.enable': 'Enabled user',
  'user.disable': 'Disabled user',
  'user.role': 'Changed role',
  'user.reset_password': 'Reset password',
  'user.delete': 'Deleted user',
};

export const ROLE_LABEL: Record<string, string> = { user: 'User', admin: 'Admin', superadmin: 'Super admin' };

// ---------- ui ----------
export const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#FF783D] focus:ring-2 focus:ring-orange-100';

export function Card({
  title,
  subtitle,
  right,
  children,
  className = '',
  bare = false,
}: {
  title?: string;
  subtitle?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bare?: boolean;
}) {
  return (
    <div className={`bg-[#EEF4FC] rounded-2xl border border-[#DCE8F7] ${className}`}>
      {(title || right) && (
        <div className="px-5 pt-4 pb-2 flex items-start justify-between gap-3">
          <div>
            {title && <h3 className="text-sm font-bold text-[#102440]">{title}</h3>}
            {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {right}
        </div>
      )}
      <div className="px-4 sm:px-5 pb-5 pt-2">
        {bare ? children : <div className="rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)] p-4">{children}</div>}
      </div>
    </div>
  );
}

/** Bright solid-colour box with black text: big number, faint icon on the right, footer bar (link, button or plain text). */
export function FillStatCard({
  label,
  value,
  icon: Icon,
  bg,
  href,
  onClick,
  footer,
}: {
  label: string;
  value: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  bg: string;
  href?: string;
  onClick?: () => void;
  footer?: string;
}) {
  const inner = (
    <>
      {footer ? (
        footer
      ) : (
        <>
          More info <ArrowRightCircle className="w-3.5 h-3.5" />
        </>
      )}
    </>
  );
  const footCls = 'flex items-center justify-center gap-1.5 py-1.5 bg-black/10 text-xs font-medium w-full';
  return (
    <div className="rounded-md overflow-hidden shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col text-black" style={{ background: bg }}>
      <div className="relative px-4 pt-4 pb-5">
        <p className="text-4xl font-extrabold leading-none">{value}</p>
        <p className="text-sm font-semibold mt-2">{label}</p>
        <Icon className="absolute right-4 top-3 w-16 h-16 opacity-15" />
      </div>
      {href ? (
        <Link href={href} className={`${footCls} hover:bg-black/20 transition`}>{inner}</Link>
      ) : onClick ? (
        <button type="button" onClick={onClick} className={`${footCls} hover:bg-black/20 transition`}>{inner}</button>
      ) : (
        <div className={footCls}>{inner}</div>
      )}
    </div>
  );
}

type Tone = 'orange' | 'emerald' | 'rose' | 'navy' | 'slate' | 'amber' | 'sky';

// Same look as the main dashboard MetricCard (gradient, thick left border, icon tile).
// "orange" uses the blue-* classes on purpose: they are remapped to the brand orange in tailwind.config.js,
// exactly like the "Current balance" card on the dashboard.
const TONES: Record<Tone, { container: string; iconBg: string; title: string; value: string; subtitle: string; badge: string }> = {
  orange: {
    container: 'bg-gradient-to-br from-blue-50/70 via-white to-indigo-50/30 border-blue-200/90 border-l-4 border-l-blue-600',
    iconBg: 'bg-blue-600 text-white shadow-sm shadow-blue-200',
    title: 'text-blue-950', value: 'text-blue-900', subtitle: 'text-blue-700/80', badge: 'bg-blue-100 text-blue-800',
  },
  emerald: {
    container: 'bg-gradient-to-br from-emerald-50/70 via-white to-emerald-50/20 border-emerald-200/90 border-l-4 border-l-emerald-500',
    iconBg: 'bg-emerald-600 text-white shadow-sm shadow-emerald-200',
    title: 'text-emerald-950', value: 'text-emerald-700', subtitle: 'text-emerald-700/80', badge: 'bg-emerald-100 text-emerald-800',
  },
  rose: {
    container: 'bg-gradient-to-br from-rose-50/70 via-white to-rose-50/20 border-rose-200/90 border-l-4 border-l-rose-500',
    iconBg: 'bg-rose-600 text-white shadow-sm shadow-rose-200',
    title: 'text-rose-950', value: 'text-rose-700', subtitle: 'text-rose-700/80', badge: 'bg-rose-100 text-rose-800',
  },
  navy: {
    container: 'bg-gradient-to-br from-indigo-50/70 via-white to-indigo-50/30 border-indigo-200/90 border-l-4 border-l-indigo-800',
    iconBg: 'bg-indigo-800 text-white shadow-sm shadow-indigo-200',
    title: 'text-indigo-950', value: 'text-indigo-900', subtitle: 'text-indigo-700/80', badge: 'bg-indigo-100 text-indigo-800',
  },
  slate: {
    container: 'bg-gradient-to-br from-slate-50/80 via-white to-slate-100/50 border-slate-200 border-l-4 border-l-slate-600',
    iconBg: 'bg-slate-700 text-white shadow-sm shadow-slate-200',
    title: 'text-slate-800', value: 'text-slate-900', subtitle: 'text-slate-500', badge: 'bg-slate-100 text-slate-700',
  },
  amber: {
    container: 'bg-gradient-to-br from-amber-50/70 via-white to-amber-50/20 border-amber-200/90 border-l-4 border-l-amber-500',
    iconBg: 'bg-amber-600 text-white shadow-sm shadow-amber-200',
    title: 'text-amber-950', value: 'text-amber-800', subtitle: 'text-amber-700/80', badge: 'bg-amber-100 text-amber-800',
  },
  sky: {
    container: 'bg-gradient-to-br from-sky-50/70 via-white to-sky-50/20 border-sky-200/90 border-l-4 border-l-sky-500',
    iconBg: 'bg-sky-600 text-white shadow-sm shadow-sky-200',
    title: 'text-sky-950', value: 'text-sky-800', subtitle: 'text-sky-700/80', badge: 'bg-sky-100 text-sky-800',
  },
};

export function InfoCard({
  title,
  value,
  subtitle,
  badge,
  icon: Icon,
  tone = 'slate',
  href,
}: {
  title: string;
  value: React.ReactNode;
  subtitle?: React.ReactNode;
  badge?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: Tone;
  href?: string;
}) {
  const t = TONES[tone];
  const body = (
    <div
      className={`rounded-2xl p-5 border shadow-[0_2px_12px_-3px_rgba(0,0,0,0.04)] hover:shadow-md transition-all duration-200 flex flex-col justify-between h-full ${t.container}`}
    >
      <div className="flex items-center justify-between gap-3 mb-3">
        <span className={`text-xs font-bold uppercase tracking-wider ${t.title}`}>{title}</span>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${t.iconBg}`}>
          <Icon className="w-5 h-5 stroke-[2.2]" />
        </div>
      </div>
      <div>
        <div className={`text-2xl lg:text-3xl font-black tracking-tight ${t.value}`}>{value}</div>
        <div className="flex items-center justify-between gap-2 mt-1 text-xs">
          {subtitle && <span className={`font-medium ${t.subtitle}`}>{subtitle}</span>}
          {badge && <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${t.badge}`}>{badge}</span>}
        </div>
      </div>
    </div>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

/** Older name, kept so existing pages keep working: renders the same InfoCard. */
export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'orange',
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'orange' | 'navy' | 'green' | 'rose' | 'amber';
}) {
  const map: Record<string, Tone> = { orange: 'orange', navy: 'navy', green: 'emerald', rose: 'rose', amber: 'amber' };
  return <InfoCard title={label} value={value} subtitle={hint} icon={icon} tone={map[tone] || 'slate'} />;
}

export function RoleBadge({ role }: { role?: string }) {
  const r = role || 'user';
  const cls =
    r === 'superadmin'
      ? 'bg-[#102440] text-white'
      : r === 'admin'
        ? 'bg-orange-50 text-[#E8601F]'
        : 'bg-slate-100 text-slate-600';
  return (
    <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-bold leading-none ${cls}`}>
      {ROLE_LABEL[r] || r}
    </span>
  );
}

export function StatusBadge({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap px-2.5 py-1 rounded-full text-[11px] font-bold leading-none ${
        active ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
      }`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-rose-500'}`} />
      {active ? 'Active' : 'Disabled'}
    </span>
  );
}

export function Avatar({ name, size = 'md' }: { name?: string; size?: 'sm' | 'md' | 'lg' }) {
  const initials = (name || '?')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
  const sz = size === 'lg' ? 'w-16 h-16 text-xl' : size === 'sm' ? 'w-8 h-8 text-xs' : 'w-10 h-10 text-sm';
  return (
    <div className={`${sz} rounded-full bg-gradient-to-br from-[#FF783D] to-[#FFCA70] text-white font-bold flex items-center justify-center shrink-0`}>
      {initials}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-40 bg-[#102440]/50 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-[#102440]">{title}</h3>
          <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-100">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-700 mb-1">{label}</label>
      {children}
    </div>
  );
}

export function Toast({ toast }: { toast: { text: string; ok: boolean } | null }) {
  if (!toast) return null;
  return (
    <div
      className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl text-sm font-semibold shadow-lg border ${
        toast.ok ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
      }`}
    >
      {toast.text}
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = React.useState<{ text: string; ok: boolean } | null>(null);
  const notify = React.useCallback((text: string, ok = true) => {
    setToast({ text, ok });
    setTimeout(() => setToast(null), 3500);
  }, []);
  return { toast, notify };
}

export function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-xs text-slate-400 py-6 text-center">{children}</p>;
}
