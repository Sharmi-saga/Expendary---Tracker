'use client';

import React, { useEffect, useState } from 'react';
import { useDarkPage } from '../../lib/useDarkPage';
import Link from 'next/link';
import { Lock, Mail, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import BrandLogo from '../../components/ui/BrandLogo';

export default function LoginPage() {
  useDarkPage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remember, setRemember] = useState(false);
  const { login } = useAuth();

  useEffect(() => {
    try {
      const saved = localStorage.getItem('rememberedEmail');
      if (saved) {
        setEmail(saved);
        setRemember(true);
      }
    } catch {}
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
      try {
        if (remember) localStorage.setItem('rememberedEmail', email);
        else localStorage.removeItem('rememberedEmail');
      } catch {}
      login(res.data.token, res.data.user);
    } catch (err: any) {
      const message = err.response?.data?.message;
      setError(
        Array.isArray(message)
          ? message.join(', ')
          : message || 'Cannot reach the server. Check that the backend is running.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoFill = () => {
    setEmail('demo@financetracker.com');
    setPassword('password123');
  };

  const inputCls =
    'glass-input w-full py-3.5 rounded-2xl border border-white/20 bg-white/10 text-sm font-medium text-white placeholder:text-white/45 backdrop-blur-md focus:outline-none focus:border-[#FF9660] focus:bg-white/15 focus:ring-2 focus:ring-[#FF783D]/30 transition';
  const glass =
    'rounded-3xl border border-white/20 bg-white/[0.09] backdrop-blur-2xl shadow-[0_24px_60px_rgba(0,0,0,0.40),inset_0_1px_0_rgba(255,255,255,0.28)]';

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#0A1830] text-white">
      {/* smooth background: layered gradients + additive (screen) glows + fine grain to remove banding */}
      <div className="fixed inset-0 bg-[linear-gradient(160deg,#0F2547_0%,#0B1B38_55%,#07122A_100%)]" />
      <div className="login-orb fixed -top-40 -left-32 w-[44rem] h-[44rem] rounded-full mix-blend-screen blur-[140px] bg-[radial-gradient(circle,rgba(255,120,61,0.75)_0%,rgba(255,120,61,0)_70%)]" />
      <div className="login-orb login-orb-slow fixed top-1/4 -right-40 w-[46rem] h-[46rem] rounded-full mix-blend-screen blur-[140px] bg-[radial-gradient(circle,rgba(59,130,246,0.50)_0%,rgba(59,130,246,0)_70%)]" />
      <div className="login-orb fixed -bottom-52 left-1/4 w-[40rem] h-[40rem] rounded-full mix-blend-screen blur-[140px] bg-[radial-gradient(circle,rgba(167,139,250,0.30)_0%,rgba(167,139,250,0)_70%)]" />
      <div
        className="pointer-events-none fixed inset-0 opacity-[0.07] mix-blend-overlay"
        style={{
          backgroundImage:
            "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 0.9 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")",
        }}
      />

      <div className="relative min-h-screen flex items-center justify-center px-5 py-10 sm:px-10">
        {/* ---------- Login glass card ---------- */}
        <div className="w-full max-w-md mx-auto">
          <div className="text-center mb-8">
            <BrandLogo variant="light" className="h-14 sm:h-16 w-auto mx-auto" />
            <p className="mt-3 text-sm sm:text-base font-semibold tracking-[0.18em] uppercase text-[#FF783D]">
              Track. Plan. Save.
            </p>
            <p className="mt-3 text-xs sm:text-sm text-white/60 font-medium">
              &ldquo;Discipline today. A bigger tomorrow.&rdquo;
            </p>
          </div>

          <div className={`${glass} relative p-7 sm:p-9 rounded-[28px]`}>
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1/2 rounded-t-[28px] bg-gradient-to-b from-white/[0.12] to-transparent" />
            <div className="relative">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-[#FFB38F]">
                <ShieldCheck className="w-4 h-4" /> Secure sign in
              </div>
              <h1 className="mt-2 text-3xl font-extrabold">Welcome back</h1>
              <p className="text-sm text-white/65 mt-1">Sign in to your Expendary account.</p>

              {error && (
                <div className="mt-5 p-3.5 bg-rose-500/20 border border-rose-300/40 text-rose-100 text-xs rounded-2xl font-medium">
                  {error}
                </div>
              )}

              <form onSubmit={handleLogin} className="mt-6 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/80 mb-1.5">Email address</label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-white/55 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={`${inputCls} pl-10 pr-3.5`} />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/80 mb-1.5">Password</label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-white/55 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" className={`${inputCls} pl-10 pr-10`} />
                    <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'} className="absolute right-3 top-1/2 -translate-y-1/2 text-white/55 hover:text-white">
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs text-white/70 cursor-pointer select-none">
                    <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 rounded accent-[#FF783D]" />
                    Remember me
                  </label>
                  <Link href="/forgot-password" className="text-xs font-semibold text-[#FFB38F] hover:text-white">
                    Forgot password?
                  </Link>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#FF783D] to-[#FF9660] hover:from-[#E8601F] hover:to-[#FF783D] text-white text-sm font-bold shadow-[0_10px_30px_rgba(255,120,61,0.45),inset_0_1px_0_rgba(255,255,255,0.35)] transition-all disabled:opacity-50"
                >
                  <span>{loading ? 'Signing in...' : 'Sign in'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <div className="mt-5 pt-5 border-t border-white/15 flex items-center justify-between text-xs">
                <button type="button" onClick={handleDemoFill} className="font-semibold text-white/70 hover:text-white" title="needs npm run seed">
                  Use demo account
                </button>
                <p className="text-white/60">
                  New here?{' '}
                  <Link href="/register" className="font-bold text-[#FFB38F] hover:text-white">
                    Create account
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
