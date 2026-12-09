'use client';

import React from 'react';
import { Check, Circle } from 'lucide-react';
import { checkPassword } from '../../lib/password';

/** Live strength bar + rule checklist. Light theme by default. */
export default function PasswordChecklist({ password, className = '' }: { password: string; className?: string }) {
  if (!password) {
    return (
      <p className={`mt-1.5 text-[11px] text-slate-400 ${className}`}>
        Use 8+ characters with upper and lower case, a number and a special character.
      </p>
    );
  }
  const checks = checkPassword(password);
  const done = checks.filter((c) => c.ok).length;
  const pct = Math.round((done / checks.length) * 100);
  const level = done <= 2 ? 'Weak' : done <= 4 ? 'Fair' : done === 5 ? 'Good' : 'Strong';
  const color = done <= 2 ? '#E8574A' : done <= 4 ? '#F39C12' : done === 5 ? '#3B82F6' : '#00A65A';

  return (
    <div className={`mt-2 ${className}`} aria-live="polite">
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1.5 rounded-full bg-slate-200 overflow-hidden">
          <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, background: color }} />
        </div>
        <span className="text-[11px] font-bold" style={{ color }}>{level}</span>
      </div>
      <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
        {checks.map((c) => (
          <li key={c.key} className={`flex items-center gap-1.5 text-[11px] font-medium ${c.ok ? 'text-emerald-600' : 'text-slate-400'}`}>
            {c.ok ? <Check className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
            {c.label}
          </li>
        ))}
      </ul>
    </div>
  );
}
