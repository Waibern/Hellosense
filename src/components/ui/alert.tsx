import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const alertVariants = cva(
  'relative flex w-full items-start gap-3 rounded-[16px] border px-4 py-3 text-[12.5px] leading-relaxed [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      variant: {
        default: 'border-border bg-secondary/70 text-foreground [&>svg]:text-muted-foreground',
        info: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E3A8A] [&>svg]:text-[#2D73DB]',
        success: 'border-[#A7F3D0] bg-[#ECFDF5] text-[#065F46] [&>svg]:text-[#0D8A5A]',
        warning: 'border-[#FDE68A] bg-[#FEFCE8] text-[#854D0E] [&>svg]:text-[#CA8A04]',
        destructive: 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B] [&>svg]:text-[#D13B38]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div ref={ref} role="alert" className={cn(alertVariants({ variant }), className)} {...props} />
));
Alert.displayName = 'Alert';

export const AlertTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn('text-[12.5px] leading-snug font-semibold tracking-[-0.01em]', className)}
    {...props}
  />
));
AlertTitle.displayName = 'AlertTitle';

export const AlertDescription = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('text-[12px] opacity-90', className)} {...props} />
));
AlertDescription.displayName = 'AlertDescription';
