'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users, UserCheck, UserX, ShieldCheck, Wallet, Receipt, PiggyBank, Layers, TrendingUp, TrendingDown, Activity,
} from 'lucide-react';
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart,
  PieChart, Pie, Cell,
} from 'recharts';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import {
  Card, FillStatCard, Avatar, RoleBadge, StatusBadge, Empty, fmtNum, fmtDateTime, timeAgo, errMsg, ACTION_LABELS,
} from '../../components/admin/ui';

const NAVY = '#102440';
const ORANGE = '#FF783D';
const AMBER = '#FFCA70';
const PIE = [ORANGE, NAVY, AMBER, '#355891', '#FF9660', '#8AA7D2'];

type Overview = {
  stats: {
    total: number; active: number; disabled: number; admins: number; newThisMonth: number;
    newLastMonth: number; activeLast30: number; neverLoggedIn: number;
  };
  totals: { accounts: number; transactions: number; budgets: number; categories: number };
  signups: { month: string; newUsers: number; totalUsers: number }[];
  transactionsByMonth: { month: string; income: number; expense: number; count: number }[];
  moneyByCurrency: { currency: string; income: number; expense: number; transfer: number; count: number }[];
  currencyMix: { currency: string; users: number }[];
  roles: { role: string; count: number }[];
  topUsers: { id: string; name: string; email: string; transactions: number }[];
  recentSignups: any[];
  recentLogins: any[];
  recentActivity: any[];
};

