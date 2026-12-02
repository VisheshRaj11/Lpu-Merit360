import React, { useState, useEffect, useCallback } from 'react';
import { api } from '../../context/AuthContext';
import {
  Sliders,
  Sparkles,
  Award,
  TrendingUp,
  RefreshCw,
  CheckCircle2,
  AlertTriangle
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Spinner } from '../../components/ui/Spinner';

export const Simulator = () => {
  const [inputs, setInputs] = useState({
    entrance_score: 85.0,
    class_12_percentage: 90.0,
    family_income: 450000.0,
    sports_tier: 'NONE',
    defense_category: false,
    orphan_or_single_girl: false,
  });

  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const simulate = useCallback(async (currentInputs) => {
    setLoading(true);
    try {
      const res = await api.post('/scholarships/simulate/', currentInputs);
      setResult(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    simulate(inputs);
  }, []);

  const handleSliderChange = (name, value) => {
    const updated = { ...inputs, [name]: value };
    setInputs(updated);
    simulate(updated);
  };

  return (
    <div className="max-w-5xl mx-auto py-4 flex flex-col gap-8">
      <div>
        <span className="text-xs font-semibold text-[#FF5722] tracking-wider uppercase">What-If Scenario Sandbox</span>
        <h1 className="font-sans text-2xl sm:text-4xl font-bold tracking-tight text-neutral-100 mt-1">
          Interactive Scholarship Simulator
        </h1>
        <p className="text-xs text-neutral-400 mt-1">
          Simulate how your entrance score, 12th marks, and extracurricular achievements change your tuition fee waiver.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Slider Inputs */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <Card className="flex flex-col gap-5">
            {/* Entrance Score Slider */}
            <div className="flex flex-col gap-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-neutral-300">Entrance Test (LPUNEST / JEE Score)</span>
                <span className="text-sm font-bold text-[#FF5722]">{inputs.entrance_score} / 100</span>
              </div>
              <input
                type="range"
                min="40"
                max="100"
                step="1"
                value={inputs.entrance_score}
                onChange={(e) => handleSliderChange('entrance_score', parseFloat(e.target.value))}
                className="w-full accent-[#FF5722] h-2 bg-neutral-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-neutral-500">
                <span>40 (Pass)</span>
                <span>70 (Slab 3)</span>
                <span>80 (Slab 2)</span>
                <span>90+ (Slab 1: 50%)</span>
              </div>
            </div>

            {/* 12th Board Marks Slider */}
            <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-neutral-300">Class 12th Board Marks</span>
                <span className="text-sm font-bold text-[#FF5722]">{inputs.class_12_percentage}%</span>
              </div>
              <input
                type="range"
                min="50"
                max="100"
                step="0.5"
                value={inputs.class_12_percentage}
                onChange={(e) => handleSliderChange('class_12_percentage', parseFloat(e.target.value))}
                className="w-full accent-[#FF5722] h-2 bg-neutral-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-neutral-500">
                <span>50%</span>
                <span>80% (+5%)</span>
                <span>90% (+10%)</span>
                <span>95%+ (+15%)</span>
              </div>
            </div>

            {/* Annual Income Slider */}
            <div className="flex flex-col gap-2 pt-3 border-t border-white/10">
              <div className="flex justify-between items-center text-xs">
                <span className="font-semibold text-neutral-300">Annual Family Income</span>
                <span className="text-sm font-bold text-[#FF5722]">₹{inputs.family_income.toLocaleString()}</span>
              </div>
              <input
                type="range"
                min="100000"
                max="1200000"
                step="25000"
                value={inputs.family_income}
                onChange={(e) => handleSliderChange('family_income', parseFloat(e.target.value))}
                className="w-full accent-[#FF5722] h-2 bg-neutral-800 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-neutral-500">
                <span>₹1 Lakh (EWS +10%)</span>
                <span>₹5 Lakhs (+5%)</span>
                <span>₹12 Lakhs</span>
              </div>
            </div>

            {/* Sports Tier Selector */}
            <div className="pt-3 border-t border-white/10">
              <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
                Sports & Cultural Representation
              </label>
              <select
                value={inputs.sports_tier}
                onChange={(e) => handleSliderChange('sports_tier', e.target.value)}
                className="w-full bg-[#181A22] border border-white/10 rounded-xl px-4 py-2 text-xs text-neutral-100 focus:outline-none focus:border-[#FF5722]"
              >
                <option value="NONE">None (0%)</option>
                <option value="DISTRICT">District Level Winner (+5%)</option>
                <option value="STATE">State Level Representation (+10%)</option>
                <option value="NATIONAL">National Level Medalist (+15%)</option>
                <option value="INTERNATIONAL">International Level Medalist (+25%)</option>
              </select>
            </div>

            {/* Checkbox Bonuses */}
            <div className="pt-3 border-t border-white/10 flex flex-col gap-2">
              <label className="flex items-center gap-2.5 text-xs text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.defense_category}
                  onChange={(e) => handleSliderChange('defense_category', e.target.checked)}
                  className="w-4 h-4 rounded bg-neutral-800 border-neutral-700 text-[#FF5722]"
                />
                <span>Defense Personnel Ward (+5% waiver)</span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-neutral-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={inputs.orphan_or_single_girl}
                  onChange={(e) => handleSliderChange('orphan_or_single_girl', e.target.checked)}
                  className="w-4 h-4 rounded bg-neutral-800 border-neutral-700 text-[#FF5722]"
                />
                <span>Single Girl Child / Orphan Empowerment (+5% waiver)</span>
              </label>
            </div>
          </Card>
        </div>

        {/* Right Live Simulation Output Box */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          <Card className="flex flex-col gap-4 border-[#FF5722]/40 shadow-glow-coral">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="text-xs font-semibold uppercase text-neutral-300">Simulated Outcome</span>
              {loading ? (
                <Spinner size="xs" label="Calculating..." />
              ) : (
                <Badge variant="verified">Deterministic Rules</Badge>
              )}
            </div>

            <div className="flex flex-col items-center py-4 text-center">
              <span className="text-xs text-neutral-400 uppercase font-medium">Calculated Scholarship</span>
              <span className="font-sans text-5xl sm:text-6xl font-bold text-[#FF5722] mt-1">
                {result?.final_percentage || 0}%
              </span>
              <span className="text-xs text-neutral-300 mt-1">Tuition Fee Exemption</span>
            </div>

            {result?.was_capped && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>Multi-factor total reached {result.uncapped_total}%, normalized to university cap (60%).</span>
              </div>
            )}

            {/* Contributing factors breakdown list */}
            <div className="space-y-2 pt-2 border-t border-white/10 text-xs max-h-[220px] section-scroll pr-1">
              <span className="font-semibold text-neutral-300 block mb-1">Simulated Contributing Rules:</span>
              {result?.calculated_breakdown?.map((item, idx) => (
                <div key={idx} className="flex justify-between text-neutral-300 py-0.5">
                  <span>{item.factor}</span>
                  <span className="font-bold text-emerald-400">+{item.contribution}%</span>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-neutral-400 italic pt-2 border-t border-white/10">
              {result?.explanation_text}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
};
