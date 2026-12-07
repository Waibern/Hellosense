import React from 'react';
import { cn } from '@/lib/utils';

interface CardIconHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  className?: string;
}

export const CardIconHeader: React.FC<CardIconHeaderProps> = ({
  icon,
  title,
  subtitle,
  rightSlot,
  className,
}) => {
  return (
    <div className={cn('space-y-1.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#E6EAF0] bg-[#F8FAFC] text-[#334155]"
            aria-hidden="true"
          >
            {icon}
          </span>
          <h2 className="text-[18px] leading-snug font-medium tracking-[-0.02em] text-[#0F172A]">
            {title}
          </h2>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      {subtitle && (
        <p className="text-[12px] leading-[1.45] text-[#64748B]">{subtitle}</p>
      )}
    </div>
  );
};
