'use client';

import React, { useState } from 'react';
import { Globe, Smartphone } from 'lucide-react';
import { useAdmin } from '@/components/AdminContext';
import {
  DistributionCard,
  SkeletonGrid,
  SkeletonPanel,
  Timeframe,
  TimeframeToggle,
  TrendLineGraph,
  formatMs,
} from '@/components/SharedUi';

export default function OverviewPage() {
  const { summary, loadingSummary } = useAdmin();
  const [timeframe, setTimeframe] = useState<Timeframe>('daily');

  if (loadingSummary && !summary) {
    return (
      <div className="space-y-6">
        <SkeletonGrid count={8} />
        <SkeletonPanel rows={5} />
      </div>
    );
  }

  const activeSeries =
    timeframe === 'weekly'
      ? summary?.traffic.weeklySeries || []
      : timeframe === 'monthly'
      ? summary?.traffic.monthlySeries || []
      : summary?.traffic.series || [];

  const maxVisit = Math.max(
    1,
    ...activeSeries.map(d =>
      Math.max(
        d.websiteVisits,
        d.uniqueWebsiteVisitors || 0,
        d.appVisits,
        d.uniqueAppVisitors || 0,
      ),
    ),
  );

  const periodLabel =
    timeframe === 'weekly' ? 'Week' : timeframe === 'monthly' ? 'Month' : 'Date';

  return (
    <div className="space-y-6">
      {/* Row 1: Traffic KPIs (Total vs Unique for Web & App) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            label: 'Today Web Total Visits',
            value: summary?.traffic.today.websiteVisits ?? 0,
            sub: `30d: ${summary?.traffic.totalWebVisits30d ?? 0}`,
            tone: 'text-sand',
          },
          {
            label: 'Today Web Unique Users',
            value: summary?.traffic.today.uniqueWebsiteVisitors ?? 0,
            sub: `30d: ${summary?.traffic.totalUniqueWeb30d ?? 0}`,
            tone: 'text-text-primary',
          },
          {
            label: 'Today App Total Visits',
            value: summary?.traffic.today.appVisits ?? 0,
            sub: `30d: ${summary?.traffic.totalAppVisits30d ?? 0}`,
            tone: 'text-sage',
          },
          {
            label: 'Today App Unique Users',
            value: summary?.traffic.today.uniqueAppVisitors ?? 0,
            sub: `30d: ${summary?.traffic.totalUniqueApp30d ?? 0}`,
            tone: 'text-electric-brand',
          },
        ].map((kpi, i) => (
          <div key={i} className="card-surface p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              {kpi.label}
            </div>
            <div className={`text-2xl font-extrabold font-mono ${kpi.tone}`}>{kpi.value}</div>
            <div className="text-[11px] font-mono text-text-muted">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Row 2: Core Product KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Registered Users', value: summary?.overview.totalUsers ?? 0, tone: 'text-text-primary' },
          { label: 'Active 3-Day Trials', value: summary?.funnel.trialActive ?? 0, tone: 'text-sand' },
          { label: 'Paid Pro Users', value: summary?.funnel.proActive ?? 0, tone: 'text-sage' },
          { label: 'Paid Conversion %', value: `${summary?.funnel.conversionToPaidPct ?? 0}%`, tone: 'text-electric-brand' },
          { label: 'Total Scrolls', value: (summary?.overview.totalScrollsTracked ?? 0).toLocaleString(), tone: 'text-text-primary' },
          { label: 'Time Tracked', value: formatMs(summary?.overview.totalInAppMsTracked ?? 0), tone: 'text-electric-brand' },
          { label: 'Total Breaks Taken', value: summary?.overview.totalBreaksTaken ?? 0, tone: 'text-sage' },
          { label: 'Active Plans', value: summary?.overview.activePlans ?? 0, tone: 'text-sand' },
        ].map((kpi, i) => (
          <div key={i} className="card-surface p-4 space-y-1">
            <div className="text-[11px] font-mono uppercase tracking-wider text-text-muted">
              {kpi.label}
            </div>
            <div className={`text-2xl font-extrabold font-mono ${kpi.tone}`}>{kpi.value}</div>
          </div>
        ))}
      </div>

      {/* Daily / Weekly / Monthly Website & App Traffic Charts + SVG Graph */}
      <div className="card-surface p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Website & App Traffic — {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)} View
            </h2>
            <p className="text-xs text-text-muted">
              Switch between Daily (30d), Weekly (12w), and Monthly (12m) charts & trend graphs
            </p>
          </div>
          <TimeframeToggle value={timeframe} onChange={setTimeframe} />
        </div>

        {/* SVG Trend Line Graph */}
        <TrendLineGraph
          points={activeSeries.map(d => ({
            label: timeframe === 'daily' ? d.date.slice(5) : d.date,
            primary: d.websiteVisits,
            secondary: d.appVisits,
          }))}
          primaryColor="var(--accent-sand)"
          secondaryColor="var(--accent-sage)"
          primaryLabel="Website Visits"
          secondaryLabel="App Visits"
        />

        {/* Grouped 4-Bar Comparison Chart */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-4 text-[11px] font-mono">
            <span className="flex items-center gap-1.5 text-sand">
              <Globe className="w-3.5 h-3.5" /> Web Total
            </span>
            <span className="flex items-center gap-1.5 text-text-primary">
              <span className="w-2.5 h-2.5 rounded-sm bg-sand/50 inline-block" /> Web Unique
            </span>
            <span className="flex items-center gap-1.5 text-sage">
              <Smartphone className="w-3.5 h-3.5" /> App Total
            </span>
            <span className="flex items-center gap-1.5 text-electric-brand">
              <span className="w-2.5 h-2.5 rounded-sm bg-electric-brand inline-block" /> App Unique
            </span>
          </div>

          {activeSeries.length === 0 ? (
            <p className="text-xs text-text-muted">No traffic data recorded yet.</p>
          ) : (
            <div className="flex items-end gap-3 h-40 overflow-x-auto pb-2 border-b border-surface-border/60">
              {activeSeries.map(day => (
                <div key={day.date} className="flex flex-col items-center gap-1.5 min-w-[64px] flex-1">
                  <div className="flex items-end gap-1 h-28 w-full justify-center">
                    <div
                      title={`${day.date} Web Total: ${day.websiteVisits}`}
                      className="w-2.5 rounded-t bg-sand"
                      style={{ height: `${Math.max(4, (day.websiteVisits / maxVisit) * 100)}%` }}
                    />
                    <div
                      title={`${day.date} Web Unique: ${day.uniqueWebsiteVisitors ?? 0}`}
                      className="w-2.5 rounded-t bg-sand/50"
                      style={{
                        height: `${Math.max(4, ((day.uniqueWebsiteVisitors || 0) / maxVisit) * 100)}%`,
                      }}
                    />
                    <div
                      title={`${day.date} App Total: ${day.appVisits}`}
                      className="w-2.5 rounded-t bg-sage"
                      style={{ height: `${Math.max(4, (day.appVisits / maxVisit) * 100)}%` }}
                    />
                    <div
                      title={`${day.date} App Unique: ${day.uniqueAppVisitors ?? 0}`}
                      className="w-2.5 rounded-t bg-electric-brand"
                      style={{
                        height: `${Math.max(4, ((day.uniqueAppVisitors || 0) / maxVisit) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[10px] font-mono text-text-muted">
                    {timeframe === 'daily' ? day.date.slice(5) : day.date}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Period Breakdown Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-surface-border text-text-muted font-mono uppercase">
                <th className="py-2">{periodLabel}</th>
                <th className="py-2">Web Total Visits</th>
                <th className="py-2">Web Unique Users</th>
                <th className="py-2">App Total Visits</th>
                <th className="py-2">App Unique Users</th>
              </tr>
            </thead>
            <tbody>
              {[...activeSeries].reverse().slice(0, 14).map(row => (
                <tr key={row.date} className="border-b border-surface-border/40">
                  <td className="py-2 font-mono">{row.date}</td>
                  <td className="py-2 font-mono text-sand font-bold">{row.websiteVisits}</td>
                  <td className="py-2 font-mono text-text-primary">{row.uniqueWebsiteVisitors ?? 0}</td>
                  <td className="py-2 font-mono text-sage font-bold">{row.appVisits}</td>
                  <td className="py-2 font-mono text-electric-brand">{row.uniqueAppVisitors ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <DistributionCard
          title="User Subscription Funnel"
          barColor="bg-sand"
          items={[
            {
              label: 'Pending ₹1 Payment',
              count: summary?.funnel.pendingPayment ?? 0,
              percentage: summary?.funnel.totalUsers
                ? Math.round((summary.funnel.pendingPayment / summary.funnel.totalUsers) * 1000) / 10
                : 0,
            },
            {
              label: '3-Day Trial Active',
              count: summary?.funnel.trialActive ?? 0,
              percentage: summary?.funnel.totalUsers
                ? Math.round((summary.funnel.trialActive / summary.funnel.totalUsers) * 1000) / 10
                : 0,
            },
            {
              label: 'Paid Pro Active',
              count: summary?.funnel.proActive ?? 0,
              percentage: summary?.funnel.conversionToPaidPct ?? 0,
            },
            {
              label: 'Expired',
              count: summary?.funnel.expired ?? 0,
              percentage: summary?.funnel.totalUsers
                ? Math.round((summary.funnel.expired / summary.funnel.totalUsers) * 1000) / 10
                : 0,
            },
          ]}
        />
        <DistributionCard title="Active Plan Mix (%)" items={summary?.distributions.planMix || []} />
      </div>
    </div>
  );
}
