import React from 'react';
import { Text, View } from 'react-native';
import { cn } from '@/lib/utils';

export function Avatar({
  initials,
  size = 46,
  className,
}: {
  initials: string;
  size?: number;
  className?: string;
}) {
  return (
    <View
      className={cn(
        'rounded-full bg-white/95 border-2 border-white items-center justify-center',
        className
      )}
      style={{
        width: size,
        height: size,
        shadowColor: '#1E3A8A',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.14,
        shadowRadius: 8,
        elevation: 3,
      }}
    >
      <Text
        className="font-bold text-[#1D4ED8]"
        style={{ fontSize: Math.round(size * 0.36) }}
      >
        {initials}
      </Text>
    </View>
  );
}
