'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Lock, Mail, ArrowRight, BarChart3, Target, PiggyBank, Eye, EyeOff } from 'lucide-react';
import api from '../../lib/api';
import { useAuth } from '../../lib/auth-context';
import BrandLogo from '../../components/ui/BrandLogo';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await api.post('/auth/login', { email, password });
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

  const features = [
    { icon: BarChart3, title: 'Track income & expenses', text: 'Every rupee, across every account.' },
    { icon: Target, title: 'Set smart budgets', text: 'Get alerts before you overspend.' },
    { icon: PiggyBank, title: 'Plan your savings', text: 'Monthly and yearly targets that stick.' },
  ];

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-white">
      {/* Brand panel */}
      <div className="hidden lg:flex relative flex-col justify-between overflow-hidden bg-[#102440] text-white p-12">
        <div className="absolute -top-24 -right-24 w-80 h-80 rounded-full bg-[#FF783D]/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 w-96 h-96 rounded-full bg-[#FFCA70]/10 blur-3xl" />

        <div className="relative">
          <BrandLogo variant="light" className="h-14 w-auto" />
        </div>

        <div className="relative max-w-md">
          <h2 className="text-4xl font-bold leading-tight">
            Track. Plan. <span className="text-[#FF783D]">Save.</span>
          </h2>
          <p className="mt-3 text-slate-300 text-sm leading-relaxed">
            Take control of your money, manage expenses, set budgets and achieve your goals.
          </p>
          <div className="mt-10 space-y-5">
            {features.map((f) => (
              <div key={f.title} className="flex items-start gap-4">
                <div className="w-11 h-11 rounded-xl bg-white/10 border border-white/10 flex items-center justify-center shrink-0">
                  <f.icon className="w-5 h-5 text-[#FFCA70]" />
                </div>
                <div>
                  <p className="font-semibold text-sm">{f.title}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{f.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <p className="relative text-xs text-slate-400">&ldquo;Discipline today. A bigger tomorrow.&rdquo;</p>
      </div>

      {/* Form panel */}
      <div className="flex flex-col justify-center px-6 py-12 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <div className="lg:hidden text-center mb-8">
            <BrandLogo className="h-14 w-auto mx-auto" />
          </div>

          <h1 className="text-2xl font-bold text-[#102440]">Welcome back</h1>
          <p className="text-sm text-slate-500 mt-1">Sign in to your Expendary account.</p>

          {error && (
            <div className="mt-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full pl-10 pr-3.5 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#FF783D] focus:ring-2 focus:ring-orange-100"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">Password</label>
                <Link href="/forgot-password" className="text-xs font-semibold text-[#FF783D] hover:text-[#E8601F]">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-900 focus:outline-none focus:border-[#FF783D] focus:ring-2 focus:ring-orange-100"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-gradient-to-r from-[#FF783D] to-[#FF9660] hover:from-[#E8601F] hover:to-[#FF783D] text-white text-sm font-bold shadow-lg shadow-orange-200 transition-all disabled:opacity-50"
            >
              <span>{loading ? 'Signing in...' : 'Sign in'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={handleDemoFill}
              className="w-full py-2.5 px-3 bg-[#EEF3FA] hover:bg-[#DCE6F4] text-[#102440] text-xs font-semibold rounded-xl transition"
            >
              Fill demo account (needs <code>npm run seed</code>)
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-slate-500">
            Don&apos;t have an account yet?{' '}
            <Link href="/register" className="font-bold text-[#FF783D] hover:text-[#E8601F]">
              Register now
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
