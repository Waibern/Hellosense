import React from 'react';
import { Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { cn } from '@/lib/utils';

export function LogoHelloSense({
  tone = 'dark',
  size = 28,
  className,
}: {
  tone?: 'dark' | 'light';
  size?: number;
  className?: string;
}) {
  return (
    <View className={cn('flex-row items-center gap-2', className)}>
      <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
        <Defs>
          <LinearGradient id="hsGrad" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={tone === 'light' ? '#FFFFFF' : '#2563EB'} />
            <Stop offset="1" stopColor={tone === 'light' ? '#DBEAFE' : '#60A5FA'} />
          </LinearGradient>
        </Defs>
        <Path
          d="M14.2 6.5L5.8 14.9C5.2 15.5 5.2 16.5 5.8 17.1L14.2 25.5"
          stroke="url(#hsGrad)"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <Path
          d="M17.8 6.5L26.2 14.9C26.8 15.5 26.8 16.5 26.2 17.1L17.8 25.5"
          stroke={tone === 'light' ? '#93C5FD' : '#0EA5E9'}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </Svg>
      <Text
        className={cn(
          'text-[19px] font-bold tracking-tight',
          tone === 'light' ? 'text-white' : 'text-slate-900'
        )}
      >
        HelloSense
      </Text>
    </View>
  );
}
