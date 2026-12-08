import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'apple-press inline-flex items-center justify-center gap-1.5 rounded-full font-medium whitespace-nowrap transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'hs-btn-primary text-primary-foreground',
        solid:
          'bg-[#166BA8] text-white shadow-[0_1px_2px_rgba(15,23,42,0.08)] hover:bg-[#125A8F]',
        secondary: 'bg-secondary text-secondary-foreground hover:bg-border/70',
        outline:
          'border border-border bg-card text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.03)] hover:border-primary/45 hover:text-primary',
        ghost: 'text-slate-600 hover:bg-secondary hover:text-foreground',
        link: 'h-auto rounded-none p-0 text-[#166BA8] underline-offset-4 hover:text-[#115587] hover:underline',
        destructive:
          'bg-destructive text-destructive-foreground shadow-[0_4px_12px_rgba(209,59,56,0.22)] hover:brightness-95',
        white:
          'bg-card text-[#1D4ED8] shadow-[0_2px_10px_rgba(15,23,42,0.08)] hover:bg-white/95',
      },
      size: {
        default: 'h-9 px-3.5 text-[12px]',
        sm: 'h-8 px-3 text-[11.5px]',
        icon: 'size-8.5',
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
