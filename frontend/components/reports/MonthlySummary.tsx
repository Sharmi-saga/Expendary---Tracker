'use client';
import { useCurrency } from '../../lib/useCurrency';

import React, { useMemo, useState } from 'react';
import {
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, TrendingDown, Scale, Trophy } from 'lucide-react';
import { MonthlySummaryItem } from '../../types';

const SH = 'shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]';
const RANGES = [
  { key: 'all', label: 'All year' },
  { key: 'q1', label: 'Q1' },
  { key: 'q2', label: 'Q2' },
  { key: 'q3', label: 'Q3' },
  { key: 'q4', label: 'Q4' },
  { key: 'active', label: 'Active months' },
] as const;
type RangeKey = (typeof RANGES)[number]['key'];

const short = (m: string) => m.split(' ')[0].slice(0, 3);
const fmt = (n: number) => n.toLocaleString();
const compact = (n: number) =>
  Math.abs(n) >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M` : Math.abs(n) >= 1000 ? `${Math.round(n / 1000)}k` : `${n}`;

export default function MonthlySummary({ data, year }: { data: MonthlySummaryItem[]; year: number }) {
  const cur = useCurrency();
  const [range, setRange] = useState<RangeKey>('all');
  const [view, setView] = useState<'cards' | 'table'>('cards');

  const rows = useMemo(() => {
    const idx = (i: number) => i;
    return data.filter((m, i) => {
      if (range === 'all') return true;
      if (range === 'active') return m.income > 0 || m.expenses > 0;
      const q = Number(range[1]) - 1;
      return idx(i) >= q * 3 && idx(i) < q * 3 + 3;
    });
  }, [data, range]);

  const totals = useMemo(() => {
    const income = rows.reduce((s, m) => s + m.income, 0);
    const expenses = rows.reduce((s, m) => s + m.expenses, 0);
    return { income, expenses, net: income - expenses };
  }, [rows]);

  const best = useMemo(() => {
    const active = rows.filter((m) => m.income > 0 || m.expenses > 0);
    return active.length ? active.reduce((a, b) => (b.netRemaining > a.netRemaining ? b : a)) : null;
  }, [rows]);

  const maxVal = Math.max(1, ...rows.map((m) => Math.max(m.income, m.expenses)));
  const chartData = rows.map((m) => ({ name: short(m.month), Income: m.income, Expenses: m.expenses, Net: m.netRemaining }));

  return (
    <div className="bg-[#EEF4FC] rounded-3xl p-4 sm:p-6 border border-[#DCE8F7]">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <h2 className="text-base lg:text-lg font-bold text-slate-900">Monthly Summary</h2>
          <p className="text-xs text-slate-400 mt-0.5">{year} month-by-month financial trail</p>
        </div>
        <div className={`inline-flex rounded-xl bg-white p-1 ${SH}`}>
          {(['cards', 'table'] as const).map((v) => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                view === v ? 'bg-[#FF783D] text-white' : 'text-slate-500'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Filter chips */}
      <div className="flex flex-wrap gap-2 mb-4">
        {RANGES.map((r) => (
          <button
            key={r.key}
            onClick={() => setRange(r.key)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition ${
              range === r.key
                ? 'bg-[#102440] text-white border-[#102440]'
                : 'bg-white text-slate-600 border-[#DCE8F7]'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Totals */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
        {[
          { label: 'Income', value: totals.income, icon: TrendingUp, bg: '#00B368' },
          { label: 'Expenses', value: totals.expenses, icon: TrendingDown, bg: '#E8574A' },
          { label: 'Net remaining', value: totals.net, icon: Scale, bg: '#FF783D' },
        ].map((t) => (
          <div key={t.label} className="relative overflow-hidden rounded-2xl p-4 text-black shadow-md" style={{ background: t.bg }}>
            <t.icon className="absolute right-3 top-3 w-10 h-10 opacity-15" />
            <p className="text-[11px] font-bold uppercase tracking-wider">{t.label}</p>
            <p className="text-xl font-extrabold mt-1">{cur} {fmt(t.value)}</p>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className={`rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] ${SH} p-4 mb-4`}>
        <div className="flex items-center justify-between mb-2">
          <p className="text-sm font-bold text-[#102440]">Income vs expenses</p>
          {best && (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#102440] bg-[#FFCA70] px-2.5 py-1 rounded-full">
              <Trophy className="w-3.5 h-3.5" /> Best: {short(best.month)}
            </span>
          )}
        </div>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#DCE8F7" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={compact} tick={{ fontSize: 11, fill: '#94A3B8' }} axisLine={false} tickLine={false} />
              <Tooltip formatter={(v: any) => `${cur} ${fmt(Number(v))}`} contentStyle={{ borderRadius: 12, border: '1px solid #DCE8F7' }} />
              <Legend iconType="circle" wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="Income" fill="#00B368" radius={[6, 6, 0, 0]} maxBarSize={22} />
              <Bar dataKey="Expenses" fill="#E8574A" radius={[6, 6, 0, 0]} maxBarSize={22} />
              <Line type="monotone" dataKey="Net" stroke="#FF783D" strokeWidth={2.5} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="text-center py-8 text-sm text-slate-400">No months match this filter.</div>
      ) : view === 'cards' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map((m) => {
            const empty = m.income === 0 && m.expenses === 0;
            const pct = parseFloat(m.budgetUsed) || 0;
            return (
              <div key={m.month} className={`rounded-2xl p-4 bg-[#F8FBFF] border border-[#DCE8F7] ${SH} ${empty ? 'opacity-60' : ''}`}>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-[#102440] text-sm">{m.month}</span>
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-[#FFE6DA] text-[#C2410C]">{m.budgetUsed} budget</span>
                </div>
                <div className="space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>Income</span><span className="text-emerald-700">{fmt(m.income)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E3ECF8] overflow-hidden">
                      <div className="h-full rounded-full bg-[#00B368]" style={{ width: `${(m.income / maxVal) * 100}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-500 mb-1">
                      <span>Expenses</span><span className="text-rose-600">{fmt(m.expenses)}</span>
                    </div>
                    <div className="h-2 rounded-full bg-[#E3ECF8] overflow-hidden">
                      <div className="h-full rounded-full bg-[#E8574A]" style={{ width: `${(m.expenses / maxVal) * 100}%` }} />
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-3 pt-3 border-t border-[#DCE8F7]">
                  <span className="text-[11px] font-semibold text-slate-500">Net remaining</span>
                  <span className={`text-sm font-extrabold ${m.netRemaining < 0 ? 'text-rose-600' : 'text-[#102440]'}`}>
                    {cur} {fmt(m.netRemaining)}
                  </span>
                </div>
                {pct > 0 && (
                  <div className="h-1.5 rounded-full bg-[#E3ECF8] overflow-hidden mt-2">
                    <div className="h-full rounded-full bg-[#FF783D]" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className={`overflow-x-auto rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] ${SH}`}>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-[#E3ECF8] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th className="py-3 px-4">Month</th>
                <th className="py-3 px-4 text-right">Income</th>
                <th className="py-3 px-4 text-right">Expenses</th>
                <th className="py-3 px-4 text-right">Net</th>
                <th className="py-3 px-4 text-center">Budget</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE8F7]">
              {rows.map((m) => (
                <tr key={m.month}>
                  <td className="py-2.5 px-4 font-bold text-[#102440]">{m.month}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-emerald-600">{fmt(m.income)}</td>
                  <td className="py-2.5 px-4 text-right font-bold text-rose-600">{fmt(m.expenses)}</td>
                  <td className="py-2.5 px-4 text-right font-extrabold text-[#102440]">{fmt(m.netRemaining)}</td>
                  <td className="py-2.5 px-4 text-center text-xs font-bold text-[#C2410C]">{m.budgetUsed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
