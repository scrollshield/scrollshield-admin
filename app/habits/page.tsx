'use client';

import React from 'react';
import { useAdmin } from '@/components/AdminContext';
import { DistributionCard, SkeletonGrid } from '@/components/SharedUi';

export default function HabitsPage() {
  const { summary, loadingSummary } = useAdmin();

  if (loadingSummary && !summary) {
    return <SkeletonGrid count={6} />;
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      <DistributionCard
        title="Primary User Goals (%)"
        items={summary?.distributions.primaryGoals || []}
      />
      <DistributionCard
        title="Protection Modes Chosen (%)"
        barColor="bg-sand"
        items={summary?.distributions.protectionModes || []}
      />
      <DistributionCard
        title="Daily Reels Hours Reported (%)"
        barColor="bg-coral-brand"
        items={summary?.distributions.dailyReelsHours || []}
      />
      <DistributionCard
        title="First Action After Wakeup (%)"
        barColor="bg-electric-brand"
        items={summary?.distributions.firstAfterWakeup || []}
      />
      <DistributionCard
        title="How Users Feel After Reels (%)"
        barColor="bg-coral-brand"
        items={summary?.distributions.feelAfterReels || []}
      />
      <DistributionCard
        title="Health Impacts Reported (%)"
        barColor="bg-sand"
        items={summary?.distributions.healthImpacts || []}
      />
    </div>
  );
}
