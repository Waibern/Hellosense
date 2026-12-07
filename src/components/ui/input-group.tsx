import * as React from 'react';
import { cn } from '@/lib/utils';

export const InputGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex h-9 w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 text-foreground shadow-[0_1px_2px_rgba(15,23,42,0.02)] transition-all focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/15',
        className
      )}
      {...props}
    />
  )
);
InputGroup.displayName = 'InputGroup';

export const InputGroupAddon = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex shrink-0 items-center text-muted-foreground [&>svg]:size-4', className)}
    {...props}
  />
));
InputGroupAddon.displayName = 'InputGroupAddon';

export const InputGroupInput = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => (
  <input
    ref={ref}
    type={type}
    className={cn(
      'h-full min-w-0 flex-1 bg-transparent text-[13px] text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
      className
    )}
    {...props}
  />
));
InputGroupInput.displayName = 'InputGroupInput';
