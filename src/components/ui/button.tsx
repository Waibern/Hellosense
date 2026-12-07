import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'hs-btn-primary text-white',
        secondary: 'bg-[#F4F6FA] text-[#0F172A] hover:bg-[#E6EAF0]',
        outline:
          'border border-[#E6EAF0] bg-white text-[#0F172A] hover:border-[#2D73DB]/50 hover:text-[#2D73DB]',
        ghost: 'text-[#475569] hover:bg-[#F4F6FA] hover:text-[#0F172A]',
        white: 'bg-white text-[#1D4ED8] shadow-xs hover:-translate-y-0.5',
      },
      size: {
        default: 'h-9 px-4 text-[13px]',
        sm: 'h-8 px-3 text-[12px]',
        icon: 'size-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = 'Button';
