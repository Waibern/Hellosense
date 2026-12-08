import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient as SvgLinearGradient, Path, Stop } from 'react-native-svg';

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);
const EASE_IN_OUT = Easing.bezier(0.4, 0, 0.2, 1);
const MIN_DISPLAY_MS = 1150;
const EXIT_DURATION_MS = 380;

interface AppLaunchSplashProps {
  ready: boolean;
  onExitStart?: () => void;
  onFinished: () => void;
}

/**
 * Full-screen animated HelloSense launch screen that plays smoothly on app entry
 * and dissolves seamlessly into the underlying screen once hydrated.
 */
export function AppLaunchSplash({
  ready,
  onExitStart,
  onFinished,
}: AppLaunchSplashProps) {
  const reducedMotion = useReducedMotion();
  const [minElapsed, setMinElapsed] = useState(false);
  const [exiting, setExiting] = useState(false);

  // Container exit
  const containerOpacity = useSharedValue(1);
  const containerScale = useSharedValue(1);

  // Emblem & ambient pulse ring
  const badgeOpacity = useSharedValue(0);
  const badgeScale = useSharedValue(reducedMotion ? 1 : 0.76);
  const leftChevronX = useSharedValue(reducedMotion ? 0 : -7);
  const rightChevronX = useSharedValue(reducedMotion ? 0 : 7);

  const ringScale = useSharedValue(0.85);
  const ringOpacity = useSharedValue(0);

  // Wordmark & tagline
  const titleOpacity = useSharedValue(0);
  const titleY = useSharedValue(reducedMotion ? 0 : 14);
  const subtitleOpacity = useSharedValue(0);
  const subtitleY = useSharedValue(reducedMotion ? 0 : 10);

  // Entrance choreography
  useEffect(() => {
    const minTimer = setTimeout(
      () => setMinElapsed(true),
      reducedMotion ? 450 : MIN_DISPLAY_MS
    );

    if (reducedMotion) {
      badgeOpacity.set(
        withTiming(1, { duration: 220, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      );
      titleOpacity.set(
        withTiming(1, { duration: 220, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      );
      subtitleOpacity.set(
        withTiming(1, { duration: 220, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      );
      return () => clearTimeout(minTimer);
    }

    // 1. Emblem spring-in
    badgeOpacity.set(
      withTiming(1, { duration: 340, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
    );
    badgeScale.set(
      withSpring(1, {
        duration: 520,
        dampingRatio: 0.88,
        reduceMotion: ReduceMotion.System,
      })
    );

    // Chevrons lock inward gently
    leftChevronX.set(
      withDelay(
        90,
        withSpring(0, { duration: 480, dampingRatio: 0.9, reduceMotion: ReduceMotion.System })
      )
    );
    rightChevronX.set(
      withDelay(
        90,
        withSpring(0, { duration: 480, dampingRatio: 0.9, reduceMotion: ReduceMotion.System })
      )
    );

    // Ambient halo pulse
    ringOpacity.set(
      withDelay(
        140,
        withSequence(
          withTiming(0.45, {
            duration: 280,
            easing: EASE_OUT,
            reduceMotion: ReduceMotion.System,
          }),
          withTiming(0, {
            duration: 560,
            easing: EASE_IN_OUT,
            reduceMotion: ReduceMotion.System,
          })
        )
      )
    );
    ringScale.set(
      withDelay(
        140,
        withTiming(1.55, {
          duration: 840,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        })
      )
    );

    // 2. "HelloSense" wordmark rise + fade
    titleOpacity.set(
      withDelay(
        220,
        withTiming(1, { duration: 400, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      )
    );
    titleY.set(
      withDelay(
        220,
        withSpring(0, { duration: 480, dampingRatio: 0.95, reduceMotion: ReduceMotion.System })
      )
    );

    // 3. Tagline rise + fade
    subtitleOpacity.set(
      withDelay(
        360,
        withTiming(1, { duration: 380, easing: EASE_OUT, reduceMotion: ReduceMotion.System })
      )
    );
    subtitleY.set(
      withDelay(
        360,
        withSpring(0, { duration: 460, dampingRatio: 0.95, reduceMotion: ReduceMotion.System })
      )
    );

    return () => clearTimeout(minTimer);
  }, [
    reducedMotion,
    badgeOpacity,
    badgeScale,
    leftChevronX,
    rightChevronX,
    ringOpacity,
    ringScale,
    titleOpacity,
    titleY,
    subtitleOpacity,
    subtitleY,
  ]);

  // Exit choreography once hydrated + min display elapsed
  useEffect(() => {
    if (!ready || !minElapsed || exiting) return;
    setExiting(true);
    onExitStart?.();

    const exitMs = reducedMotion ? 220 : EXIT_DURATION_MS;
    containerOpacity.set(
      withTiming(0, {
        duration: exitMs,
        easing: EASE_OUT,
        reduceMotion: ReduceMotion.System,
      })
    );
    if (!reducedMotion) {
      containerScale.set(
        withTiming(1.06, {
          duration: exitMs,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        })
      );
    }

    const doneTimer = setTimeout(onFinished, exitMs + 20);
    return () => clearTimeout(doneTimer);
  }, [
    ready,
    minElapsed,
    exiting,
    reducedMotion,
    containerOpacity,
    containerScale,
    onExitStart,
    onFinished,
  ]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.get(),
    transform: [{ scale: containerScale.get() }],
  }));

  const badgeStyle = useAnimatedStyle(() => ({
    opacity: badgeOpacity.get(),
    transform: [{ scale: badgeScale.get() }],
  }));

  const leftChevronStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: leftChevronX.get() }],
  }));

  const rightChevronStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: rightChevronX.get() }],
  }));

  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.get(),
    transform: [{ scale: ringScale.get() }],
  }));

  const titleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.get(),
    transform: [{ translateY: titleY.get() }],
  }));

  const subtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.get(),
    transform: [{ translateY: subtitleY.get() }],
  }));

  return (
    <Animated.View
      pointerEvents={exiting ? 'none' : 'auto'}
      style={[StyleSheet.absoluteFill, styles.root, containerStyle]}
    >
      <LinearGradient
        colors={['#0B3EA8', '#1D4ED8', '#2563EB', '#3B82F6']}
        locations={[0, 0.35, 0.72, 1]}
        start={{ x: 0.15, y: 0 }}
        end={{ x: 0.85, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Subtle ambient light orb */}
      <View style={styles.orbTop} pointerEvents="none" />
      <View style={styles.orbBottom} pointerEvents="none" />

      <View style={styles.center}>
        {/* Expanding ambient ring + Glass emblem */}
        <View style={styles.emblemWrap}>
          <Animated.View style={[styles.pulseRing, ringStyle]} />
          <Animated.View style={[styles.badge, badgeStyle]}>
            <View style={styles.chevronRow}>
              <Animated.View style={leftChevronStyle}>
                <Svg width={22} height={44} viewBox="0 0 16 32" fill="none">
                  <Defs>
                    <SvgLinearGradient
                      id="hsSplashLeft"
                      x1="0"
                      y1="0"
                      x2="16"
                      y2="32"
                      gradientUnits="userSpaceOnUse"
                    >
                      <Stop offset="0" stopColor="#FFFFFF" />
                      <Stop offset="1" stopColor="#DBEAFE" />
                    </SvgLinearGradient>
                  </Defs>
                  <Path
                    d="M14.2 6.5L5.8 14.9C5.2 15.5 5.2 16.5 5.8 17.1L14.2 25.5"
                    stroke="url(#hsSplashLeft)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Animated.View>
              <Animated.View style={rightChevronStyle}>
                <Svg width={22} height={44} viewBox="16 0 16 32" fill="none">
                  <Path
                    d="M17.8 6.5L26.2 14.9C26.8 15.5 26.8 16.5 26.2 17.1L17.8 25.5"
                    stroke="#93C5FD"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </Svg>
              </Animated.View>
            </View>
          </Animated.View>
        </View>

        {/* HelloSense wordmark */}
        <Animated.View style={[styles.textWrap, titleStyle]}>
          <Text style={styles.wordmark}>HelloSense</Text>
        </Animated.View>

        <Animated.View style={subtitleStyle}>
          <Text style={styles.tagline}>Presensi QR Sekolah</Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    zIndex: 999,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  orbTop: {
    position: 'absolute',
    top: -120,
    right: -90,
    width: 320,
    height: 320,
    borderRadius: 160,
    backgroundColor: 'rgba(147, 197, 253, 0.18)',
  },
  orbBottom: {
    position: 'absolute',
    bottom: -140,
    left: -100,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: 'rgba(14, 165, 233, 0.16)',
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emblemWrap: {
    width: 92,
    height: 92,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  pulseRing: {
    position: 'absolute',
    width: 92,
    height: 92,
    borderRadius: 28,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.65)',
  },
  badge: {
    width: 84,
    height: 84,
    borderRadius: 24,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.34)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 10,
  },
  chevronRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    marginBottom: 6,
  },
  wordmark: {
    fontSize: 31,
    fontWeight: '700',
    letterSpacing: -0.7,
    color: '#FFFFFF',
  },
  tagline: {
    fontSize: 13.5,
    fontWeight: '500',
    letterSpacing: 0.2,
    color: 'rgba(219, 234, 254, 0.9)',
  },
});
