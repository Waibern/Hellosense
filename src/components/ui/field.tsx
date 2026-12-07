import * as React from 'react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

export const FieldSet = React.forwardRef<
  HTMLFieldSetElement,
  React.FieldsetHTMLAttributes<HTMLFieldSetElement>
>(({ className, ...props }, ref) => (
  <fieldset ref={ref} className={cn('flex flex-col gap-3 border-0 p-0', className)} {...props} />
));
FieldSet.displayName = 'FieldSet';

export const FieldLegend = React.forwardRef<
  HTMLLegendElement,
  React.HTMLAttributes<HTMLLegendElement>
>(({ className, ...props }, ref) => (
  <legend
    ref={ref}
    className={cn('mb-1 text-[13px] font-semibold tracking-[-0.01em] text-foreground', className)}
    {...props}
  />
));
FieldLegend.displayName = 'FieldLegend';

export const FieldGroup = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex flex-col gap-3.5', className)} {...props} />
  )
);
FieldGroup.displayName = 'FieldGroup';

export const Field = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      data-slot="field"
      className={cn(
        'group/field flex flex-col gap-1.5 data-[disabled=true]:opacity-60',
        className
      )}
      {...props}
    />
  )
);
Field.displayName = 'Field';

export const FieldLabel = React.forwardRef<
  HTMLLabelElement,
  React.LabelHTMLAttributes<HTMLLabelElement>
>(({ className, ...props }, ref) => (
  <Label
    ref={ref}
    className={cn(
      'text-[12px] font-medium text-muted-foreground group-data-[invalid=true]/field:text-destructive',
      className
    )}
    {...props}
  />
));
FieldLabel.displayName = 'FieldLabel';

export const FieldDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p ref={ref} className={cn('text-[11.5px] leading-relaxed text-muted-foreground', className)} {...props} />
));
FieldDescription.displayName = 'FieldDescription';

export const FieldError = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    role="alert"
    className={cn('text-[11.5px] font-medium text-destructive', className)}
    {...props}
  />
));
FieldError.displayName = 'FieldError';
