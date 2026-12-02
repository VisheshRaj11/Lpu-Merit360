import React from 'react';

export const Card = ({
  children,
  className = '',
  variant = 'obsidian',
  hover = false,
  ...props
}) => {
  const variants = {
    obsidian: 'bg-[#121419]/80 backdrop-blur-md border border-white/10 text-neutral-100 shadow-xl shadow-black/40',
    elevated: 'bg-[#181A22]/85 backdrop-blur-xl border border-white/15 text-neutral-100 shadow-2xl shadow-black/50',
    cream: 'bg-[#FAF6EF] border border-[#E5DEC9] text-[#121419] shadow-lg shadow-black/10',
    glass: 'bg-white/[0.04] backdrop-blur-xl border border-white/15 text-neutral-100 shadow-xl',
  };

  const hoverStyle = hover
    ? 'transition-all duration-300 hover:border-white/25 hover:-translate-y-0.5 hover:shadow-2xl'
    : '';

  return (
    <div
      className={`rounded-2xl p-5 sm:p-6 relative overflow-hidden ${variants[variant] || variants.obsidian} ${hoverStyle} ${className}`}
      {...props}
    >
      <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/15 to-transparent pointer-events-none" />
      {children}
    </div>
  );
};
