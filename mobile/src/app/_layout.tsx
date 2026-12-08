import '../../global.css';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AttendanceProvider, useAttendance } from '@/context/AttendanceContext';

function RootNavigator() {
  const { hydrated, isAuthenticated } = useAttendance();
  const segments = useSegments();
  const router = useRouter();
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!hydrated) return;
    const inAuthGroup = segments[0] === '(auth)';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && inAuthGroup) {
      router.replace('/(tabs)');
    }
  }, [hydrated, isAuthenticated, segments, router]);

  if (!hydrated) {
    return (
      <View className="flex-1 bg-white items-center justify-center">
        <ActivityIndicator size="large" color="#2563EB" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="dark" />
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
        <Stack.Screen name="artikel/index" />
        <Stack.Screen name="artikel/[id]" />
        <Stack.Screen name="pemberitahuan" />
      </Stack>
    </>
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
