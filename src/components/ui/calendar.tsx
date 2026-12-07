import * as React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { DayPicker, getDefaultClassNames } from 'react-day-picker';
import { cn } from '@/lib/utils';

export type CalendarProps = React.ComponentProps<typeof DayPicker>;

export function Calendar({
  className,
  classNames,
  showOutsideDays = true,
  ...props
}: CalendarProps) {
  const defaultClassNames = getDefaultClassNames();

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('p-3 select-none', className)}
      classNames={{
        root: cn('w-fit', defaultClassNames.root),
        months: cn('relative flex flex-col gap-4 sm:flex-row', defaultClassNames.months),
        month: cn('flex w-full flex-col gap-3', defaultClassNames.month),
        month_caption: cn(
          'relative flex h-8 items-center justify-center px-8',
          defaultClassNames.month_caption
        ),
        caption_label: cn(
          'text-[13.5px] font-semibold text-[#0F172A]',
          defaultClassNames.caption_label
        ),
        nav: cn(
          'absolute inset-x-0 top-0 flex items-center justify-between',
          defaultClassNames.nav
        ),
        button_previous: cn(
          'inline-flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-white text-[#475569] transition-colors hover:bg-[#F4F6FA] hover:text-[#0F172A]',
          defaultClassNames.button_previous
        ),
        button_next: cn(
          'inline-flex size-8 items-center justify-center rounded-full border border-[#E6EAF0] bg-white text-[#475569] transition-colors hover:bg-[#F4F6FA] hover:text-[#0F172A]',
          defaultClassNames.button_next
        ),
        month_grid: cn('w-full border-collapse', defaultClassNames.month_grid),
        weekdays: cn('flex', defaultClassNames.weekdays),
        weekday: cn(
          'w-9 text-center text-[11px] font-medium text-[#64748B]',
          defaultClassNames.weekday
        ),
        week: cn('mt-1 flex w-full', defaultClassNames.week),
        day: cn(
          'relative flex size-9 items-center justify-center p-0 text-center text-[12.5px] tabular-nums',
          defaultClassNames.day
        ),
        day_button: cn(
          'inline-flex size-8 items-center justify-center rounded-full font-medium text-[#0F172A] transition-colors hover:bg-[#EFF6FF] hover:text-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-[#2D73DB]',
          defaultClassNames.day_button
        ),
        selected: cn(
          '[&>button]:bg-[#2D73DB] [&>button]:text-white [&>button]:hover:bg-[#1D4ED8] [&>button]:hover:text-white',
          defaultClassNames.selected
        ),
        range_start: cn(
          'rounded-l-full bg-[#EFF6FF] [&>button]:bg-[#2D73DB] [&>button]:text-white',
          defaultClassNames.range_start
        ),
        range_middle: cn(
          'bg-[#EFF6FF] [&>button]:rounded-none [&>button]:bg-transparent [&>button]:text-[#1D4ED8] [&>button]:hover:bg-[#DBEAFE]',
          defaultClassNames.range_middle
        ),
        range_end: cn(
          'rounded-r-full bg-[#EFF6FF] [&>button]:bg-[#2D73DB] [&>button]:text-white',
          defaultClassNames.range_end
        ),
        today: cn(
          '[&>button]:border [&>button]:border-[#2D73DB]/50 [&>button]:font-semibold',
          defaultClassNames.today
        ),
        outside: cn('opacity-40', defaultClassNames.outside),
        disabled: cn('opacity-30 pointer-events-none', defaultClassNames.disabled),
        hidden: cn('invisible', defaultClassNames.hidden),
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === 'left' ? (
            <ChevronLeft className="size-4" />
          ) : (
            <ChevronRight className="size-4" />
          ),
      }}
      {...props}
    />
  );
}
