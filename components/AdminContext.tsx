'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ShieldCheck,
  BarChart3,
  PieChart,
  TrendingUp,
  IndianRupee,
  Users,
  CreditCard,
  Database,
  RefreshCw,
  LogOut,
  Lock,
  Clock,
  Sun,
  Moon,
  User,
  Eye,
  EyeOff,
} from 'lucide-react';
import {
  getInitialBackendBaseUrl,
  isRunningLocally,
  resolveBackendBaseUrl,
} from '@/lib/backendUrl';

export interface DistItem {
  label: string;
  count: number;
  percentage: number;
}

export interface SnapshotSummary {
  computedAt: string;
  triggerSource: string;
  overview: {
    totalUsers: number;
    trialActive: number;
    proActive: number;
    expired: number;
    pendingPayment: number;
    activePlans: number;
    totalScrollsTracked: number;
    totalInAppMsTracked: number;
    totalBreaksTaken: number;
  };
  funnel: {
    totalUsers: number;
    pendingPayment: number;
    trialActive: number;
    proActive: number;
    expired: number;
    conversionToPaidPct: number;
    introActivationPct: number;
  };
  financials: {
    totalGrossRevenueInr: number;
    totalProRevenueInr: number;
    introRevenueInr: number;
    introTrialsCount: number;
    estimatedMrrInr: number;
    arpuInr: number;
    paidUsersCount: number;
    revenueByPlan: {
      planCode: string;
      name: string;
      subscribers: number;
      revenueInr: number;
      mrrInr: number;
    }[];
    recentPaidAccounts: {
      userId: string;
      email: string;
      fullName: string | null;
      planCode: string;
      planName: string;
      amountInr: number;
      billingProvider: string;
      startedAt: string;
      expiresAt: string | null;
    }[];
  };
  traffic: {
    today: {
      date: string;
      websiteVisits: number;
      uniqueWebsiteVisitors: number;
      appVisits: number;
      uniqueAppVisitors: number;
    };
    totalWebVisits30d: number;
    totalUniqueWeb30d?: number;
    totalAppVisits30d: number;
    totalUniqueApp30d?: number;
    series: {
      date: string;
      websiteVisits: number;
      uniqueWebsiteVisitors: number;
      appVisits: number;
      uniqueAppVisitors: number;
    }[];
    weeklySeries?: {
      date: string;
      websiteVisits: number;
      uniqueWebsiteVisitors: number;
      appVisits: number;
      uniqueAppVisitors: number;
    }[];
    monthlySeries?: {
      date: string;
      websiteVisits: number;
      uniqueWebsiteVisitors: number;
      appVisits: number;
      uniqueAppVisitors: number;
    }[];
  };
  heartbeat: {
    latest: { date: string; pingCount: number; lastPingAt: string } | null;
    recent: { date: string; pingCount: number; lastPingAt: string }[];
  };
  distributions: {
    protectionModes: DistItem[];
    primaryGoals: DistItem[];
    dailyReelsHours: DistItem[];
    firstAfterWakeup: DistItem[];
    feelAfterReels: DistItem[];
    peakScrollTimes: DistItem[];
    healthImpacts: DistItem[];
    planMix: DistItem[];
    topApps: DistItem[];
  };
  dailyUsageSeries: {
    date: string;
    totalScrolls: number;
    totalInAppMs: number;
    breaksTaken: number;
    activeUsers: number;
  }[];
  weeklyUsageSeries?: {
    date: string;
    totalScrolls: number;
    totalInAppMs: number;
    breaksTaken: number;
    activeUsers: number;
  }[];
  monthlyUsageSeries?: {
    date: string;
    totalScrolls: number;
    totalInAppMs: number;
    breaksTaken: number;
    activeUsers: number;
  }[];
  hourlyHeatmap: { hour: string; scrolls: number }[];
}

interface AdminContextValue {
  token: string;
  apiBase: string;
  summary: SnapshotSummary | null;
  loadingSummary: boolean;
  recomputing: boolean;
  apiFetch: (path: string, init?: RequestInit) => Promise<any>;
  refreshSummary: () => Promise<void>;
  recomputeNow: () => Promise<void>;
  logout: () => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminShell');
  return ctx;
}

