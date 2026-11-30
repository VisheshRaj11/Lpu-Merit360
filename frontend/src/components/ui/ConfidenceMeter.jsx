import React from 'react';
import { ShieldCheck, ShieldAlert, ShieldX } from 'lucide-react';

export const ConfidenceMeter = ({ value = 0, size = 'md', showLabel = true, className = '' }) => {
  // Normalize value to 0 - 100
  const score = Math.min(100, Math.max(0, Math.round(value > 1 ? value : value * 100)));

  let colorClass = 'text-rose-400 bg-rose-500';
  let Icon = ShieldX;
  let label = 'Low Confidence';

  if (score >= 85) {
    colorClass = 'text-emerald-400 bg-emerald-500';
    Icon = ShieldCheck;
    label = 'High (Auto-Verified)';
  } else if (score >= 50) {
    colorClass = 'text-amber-400 bg-amber-500';
    Icon = ShieldAlert;
    label = 'Medium (Review Required)';
  }

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {showLabel && (
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 text-neutral-400">
            <Icon className={`w-3.5 h-3.5 ${colorClass.split(' ')[0]}`} />
            <span>Verification Confidence</span>
          </span>
          <span className={`font-semibold ${colorClass.split(' ')[0]}`}>
            {score}% · {label}
          </span>
        </div>
      )}
      <div className="w-full bg-neutral-800/80 rounded-full h-2 overflow-hidden border border-white/5 relative">
        <div
          className={`h-full rounded-full transition-all duration-700 ${colorClass.split(' ')[1]}`}
          style={{ width: `${score}%` }}
        />
        {/* Threshold indicator markers at 50% and 85% */}
        <div className="absolute top-0 bottom-0 left-[50%] w-[1px] bg-white/20" title="Review Threshold (50%)" />
        <div className="absolute top-0 bottom-0 left-[85%] w-[1px] bg-white/20" title="Auto-Verify Threshold (85%)" />
      </div>
    </div>
  );
};
