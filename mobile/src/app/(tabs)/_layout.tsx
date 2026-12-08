import { Tabs, type TabsScreenOptions } from 'expo-router/js-tabs';
import {
  CalendarDays,
  ClipboardList,
  Home,
  User,
} from 'lucide-react-native';
import React from 'react';
import { Easing } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';
import { FloatingPillTabBar } from '@/components/ui/FloatingPillTabBar';
import { HoverUpPage } from '@/components/ui/HoverUpPage';

const HOVER_UP_EASING = Easing.bezier(0.22, 1, 0.36, 1);

const hoverUpTransitionSpec: NonNullable<TabsScreenOptions['transitionSpec']> = {
  animation: 'timing',
  config: {
    duration: 300,
    easing: HOVER_UP_EASING,
  },
};

const hoverUpSceneInterpolator: NonNullable<
  TabsScreenOptions['sceneStyleInterpolator']
> = ({ current }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({
      inputRange: [-1, 0, 1],
      outputRange: [0, 1, 0],
    }),
    transform: [
      {
        translateY: current.progress.interpolate({
          inputRange: [-1, 0, 1],
          outputRange: [14, 0, 14],
        }),
      },
    ],
  },
});

export default function TabsLayout() {
  const reducedMotion = useReducedMotion();

  return (
    <HoverUpPage>
      <Tabs
        tabBar={(props) => <FloatingPillTabBar {...props} />}
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: '#FFFFFF' },
          tabBarActiveTintColor: '#FFFFFF',
          tabBarInactiveTintColor: '#64748B',
          ...(reducedMotion
            ? { animation: 'fade' as const }
            : {
                transitionSpec: hoverUpTransitionSpec,
                sceneStyleInterpolator: hoverUpSceneInterpolator,
              }),
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Beranda',
            tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="kalender"
          options={{
            title: 'Kalender',
            tabBarIcon: ({ color, size }) => (
              <CalendarDays size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="riwayat"
          options={{
            title: 'Riwayat',
            tabBarIcon: ({ color, size }) => (
              <ClipboardList size={size} color={color} />
            ),
          }}
        />
        <Tabs.Screen
          name="profil"
          options={{
            title: 'Profil',
            tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
          }}
        />
      </Tabs>
    </HoverUpPage>
  );
}
