'use client';
import CurrencyOptions from '../../../components/ui/CurrencyOptions';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Search, Plus, Pencil, KeyRound, Trash2, Ban, CheckCircle2, Eye, Users, UserCheck, UserX, ShieldCheck } from 'lucide-react';
import PasswordChecklist from '../../../components/ui/PasswordChecklist';
import { isStrongPassword, PASSWORD_RULE_TEXT } from '../../../lib/password';
import api from '../../../lib/api';
import { useAuth } from '../../../lib/auth-context';
import {
  Avatar, Field, FillStatCard, Modal, RoleBadge, StatusBadge, Toast, errMsg, fmtDate, inputCls, timeAgo, useToast,
} from '../../../components/admin/ui';

type AdminUser = {
  _id: string;
  name: string;
  email: string;
  role: string;
  systemRole: 'user' | 'admin' | 'superadmin';
  isActive: boolean;
  defaultCurrency: string;
  accountCount: number;
  transactionCount: number;
  lastLoginAt?: string;
  createdAt: string;
};

type ModalState =
  | { kind: 'form'; user: AdminUser | null }
  | { kind: 'password'; user: AdminUser }
  | { kind: 'delete'; user: AdminUser }
  | null;

export default function AdminUsersPage() {
  const { user: me } = useAuth();
  const isSuper = me?.systemRole === 'superadmin';
  const { toast, notify } = useToast();

  const [users, setUsers] = useState<AdminUser[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<ModalState>(null);
  const [stats, setStats] = useState<{ total: number; active: number; disabled: number; admins: number } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [l, st] = await Promise.all([
        api.get('/admin/users', { params: { search: query, status, page, limit: 10 } }),
        api.get('/admin/users/stats'),
      ]);
      setStats(st.data);
      setUsers(l.data.data);
      setTotal(l.data.total);
      setTotalPages(l.data.totalPages);
    } catch (e) {
      notify(errMsg(e), false);
    } finally {
      setLoading(false);
    }
  }, [query, status, page, notify]);

  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('status');
    if (s) setStatus(s);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = setTimeout(() => {
      setPage(1);
      setQuery(search);
    }, 350);
    return () => clearTimeout(t);
  }, [search]);

  const toggleActive = async (u: AdminUser) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      notify(`${u.email} ${u.isActive ? 'disabled' : 'enabled'}`);
      load();
    } catch (e) {
      notify(errMsg(e), false);
    }
  };

  const meId = (me as any)?.id;

  return (
    <div className="space-y-5 max-w-7xl">
      <Toast toast={toast} />

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#102440]">Users</h1>
          <p className="text-sm text-slate-500 mt-1">
            {isSuper
              ? 'Create, edit, disable and delete logins. Click a name for full details.'
              : 'View users and enable or disable their logins.'}
          </p>
        </div>
        {isSuper && (
          <button
            onClick={() => setModal({ kind: 'form', user: null })}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FF783D] hover:bg-[#E8601F] text-white text-sm font-bold shadow-md shadow-orange-200"
          >
            <Plus className="w-4 h-4" /> Add user
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        <FillStatCard label="All users" value={stats?.total ?? '–'} icon={Users} bg="#00C0EF" onClick={() => { setPage(1); setStatus(''); }} />
        <FillStatCard label="Active users" value={stats?.active ?? '–'} icon={UserCheck} bg="#00A65A" onClick={() => { setPage(1); setStatus('active'); }} />
        <FillStatCard label="Disabled users" value={stats?.disabled ?? '–'} icon={UserX} bg="#DD4B39" onClick={() => { setPage(1); setStatus('disabled'); }} />
        <FillStatCard label="Admins & super admins" value={stats?.admins ?? '–'} icon={ShieldCheck} bg="#3BA0E0" onClick={() => { setPage(1); setStatus('admin'); }} />
      </div>

      <div className="bg-[#EEF4FC] rounded-2xl border border-[#DCE8F7]">
        <div className="p-4 flex flex-col sm:flex-row gap-3 border-b border-[#DCE8F7]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email" className={`${inputCls} pl-10`} />
          </div>
          <select
            value={status}
            onChange={(e) => {
              setPage(1);
              setStatus(e.target.value);
            }}
            className={`${inputCls} sm:max-w-[170px]`}
          >
            <option value="">All users</option>
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
            <option value="admin">Admins & super admins</option>
          </select>
        </div>

        <div className="overflow-x-auto mx-4 mb-4 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Access</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Accounts</th>
                <th className="px-4 py-3">Transactions</th>
                <th className="px-4 py-3">Last login</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">Loading...</td></tr>
              )}
              {!loading && users.length === 0 && (
                <tr><td colSpan={8} className="px-4 py-10 text-center text-slate-400">No users found</td></tr>
              )}
              {!loading &&
                users.map((u) => {
                  const isMe = u._id === meId;
                  const canToggle = !isMe && (isSuper || u.systemRole === 'user');
                  return (
                    <tr key={u._id} className="border-b border-slate-50 hover:bg-[#FFFAF7]">
                      <td className="px-4 py-3">
                        <Link href={`/admin/users/${u._id}`} className="flex items-center gap-3 group">
                          <Avatar name={u.name} size="sm" />
                          <div>
                            <p className="font-bold text-[#102440] group-hover:text-[#FF783D]">
                              {u.name} {isMe && <span className="text-[10px] text-[#FF783D] font-semibold">(you)</span>}
                            </p>
                            <p className="text-xs text-slate-500">{u.email}</p>
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3"><RoleBadge role={u.systemRole} /></td>
                      <td className="px-4 py-3"><StatusBadge active={u.isActive} /></td>
                      <td className="px-4 py-3 text-slate-700">{u.accountCount}</td>
                      <td className="px-4 py-3 text-slate-700">{u.transactionCount}</td>
                      <td className="px-4 py-3 text-slate-600">{timeAgo(u.lastLoginAt)}</td>
                      <td className="px-4 py-3 text-slate-600">{fmtDate(u.createdAt)}</td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <Link href={`/admin/users/${u._id}`} title="View details" className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"><Eye className="w-4 h-4" /></Link>
                          {isSuper && <IconBtn title="Edit" onClick={() => setModal({ kind: 'form', user: u })}><Pencil className="w-4 h-4" /></IconBtn>}
                          {isSuper && <IconBtn title="Reset password" onClick={() => setModal({ kind: 'password', user: u })}><KeyRound className="w-4 h-4" /></IconBtn>}
                          {canToggle && (
                            <IconBtn title={u.isActive ? 'Disable login' : 'Enable login'} onClick={() => toggleActive(u)}>
                              {u.isActive ? <Ban className="w-4 h-4" /> : <CheckCircle2 className="w-4 h-4" />}
                            </IconBtn>
                          )}
                          {isSuper && !isMe && <IconBtn title="Delete" danger onClick={() => setModal({ kind: 'delete', user: u })}><Trash2 className="w-4 h-4" /></IconBtn>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <div className="p-4 flex items-center justify-between text-xs text-slate-500">
          <span>{total} user{total === 1 ? '' : 's'}</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40">Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>

      {modal?.kind === 'form' && (
        <UserForm user={modal.user} onClose={() => setModal(null)} onDone={(m) => { setModal(null); notify(m); load(); }} />
      )}
      {modal?.kind === 'password' && (
        <PasswordForm user={modal.user} onClose={() => setModal(null)} onDone={(m) => { setModal(null); notify(m); }} />
      )}
      {modal?.kind === 'delete' && (
        <DeleteConfirm user={modal.user} onClose={() => setModal(null)} onDone={(m) => { setModal(null); notify(m); load(); }} />
      )}
    </div>
  );
}

function IconBtn({ children, title, onClick, danger }: { children: React.ReactNode; title: string; onClick: () => void; danger?: boolean }) {
  return (
    <button title={title} onClick={onClick} className={`p-2 rounded-lg ${danger ? 'text-rose-500 hover:bg-rose-50' : 'text-slate-500 hover:bg-slate-100'}`}>
      {children}
    </button>
  );
}

function ErrorBox({ text }: { text: string }) {
  if (!text) return null;
  return <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">{text}</div>;
}

function UserForm({ user, onClose, onDone }: { user: AdminUser | null; onClose: () => void; onDone: (m: string) => void }) {
  const [f, setF] = useState({
    name: user?.name || '',
    email: user?.email || '',
    password: '',
    role: user?.role || '',
    defaultCurrency: user?.defaultCurrency || 'LKR',
    systemRole: user?.systemRole || 'user',
  });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string) => setF({ ...f, [k]: v });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!user && !isStrongPassword(f.password)) {
      setErr(PASSWORD_RULE_TEXT);
      return;
    }
    setBusy(true);
    try {
      if (user) {
        const { password, ...rest } = f;
        await api.patch(`/admin/users/${user._id}`, rest);
        onDone('User updated');
      } else {
        await api.post('/admin/users', f);
        onDone('User created');
      }
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={user ? 'Edit user' : 'Add user'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <ErrorBox text={err} />
        <Field label="Full name"><input required className={inputCls} value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label="Email"><input required type="email" className={inputCls} value={f.email} onChange={(e) => set('email', e.target.value)} /></Field>
        {!user && (
          <Field label="Password">
            <input required className={inputCls} value={f.password} onChange={(e) => set('password', e.target.value)} autoComplete="new-password" />
            <PasswordChecklist password={f.password} />
          </Field>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Job title"><input className={inputCls} value={f.role} onChange={(e) => set('role', e.target.value)} placeholder="Founder / CEO" /></Field>
          <Field label="Currency"><select className={inputCls} value={f.defaultCurrency} onChange={(e) => set('defaultCurrency', e.target.value)}><CurrencyOptions /></select></Field>
        </div>
        <Field label="Access level">
          <select className={inputCls} value={f.systemRole} onChange={(e) => set('systemRole', e.target.value)}>
            <option value="user">User (normal customer)</option>
            <option value="admin">Admin (view users, enable/disable logins)</option>
            <option value="superadmin">Super admin (full control)</option>
          </select>
        </Field>
        <button disabled={busy} className="w-full py-2.5 rounded-xl bg-[#FF783D] hover:bg-[#E8601F] text-white text-sm font-bold disabled:opacity-50">
          {busy ? 'Saving...' : user ? 'Save changes' : 'Create user'}
        </button>
      </form>
    </Modal>
  );
}

function PasswordForm({ user, onClose, onDone }: { user: AdminUser; onClose: () => void; onDone: (m: string) => void }) {
  const [password, setPassword] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (!isStrongPassword(password)) {
      setErr(PASSWORD_RULE_TEXT);
      return;
    }
    setBusy(true);
    try {
      const res = await api.post(`/admin/users/${user._id}/reset-password`, { password });
      onDone(res.data.message);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Reset password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <p className="text-xs text-slate-500">Set a new password for <b>{user.email}</b>. Tell them to change it after logging in.</p>
        <ErrorBox text={err} />
        <Field label="New password">
          <input required className={inputCls} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
          <PasswordChecklist password={password} />
        </Field>
        <button disabled={busy} className="w-full py-2.5 rounded-xl bg-[#FF783D] hover:bg-[#E8601F] text-white text-sm font-bold disabled:opacity-50">
          {busy ? 'Saving...' : 'Reset password'}
        </button>
      </form>
    </Modal>
  );
}

function DeleteConfirm({ user, onClose, onDone }: { user: AdminUser; onClose: () => void; onDone: (m: string) => void }) {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const del = async () => {
    setErr('');
    setBusy(true);
    try {
      const res = await api.delete(`/admin/users/${user._id}`);
      onDone(res.data.message);
    } catch (e) {
      setErr(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title="Delete user" onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-slate-700">
          Permanently delete <b>{user.email}</b> and all of their accounts, transactions, budgets and categories?
          <span className="block mt-1 text-rose-600 font-semibold">This cannot be undone. To keep the data, use Disable instead.</span>
        </p>
        <ErrorBox text={err} />
        <div className="flex gap-2">
          <button onClick={onClose} className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700">Cancel</button>
          <button onClick={del} disabled={busy} className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold disabled:opacity-50">
            {busy ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
