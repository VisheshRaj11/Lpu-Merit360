import React from 'react';
import { Loader2 } from 'lucide-react';

export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  icon: Icon,
  iconPosition = 'left',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-full transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0D0E12] disabled:opacity-50 disabled:cursor-not-allowed select-none';

  const variants = {
    primary: 'bg-[#FF5722] hover:bg-[#F04C18] text-white shadow-lg shadow-[#FF5722]/20 hover:shadow-[#FF5722]/35 focus:ring-[#FF5722]',
    secondary: 'bg-[#181A22] hover:bg-[#202430] text-neutral-100 border border-white/10 hover:border-white/20 focus:ring-neutral-400',
    cream: 'bg-[#F4EFE6] hover:bg-[#EAE4D8] text-[#0D0E12] font-semibold border border-[#DDD2C0] shadow-sm focus:ring-[#C5B59E]',
    dark: 'bg-[#0D0E12] hover:bg-[#161820] text-white border border-white/15 focus:ring-white/20',
    outline: 'bg-transparent hover:bg-white/5 text-neutral-200 border border-white/20 hover:border-white/40 focus:ring-white/30',
    ghost: 'bg-transparent hover:bg-white/5 text-neutral-300 hover:text-white focus:ring-white/20',
    danger: 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/20 focus:ring-rose-500',
    success: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/20 focus:ring-emerald-500',
  };

  const sizes = {
    sm: 'text-xs px-3.5 py-1.5 gap-1.5',
    md: 'text-sm px-5 py-2.5 gap-2',
    lg: 'text-base px-6 py-3 gap-2.5',
  };

  return (
    <button
      disabled={disabled || loading}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" />
      ) : Icon && iconPosition === 'left' ? (
        <Icon className="w-4 h-4 shrink-0" />
      ) : null}
      <span>{children}</span>
      {!loading && Icon && iconPosition === 'right' && (
        <Icon className="w-4 h-4 shrink-0" />
      )}
    </button>
  );
};
