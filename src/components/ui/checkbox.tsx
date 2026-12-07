import * as React from 'react';
import { Check, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onCheckedChange: (checked: boolean) => void;
  'aria-label'?: string;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  indeterminate = false,
  onCheckedChange,
  'aria-label': ariaLabel,
  className,
}) => {
  const active = checked || indeterminate;
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={indeterminate ? 'mixed' : checked}
      aria-label={ariaLabel}
      onClick={(e) => {
        e.stopPropagation();
        onCheckedChange(!checked);
      }}
      className={cn(
        'flex size-4 shrink-0 items-center justify-center rounded-[5px] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#2D73DB]',
        active
          ? 'border-[#2D73DB] bg-[#2D73DB] text-white'
          : 'border-[#CBD5E1] bg-white hover:border-[#2D73DB]/60',
        className
      )}
    >
      {indeterminate ? (
        <Minus className="size-3 stroke-[2.5]" />
      ) : checked ? (
        <Check className="size-3 stroke-[2.5]" />
      ) : null}
    </button>
  );
};
