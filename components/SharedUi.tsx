'use client';

import React from 'react';
import { DistItem } from './AdminContext';

export function formatMs(ms: number): string {
  const mins = Math.round((ms || 0) / 60000);
  if (mins < 60) return `${mins}m`;
  return `${(mins / 60).toFixed(1)}h`;
}

export function SkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="card-surface p-4 space-y-3 animate-pulse">
          <div className="h-3 w-24 rounded bg-surface-secondary" />
          <div className="h-7 w-16 rounded bg-surface-secondary" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonPanel({ rows = 4 }: { rows?: number }) {
  return (
    <div className="card-surface p-6 space-y-4 animate-pulse">
      <div className="h-4 w-48 rounded bg-surface-secondary" />
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="h-8 w-full rounded-xl bg-surface-secondary/70" />
        ))}
      </div>
    </div>
  );
}

export function DistributionCard({
  title,
  items,
  barColor = 'bg-sage',
}: {
  title: string;
  items: DistItem[];
  barColor?: string;
}) {
  return (
    <div className="card-surface p-5 space-y-4">
      <h3 className="text-sm font-bold text-text-primary">{title}</h3>
      {items.length === 0 ? (
        <p className="text-xs text-text-muted">No user responses recorded yet.</p>
      ) : (
        <div className="space-y-3">
          {items.map(item => (
            <div key={item.label} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-text-secondary truncate pr-2">{item.label}</span>
                <span className="font-mono text-text-primary shrink-0">
                  {item.percentage}% <span className="text-text-muted">({item.count})</span>
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-bg-primary border border-surface-border/60 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                  style={{ width: `${Math.max(4, item.percentage)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export type Timeframe = 'daily' | 'weekly' | 'monthly';

export function TimeframeToggle({
  value,
  onChange,
}: {
  value: Timeframe;
  onChange: (next: Timeframe) => void;
}) {
  return (
    <div className="inline-flex rounded-xl bg-bg-primary border border-surface-border p-1 gap-1">
      {(['daily', 'weekly', 'monthly'] as Timeframe[]).map(tf => (
        <button
          key={tf}
          type="button"
          onClick={() => onChange(tf)}
          className={`px-3 py-1 rounded-lg text-[11px] font-mono font-bold uppercase transition-all duration-200 ${
            value === tf
              ? 'bg-sage text-white dark:text-[#08090A] shadow-sm'
              : 'text-text-secondary hover:text-text-primary'
          }`}
        >
          {tf}
        </button>
      ))}
    </div>
  );
}

export function TrendLineGraph({
  points,
  primaryColor = 'var(--accent-sand)',
  secondaryColor = 'var(--accent-sage)',
  primaryLabel = 'Primary',
  secondaryLabel,
}: {
  points: { label: string; primary: number; secondary?: number }[];
  primaryColor?: string;
  secondaryColor?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
}) {
  if (points.length === 0) {
    return <p className="text-xs text-text-muted">Not enough data points for trend graph yet.</p>;
  }

  const W = 640;
  const H = 160;
  const padX = 24;
  const padY = 18;
  const maxVal = Math.max(
    1,
    ...points.map(p => Math.max(p.primary, p.secondary ?? 0)),
  );

  const mapPoint = (idx: number, val: number) => {
    const x =
      points.length === 1
        ? W / 2
        : padX + (idx / (points.length - 1)) * (W - padX * 2);
    const y = H - padY - (val / maxVal) * (H - padY * 2);
    return { x, y };
  };

  const primaryCoords = points.map((p, i) => mapPoint(i, p.primary));
  const primaryPath = primaryCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');
  const areaPath =
    points.length > 1
      ? `${primaryPath} L ${primaryCoords[primaryCoords.length - 1].x.toFixed(1)} ${H - padY} L ${primaryCoords[0].x.toFixed(1)} ${H - padY} Z`
      : '';

  const hasSecondary = Boolean(secondaryLabel);
  const secondaryCoords = hasSecondary
    ? points.map((p, i) => mapPoint(i, p.secondary ?? 0))
    : [];
  const secondaryPath = secondaryCoords
    .map((c, i) => `${i === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
    .join(' ');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-[11px] font-mono text-text-muted">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: primaryColor }} />
            <span>{primaryLabel}</span>
          </span>
          {secondaryLabel && (
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full inline-block" style={{ background: secondaryColor }} />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>
        <span>Peak: {maxVal.toLocaleString()}</span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-40 overflow-visible rounded-xl bg-bg-primary/60 border border-surface-border/50"
      >
        {/* Reference Lines */}
        <line x1={padX} y1={padY} x2={W - padX} y2={padY} stroke="rgba(53,50,41,0.5)" strokeDasharray="3 3" />
        <line x1={padX} y1={H / 2} x2={W - padX} y2={H / 2} stroke="rgba(53,50,41,0.5)" strokeDasharray="3 3" />
        <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke="rgba(53,50,41,0.7)" />

        {areaPath && <path d={areaPath} fill={primaryColor} fillOpacity="0.12" />}
        {points.length > 1 && (
          <path d={primaryPath} fill="none" stroke={primaryColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}
        {hasSecondary && points.length > 1 && (
          <path d={secondaryPath} fill="none" stroke={secondaryColor} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        )}

        {primaryCoords.map((c, i) => (
          <circle key={`p-${i}`} cx={c.x} cy={c.y} r="4" fill={primaryColor}>
            <title>{`${points[i].label} ${primaryLabel}: ${points[i].primary}`}</title>
          </circle>
        ))}
        {secondaryCoords.map((c, i) => (
          <circle key={`s-${i}`} cx={c.x} cy={c.y} r="3.5" fill={secondaryColor}>
            <title>{`${points[i].label} ${secondaryLabel}: ${points[i].secondary ?? 0}`}</title>
          </circle>
        ))}
      </svg>

      <div className="flex justify-between text-[10px] font-mono text-text-muted px-2">
        {points.slice(0, 8).map((p, i) => (
          <span key={i}>{p.label}</span>
        ))}
      </div>
    </div>
  );
}
