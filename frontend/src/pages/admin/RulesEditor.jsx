import React, { useState, useEffect } from 'react';
import { api } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  Sliders,
  Save,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  AlertTriangle,
  History,
  Sparkles
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { LoadingPanel } from '../../components/ui/Spinner';

export const RulesEditor = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeRule, setActiveRule] = useState(null);
  const [allRules, setAllRules] = useState([]);

  const fetchRules = async () => {
    setLoading(true);
    try {
      const res = await api.get('/scholarships/rules/');
      setActiveRule(res.data.active_rule);
      setAllRules(res.data.all_rules || []);
    } catch (err) {
      console.error(err);
      toast.error('Sync Error', 'Could not load scholarship rules policy.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleSlabChange = (index, field, value) => {
    const updatedSlabs = [...activeRule.entrance_slabs];
    updatedSlabs[index][field] = parseFloat(value) || value;
    setActiveRule({ ...activeRule, entrance_slabs: updatedSlabs });
  };

  const handleCapChange = (val) => {
    setActiveRule({ ...activeRule, max_scholarship_cap: parseFloat(val) || 0 });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put('/scholarships/rules/', {
        name: activeRule.name,
        description: activeRule.description,
        max_scholarship_cap: activeRule.max_scholarship_cap,
        entrance_slabs: activeRule.entrance_slabs,
        academic_12th_slabs: activeRule.academic_12th_slabs,
        income_slabs: activeRule.income_slabs,
        sports_slabs: activeRule.sports_slabs,
        special_category_bonuses: activeRule.special_category_bonuses,
      });

      toast.success('Policy Published', res.data.message);
      fetchRules();
    } catch (err) {
      console.error(err);
      toast.error('Save Failed', 'Failed to update scholarship rule policy.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto py-4 flex flex-col gap-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">Rules Engine Configuration</span>
            <span className="text-neutral-500">·</span>
            <Badge variant="verified" size="sm">Active Policy v{activeRule?.version || 1}</Badge>
          </div>
          <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
            Scholarship Rule & Slab Editor
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Edit deterministic policy thresholds. Saving increments the auditable rule version and re-evaluates applications.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          loading={saving}
          onClick={handleSave}
          icon={Save}
          className="text-xs"
        >
          Publish New Version
        </Button>
      </div>

      {loading ? (
        <LoadingPanel
          title="Loading Scholarship Policy Rules..."
          subtitle="Fetching active versioned rule thresholds from MongoDB."
        />
      ) : (
        <form onSubmit={handleSave} className="flex flex-col gap-6">
          {/* Global Institutional Caps & Policy Details */}
          <Card className="flex flex-col gap-4">
            <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider">
              1. Institutional Parameters
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">Policy Title</label>
                <input
                  type="text"
                  value={activeRule?.name || ''}
                  onChange={(e) => setActiveRule({ ...activeRule, name: e.target.value })}
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-300 mb-1.5">
                  Maximum Scholarship Ceiling Cap (%)
                </label>
                <input
                  type="number"
                  min="20"
                  max="100"
                  value={activeRule?.max_scholarship_cap || 60}
                  onChange={(e) => handleCapChange(e.target.value)}
                  className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722]"
                />
              </div>
            </div>

            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-xs text-amber-300 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>Assumed sample policy for LPU. Any changes made here immediately take effect in student simulators.</span>
            </div>
          </Card>

          {/* Entrance Examination Slabs (LPUNEST) */}
          <Card className="flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-neutral-200 uppercase tracking-wider">
                  2. Entrance Exam Slabs (LPUNEST / JEE)
                </h3>
                <p className="text-xs text-neutral-400">Score ranges and corresponding tuition fee waiver</p>
              </div>
            </div>

            <div className="space-y-3 max-h-[340px] section-scroll pr-1.5">
              {activeRule?.entrance_slabs?.map((slab, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 bg-white/5 rounded-xl border border-white/5 items-center text-xs">
                  <div className="sm:col-span-5">
                    <span className="text-neutral-400 text-[11px] block">Slab Name</span>
                    <input
                      type="text"
                      value={slab.label}
                      onChange={(e) => handleSlabChange(idx, 'label', e.target.value)}
                      className="w-full bg-[#181A22] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 mt-1"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-neutral-400 text-[11px] block">Min Score</span>
                    <input
                      type="number"
                      value={slab.min_score}
                      onChange={(e) => handleSlabChange(idx, 'min_score', e.target.value)}
                      className="w-full bg-[#181A22] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 mt-1"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <span className="text-neutral-400 text-[11px] block">Max Score</span>
                    <input
                      type="number"
                      value={slab.max_score}
                      onChange={(e) => handleSlabChange(idx, 'max_score', e.target.value)}
                      className="w-full bg-[#181A22] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-neutral-200 mt-1"
                    />
                  </div>

                  <div className="sm:col-span-3">
                    <span className="text-neutral-400 text-[11px] block">Tuition Waiver (%)</span>
                    <input
                      type="number"
                      value={slab.waiver}
                      onChange={(e) => handleSlabChange(idx, 'waiver', e.target.value)}
                      className="w-full bg-[#181A22] border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-[#FF5722] font-bold mt-1"
                    />
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Historical Version Archive */}
          <Card className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-neutral-300">
              <History className="w-4 h-4 text-neutral-400" />
              <span>Policy Version History</span>
            </div>
            <div className="space-y-1.5 text-xs text-neutral-400 max-h-[200px] section-scroll pr-1">
              {allRules.map((r) => (
                <div key={r.id} className="flex justify-between items-center py-1.5 border-b border-white/5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-neutral-200">v{r.version} - {r.name}</span>
                    {r.is_active && <Badge variant="verified" size="sm">Active</Badge>}
                  </div>
                  <span className="text-neutral-500">Updated by {r.updated_by}</span>
                </div>
              ))}
            </div>
          </Card>
        </form>
      )}
    </div>
  );
};
