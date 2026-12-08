import { useIsFocused } from 'expo-router';
import React, { useEffect } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { cn } from '@/lib/utils';

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

interface HoverUpPageProps extends ViewProps {
  children: React.ReactNode;
  /**
   * Native Stack transitions (`fade_from_bottom` / `slide_from_bottom`) handle
   * screen motion natively on iOS and Android. Enable `animateOnNative` only when
   * a screen has no native navigator transition (e.g. custom embedded view).
   */
  animateOnNative?: boolean;
}

/**
 * Mirrors the web app's subtle hover-up + fade-in entrance on page change
 * (`opacity: 0 -> 1`, `translateY: 10 -> 0`) on web where NativeStackView
 * switches screens with display toggling instead of native transitions.
 */
export function HoverUpPage({
  children,
  className,
  style,
  animateOnNative = false,
  ...props
}: HoverUpPageProps) {
  const shouldAnimate = Platform.OS === 'web' || animateOnNative;
  const isFocused = useIsFocused();
  const reducedMotion = useReducedMotion();

  const opacity = useSharedValue(shouldAnimate ? 0 : 1);
  const translateY = useSharedValue(shouldAnimate && !reducedMotion ? 10 : 0);

  useEffect(() => {
    if (!shouldAnimate) return;

    if (isFocused) {
      if (reducedMotion) {
        translateY.set(0);
        opacity.set(0);
        opacity.set(
          withTiming(1, {
            duration: 180,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          })
        );
      } else {
        opacity.set(0);
        translateY.set(10);
        opacity.set(
          withTiming(1, {
            duration: 280,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          })
        );
        translateY.set(
          withSpring(0, {
            duration: 320,
            dampingRatio: 1,
            reduceMotion: ReduceMotion.System,
          })
        );
      }
    } else {
      opacity.set(0);
      translateY.set(reducedMotion ? 0 : 10);
    }
  }, [shouldAnimate, isFocused, reducedMotion, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ translateY: translateY.get() }],
  }));

  if (!shouldAnimate) {
    return (
      <View className={cn('flex-1 bg-white', className)} style={style} {...props}>
        {children}
      </View>
    );
  }

  return (
    <Animated.View
      className={cn('flex-1 bg-white', className)}
      style={[style, animatedStyle]}
      {...props}
    >
      {children}
    </Animated.View>
  );
}
