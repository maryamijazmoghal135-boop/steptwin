import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { InstallBanner } from '../components/InstallBanner';
import { C } from '../components/theme';
import { registerBackgroundRefresh } from '../lib/background';
import { configureNotifications } from '../lib/notify';
import { StoreProvider, useStore } from '../lib/store';

configureNotifications();

function RootStack() {
  const { ready, state } = useStore();
  const onboarded = !!state.profile;

  useEffect(() => {
    if (onboarded) registerBackgroundRefresh();
  }, [onboarded]);

  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={C.mint} />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg }, animation: 'slide_from_right' }}>
        <Stack.Protected guard={onboarded}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="settings" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="add-friend" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="challenge/new" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="challenge/[id]" />
          <Stack.Screen name="friend/[id]" />
          <Stack.Screen name="timelapse" />
          <Stack.Screen name="journeys" />
          <Stack.Screen name="weekly-report" />
          <Stack.Screen name="inbox" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
        </Stack.Protected>
        <Stack.Protected guard={!onboarded}>
          <Stack.Screen name="onboarding" />
        </Stack.Protected>
      </Stack>
      {/* Web only; renders nothing in the phone apps. */}
      {onboarded ? <InstallBanner /> : null}
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <StatusBar style="light" />
        <RootStack />
      </StoreProvider>
    </SafeAreaProvider>
  );
}
