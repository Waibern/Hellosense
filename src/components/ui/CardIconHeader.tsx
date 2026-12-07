import React from 'react';
import { cn } from '@/lib/utils';

interface CardIconHeaderProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  rightSlot?: React.ReactNode;
  size?: 'md' | 'lg';
  className?: string;
}

export const CardIconHeader: React.FC<CardIconHeaderProps> = ({
  icon,
  title,
  subtitle,
  rightSlot,
  size = 'md',
  className,
}) => {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              'flex shrink-0 items-center justify-center border border-border bg-secondary/80 text-foreground/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] [&>svg]:size-4',
              size === 'lg' ? 'size-8 rounded-[10px]' : 'size-7 rounded-[9px]'
            )}
            aria-hidden="true"
          >
            {icon}
          </span>
          <h2
            className={cn(
              'apple-heading font-semibold text-foreground',
              size === 'lg' ? 'text-[18px]' : 'text-[14.5px]'
            )}
          >
            {title}
          </h2>
        </div>
        {rightSlot && <div className="shrink-0">{rightSlot}</div>}
      </div>
      {subtitle && (
        <p className="text-[11.5px] leading-[1.45] font-normal text-muted-foreground">{subtitle}</p>
      )}
    </div>
  );
};
