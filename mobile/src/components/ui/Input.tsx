import React, { useState } from 'react';
import {
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { cn } from '@/lib/utils';

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
  containerClassName?: string;
}

export function Input({
  label,
  error,
  leftIcon,
  rightElement,
  containerClassName,
  className,
  onFocus,
  onBlur,
  ...props
}: InputProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View className={cn('w-full', containerClassName)}>
      {label ? (
        <Text className="text-[13px] font-semibold text-slate-700 mb-1.5 ml-1">
          {label}
        </Text>
      ) : null}
      <View
        className={cn(
          'flex-row items-center rounded-2xl bg-slate-50/80 border px-3.5 min-h-[50px]',
          focused
            ? 'border-[#2563EB] bg-white'
            : error
            ? 'border-red-400 bg-red-50/40'
            : 'border-slate-200'
        )}
      >
        {leftIcon ? <View className="mr-2.5">{leftIcon}</View> : null}
        <TextInput
          placeholderTextColor="#94A3B8"
          className={cn(
            'flex-1 text-[15px] text-slate-900 py-3',
            className
          )}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          {...props}
        />
        {rightElement ? <View className="ml-2">{rightElement}</View> : null}
      </View>
      {error ? (
        <Text className="text-[12px] text-red-600 mt-1 ml-1">{error}</Text>
      ) : null}
    </View>
  );
}
