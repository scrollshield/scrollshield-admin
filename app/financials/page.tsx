'use client';

import React from 'react';
import { useAdmin } from '@/components/AdminContext';
import { SkeletonGrid, SkeletonPanel } from '@/components/SharedUi';

export default function FinancialsPage() {
  const { summary, loadingSummary } = useAdmin();

  if (loadingSummary && !summary) {
    return (
      <div className="space-y-6">
        <SkeletonGrid count={4} />
        <SkeletonPanel rows={5} />
      </div>
    );
  }

  const fin = summary?.financials;

  return (
    <div className="space-y-6">
      {/* Financial KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Gross Revenue', value: `₹${(fin?.totalGrossRevenueInr ?? 0).toLocaleString()}`, tone: 'text-sage' },
          { label: 'Estimated MRR', value: `₹${(fin?.estimatedMrrInr ?? 0).toLocaleString()}`, tone: 'text-sand' },
          { label: 'Paid Pro Revenue', value: `₹${(fin?.totalProRevenueInr ?? 0).toLocaleString()}`, tone: 'text-text-primary' },
          { label: '₹1 Intro Trial Revenue', value: `₹${(fin?.introRevenueInr ?? 0).toLocaleString()} (${fin?.introTrialsCount ?? 0})`, tone: 'text-electric-brand' },
          { label: 'Active Paid Users', value: fin?.paidUsersCount ?? 0, tone: 'text-sage' },
          { label: 'ARPU (Per User)', value: `₹${fin?.arpuInr ?? 0}`, tone: 'text-sand' },
          { label: 'Paid Conversion %', value: `${summary?.funnel.conversionToPaidPct ?? 0}%`, tone: 'text-electric-brand' },
          { label: 'Trial Activation %', value: `${summary?.funnel.introActivationPct ?? 0}%`, tone: 'text-text-primary' },
        ].map((kpi, i) => (
          <div key={i} className="card-surface p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              {kpi.label}
            </div>
            <div className={`text-2xl font-extrabold font-mono ${kpi.tone}`}>{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Revenue By Plan */}
      <div className="card-surface p-6 space-y-4">
        <h2 className="text-base font-bold text-text-primary">Revenue Breakdown by Plan</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-surface-border text-text-muted font-mono uppercase">
                <th className="py-2.5">Plan</th>
                <th className="py-2.5">Plan Code</th>
                <th className="py-2.5">Active Subscribers</th>
                <th className="py-2.5">Total Revenue</th>
                <th className="py-2.5">Monthly Eq (MRR)</th>
              </tr>
            </thead>
            <tbody>
              {!fin?.revenueByPlan.length ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-text-muted">
                    No active Pro subscriptions recorded yet.
                  </td>
                </tr>
              ) : (
                fin.revenueByPlan.map(row => (
                  <tr key={row.planCode} className="border-b border-surface-border/40">
                    <td className="py-2.5 font-bold text-text-primary">{row.name}</td>
                    <td className="py-2.5 font-mono text-text-muted">{row.planCode}</td>
                    <td className="py-2.5 font-mono text-sage">{row.subscribers}</td>
                    <td className="py-2.5 font-mono text-sand">₹{row.revenueInr.toLocaleString()}</td>
                    <td className="py-2.5 font-mono text-text-primary">₹{row.mrrInr.toLocaleString()}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Paid Accounts */}
      <div className="card-surface p-6 space-y-4">
        <h2 className="text-base font-bold text-text-primary">Active Paid Accounts</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-surface-border text-text-muted font-mono uppercase">
                <th className="py-2.5">User</th>
                <th className="py-2.5">Plan</th>
                <th className="py-2.5">Amount</th>
                <th className="py-2.5">Provider</th>
                <th className="py-2.5">Started</th>
                <th className="py-2.5">Expires</th>
              </tr>
            </thead>
            <tbody>
              {!fin?.recentPaidAccounts.length ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-text-muted">
                    No paid accounts yet.
                  </td>
                </tr>
              ) : (
                fin.recentPaidAccounts.map(acc => (
                  <tr key={acc.userId} className="border-b border-surface-border/40">
                    <td className="py-2.5">
                      <div className="font-bold text-text-primary">{acc.fullName || '—'}</div>
                      <div className="text-text-muted">{acc.email}</div>
                    </td>
                    <td className="py-2.5 font-mono text-sage">{acc.planName}</td>
                    <td className="py-2.5 font-mono text-sand">₹{acc.amountInr}</td>
                    <td className="py-2.5 font-mono text-text-secondary">{acc.billingProvider}</td>
                    <td className="py-2.5 font-mono text-text-muted">
                      {new Date(acc.startedAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 font-mono text-text-muted">
                      {acc.expiresAt ? new Date(acc.expiresAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
