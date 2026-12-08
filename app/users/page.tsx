'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Search,
  Eye,
  X,
  Activity,
  Clock,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { useAdmin } from '@/components/AdminContext';
import { SkeletonPanel, formatMs } from '@/components/SharedUi';

interface AdminUserRow {
  id: string;
  email: string;
  fullName: string;
  authProvider: string;
  createdAt: string;
  entitlement: {
    status: 'TRIAL_PENDING' | 'TRIAL_ACTIVE' | 'PRO_ACTIVE' | 'EXPIRED';
    isTrial: boolean;
    isPro: boolean;
    hoursRemaining: number;
  };
  profileSummary: {
    protectionMode: string;
  };
  stats: {
    totalScrolls: number;
    totalInAppMs: number;
    totalBreaks: number;
  };
}

interface UserDetailResponse {
  user: {
    id: string;
    email: string;
    fullName: string | null;
    authProvider: string;
    createdAt: string;
  };
  entitlement: {
    status: string;
    hoursRemaining: number;
  };
  profile: {
    protectionMode?: string;
    scrollLimit?: number;
    dailyReelsHours?: number | null;
    primaryGoal?: string | null;
    firstAfterWakeup?: string | null;
    feelAfterReels?: string | null;
    peakScrollTime?: string | null;
    healthImpacts?: string[] | null;
  } | null;
  dailyUsageLogs: {
    date: string;
    totalScrolls: number;
    totalInAppMs: number;
    activeScrollingMs: number;
    breaksTaken: number;
  }[];
}

