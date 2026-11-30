import React from 'react';

interface BadgeProps {
  children: React.ReactNode;
  tone?: 'neutral' | 'red' | 'gold' | 'cyan' | 'green' | 'purple';
  className?: string;
  title?: string;
}

const TONE_CLASSES: Record<NonNullable<BadgeProps['tone']>, string> = {
  neutral: 'border-l-slate-400 text-slate-200',
  red: 'border-l-[#ff4655] text-slate-100',
  gold: 'border-l-[#e2b714] text-[#fde68a]',
  cyan: 'border-l-[#38bdf8] text-slate-100',
  green: 'border-l-emerald-400 text-emerald-200',
  purple: 'border-l-purple-400 text-purple-200',
};

export const Badge: React.FC<BadgeProps> = ({
  children,
  tone = 'neutral',
  className = '',
  title,
}) => {
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[2px] bg-[#060a12]/90 border border-white/[0.10] border-l-2 font-mono-vct text-[11px] font-bold uppercase tracking-wider leading-none ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
};
