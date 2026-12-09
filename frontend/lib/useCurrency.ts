'use client';
import { useAuth } from './auth-context';

/** The signed-in user's default currency code (falls back to LKR). */
export function useCurrency(): string {
  const { user } = useAuth() as any;
  return (user?.defaultCurrency as string) || 'LKR';
}
