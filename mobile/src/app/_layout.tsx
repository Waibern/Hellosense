import '../../global.css';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import Animated, {
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppLaunchSplash } from '@/components/ui/AppLaunchSplash';
import { AttendanceProvider, useAttendance } from '@/context/AttendanceContext';

const EASE_OUT = Easing.bezier(0.22, 1, 0.36, 1);

function RootNavigator() {
  const { hydrated, isAuthenticated } = useAttendance();
  const segments = useSegments();
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const [showSplash, setShowSplash] = useState(true);

  const appScale = useSharedValue(reducedMotion ? 1 : 0.985);

  useEffect(() => {
    if (!hydrated) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [hydrated, isAuthenticated, segments, router]);

  const handleSplashExitStart = useCallback(() => {
    if (!reducedMotion) {
      appScale.set(
        withTiming(1, {
          duration: 380,
          easing: EASE_OUT,
          reduceMotion: ReduceMotion.System,
        })
      );
    }
  }, [reducedMotion, appScale]);

  const handleSplashFinished = useCallback(() => {
    setShowSplash(false);
  }, []);

  const appContainerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: appScale.get() }],
  }));

  const isScannerRoute = segments[0] === 'scanner';

  return (
    <View className="flex-1 bg-white">
      <StatusBar style={showSplash || isScannerRoute ? 'light' : 'dark'} animated />
      {hydrated ? (
        <Animated.View style={[{ flex: 1 }, appContainerStyle]}>
          <Stack
            screenOptions={{
              headerShown: false,
              animation: reducedMotion ? 'fade' : 'fade_from_bottom',
              animationDuration: reducedMotion ? 180 : 300,
              animationMatchesGesture: true,
              contentStyle: { backgroundColor: '#FFFFFF' },
            }}
          >
            <Stack.Screen name="(auth)/login" />
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="scanner"
              options={{
                presentation: 'fullScreenModal',
                animation: reducedMotion ? 'fade' : 'slide_from_bottom',
                animationDuration: reducedMotion ? 180 : 320,
                contentStyle: { backgroundColor: '#020617' },
              }}
            />
            <Stack.Screen name="izin-sakit" />
            <Stack.Screen name="pemberitahuan" />
          </Stack>
        </Animated.View>
      ) : null}

      {showSplash ? (
        <AppLaunchSplash
          ready={hydrated}
          onExitStart={handleSplashExitStart}
          onFinished={handleSplashFinished}
        />
      ) : null}
    </View>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AttendanceProvider>
        <RootNavigator />
      </AttendanceProvider>
    </SafeAreaProvider>
  );
}
