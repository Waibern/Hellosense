import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const MIN_DISPLAY_MS = 950;
const EXIT_DURATION_MS = 320;

interface AppLaunchSplashProps {
  ready: boolean;
  onExitStart?: () => void;
  onFinished: () => void;
}

/**
 * Minimal HelloSense logo-only launch animation on a plain white surface.
 */
export function AppLaunchSplash({
  ready,
  onExitStart,
  onFinished,
}: AppLaunchSplashProps) {
  const reducedMotion = useReducedMotion();
  const [minElapsed, setMinElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);

  const containerOpacity = useSharedValue(1);

  const logoScale = useSharedValue(reducedMotion ? 1 : 0.9);
  const logoOpacity = useSharedValue(0);
  const leftChevronX = useSharedValue(reducedMotion ? 0 : -6);
  const rightChevronX = useSharedValue(reducedMotion ? 0 : 6);

  const wordmarkOpacity = useSharedValue(0);
  const wordmarkX = useSharedValue(reducedMotion ? 0 : 8);

  useEffect(() => {
    const minTimer = setTimeout(
      () => setMinElapsed(true),
      reducedMotion ? 400 : MIN_DISPLAY_MS
    );

    if (reducedMotion) {
      logoOpacity.set(
        withTiming(1, { duration: 200, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      );
      wordmarkOpacity.set(
        withTiming(1, { duration: 200, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      );
      return () => clearTimeout(minTimer);
    }

    logoOpacity.set(
      withTiming(1, { duration: 320, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
    );
    logoScale.set(
      withSpring(1, { duration: 480, dampingRatio: 0.9, reduceMotion: ReduceMotion.System })
    );

    leftChevronX.set(
      withDelay(
        60,
        withSpring(0, { duration: 440, dampingRatio: 0.9, reduceMotion: ReduceMotion.System })
      )
    );
    rightChevronX.set(
      withDelay(
        60,
        withSpring(0, { duration: 440, dampingRatio: 0.9, reduceMotion: ReduceMotion.System })
      )
    );

    wordmarkOpacity.set(
      withDelay(
        140,
        withTiming(1, { duration: 340, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      )
    );
    wordmarkX.set(
      withDelay(
        140,
        withSpring(0, { duration: 440, dampingRatio: 0.95, reduceMotion: ReduceMotion.System })
      )
    );

    return () => clearTimeout(minTimer);
  }, [
    reducedMotion,
    logoOpacity,
    logoScale,
    leftChevronX,
    rightChevronX,
    wordmarkOpacity,
    wordmarkX,
  ]);

  useEffect(() => {
    if (!ready || !minElapsed || exiting) return;
    setExiting(true);
    onExitStart?.();

    const exitMs = reducedMotion ? 180 : EXIT_DURATION_MS;
    containerOpacity.set(
      withTiming(0, {
        duration: exitMs,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );

    const doneTimer = setTimeout(onFinished, exitMs + 20);
    return () => clearTimeout(doneTimer);
  }, [ready, minElapsed, exiting, reducedMotion, containerOpacity, onExitStart, onFinished]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.get(),
  }));

  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.get(),
    transform: [{ scale: logoScale.get() }],
  }));

  const leftChevronStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: leftChevronX.get() }],
  }));

  const rightChevronStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: rightChevronX.get() }],
  }));

  const wordmarkStyle = useAnimatedStyle(() => ({
    opacity: wordmarkOpacity.get(),
    transform: [{ translateX: wordmarkX.get() }],
  }));

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.root, containerStyle]}
    >
      <Animated.View style={[styles.row, logoStyle]}>
        <View style={styles.mark}>
          <Animated.View style={leftChevronStyle}>
            <Svg width={20} height={40} viewBox="0 0 16 32" fill="none">
              <Defs>
                <LinearGradient
                  id="hsSplashGrad"
                  x1="0"
                  y1="0"
                  x2="16"
                  y2="32"
                  gradientUnits="userSpaceOnUse"
                >
                  <Stop offset="0" stopColor="#2563EB" />
                  <Stop offset="1" stopColor="#60A5FA" />
                </LinearGradient>
              </Defs>
              <Path
                d="M14.2 6.5L5.8 14.9C5.2 15.5 5.2 16.5 5.8 17.1L14.2 25.5"
                stroke="url(#hsSplashGrad)"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
          <Animated.View style={rightChevronStyle}>
            <Svg width={20} height={40} viewBox="16 0 16 32" fill="none">
              <Path
                d="M17.8 6.5L26.2 14.9C26.8 15.5 26.8 16.5 26.2 17.1L17.8 25.5"
                stroke="#0EA5E9"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </Animated.View>
        </View>

        <Animated.View style={wordmarkStyle}>
          <Text style={styles.wordmark}>HelloSense</Text>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 999,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mark: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  wordmark: {
    fontSize: 28,
    fontWeight: '700',
    letterSpacing: -0.6,
    color: '#0F172A',
  },
});
