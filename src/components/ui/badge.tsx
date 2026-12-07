import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#0F172A] text-white',
        cobalt: 'bg-[#5F9CF1] text-white',
        secondary: 'bg-[#F4F6FA] text-[#475569]',
        outline: 'bg-[#F4F6FA] text-[#475569]',
        success: 'bg-[#0D8A5A] text-white',
        warning: 'bg-[#FDE047] text-[#422006]',
        destructive: 'bg-[#D13B38] text-white',
        softSuccess: 'bg-[#ECFDF5] text-[#047857]',
        softDestructive: 'bg-[#FEF2F2] text-[#B91C1C]',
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
