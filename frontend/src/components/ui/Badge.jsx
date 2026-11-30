import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle, Sparkles } from 'lucide-react';

export const Badge = ({
  children,
  variant = 'neutral',
  size = 'md',
  showIcon = true,
  className = '',
}) => {
  const variants = {
    verified: {
      bg: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      icon: CheckCircle2,
      dot: 'bg-emerald-400',
    },
    review: {
      bg: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      icon: AlertTriangle,
      dot: 'bg-amber-400',
    },
    rejected: {
      bg: 'bg-rose-500/10 text-rose-400 border-rose-500/30',
      icon: XCircle,
      dot: 'bg-rose-400',
    },
    pending: {
      bg: 'bg-sky-500/10 text-sky-400 border-sky-500/30',
      icon: Clock,
      dot: 'bg-sky-400',
    },
    ai: {
      bg: 'bg-[#FF5722]/10 text-[#FF5722] border-[#FF5722]/30',
      icon: Sparkles,
      dot: 'bg-[#FF5722]',
    },
    neutral: {
      bg: 'bg-white/5 text-neutral-300 border-white/10',
      icon: null,
      dot: 'bg-neutral-400',
    },
  };

  const config = variants[variant] || variants.neutral;
  const Icon = config.icon;

  const sizes = {
    sm: 'text-[11px] px-2.5 py-0.5 gap-1.5',
    md: 'text-xs px-3 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border tracking-wide uppercase ${config.bg} ${sizes[size] || sizes.md} ${className}`}
    >
      {showIcon && Icon ? (
        <Icon className="w-3.5 h-3.5 shrink-0" />
      ) : showIcon ? (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} />
      ) : null}
      <span>{children}</span>
    </span>
  );
};
