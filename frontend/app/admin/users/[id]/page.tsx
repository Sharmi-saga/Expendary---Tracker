'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Wallet, Receipt, PiggyBank, Layers, TrendingUp, TrendingDown, Ban, CheckCircle2 } from 'lucide-react';
import api from '../../../../lib/api';
import { useAuth } from '../../../../lib/auth-context';
import {
  Avatar, Card, Empty, FillStatCard, RoleBadge, StatusBadge, Toast, ACTION_LABELS, errMsg, fmtDate, fmtDateTime, fmtNum,
  timeAgo, useToast,
} from '../../../../components/admin/ui';

export default function AdminUserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user: me } = useAuth();
  const isSuper = me?.systemRole === 'superadmin';
  const { toast, notify } = useToast();
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api
      .get(`/admin/users/${id}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(errMsg(e)));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">{error}</div>;
  if (!data) return <div className="py-20 text-center text-sm text-slate-400">Loading user...</div>;

  const u = data.user;
  const sm = data.summary;
  const isMe = u._id === (me as any)?.id;
  const canToggle = !isMe && (isSuper || u.systemRole === 'user');

  const toggle = async () => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      notify(`${u.email} ${u.isActive ? 'disabled' : 'enabled'}`);
      load();
    } catch (e) {
      notify(errMsg(e), false);
    }
  };

  return (
    <div className="space-y-6 max-w-6xl">
      <Toast toast={toast} />
      <Link href="/admin/users" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-[#FF783D]">
        <ArrowLeft className="w-4 h-4" /> Back to users
      </Link>

      <div className="bg-[#EEF4FC] rounded-2xl border border-[#DCE8F7] p-5 flex flex-col sm:flex-row sm:items-center gap-4">
        <Avatar name={u.name} size="lg" />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold text-[#102440]">{u.name}</h1>
            <RoleBadge role={u.systemRole} />
            <StatusBadge active={u.isActive} />
          </div>
          <p className="text-sm text-slate-500">{u.email}</p>
          <p className="text-xs text-slate-400 mt-1">
            {u.role} · {u.defaultCurrency} · Joined {fmtDate(u.createdAt)} · Last login {timeAgo(u.lastLoginAt)}
          </p>
        </div>
        {canToggle && (
          <button
            onClick={toggle}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold ${
              u.isActive ? 'bg-rose-50 text-rose-700 hover:bg-rose-100' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
            }`}
          >
            {u.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
            {u.isActive ? 'Disable login' : 'Enable login'}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <FillStatCard label="Total income" value={fmtNum(sm.income)} icon={TrendingUp} bg="#00A65A" footer="All accounts, all time" />
        <FillStatCard label="Total expenses" value={fmtNum(sm.expense)} icon={TrendingDown} bg="#DD4B39" footer="All accounts, all time" />
        <FillStatCard label="Transactions" value={fmtNum(sm.transactions)} icon={Receipt} bg="#00C0EF" footer={`${sm.budgets} budgets · ${sm.categories} categories`} />
        <FillStatCard label="Net (income − expenses)" value={fmtNum(sm.net)} icon={Wallet} bg="#3BA0E0" footer={`${data.accounts.length} account${data.accounts.length === 1 ? '' : 's'}`} />
      </div>

      <Card title="Accounts" subtitle={`${data.accounts.length} account${data.accounts.length === 1 ? '' : 's'}`}>
        {data.accounts.length === 0 ? (
          <Empty>This user has no accounts yet</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
                  <th className="py-2 pr-4">Account</th>
                  <th className="py-2 pr-4">Type</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4 text-right">Income</th>
                  <th className="py-2 pr-4 text-right">Expenses</th>
                  <th className="py-2 pr-4 text-right">Balance</th>
                  <th className="py-2 text-right">Txns</th>
                </tr>
              </thead>
              <tbody>
                {data.accounts.map((a: any) => (
                  <tr key={a._id} className="border-b border-slate-50">
                    <td className="py-2.5 pr-4 font-bold text-[#102440]">{a.name} <span className="text-xs font-medium text-slate-400">{a.currency}</span></td>
                    <td className="py-2.5 pr-4 text-slate-600">{a.type}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{a.status}</td>
                    <td className="py-2.5 pr-4 text-right text-emerald-700 font-semibold">{fmtNum(a.income)}</td>
                    <td className="py-2.5 pr-4 text-right text-rose-700 font-semibold">{fmtNum(a.expense)}</td>
                    <td className="py-2.5 pr-4 text-right font-bold text-[#102440]">{fmtNum(a.balance)}</td>
                    <td className="py-2.5 text-right text-slate-600">{a.transactionCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid lg:grid-cols-2 gap-4">
        <Card title="Recent transactions" subtitle="Latest 10" bare>
          {data.recentTransactions.length === 0 ? (
            <Empty>No transactions</Empty>
          ) : (
            <ul className="space-y-3">
              {data.recentTransactions.map((t: any) => (
                <li key={t._id} className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#102440] truncate">{t.description}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      {fmtDate(t.date)} · {t.accountId?.name || 'Account'}{t.categoryId?.name ? ` · ${t.categoryId.name}` : ''}
                    </p>
                  </div>
                  <span
                    className={`text-xs font-bold shrink-0 ${
                      t.type === 'Income' ? 'text-emerald-700' : t.type === 'Expense' ? 'text-rose-700' : 'text-slate-600'
                    }`}
                  >
                    {t.type === 'Income' ? '+' : t.type === 'Expense' ? '-' : ''}
                    {fmtNum(t.amount)} {t.accountId?.currency || ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <div className="space-y-4">
          <Card title="Login history" subtitle="Latest 10 logins" bare>
            {data.loginHistory.length === 0 ? (
              <Empty>No logins recorded since auditing was enabled</Empty>
            ) : (
              <ul className="space-y-3">
                {data.loginHistory.map((l: any) => (
                  <li key={l._id} className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)] text-xs text-slate-600 flex items-center justify-between">
                    <span>{fmtDateTime(l.createdAt)}</span>
                    <span className="text-slate-400">{timeAgo(l.createdAt)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card title="Admin actions on this user" bare>
            {data.activity.length === 0 ? (
              <Empty>No admin actions yet</Empty>
            ) : (
              <ul className="space-y-3">
                {data.activity.map((a: any) => (
                  <li key={a._id} className="p-3 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)] text-xs">
                    <p className="font-semibold text-[#102440]">{ACTION_LABELS[a.action] || a.action}{a.details ? ` · ${a.details}` : ''}</p>
                    <p className="text-slate-500">by {a.actorEmail} · {fmtDateTime(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
