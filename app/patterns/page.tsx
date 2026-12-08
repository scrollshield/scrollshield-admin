'use client';

import React, { useState } from 'react';
import { useAdmin } from '@/components/AdminContext';
import {
  DistributionCard,
  SkeletonPanel,
  Timeframe,
  TimeframeToggle,
  TrendLineGraph,
  formatMs,
} from '@/components/SharedUi';

export default function PatternsPage() {
  const { summary, loadingSummary } = useAdmin();
  const [timeframe, setTimeframe] = useState<Timeframe>('daily');

  if (loadingSummary && !summary) {
    return (
      <div className="space-y-6">
        <SkeletonPanel rows={4} />
        <SkeletonPanel rows={4} />
      </div>
    );
  }

  const activeUsageSeries =
    timeframe === 'weekly'
      ? summary?.weeklyUsageSeries || []
      : timeframe === 'monthly'
      ? summary?.monthlyUsageSeries || []
      : summary?.dailyUsageSeries || [];

  const maxScroll = Math.max(1, ...activeUsageSeries.map(d => d.totalScrolls));
  const hourlyHeatmap = summary?.hourlyHeatmap || [];
  const maxHourlyScroll = Math.max(1, ...hourlyHeatmap.map(h => h.scrolls));

  return (
    <div className="space-y-6">
      <div className="card-surface p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-text-primary">
              Platform Scrolls & Wasted Time — {timeframe.charAt(0).toUpperCase() + timeframe.slice(1)} View
            </h2>
            <p className="text-xs text-text-muted">
              Track aggregate scrolls, active users, and breaks across Daily, Weekly, and Monthly windows
            </p>
          </div>
          <TimeframeToggle value={timeframe} onChange={setTimeframe} />
        </div>

        {/* SVG Trend Curve */}
        <TrendLineGraph
          points={activeUsageSeries.map(d => ({
            label: timeframe === 'daily' ? d.date.slice(5) : d.date,
            primary: d.totalScrolls,
            secondary: d.breaksTaken * 25,
          }))}
          primaryColor="var(--accent-sage)"
          secondaryColor="var(--accent-sand)"
          primaryLabel="Total Scrolls"
          secondaryLabel="Breaks (×25 scale)"
        />

        {activeUsageSeries.length === 0 ? (
          <p className="text-xs text-text-muted">No synced scroll logs yet.</p>
        ) : (
          <div className="flex items-end gap-2 h-40 overflow-x-auto pb-2 border-b border-surface-border/60">
            {activeUsageSeries.map(d => (
              <div key={d.date} className="flex flex-col items-center gap-1 min-w-[48px] flex-1">
                <div className="h-28 w-full flex items-end justify-center">
                  <div
                    title={`${d.date}: ${d.totalScrolls} scrolls (${d.activeUsers} users, ${formatMs(d.totalInAppMs)})`}
                    className="w-5 rounded-t bg-sage"
                    style={{ height: `${Math.max(4, (d.totalScrolls / maxScroll) * 100)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-text-muted">
                  {timeframe === 'daily' ? d.date.slice(5) : d.date}
                </span>
              </div>
            ))}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-surface-border text-text-muted font-mono uppercase">
                <th className="py-2">Period</th>
                <th className="py-2">Total Scrolls</th>
                <th className="py-2">Total Time</th>
                <th className="py-2">Breaks Taken</th>
                <th className="py-2">Active Users</th>
              </tr>
            </thead>
            <tbody>
              {[...activeUsageSeries].reverse().slice(0, 12).map(row => (
                <tr key={row.date} className="border-b border-surface-border/40">
                  <td className="py-2 font-mono">{row.date}</td>
                  <td className="py-2 font-mono text-sage font-bold">{row.totalScrolls.toLocaleString()}</td>
                  <td className="py-2 font-mono text-sand">{formatMs(row.totalInAppMs)}</td>
                  <td className="py-2 font-mono text-text-primary">{row.breaksTaken}</td>
                  <td className="py-2 font-mono text-electric-brand">{row.activeUsers}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 card-surface p-6 space-y-4">
          <h2 className="text-base font-bold text-text-primary">24-Hour Peak Scrolling Pattern</h2>
          <div className="flex items-end gap-1.5 h-40">
            {hourlyHeatmap.map(h => (
              <div key={h.hour} className="flex-1 flex flex-col items-center gap-1">
                <div className="h-28 w-full flex items-end">
                  <div
                    title={`${h.hour}:00 -> ${h.scrolls} scrolls`}
                    className="w-full rounded-t bg-sand/85"
                    style={{ height: `${Math.max(4, (h.scrolls / maxHourlyScroll) * 100)}%` }}
                  />
                </div>
                <span className="text-[9px] font-mono text-text-muted">{h.hour}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <DistributionCard
            title="Top Scrolled Apps (%)"
            barColor="bg-electric-brand"
            items={summary?.distributions.topApps || []}
          />
        </div>
      </div>
    </div>
  );
}
