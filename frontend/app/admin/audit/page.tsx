'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Search } from 'lucide-react';
import api from '../../../lib/api';
import { Empty, RoleBadge, ACTION_LABELS, errMsg, fmtDateTime, inputCls } from '../../../components/admin/ui';

const ACTION_TONE: Record<string, string> = {
  login: 'bg-[#EEF3FA] text-[#102440]',
  'user.create': 'bg-emerald-50 text-emerald-700',
  'user.enable': 'bg-emerald-50 text-emerald-700',
  'user.update': 'bg-amber-50 text-amber-700',
  'user.role': 'bg-orange-50 text-[#E8601F]',
  'user.reset_password': 'bg-orange-50 text-[#E8601F]',
  'user.disable': 'bg-rose-50 text-rose-700',
  'user.delete': 'bg-rose-50 text-rose-700',
};

export default function AuditPage() {
  const [rows, setRows] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [action, setAction] = useState('');
  const [search, setSearch] = useState('');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api.get('/admin/audit', { params: { page, action, search: query, limit: 20 } });
      setRows(r.data.data);
      setTotal(r.data.total);
      setTotalPages(r.data.totalPages);
      setError('');
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, [page, action, query]);

  useEffect(() => {
    const a = new URLSearchParams(window.location.search).get('action');
    if (a) setAction(a);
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

  return (
    <div className="space-y-5 max-w-6xl">
      <div>
        <h1 className="text-2xl font-bold text-[#102440]">Audit log</h1>
        <p className="text-sm text-slate-500 mt-1">Every login and every admin action: who did what, to whom, and when.</p>
      </div>

      {error && <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-xl">{error}</div>}

      <div className="bg-[#EEF4FC] rounded-2xl border border-[#DCE8F7]">
        <div className="p-4 flex flex-col sm:flex-row gap-3 border-b border-[#DCE8F7]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email or detail" className={`${inputCls} pl-10`} />
          </div>
          <select
            value={action}
            onChange={(e) => {
              setPage(1);
              setAction(e.target.value);
            }}
            className={`${inputCls} sm:max-w-[200px]`}
          >
            <option value="">All actions</option>
            {Object.entries(ACTION_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto mx-4 mb-4 rounded-2xl bg-[#F8FBFF] border border-[#DCE8F7] shadow-[0_6px_18px_-4px_rgba(47,111,181,0.22)]">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
                <th className="px-4 py-3">When</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">By</th>
                <th className="px-4 py-3">Target</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={5} className="px-4 py-10 text-center text-slate-400">Loading...</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={5}><Empty>No entries yet</Empty></td></tr>}
              {!loading &&
                rows.map((r) => (
                  <tr key={r._id} className="border-b border-slate-50">
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">{fmtDateTime(r.createdAt)}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 rounded-lg text-[11px] font-bold ${ACTION_TONE[r.action] || 'bg-slate-100 text-slate-600'}`}>
                        {ACTION_LABELS[r.action] || r.action}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-800 font-medium">{r.actorEmail || '—'}</span>
                        <RoleBadge role={r.actorRole} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{r.targetEmail || '—'}</td>
                    <td className="px-4 py-3 text-slate-500 text-xs">{r.details || ''}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div className="p-4 flex items-center justify-between text-xs text-slate-500">
          <span>{total} entr{total === 1 ? 'y' : 'ies'}</span>
          <div className="flex items-center gap-2">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40">Prev</button>
            <span>Page {page} of {totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold disabled:opacity-40">Next</button>
          </div>
        </div>
      </div>
    </div>
  );
}
