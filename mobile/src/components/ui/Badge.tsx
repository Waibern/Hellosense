import React from 'react';
import { Text, View } from 'react-native';
import { cn } from '@/lib/utils';
import type { AttendanceStatus } from '@/types/attendance';

export const STATUS_META: Record<
  AttendanceStatus,
  {
    label: string;
    bgClass: string;
    textClass: string;
    dotColor: string;
    hexText: string;
    hexBg: string;
  }
> = {
  hadir: {
    label: 'Hadir',
    bgClass: 'bg-emerald-50 border border-emerald-200/80',
    textClass: 'text-emerald-700',
    dotColor: '#16A34A',
    hexText: '#15803D',
    hexBg: '#ECFDF5',
  },
  terlambat: {
    label: 'Terlambat',
    bgClass: 'bg-amber-50 border border-amber-200/80',
    textClass: 'text-amber-700',
    dotColor: '#D97706',
    hexText: '#B45309',
    hexBg: '#FFFBEB',
  },
  izin: {
    label: 'Izin',
    bgClass: 'bg-sky-50 border border-sky-200/80',
    textClass: 'text-sky-700',
    dotColor: '#0284C7',
    hexText: '#0369A1',
    hexBg: '#F0F9FF',
  },
  sakit: {
    label: 'Sakit',
    bgClass: 'bg-violet-50 border border-violet-200/80',
    textClass: 'text-violet-700',
    dotColor: '#7C3AED',
    hexText: '#6D28D9',
    hexBg: '#F5F3FF',
  },
  alpha: {
    label: 'Alpha',
    bgClass: 'bg-red-50 border border-red-200/80',
    textClass: 'text-red-700',
    dotColor: '#DC2626',
    hexText: '#B91C1C',
    hexBg: '#FEF2F2',
  },
};

export function StatusBadge({
  status,
  className,
}: {
  status: AttendanceStatus;
  className?: string;
}) {
  const meta = STATUS_META[status];
  return (
    <View
      className={cn(
        'flex-row items-center gap-1.5 px-2.5 py-1 rounded-full self-start',
        meta.bgClass,
        className
      )}
    >
      <View
        className="w-1.5 h-1.5 rounded-full"
        style={{ backgroundColor: meta.dotColor }}
      />
      <Text className={cn('text-[12px] font-semibold', meta.textClass)}>
        {meta.label}
      </Text>
    </View>
  );
}

export function Badge({
  label,
  tone = 'blue',
  className,
}: {
  label: string;
  tone?: 'blue' | 'slate' | 'red' | 'green' | 'amber';
  className?: string;
}) {
  const toneStyles = {
    blue: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]',
    slate: 'bg-slate-100 border-slate-200 text-slate-700',
    red: 'bg-red-50 border-red-200 text-red-700',
    green: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    amber: 'bg-amber-50 border-amber-200 text-amber-700',
  }[tone];

  return (
    <View
      className={cn(
        'px-2.5 py-1 rounded-full border self-start',
        toneStyles,
        className
      )}
    >
      <Text className={cn('text-[11px] font-semibold', toneStyles.split(' ')[2])}>
        {label}
      </Text>
    </View>
  );
}
