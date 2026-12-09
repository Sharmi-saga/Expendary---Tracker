'use client';

import React from 'react';
import { useCurrency } from '../../lib/useCurrency';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  amount: number | string;
  currency?: string;
  subtitle?: string;
  icon?: LucideIcon;
  variant?: 'income' | 'expense' | 'balance' | 'transfer' | 'pending' | 'neutral';
  trend?: string;
}

// Solid colour fills with black text. Orange is the Expendary brand colour.
const FILLS: Record<NonNullable<MetricCardProps['variant']>, string> = {
  income: 'linear-gradient(135deg, #00B368 0%, #00A65A 100%)',
  expense: 'linear-gradient(135deg, #E8574A 0%, #DD4B39 100%)',
  balance: '#FF783D',
  transfer: 'linear-gradient(135deg, #12CBF5 0%, #00B5E0 100%)',
  pending: 'linear-gradient(135deg, #F7A81C 0%, #F39C12 100%)',
  neutral: 'linear-gradient(135deg, #D6E2F3 0%, #B9CCE8 100%)',
};

export default function MetricCard({
  title,
  amount,
  currency,
  subtitle,
  icon: Icon,
  variant = 'neutral',
  trend,
}: MetricCardProps) {
  const userCur = useCurrency();
  const cur = currency || userCur;
  const formattedAmount =
    typeof amount === 'number'
      ? `${cur} ${amount.toLocaleString()}`
      : `${cur} ${amount}`;

  return (
    <div
      className="rounded-2xl overflow-hidden text-black shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
      style={{ background: FILLS[variant] }}
    >
      <div className="relative px-5 pt-4 pb-4">
        <span className="block text-xs font-bold uppercase tracking-wider opacity-80 pr-14">{title}</span>
        <div className="text-xl lg:text-2xl font-black tracking-tight mt-3">{formattedAmount}</div>
        {Icon && <Icon className="absolute right-4 top-3 w-14 h-14 opacity-15 stroke-[1.8]" />}
      </div>

      {(subtitle || trend) && (
        <div className="px-5 py-2 bg-black/10 flex items-center justify-between gap-2 text-xs">
          {subtitle && <span className="font-semibold">{subtitle}</span>}
          {trend && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-black/10">{trend}</span>
          )}
        </div>
      )}
    </div>
  );
}