export default function UsersPage() {
  const { apiFetch, recomputeNow } = useAdmin();
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [selectedUser, setSelectedUser] = useState<UserDetailResponse | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const q = encodeURIComponent(search.trim());
      const st = encodeURIComponent(statusFilter);
      const data = await apiFetch(`/api/admin/users?page=${page}&limit=10&search=${q}&status=${st}`);
      if (data && Array.isArray(data.users)) {
        setUsers(data.users);
        setTotalPages(data.totalPages || 1);
        setTotalCount(data.totalCount ?? data.users.length);
      }
    } finally {
      setLoading(false);
    }
  }, [apiFetch, page, search, statusFilter]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const inspectUser = async (userId: string) => {
    const detail = await apiFetch(`/api/admin/users/${userId}`);
    if (detail && detail.user) setSelectedUser(detail);
  };

  const updateUserEntitlement = async (
    userId: string,
    action: 'GRANT_PRO' | 'EXTEND_TRIAL' | 'EXPIRE',
    durationDays: number,
  ) => {
    await apiFetch(`/api/admin/users/${userId}/entitlement`, {
      method: 'POST',
      body: JSON.stringify({ action, durationDays }),
    });
    await inspectUser(userId);
    await loadUsers();
    await recomputeNow();
  };

  return (
    <div className="space-y-5">
      <div className="card-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-text-muted absolute left-3.5 top-3" />
            <input
              value={search}
              onChange={e => {
                setPage(1);
                setSearch(e.target.value);
              }}
              placeholder="Search users by email or name..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-bg-primary border border-surface-border text-sm text-text-primary"
            />
          </div>
          <select
            value={statusFilter}
            onChange={e => {
              setPage(1);
              setStatusFilter(e.target.value);
            }}
            className="px-4 py-2.5 rounded-xl bg-bg-primary border border-surface-border text-sm text-text-primary"
          >
            <option value="">All Statuses</option>
            <option value="TRIAL_PENDING">Pending ₹1 Payment</option>
            <option value="TRIAL_ACTIVE">3-Day Trial Active</option>
            <option value="PRO_ACTIVE">Paid Pro</option>
            <option value="EXPIRED">Expired</option>
          </select>
        </div>

        {loading ? (
          <SkeletonPanel rows={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-surface-border text-text-muted font-mono uppercase">
                  <th className="py-3 px-2">User</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2">Mode</th>
                  <th className="py-3 px-2">Scrolls</th>
                  <th className="py-3 px-2">Time</th>
                  <th className="py-3 px-2">Breaks</th>
                  <th className="py-3 px-2">Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-text-muted">
                      No users found for this filter.
                    </td>
                  </tr>
                ) : (
                  users.map(u => (
                    <tr key={u.id} className="border-b border-surface-border/50 hover:bg-surface-secondary/40">
                      <td className="py-3 px-2">
                        <div className="font-bold text-text-primary">{u.fullName}</div>
                        <div className="text-text-muted">{u.email}</div>
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold border ${
                            u.entitlement.isPro
                              ? 'bg-sage/15 text-sage border-sage/35'
                              : u.entitlement.isTrial
                              ? 'bg-sand/15 text-sand border-sand/35'
                              : 'bg-coral-brand/15 text-coral-brand border-coral-brand/35'
                          }`}
                        >
                          {u.entitlement.status}
                        </span>
                      </td>
                      <td className="py-3 px-2 font-mono text-text-secondary">
                        {u.profileSummary.protectionMode}
                      </td>
                      <td className="py-3 px-2 font-mono text-text-primary">
                        {u.stats.totalScrolls.toLocaleString()}
                      </td>
                      <td className="py-3 px-2 font-mono text-text-secondary">
                        {formatMs(u.stats.totalInAppMs)}
                      </td>
                      <td className="py-3 px-2 font-mono text-text-secondary">
                        {u.stats.totalBreaks}
                      </td>
                      <td className="py-3 px-2">
                        <button
                          type="button"
                          onClick={() => inspectUser(u.id)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border text-text-primary hover:border-sage/50"
                        >
                          <Eye className="w-3.5 h-3.5 text-sage" />
                          <span>Inspect</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-surface-border/60 text-xs font-mono">
          <span className="text-text-muted">
            Showing page <strong className="text-text-primary">{page}</strong> of{' '}
            <strong className="text-text-primary">{totalPages}</strong> ({totalCount} total users • 10/page)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border text-text-primary disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage(p => Math.min(totalPages, p + 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border text-text-primary disabled:opacity-40"
            >
              Next <ChevronRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={loadUsers}
              className="p-1.5 rounded-lg bg-surface-secondary border border-surface-border text-text-secondary"
              title="Reload page"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="card-preview w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-surface-border pb-4">
              <div>
                <h2 className="text-xl font-extrabold text-text-primary">
                  {selectedUser.user.fullName || selectedUser.user.email}
                </h2>
                <p className="text-xs font-mono text-text-muted">
                  {selectedUser.user.email} • {selectedUser.user.authProvider} • Joined{' '}
                  {new Date(selectedUser.user.createdAt).toLocaleDateString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUser(null)}
                className="p-2 rounded-xl bg-surface-secondary border border-surface-border text-text-secondary"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => updateUserEntitlement(selectedUser.user.id, 'GRANT_PRO', 30)}
                className="px-3.5 py-2 rounded-xl bg-sage text-bg-primary font-bold text-xs"
              >
                Grant Pro (30d)
              </button>
              <button
                type="button"
                onClick={() => updateUserEntitlement(selectedUser.user.id, 'GRANT_PRO', 365)}
                className="px-3.5 py-2 rounded-xl bg-sage/20 border border-sage/40 text-sage font-bold text-xs"
              >
                Grant Pro (1yr)
              </button>
              <button
                type="button"
                onClick={() => updateUserEntitlement(selectedUser.user.id, 'EXTEND_TRIAL', 3)}
                className="px-3.5 py-2 rounded-xl bg-surface-secondary border border-surface-border text-sand font-bold text-xs"
              >
                Extend Trial (+3d)
              </button>
              <button
                type="button"
                onClick={() => updateUserEntitlement(selectedUser.user.id, 'EXPIRE', 1)}
                className="px-3.5 py-2 rounded-xl bg-coral-brand/15 border border-coral-brand/35 text-coral-brand font-bold text-xs"
              >
                Expire Access
              </button>
            </div>

            <div className="card-inset p-4 space-y-2 text-xs">
              <div className="font-mono font-bold text-sage flex items-center gap-1.5 mb-2">
                <Activity className="w-3.5 h-3.5" />
                <span>HABITS, MODES & PROFILE</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div><span className="text-text-muted">Entitlement:</span> {selectedUser.entitlement.status} ({selectedUser.entitlement.hoursRemaining}h left)</div>
                <div><span className="text-text-muted">Mode:</span> {selectedUser.profile?.protectionMode || 'BALANCED'} ({selectedUser.profile?.scrollLimit || 50} scrolls)</div>
                <div><span className="text-text-muted">Daily Reels:</span> {selectedUser.profile?.dailyReelsHours ?? '—'} hrs/day</div>
                <div><span className="text-text-muted">Primary Goal:</span> {selectedUser.profile?.primaryGoal || '—'}</div>
                <div><span className="text-text-muted">First After Wakeup:</span> {selectedUser.profile?.firstAfterWakeup || '—'}</div>
                <div><span className="text-text-muted">Feel After Reels:</span> {selectedUser.profile?.feelAfterReels || '—'}</div>
                <div><span className="text-text-muted">Peak Scroll Time:</span> {selectedUser.profile?.peakScrollTime || '—'}</div>
                <div><span className="text-text-muted">Health Impacts:</span> {Array.isArray(selectedUser.profile?.healthImpacts) ? selectedUser.profile?.healthImpacts.join(', ') : '—'}</div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-mono font-bold text-sand flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>DAILY SCROLL & TIME BACKUP HISTORY</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-surface-border text-text-muted font-mono">
                      <th className="py-2">Date</th>
                      <th className="py-2">Scrolls</th>
                      <th className="py-2">Total Time</th>
                      <th className="py-2">Thumb Time</th>
                      <th className="py-2">Breaks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {selectedUser.dailyUsageLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-4 text-text-muted">
                          No daily backups synced yet.
                        </td>
                      </tr>
                    ) : (
                      selectedUser.dailyUsageLogs.map(log => (
                        <tr key={log.date} className="border-b border-surface-border/40">
                          <td className="py-2 font-mono">{log.date}</td>
                          <td className="py-2 font-mono">{log.totalScrolls}</td>
                          <td className="py-2 font-mono">{formatMs(log.totalInAppMs)}</td>
                          <td className="py-2 font-mono">{formatMs(log.activeScrollingMs)}</td>
                          <td className="py-2 font-mono">{log.breaksTaken}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
