import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors [&>svg]:size-3 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'bg-foreground text-background',
        cobalt: 'bg-[#5F9CF1] text-white',
        secondary: 'bg-secondary text-secondary-foreground/80',
        outline: 'border border-border bg-card text-muted-foreground',
        success: 'bg-[#0D8A5A] text-white',
        warning: 'bg-[#FDE047] text-[#422006]',
        destructive: 'bg-destructive text-destructive-foreground',
        softSuccess: 'bg-[#ECFDF5] text-[#047857]',
        softWarning: 'bg-[#FEFCE8] text-[#A16207]',
        softDestructive: 'bg-[#FEF2F2] text-[#B91C1C]',
        softPrimary: 'bg-accent text-accent-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export const Badge: React.FC<BadgeProps> = ({ className, variant, ...props }) => (
  <span className={cn(badgeVariants({ variant }), className)} {...props} />
);
