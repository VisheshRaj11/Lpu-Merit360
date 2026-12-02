import React from 'react';
import { Loader2, Sparkles, CheckCircle2, Circle } from 'lucide-react';

export const Spinner = ({ size = 'md', label = '', className = '' }) => {
  const sizes = {
    xs: 'w-3.5 h-3.5',
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-9 h-9',
    xl: 'w-12 h-12',
  };

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`} role="status" aria-live="polite">
      <Loader2 className={`${sizes[size] || sizes.md} text-[#FF5722] animate-spin shrink-0`} />
      {label && <span className="text-xs sm:text-sm text-neutral-300 font-medium">{label}</span>}
    </div>
  );
};

export const LoadingPanel = ({ title = 'Loading data...', subtitle = 'Please wait while we fetch the latest records.' }) => {
  return (
    <div className="w-full py-14 px-6 rounded-2xl bg-[#14161E] border border-white/10 flex flex-col items-center justify-center text-center gap-3">
      <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl bg-[#FF5722]/10 border border-[#FF5722]/25">
        <Loader2 className="w-7 h-7 text-[#FF5722] animate-spin" />
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="text-sm font-semibold text-neutral-100">{title}</h3>
        <p className="text-xs text-neutral-400 max-w-sm">{subtitle}</p>
      </div>
    </div>
  );
};

export const PipelineProcessingCard = ({ activeStep = 0, fileName = '' }) => {
  const steps = [
    'Uploading & computing SHA-256 integrity hash',
    'OpenCV image normalization & Laplacian blur check',
    'Gemini multimodal OCR & document classification',
    'Cross-validation against student application form',
    'DigiLocker lookup, multi-signal scoring & routing',
  ];

  return (
    <div className="p-6 rounded-2xl bg-[#14161E] border border-[#FF5722]/40 shadow-xl shadow-[#FF5722]/5 flex flex-col gap-5">
      <div className="flex items-center gap-3 border-b border-white/10 pb-4">
        <div className="w-10 h-10 rounded-xl bg-[#FF5722]/15 border border-[#FF5722]/30 flex items-center justify-center shrink-0">
          <Loader2 className="w-5 h-5 text-[#FF5722] animate-spin" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FF5722]">
              Multi-Agent Pipeline Running
            </span>
          </div>
          <p className="text-xs text-neutral-300 truncate mt-0.5">
            {fileName ? `Processing ${fileName}...` : 'Analyzing uploaded document...'}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {steps.map((stepLabel, idx) => {
          const isDone = idx < activeStep;
          const isCurrent = idx === activeStep;
          return (
            <div
              key={idx}
              className={`flex items-center gap-3 text-xs transition-all duration-300 ${
                isCurrent
                  ? 'text-neutral-100 font-semibold'
                  : isDone
                  ? 'text-emerald-400'
                  : 'text-neutral-500'
              }`}
            >
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-[#FF5722] animate-spin shrink-0" />
              ) : (
                <Circle className="w-4 h-4 text-neutral-600 shrink-0" />
              )}
              <span>{stepLabel}</span>
            </div>
          );
        })}
      </div>

      <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-neutral-400 flex items-center gap-2">
        <Sparkles className="w-3.5 h-3.5 text-[#FF5722] shrink-0" />
        <span>Computing independent visual quality, field certainty, and validation signals...</span>
      </div>
    </div>
  );
};
