'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, CheckCircle2, XCircle } from 'lucide-react';
import { useAdmin } from '@/components/AdminContext';
import { SkeletonPanel } from '@/components/SharedUi';

interface SubscriptionPlan {
  id: string;
  planCode: string;
  name: string;
  description: string | null;
  priceInr: number;
  priceUsd: number;
  durationDays: number;
  badge: string | null;
  features: string[] | null;
  isActive: boolean;
}

export default function PlansPage() {
  const { apiFetch, recomputeNow } = useAdmin();
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  const [planCode, setPlanCode] = useState('');
  const [planName, setPlanName] = useState('');
  const [planDesc, setPlanDesc] = useState('');
  const [planInr, setPlanInr] = useState('249');
  const [planUsd, setPlanUsd] = useState('5.99');
  const [planDays, setPlanDays] = useState('90');
  const [planBadge, setPlanBadge] = useState('');
  const [planFeatures, setPlanFeatures] = useState('');
  const [planMsg, setPlanMsg] = useState('');
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);

  const loadPlans = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/api/admin/plans');
      if (data && Array.isArray(data.plans)) setPlans(data.plans);
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  const startEditPlan = (pl: SubscriptionPlan) => {
    setEditingPlanId(pl.id);
    setPlanCode(pl.planCode);
    setPlanName(pl.name);
    setPlanDesc(pl.description || '');
    setPlanInr(String(pl.priceInr));
    setPlanUsd(String(pl.priceUsd));
    setPlanDays(String(pl.durationDays));
    setPlanBadge(pl.badge || '');
    setPlanFeatures(Array.isArray(pl.features) ? pl.features.join(', ') : '');
    setPlanMsg('');
  };

  const cancelEditPlan = () => {
    setEditingPlanId(null);
    setPlanCode('');
    setPlanName('');
    setPlanDesc('');
    setPlanInr('249');
    setPlanUsd('5.99');
    setPlanDays('90');
    setPlanBadge('');
    setPlanFeatures('');
    setPlanMsg('');
  };

  const handleCreateOrUpdatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setPlanMsg('');
    const features = planFeatures
      .split(',')
      .map(s => s.trim())
      .filter(Boolean);
    const payload = {
      planCode: planCode.trim(),
      name: planName.trim(),
      description: planDesc.trim() || undefined,
      priceInr: Number(planInr),
      priceUsd: Number(planUsd),
      durationDays: Number(planDays),
      badge: planBadge.trim() || undefined,
      features,
    };

    const res = editingPlanId
      ? await apiFetch(`/api/admin/plans/${editingPlanId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        })
      : await apiFetch('/api/admin/plans', {
          method: 'POST',
          body: JSON.stringify(payload),
        });

    if (res.ok) {
      const wasEdit = Boolean(editingPlanId);
      cancelEditPlan();
      setPlanMsg(wasEdit ? 'Plan updated successfully!' : 'Plan created successfully!');
      await loadPlans();
      await recomputeNow();
    } else {
      setPlanMsg(res.error || 'Failed to save plan');
    }
  };

  const togglePlan = async (plan: SubscriptionPlan) => {
    await apiFetch(`/api/admin/plans/${plan.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !plan.isActive }),
    });
    await loadPlans();
    await recomputeNow();
  };

  const deletePlan = async (planId: string) => {
    await apiFetch(`/api/admin/plans/${planId}`, { method: 'DELETE' });
    await loadPlans();
    await recomputeNow();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <form onSubmit={handleCreateOrUpdatePlan} className="lg:col-span-5 card-surface p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
            {editingPlanId ? <Pencil className="w-4 h-4 text-sand" /> : <Plus className="w-4 h-4 text-sage" />}
            <span>{editingPlanId ? 'Edit Subscription Plan' : 'Create Subscription Plan'}</span>
          </div>
          {editingPlanId && (
            <button
              type="button"
              onClick={cancelEditPlan}
              className="text-xs font-mono text-text-muted hover:text-text-primary"
            >
              Cancel
            </button>
          )}
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-mono text-text-muted mb-1">Plan Code (Unique ID)</label>
            <input
              value={planCode}
              onChange={e => setPlanCode(e.target.value)}
              required
              placeholder="scrollshield_pro_quarterly"
              className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
            />
          </div>
          <div>
            <label className="block font-mono text-text-muted mb-1">Plan Name</label>
            <input
              value={planName}
              onChange={e => setPlanName(e.target.value)}
              required
              placeholder="Pro Quarterly"
              className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
            />
          </div>
          <div>
            <label className="block font-mono text-text-muted mb-1">Description</label>
            <input
              value={planDesc}
              onChange={e => setPlanDesc(e.target.value)}
              placeholder="90 days of full focus protection"
              className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-mono text-text-muted mb-1">Price (INR ₹)</label>
              <input
                type="number"
                value={planInr}
                onChange={e => setPlanInr(e.target.value)}
                required
                className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-text-muted mb-1">Price (USD $)</label>
              <input
                type="number"
                step="0.01"
                value={planUsd}
                onChange={e => setPlanUsd(e.target.value)}
                required
                className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
              />
            </div>
            <div>
              <label className="block font-mono text-text-muted mb-1">Days</label>
              <input
                type="number"
                value={planDays}
                onChange={e => setPlanDays(e.target.value)}
                required
                className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
              />
            </div>
          </div>
          <div>
            <label className="block font-mono text-text-muted mb-1">Badge (Optional)</label>
            <input
              value={planBadge}
              onChange={e => setPlanBadge(e.target.value)}
              placeholder="Best Value"
              className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
            />
          </div>
          <div>
            <label className="block font-mono text-text-muted mb-1">Features (comma separated)</label>
            <input
              value={planFeatures}
              onChange={e => setPlanFeatures(e.target.value)}
              placeholder="Unlimited apps, Daily cloud backup"
              className="w-full rounded-xl bg-bg-primary border border-surface-border px-3 py-2 text-text-primary"
            />
          </div>
        </div>

        {planMsg && <div className="text-xs font-mono text-sage">{planMsg}</div>}

        <button type="submit" className="w-full py-2.5 rounded-xl bg-sage text-bg-primary font-bold text-xs">
          {editingPlanId ? 'Save Plan Changes' : 'Create Plan'}
        </button>
      </form>

      <div className="lg:col-span-7 space-y-4">
        {loading ? (
          <SkeletonPanel rows={5} />
        ) : (
          plans.map(pl => (
            <div key={pl.id} className="card-surface p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-bold text-text-primary">{pl.name}</span>
                  <span className="text-[11px] font-mono text-text-muted">({pl.planCode})</span>
                  {pl.badge && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-sand/15 text-sand border border-sand/30">
                      {pl.badge}
                    </span>
                  )}
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono border ${
                      pl.isActive
                        ? 'bg-sage/15 text-sage border-sage/35'
                        : 'bg-coral-brand/15 text-coral-brand border-coral-brand/35'
                    }`}
                  >
                    {pl.isActive ? 'Active' : 'Disabled'}
                  </span>
                </div>
                <div className="text-xs font-mono text-sand">
                  ₹{pl.priceInr} / ${pl.priceUsd} • {pl.durationDays} days •{' '}
                  <span className="text-sage">
                    ₹{(pl.priceInr / Math.max(1, pl.durationDays)).toFixed(2)}/day
                  </span>
                </div>
                {pl.description && <p className="text-xs text-text-secondary">{pl.description}</p>}
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={() => startEditPlan(pl)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border text-xs text-sand hover:border-sand/50"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => togglePlan(pl)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-surface-secondary border border-surface-border text-xs text-text-primary hover:border-sage/40"
                >
                  {pl.isActive ? <XCircle className="w-3.5 h-3.5 text-sand" /> : <CheckCircle2 className="w-3.5 h-3.5 text-sage" />}
                  <span>{pl.isActive ? 'Disable' : 'Enable'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => deletePlan(pl.id)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-coral-brand/15 border border-coral-brand/30 text-xs text-coral-brand"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
