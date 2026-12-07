import * as React from 'react';
import { cn } from '@/lib/utils';

export const Empty = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-border bg-secondary/40 px-6 py-10 text-center',
        className
      )}
      {...props}
    />
  )
);
Empty.displayName = 'Empty';

export const EmptyHeader = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex max-w-sm flex-col items-center gap-1.5', className)} {...props} />
  )
);
EmptyHeader.displayName = 'EmptyHeader';

export const EmptyMedia = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'mb-1 flex size-11 items-center justify-center rounded-full border border-border bg-card text-muted-foreground shadow-xs [&>svg]:size-5',
        className
      )}
      {...props}
    />
  )
);
EmptyMedia.displayName = 'EmptyMedia';

export const EmptyTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn('text-[14px] font-semibold tracking-[-0.015em] text-foreground', className)}
    {...props}
  />
));
EmptyTitle.displayName = 'EmptyTitle';

export const EmptyDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-[12.5px] leading-relaxed text-muted-foreground', className)} {...props} />
));
EmptyDescription.displayName = 'EmptyDescription';

export const EmptyContent = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mt-1 flex flex-wrap items-center justify-center gap-2', className)} {...props} />
  )
);
EmptyContent.displayName = 'EmptyContent';
