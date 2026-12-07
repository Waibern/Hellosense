import * as React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;

export const SheetContent = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>
>(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className="hs-sheet-overlay fixed inset-0 z-50 bg-[#0F172A]/25 backdrop-blur-[2px]" />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        'hs-sheet-panel fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-md flex-col overflow-y-auto overscroll-contain border-l border-[#E6EAF0] bg-white p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-[0_20px_50px_rgba(15,23,42,0.16)] focus:outline-none',
        className
      )}
      {...props}
    >
      <DialogPrimitive.Close asChild>
        <button
          type="button"
          aria-label="Close drawer"
          className="absolute top-5 right-5 flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-[#F8FAFC] text-[#475569] hover:text-[#0F172A]"
        >
          <X className="size-4" />
        </button>
      </DialogPrimitive.Close>
      {children}
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
SheetContent.displayName = 'SheetContent';

export const SheetHeader: React.FC<React.HTMLAttributes<HTMLDivElement>> = ({
  className,
  ...props
}) => <div className={cn('flex flex-col gap-1 pr-8', className)} {...props} />;

export const SheetTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn('text-[18px] font-semibold tracking-[-0.015em] text-[#0F172A]', className)}
    {...props}
  />
));
SheetTitle.displayName = 'SheetTitle';

export const SheetDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn('text-[13px] text-[#64748B]', className)}
    {...props}
  />
));
SheetDescription.displayName = 'SheetDescription';
