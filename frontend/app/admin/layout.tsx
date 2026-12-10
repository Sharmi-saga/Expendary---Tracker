'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Users, ScrollText, LogOut, ExternalLink, Menu, X } from 'lucide-react';
import { useAuth } from '../../lib/auth-context';
import BrandLogo from '../../components/ui/BrandLogo';
import { Avatar, RoleBadge } from '../../components/admin/ui';

const NAV = [
  { href: '/admin', label: 'Overview', icon: LayoutDashboard, exact: true },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/audit', label: 'Audit log', icon: ScrollText },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const isStaff = user?.systemRole === 'superadmin' || user?.systemRole === 'admin';

  useEffect(() => {
    if (!isLoading && user && !isStaff) router.replace('/dashboard');
  }, [isLoading, user, isStaff, router]);

  useEffect(() => setOpen(false), [pathname]);

  if (isLoading || !user || !isStaff) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">Loading...</div>;
  }

  const sidebar = (
    <div className="flex flex-col h-full p-4">
      <div className="px-2 pt-2 pb-5 mb-4 border-b border-white/10">
        <BrandLogo variant="light" className="h-10 w-auto" />
        <p className="mt-2 text-[11px] font-semibold tracking-wider uppercase text-[#FFCA70]">
          {user.systemRole === 'superadmin' ? 'Super Admin Console' : 'Admin Console'}
        </p>
      </div>

      <nav className="space-y-1.5 flex-1">
        {NAV.map((n) => {
          const active = n.exact ? pathname === n.href : pathname.startsWith(n.href);
          return (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                active
                  ? 'bg-[#FF783D] text-white shadow-md shadow-black/30'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              }`}
            >
              <n.icon className="w-5 h-5" />
              {n.label}
            </Link>
          );
        })}
        <Link
          href="/dashboard"
          className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-white/10 transition mt-4"
        >
          <ExternalLink className="w-5 h-5" />
          Open Expendary app
        </Link>
      </nav>

      <div className="mt-4 pt-4 border-t border-white/10">
        <div className="flex items-center gap-3 px-2">
          <Avatar name={user.name} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-white truncate">{user.name}</p>
            <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
          </div>
        </div>
        <div className="px-2 mt-2">
          <RoleBadge role={user.systemRole} />
        </div>
        <button
          onClick={logout}
          className="mt-3 w-full flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/10 transition"
        >
          <LogOut className="w-4 h-4" /> Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FFFAF7] lg:flex">
      <aside className="hidden lg:block w-64 shrink-0 bg-[#102440] min-h-screen sticky top-0 h-screen">{sidebar}</aside>

      {/* mobile bar */}
      <div style={{ paddingTop: "calc(0.75rem + env(safe-area-inset-top))" }} className="lg:hidden sticky top-0 z-30 bg-[#102440] px-4 py-3 flex items-center justify-between">
        <BrandLogo variant="light" className="h-7 w-auto" />
        <button onClick={() => setOpen(true)} className="text-white p-1" aria-label="Open menu">
          <Menu className="w-6 h-6" />
        </button>
      </div>
      {open && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <div className="relative w-72 max-w-[85%] bg-[#102440] h-full">
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 text-white p-1" aria-label="Close menu">
              <X className="w-5 h-5" />
            </button>
            {sidebar}
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 px-4 sm:px-8 py-6">{children}</main>
    </div>
  );
}
