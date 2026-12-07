import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { View, type ViewProps } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { cn } from '@/lib/utils';

interface TopGradientHeaderProps extends ViewProps {
  /** 'hero' for Home dashboard top blue-to-white gradient, 'soft' for secondary pages */
  intensity?: 'hero' | 'soft';
  children: React.ReactNode;
}

/**
 * Apple-inspired white surface with a crisp blue-to-white gradient from the top edge.
 */
export function TopGradientHeader({
  intensity = 'soft',
  children,
  className,
  ...props
}: TopGradientHeaderProps) {
  const insets = useSafeAreaInsets();
  const colors =
    intensity === 'hero'
      ? (['#1D4ED8', '#3B82F6', '#93C5FD', '#EFF6FF', '#FFFFFF'] as const)
      : (['#DBEAFE', '#EFF6FF', '#F8FAFC', '#FFFFFF'] as const);

  const locations =
    intensity === 'hero'
      ? ([0, 0.28, 0.58, 0.82, 1] as const)
      : ([0, 0.4, 0.75, 1] as const);

  return (
    <View className={cn('w-full overflow-hidden bg-white', className)} {...props}>
      <LinearGradient
        colors={colors}
        locations={locations}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={{ paddingTop: Math.max(insets.top, 14) }}
      >
        {children}
      </LinearGradient>
    </View>
  );
}
