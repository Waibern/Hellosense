import * as Haptics from 'expo-haptics';
import { useRouter } from 'expo-router';
import {
  BottomTabBarHeightCallbackContext,
  useBottomTabBarHeight,
  type BottomTabBarProps,
} from 'expo-router/js-tabs';
import { QrCode } from 'lucide-react-native';
import React, { useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  type LayoutChangeEvent,
  type LayoutRectangle,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  type AnimatedStyle,
  cubicBezier,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const ACTIVE_PILL_COLOR = '#2563EB';
const ACTIVE_TINT = '#FFFFFF';
const INACTIVE_TINT = '#64748B';
const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

type TabLayoutMap = Record<string, { x: number; width: number }>;

const GLASS_BAR_WEB_STYLE =
  Platform.OS === 'web'
    ? ({
        backdropFilter: 'blur(24px) saturate(185%)',
        WebkitBackdropFilter: 'blur(24px) saturate(185%)',
        boxShadow:
          '0 12px 34px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.94)',
      } as unknown as ViewStyle)
    : undefined;

const ACTIVE_PILL_WEB_STYLE =
  Platform.OS === 'web'
    ? ({
        boxShadow: '0 4px 12px rgba(45, 115, 219, 0.32)',
      } as unknown as ViewStyle)
    : undefined;

const TAB_INNER_TRANSITION: AnimatedStyle<ViewStyle> = {
  transform: [{ scale: 1 }],
  transitionProperty: 'transform',
  transitionDuration: '110ms',
  transitionTimingFunction: cubicBezier(0.23, 1, 0.32, 1),
};

/**
 * Apple-style floating glass pill bottom navigation bar matching the web
 * dashboard's mobile dock, with a UI-thread spring-animated active cobalt pill.
 */
export function FloatingPillTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: BottomTabBarProps) {
  const router = useRouter();
  const onHeightChange = useContext(BottomTabBarHeightCallbackContext);
  const reducedMotion = useReducedMotion();

  const visibleRoutes = state.routes.filter(
    (route) => !descriptors[route.key]?.options?.hidden
  );
  const midIndex = Math.floor(visibleRoutes.length / 2);
  const activeRouteKey = state.routes[state.index]?.key;

  const [tabLayouts, setTabLayouts] = useState<TabLayoutMap>({});
  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillOpacity = useSharedValue(0);
  const hasInitializedRef = useRef(false);
  const prevActiveKeyRef = useRef<string | undefined>(activeRouteKey);

  const handleContainerLayout = useCallback(
    (e: LayoutChangeEvent) => {
      onHeightChange?.(e.nativeEvent.layout.height);
    },
    [onHeightChange]
  );

  const handleTabLayout = useCallback(
    (routeKey: string, layout: LayoutRectangle) => {
      setTabLayouts((prev) => {
        const existing = prev[routeKey];
        if (
          existing &&
          Math.abs(existing.x - layout.x) < 0.5 &&
          Math.abs(existing.width - layout.width) < 0.5
        ) {
          return prev;
        }
        return {
          ...prev,
          [routeKey]: { x: layout.x, width: layout.width },
        };
      });
    },
    []
  );

  useEffect(() => {
    if (!activeRouteKey) return;
    const target = tabLayouts[activeRouteKey];
    if (!target) return;

    const routeChanged = prevActiveKeyRef.current !== activeRouteKey;
    prevActiveKeyRef.current = activeRouteKey;

    if (!hasInitializedRef.current) {
      hasInitializedRef.current = true;
      pillX.set(target.x);
      pillWidth.set(target.width);
      pillOpacity.set(1);
      return;
    }

    if (!routeChanged) {
      pillX.set(target.x);
      pillWidth.set(target.width);
      return;
    }

    if (reducedMotion) {
      pillX.set(
        withTiming(target.x, {
          duration: 150,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        })
      );
      pillWidth.set(
        withTiming(target.width, {
          duration: 150,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        })
      );
      return;
    }

    pillX.set(
      withSpring(target.x, {
        duration: 340,
        dampingRatio: 1,
        reduceMotion: ReduceMotion.System,
      })
    );
    pillWidth.set(
      withSpring(target.width, {
        duration: 340,
        dampingRatio: 1,
        reduceMotion: ReduceMotion.System,
      })
    );
  }, [activeRouteKey, tabLayouts, reducedMotion, pillX, pillWidth, pillOpacity]);

  const activePillAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pillOpacity.get(),
    width: pillWidth.get(),
    transform: [{ translateX: pillX.get() }],
  }));

  const bottomPadding = Math.max(insets.bottom + 8, 12);

  return (
    <View
      pointerEvents="box-none"
      onLayout={handleContainerLayout}
      style={[
        styles.outerContainer,
        {
          paddingBottom: bottomPadding,
          paddingLeft: Math.max(insets.left + 12, 12),
          paddingRight: Math.max(insets.right + 12, 12),
        },
      ]}
    >
      <View style={[styles.glassBar, GLASS_BAR_WEB_STYLE]} accessibilityRole="tablist">
        <View style={styles.track}>
          <Animated.View
            pointerEvents="none"
            style={[
              styles.activePill,
              ACTIVE_PILL_WEB_STYLE,
              activePillAnimatedStyle,
            ]}
          />

          {visibleRoutes.map((route, idx) => {
            const descriptor = descriptors[route.key];
            const options = descriptor.options;
            const focused = route.key === activeRouteKey;
            const label =
              typeof options.tabBarLabel === 'string'
                ? options.tabBarLabel
                : options.title ?? route.name;

            const tintColor = focused ? ACTIVE_TINT : INACTIVE_TINT;

            const onPress = () => {
              const event = emitter.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });
              if (!focused && !event.defaultPrevented) {
                if (Platform.OS !== 'web') {
                  Haptics.selectionAsync().catch(() => {});
                }
                navigateToTab(route.key);
              }
            };

            const onLongPress = () => {
              emitter.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <React.Fragment key={route.key}>
                {idx === midIndex ? (
                  <Pressable
                    onPress={() => {
                      if (Platform.OS !== 'web') {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
                      }
                      router.push('/scanner');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Scan QR Masuk"
                    style={styles.centerQrSlot}
                  >
                    {({ pressed }) => (
                      <Animated.View
                        style={[
                          styles.centerQrButton,
                          ACTIVE_PILL_WEB_STYLE,
                          TAB_INNER_TRANSITION,
                          pressed && !reducedMotion && styles.centerQrPressed,
                        ]}
                      >
                        <QrCode size={22} color="#FFFFFF" strokeWidth={2.2} />
                      </Animated.View>
                    )}
                  </Pressable>
                ) : null}

                <Pressable
                  onLayout={(e) => handleTabLayout(route.key, e.nativeEvent.layout)}
                  onPress={onPress}
                  onLongPress={onLongPress}
                  pressRetentionOffset={12}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: focused }}
                  accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
                  testID={options.tabBarButtonTestID}
                  style={styles.tabButton}
                >
                  {({ pressed }) => (
                    <Animated.View
                      style={[
                        styles.tabInner,
                        TAB_INNER_TRANSITION,
                        pressed && !reducedMotion && styles.tabInnerPressed,
                      ]}
                    >
                      {options.tabBarIcon
                        ? options.tabBarIcon({
                            focused,
                            color: tintColor,
                            size: 17,
                          })
                        : null}
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.85}
                        style={[
                          styles.tabLabel,
                          { color: tintColor },
                        ]}
                      >
                        {label}
                      </Text>
                    </Animated.View>
                  )}
                </Pressable>
              </React.Fragment>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export function useFloatingTabBarClearance(extra = 16) {
  const tabBarHeight = useBottomTabBarHeight();
  const insets = useSafeAreaInsets();
  return Math.max(tabBarHeight + extra, insets.bottom + 96);
}

const styles = StyleSheet.create({
  outerContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    zIndex: 40,
  },
  glassBar: {
    width: '100%',
    maxWidth: 430,
    borderRadius: 9999,
    padding: 6,
    backgroundColor:
      Platform.OS === 'web'
        ? 'rgba(255, 255, 255, 0.78)'
        : Platform.OS === 'android'
        ? '#FFFFFF'
        : 'rgba(255, 255, 255, 0.94)',
    borderWidth: 1,
    borderColor:
      Platform.OS === 'web'
        ? 'rgba(255, 255, 255, 0.88)'
        : '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.09,
    shadowRadius: 24,
    elevation: Platform.OS === 'android' ? 5 : 10,
  },
  track: {
    position: 'relative',
    flexDirection: 'row',
    alignItems: 'center',
  },
  activePill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 9999,
    backgroundColor: ACTIVE_PILL_COLOR,
    shadowColor: '#2D73DB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.32,
    shadowRadius: 12,
    elevation: 6,
  },
  tabButton: {
    flex: 1,
    minHeight: 46,
    borderRadius: 9999,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    paddingVertical: 5,
  },
  tabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  tabInnerPressed: {
    transform: [{ scale: 0.96 }],
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  centerQrSlot: {
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerQrButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    shadowColor: '#1D4ED8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.34,
    shadowRadius: 12,
    elevation: 8,
  },
  centerQrPressed: {
    transform: [{ scale: 0.93 }],
  },
});
