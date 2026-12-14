import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C } from '../../components/theme';
import type { IconName } from '../../components/ui';
import { useStore } from '../../lib/store';

function icon(name: IconName, active: IconName) {
  function TabIcon({ color, focused }: { color: import('react-native').ColorValue; focused: boolean }) {
    return <Ionicons name={focused ? active : name} size={23} color={color as string} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { state } = useStore();
  const unread = state.inbox.filter((c) => !c.read).length;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.mint,
        tabBarInactiveTintColor: C.dim,
        tabBarStyle: {
          position: 'absolute',
          backgroundColor: Platform.OS === 'web' ? '#0F1424F2' : '#0F1424F5',
          borderTopColor: C.border,
          height: 62 + insets.bottom,
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        sceneStyle: { backgroundColor: C.bg },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Today', tabBarIcon: icon('footsteps-outline', 'footsteps') }} />
      <Tabs.Screen name="progress" options={{ title: 'Progress', tabBarIcon: icon('stats-chart-outline', 'stats-chart') }} />
      <Tabs.Screen
        name="friends"
        options={{ title: 'Friends', tabBarIcon: icon('people-outline', 'people'), tabBarBadge: unread || undefined, tabBarBadgeStyle: { backgroundColor: C.red } }}
      />
      <Tabs.Screen name="rewards" options={{ title: 'Rewards', tabBarIcon: icon('trophy-outline', 'trophy') }} />
      <Tabs.Screen name="health" options={{ title: 'Health', tabBarIcon: icon('heart-outline', 'heart') }} />
    </Tabs>
  );
}