const TOKEN_STORAGE_KEY = 'scrollshield_web_admin_token';
const THEME_STORAGE_KEY = 'scrollshield_admin_theme';

const NAV_LINKS = [
  { href: '/', label: 'Overview & Traffic', icon: BarChart3 },
  { href: '/financials', label: 'Financials & Revenue', icon: IndianRupee },
  { href: '/habits', label: 'Habits & Needs %', icon: PieChart },
  { href: '/patterns', label: 'Scroll & Time Patterns', icon: TrendingUp },
  { href: '/users', label: 'Users Directory', icon: Users },
  { href: '/plans', label: 'Subscription Plans', icon: CreditCard },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [apiBase, setApiBase] = useState(() => getInitialBackendBaseUrl());
  const [localEnv, setLocalEnv] = useState(false);
  const [token, setToken] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [summary, setSummary] = useState<SnapshotSummary | null>(null);
  const [loadingSummary, setLoadingSummary] = useState(false);
  const [recomputing, setRecomputing] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    let active = true;
    (async () => {
      const runningLocal = isRunningLocally();
      const resolvedApi = await resolveBackendBaseUrl();
      if (!active) return;

      const savedToken = localStorage.getItem(TOKEN_STORAGE_KEY) || '';
      const savedTheme = (localStorage.getItem(THEME_STORAGE_KEY) as 'dark' | 'light') || 'dark';
      // Always clear stale localhost / old IP overrides so Wi-Fi IP changes & Netlify stay automatic
      localStorage.removeItem('scrollshield_web_admin_api');

      setLocalEnv(runningLocal);
      setApiBase(resolvedApi);
      if (savedToken) setToken(savedToken);
      setTheme(savedTheme);
      document.documentElement.classList.toggle('dark', savedTheme === 'dark');
      setMounted(true);
    })();
    return () => {
      active = false;
    };
  }, []);

  const toggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
    document.documentElement.classList.toggle('dark', next === 'dark');
  };

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    setToken('');
    setSummary(null);
  }, []);

  const apiFetch = useCallback(
    async (path: string, init: RequestInit = {}) => {
      const base = apiBase.replace(/\/+$/, '');
      const res = await fetch(`${base}${path}`, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(init.headers || {}),
        },
      });
      if (res.status === 401 && path !== '/api/admin/login') {
        logout();
        throw new Error('Unauthorized');
      }
      return res.json();
    },
    [apiBase, token, logout],
  );

  const refreshSummary = useCallback(async () => {
    if (!token) return;
    setLoadingSummary(true);
    try {
      const data = await apiFetch('/api/analytics/admin/summary');
      if (data && data.funnel) setSummary(data);
    } catch {
      // handled
    } finally {
      setLoadingSummary(false);
    }
  }, [apiFetch, token]);

  const recomputeNow = useCallback(async () => {
    if (!token) return;
    setRecomputing(true);
    try {
      const data = await apiFetch('/api/analytics/admin/recompute', { method: 'POST' });
      if (data && data.funnel) setSummary(data);
    } catch {
      // handled
    } finally {
      setRecomputing(false);
    }
  }, [apiFetch, token]);

  useEffect(() => {
    if (token) refreshSummary();
  }, [token, refreshSummary]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setAuthBusy(true);
    try {
      const resolvedBase = (await resolveBackendBaseUrl()).trim().replace(/\/+$/, '');
      setApiBase(resolvedBase);
      const res = await fetch(`${resolvedBase}/api/admin/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: identifier.trim(),
          password,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.token) {
        setLoginError(data.error || 'Invalid username/email or password');
      } else {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        setToken(data.token);
        setPassword('');
      }
    } catch {
      setLoginError(
        localEnv
          ? `Cannot connect to local backend (${apiBase}). Make sure scrollshield-backend is running.`
          : 'Unable to reach ScrollShield server right now. Server may be waking up — please retry in a few seconds.',
      );
    } finally {
      setAuthBusy(false);
    }
  };

  if (!mounted) {
    return (
      <div key="shell-boot" className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="text-xs font-mono text-text-muted">Initializing Admin Console...</div>
      </div>
    );
  }

  if (!token) {
    return (
      <section key="shell-login" className="py-20 px-4 min-h-screen flex items-center justify-center bg-bg-primary">
        <form onSubmit={handleLogin} className="card-preview w-full max-w-md p-7 sm:p-8 space-y-6 animate-page-enter">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage/10 border border-sage/30 text-xs font-mono text-sage">
                <Lock className="w-3.5 h-3.5" />
                <span>SCROLLSHIELD ADMIN</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 rounded-full text-[10px] font-mono bg-surface-secondary border border-surface-border text-text-muted">
                  {localEnv ? 'LOCAL AUTO-IP' : 'LIVE SERVER'}
                </span>
                <button
                  type="button"
                  onClick={toggleTheme}
                  title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                  className="p-1.5 rounded-lg bg-surface-secondary border border-surface-border text-text-secondary hover:text-text-primary transition-colors"
                >
                  {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-sand" /> : <Moon className="w-3.5 h-3.5 text-electric-brand" />}
                </button>
              </div>
            </div>
            <h1 className="text-2xl font-extrabold text-text-primary">Admin Panel Sign In</h1>
            <p className="text-xs text-text-secondary">
              Sign in with your admin username or email and password to manage ScrollShield analytics, plans, and users.
            </p>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-mono text-text-muted mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-text-muted absolute left-3.5 top-3" />
                <input
                  type="text"
                  autoComplete="username"
                  value={identifier}
                  onChange={e => setIdentifier(e.target.value)}
                  required
                  placeholder="scrollshield.peerlynk@gmail.com or admin"
                  className="w-full rounded-xl bg-bg-primary border border-surface-border pl-10 pr-3.5 py-2.5 text-sm text-text-primary focus:outline-none focus:border-sage/70"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-mono text-text-muted mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-text-muted absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  required
                  placeholder="Enter admin password"
                  className="w-full rounded-xl bg-bg-primary border border-surface-border pl-10 pr-10 py-2.5 text-sm text-text-primary focus:outline-none focus:border-sage/70"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(prev => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 p-0.5 text-text-muted hover:text-text-primary transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>

          {loginError && (
            <div className="p-3 rounded-xl bg-coral-brand/10 border border-coral-brand/30 text-xs text-coral-brand">
              {loginError}
            </div>
          )}

          <button
            type="submit"
            disabled={authBusy}
            className="w-full py-3 rounded-xl bg-sage text-white dark:text-[#08090A] font-bold text-sm hover:opacity-95 transition-opacity disabled:opacity-60"
          >
            {authBusy ? 'Signing In...' : 'Sign In to Admin Dashboard'}
          </button>
        </form>
      </section>
    );
  }

  const currentNav = NAV_LINKS.find(l => l.href === pathname) || NAV_LINKS[0];

  return (
    <AdminContext.Provider
      value={{
        token,
        apiBase,
        summary,
        loadingSummary,
        recomputing,
        apiFetch,
        refreshSummary,
        recomputeNow,
        logout,
      }}
    >
      <div key="shell-app" className="min-h-screen bg-bg-primary flex flex-col lg:flex-row">
        {/* Left Sidebar — Sticky 100vh so bottom controls NEVER stretch off-screen */}
        <aside className="lg:w-64 lg:sticky lg:top-0 lg:h-screen bg-bg-secondary border-b lg:border-b-0 lg:border-r border-surface-border p-4 sm:p-5 flex flex-col justify-between gap-4 shrink-0 z-20">
          <div className="flex flex-col gap-5 min-h-0 flex-1">
            {/* Brand + Mobile Theme Toggle */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-sage/15 border border-sage/40 flex items-center justify-center text-sage shadow-sm">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-text-primary tracking-tight">ScrollShield</div>
                  <div className="text-[10px] font-mono text-sage font-bold">ADMIN CONSOLE</div>
                </div>
              </div>

              <button
                type="button"
                onClick={toggleTheme}
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                className="p-2 rounded-xl bg-surface-secondary border border-surface-border text-text-secondary hover:text-text-primary hover:border-sage/50 transition-all duration-200"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4 text-sand" /> : <Moon className="w-4 h-4 text-electric-brand" />}
              </button>
            </div>

            {/* Scrollable Nav Links */}
            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-y-auto pb-1 lg:pb-0 lg:pr-1">
              {NAV_LINKS.map(item => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-mono font-semibold transition-all duration-200 shrink-0 border ${
                      active
                        ? 'bg-sage text-white dark:text-[#08090A] border-sage shadow-sm translate-x-0.5'
                        : 'bg-transparent text-text-secondary border-transparent hover:bg-surface-secondary/70 hover:text-text-primary hover:border-surface-border'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Bottom Pinned DB Keep-Alive + Refresh Stats + Logout */}
          <div className="space-y-2.5 border-t border-surface-border pt-3.5 shrink-0">
            <div className="card-inset p-3 space-y-1 text-[11px] font-mono">
              <div className="flex items-center justify-between gap-1.5 text-sage font-bold">
                <span className="flex items-center gap-1.5">
                  <Database className="w-3.5 h-3.5" />
                  <span>DB Keep-Alive</span>
                </span>
                <span className="w-2 h-2 rounded-full bg-sage animate-pulse" />
              </div>
              <div className="text-text-muted truncate text-[10px]">
                {summary?.heartbeat.latest
                  ? `${summary.heartbeat.latest.date} • ${summary.heartbeat.latest.pingCount} pings`
                  : 'Syncing heartbeat...'}
              </div>
              <div className="text-[10px] text-sand font-semibold">
                Auto-Sync: 12 AM & 12 PM IST
              </div>
              <div className="text-[10px] text-text-muted truncate" title={apiBase}>
                API: {apiBase.replace(/^https?:\/\//, '')}
              </div>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={recomputeNow}
                disabled={recomputing}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-surface-secondary border border-surface-border text-xs font-mono font-semibold text-text-primary hover:border-sage/60 transition-all duration-200 disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-sage ${recomputing ? 'animate-spin' : ''}`} />
                <span>{recomputing ? 'Updating...' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={logout}
                title="Logout"
                className="inline-flex items-center justify-center gap-1 px-3 py-2.5 rounded-xl bg-coral-brand/15 border border-coral-brand/35 text-xs font-mono font-semibold text-coral-brand hover:bg-coral-brand/25 transition-all duration-200"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline lg:hidden">Logout</span>
              </button>
            </div>
          </div>
        </aside>

        {/* Right Content Area — Independent Smooth Scroll + Page Entrance Animation */}
        <main className="flex-1 min-w-0 p-5 sm:p-8 lg:p-10 space-y-7">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-surface-border pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-text-primary tracking-tight">
                {currentNav.label}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-text-muted mt-1.5">
                <span className="flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sage" />
                  Last Updated:{' '}
                  <strong className="text-text-secondary">
                    {summary?.computedAt
                      ? new Date(summary.computedAt).toLocaleString()
                      : 'Loading...'}
                  </strong>
                </span>
                {summary?.triggerSource && (
                  <span className="px-2 py-0.5 rounded-md bg-surface-secondary border border-surface-border text-[10px] text-sand font-semibold">
                    {summary.triggerSource}
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-mono">
              {(loadingSummary || recomputing) && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sage/15 border border-sage/35 text-sage">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>{recomputing ? 'Recomputing Snapshot...' : 'Loading...'}</span>
                </span>
              )}
              {summary && (
                <>
                  <span className="px-3 py-1.5 rounded-xl bg-surface-primary border border-surface-border text-sand shadow-sm">
                    Web Today: {summary.traffic.today.websiteVisits} ({summary.traffic.today.uniqueWebsiteVisitors ?? 0} unique)
                  </span>
                  <span className="px-3 py-1.5 rounded-xl bg-surface-primary border border-surface-border text-sage shadow-sm">
                    App Today: {summary.traffic.today.appVisits} ({summary.traffic.today.uniqueAppVisitors ?? 0} unique)
                  </span>
                </>
              )}
            </div>
          </div>

          <div key={pathname} className="animate-page-enter">
            {children}
          </div>
        </main>
      </div>
    </AdminContext.Provider>
  );
}
