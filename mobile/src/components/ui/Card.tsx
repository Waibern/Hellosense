import React from 'react';
import { Platform, Text, View, type TextProps, type ViewProps } from 'react-native';
import { cn } from '@/lib/utils';

export function Card({ className, style, ...props }: ViewProps) {
  return (
    <View
      className={cn(
        'rounded-3xl bg-white border border-slate-200',
        className
      )}
      style={[
        Platform.OS === 'android'
          ? null
          : {
              shadowColor: '#0F172A',
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.05,
              shadowRadius: 12,
            },
        style,
      ]}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: ViewProps) {
  return <View className={cn('px-5 pt-5 pb-2', className)} {...props} />;
}

export function CardTitle({ className, ...props }: TextProps) {
  return (
    <Text
      className={cn('text-[17px] font-bold tracking-tight text-slate-900', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: TextProps) {
  return (
    <Text
      className={cn('text-[13px] leading-5 text-slate-500 mt-0.5', className)}
      {...props}
    />
  );
}

export function CardContent({ className, ...props }: ViewProps) {
  return <View className={cn('px-5 pb-5', className)} {...props} />;
}
