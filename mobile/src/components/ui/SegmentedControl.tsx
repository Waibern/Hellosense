import * as Haptics from 'expo-haptics';
import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  label: string;
  value: T;
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (next: T) => void;
  className?: string;
}) {
  return (
    <View
      className={cn(
        'flex-row bg-slate-100 p-1 rounded-2xl border border-slate-200/70',
        className
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => {
              if (Platform.OS !== 'web') {
                Haptics.selectionAsync().catch(() => {});
              }
              onChange(opt.value);
            }}
            className={cn(
              'flex-1 py-2.5 px-3 rounded-xl items-center justify-center',
              active ? 'bg-white' : 'bg-transparent'
            )}
            style={
              active
                ? {
                    shadowColor: '#0F172A',
                    shadowOffset: { width: 0, height: 1 },
                    shadowOpacity: 0.08,
                    shadowRadius: 4,
                    elevation: 1,
                  }
                : undefined
            }
          >
            <Text
              className={cn(
                'text-[13px] font-semibold',
                active ? 'text-[#1D4ED8]' : 'text-slate-500'
              )}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
