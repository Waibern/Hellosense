import { cva, type VariantProps } from 'class-variance-authority';
import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Text,
  type PressableProps,
} from 'react-native';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'flex-row items-center justify-center gap-2 rounded-full active:opacity-85',
  {
    variants: {
      variant: {
        primary: 'bg-[#2563EB] shadow-sm',
        secondary: 'bg-[#EFF6FF] border border-[#BFDBFE]',
        outline: 'bg-white border border-slate-200',
        ghost: 'bg-transparent',
        destructive: 'bg-[#DC2626]',
      },
      size: {
        default: 'h-12 px-5',
        sm: 'h-9 px-3.5',
        lg: 'h-14 px-6',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  }
);

const buttonTextVariants = cva('font-semibold tracking-tight', {
  variants: {
    variant: {
      primary: 'text-white',
      secondary: 'text-[#1D4ED8]',
      outline: 'text-slate-900',
      ghost: 'text-[#2563EB]',
      destructive: 'text-white',
    },
    size: {
      default: 'text-[15px]',
      sm: 'text-[13px]',
      lg: 'text-[16px]',
    },
  },
  defaultVariants: {
    variant: 'primary',
    size: 'default',
  },
});

export interface ButtonProps
  extends PressableProps,
    VariantProps<typeof buttonVariants> {
  label?: string;
  loading?: boolean;
  className?: string;
  textClassName?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export function Button({
  label,
  loading,
  variant,
  size,
  className,
  textClassName,
  leftIcon,
  rightIcon,
  onPress,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const handlePress = (e: Parameters<NonNullable<PressableProps['onPress']>>[0]) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    onPress?.(e);
  };

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled || loading}
      className={cn(
        buttonVariants({ variant, size }),
        disabled && 'opacity-50',
        className
      )}
      {...props}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' || variant === 'destructive' ? '#FFFFFF' : '#2563EB'}
        />
      ) : (
        <>
          {leftIcon}
          {label ? (
            <Text className={cn(buttonTextVariants({ variant, size }), textClassName)}>
              {label}
            </Text>
          ) : (
            children
          )}
          {rightIcon}
        </>
      )}
    </Pressable>
  );
}