export default function AdminOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/overview')
      .then((r) => setData(r.data))
      .catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">{error}</div>;
  if (!data) return <div className="py-20 text-center text-sm text-slate-400">Loading overview...</div>;

  const s = data.stats;
  const growth = s.newLastMonth > 0 ? Math.round(((s.newThisMonth - s.newLastMonth) / s.newLastMonth) * 100) : null;
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-[#102440]">
            {greet}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p className="text-sm text-slate-500 mt-1">Here is what is happening across Expendary today.</p>
        </div>
        <Link href="/admin/users" className="text-sm font-bold text-[#FF783D] hover:text-[#E8601F]">
          Manage users →
        </Link>
      </div>

      {/* key numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <FillStatCard label={`Total users${growth !== null ? ` (${growth >= 0 ? '+' : ''}${growth}% vs last month)` : ''}`} value={fmtNum(s.total)} icon={Users} bg="#00C0EF" href="/admin/users" />
        <FillStatCard label="Active users" value={fmtNum(s.active)} icon={UserCheck} bg="#00A65A" href="/admin/users?status=active" />
        <FillStatCard label="Disabled users" value={fmtNum(s.disabled)} icon={UserX} bg="#DD4B39" href="/admin/users?status=disabled" />
        <FillStatCard label="Admins & super admins" value={fmtNum(s.admins)} icon={ShieldCheck} bg="#3BA0E0" href="/admin/users?status=admin" />
        <FillStatCard label="Total accounts" value={fmtNum(data.totals.accounts)} icon={Wallet} bg="#FF783D" href="/admin/users" />
        <FillStatCard label="Total transactions" value={fmtNum(data.totals.transactions)} icon={Receipt} bg="#EC4DB6" href="/admin/users" />
        <FillStatCard label="Total budgets" value={fmtNum(data.totals.budgets)} icon={PiggyBank} bg="#3D9970" href="/admin/users" />
        <FillStatCard label={`Logins, last 30 days (${s.newThisMonth} new users this month)`} value={fmtNum(s.activeLast30)} icon={Activity} bg="#9A94E0" href="/admin/audit?action=login" />
      </div>

      {/* charts */}
      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="User growth" subtitle="New signups per month and total users, last 12 months" className="xl:col-span-2">
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={data.signups} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF3FA" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="newUsers" name="New users" fill={ORANGE} radius={[6, 6, 0, 0]} />
                <Line type="monotone" dataKey="totalUsers" name="Total users" stroke={NAVY} strokeWidth={2.5} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Users by currency" subtitle="Default currency chosen at signup">
          {data.currencyMix.length === 0 ? (
            <Empty>No users yet</Empty>
          ) : (
            <>
              <div className="h-48">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={data.currencyMix} dataKey="users" nameKey="currency" innerRadius={48} outerRadius={78} paddingAngle={3}>
                      {data.currencyMix.map((_, i) => (
                        <Cell key={i} fill={PIE[i % PIE.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5 mt-2">
                {data.currencyMix.map((c, i) => (
                  <div key={c.currency} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-600">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ background: PIE[i % PIE.length] }} />
                      {c.currency}
                    </span>
                    <span className="font-bold text-[#102440]">{c.users}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </Card>
      </div>

      <div className="grid xl:grid-cols-3 gap-4">
        <Card title="Platform transactions" subtitle="Income vs expenses recorded by users, last 6 months (mixed currencies)" className="xl:col-span-2">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.transactionsByMonth} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF3FA" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} tickFormatter={(v) => (v >= 1000000 ? `${v / 1000000}M` : v >= 1000 ? `${v / 1000}k` : v)} />
                <Tooltip formatter={(v: any) => fmtNum(Number(v))} contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="income" name="Income" fill={NAVY} radius={[6, 6, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill={ORANGE} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Money tracked by currency" subtitle="All time, grouped by account currency">
          {data.moneyByCurrency.length === 0 ? (
            <Empty>No transactions yet</Empty>
          ) : (
            <div className="space-y-3">
              {data.moneyByCurrency.map((m) => (
                <div key={m.currency} className="rounded-xl bg-white border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)] p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#102440]">{m.currency}</span>
                    <span className="text-[11px] text-slate-500">{fmtNum(m.count)} transactions</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 mt-2 text-[11px]">
                    <div>
                      <p className="text-slate-500 flex items-center gap-1"><TrendingUp className="w-3 h-3 text-emerald-600" />Income</p>
                      <p className="font-bold text-emerald-700">{fmtNum(m.income)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500 flex items-center gap-1"><TrendingDown className="w-3 h-3 text-rose-600" />Expenses</p>
                      <p className="font-bold text-rose-700">{fmtNum(m.expense)}</p>
                    </div>
                    <div>
                      <p className="text-slate-500">Net</p>
                      <p className="font-bold text-[#102440]">{fmtNum(m.income - m.expense)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* lists */}
      <div className="grid lg:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card title="Most active users" subtitle="By transactions recorded" bare>
          {data.topUsers.length === 0 ? (
            <Empty>No activity yet</Empty>
          ) : (
            <ul className="space-y-3">
              {data.topUsers.map((u, i) => (
                <li key={u.id} className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]">
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-3 hover:opacity-80">
                    <span className="w-5 text-xs font-bold text-slate-400">{i + 1}</span>
                    <Avatar name={u.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#102440] truncate">{u.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">{u.email}</p>
                    </div>
                    <span className="text-xs font-bold text-[#FF783D]">{fmtNum(u.transactions)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Newest users" right={<Link href="/admin/users" className="text-xs font-bold text-[#FF783D]">View all</Link>} bare>
          {data.recentSignups.length === 0 ? (
            <Empty>No users</Empty>
          ) : (
            <ul className="space-y-3">
              {data.recentSignups.map((u: any) => (
                <li key={u._id} className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]">
                  <Link href={`/admin/users/${u._id}`} className="flex items-center gap-3 hover:opacity-80">
                    <Avatar name={u.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#102440] truncate">{u.name}</p>
                      <p className="text-[11px] text-slate-500 truncate">Joined {timeAgo(u.createdAt)}</p>
                    </div>
                    <StatusBadge active={u.isActive !== false} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Recent logins" bare>
          {data.recentLogins.length === 0 ? (
            <Empty>No logins recorded yet</Empty>
          ) : (
            <ul className="space-y-3">
              {data.recentLogins.map((u: any) => (
                <li key={u._id} className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]">
                  <Link href={`/admin/users/${u._id}`} className="flex items-center gap-3 hover:opacity-80">
                    <Avatar name={u.name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-[#102440] truncate">{u.name}</p>
                      <p className="text-[11px] text-slate-500">{timeAgo(u.lastLoginAt)}</p>
                    </div>
                    <RoleBadge role={u.systemRole} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Latest admin activity" right={<Link href="/admin/audit" className="text-xs font-bold text-[#FF783D]">Audit log</Link>} bare>
          {data.recentActivity.length === 0 ? (
            <Empty>Nothing yet</Empty>
          ) : (
            <ul className="space-y-3">
              {data.recentActivity.map((a: any) => (
                <li key={a._id} className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]">
                  <div className="w-7 h-7 rounded-lg bg-orange-50 text-[#FF783D] flex items-center justify-center shrink-0">
                    <Activity className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#102440]">
                      {ACTION_LABELS[a.action] || a.action}
                    </p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {a.actorEmail}{a.targetEmail && a.targetEmail !== a.actorEmail ? ` → ${a.targetEmail}` : ''}
                    </p>
                    <p className="text-[10px] text-slate-400">{fmtDateTime(a.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Role breakdown">
        <div className="flex flex-wrap gap-3">
          {data.roles.map((r) => (
            <div key={r.role} className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#EEF3FA]">
              <RoleBadge role={r.role} />
              <span className="text-sm font-extrabold text-[#102440]">{r.count}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
