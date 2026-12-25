import '../global.css';

import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { AppStateProvider, useAppState } from '@/context/app-state';
import LoginScreen from '@/app/login';
import TotemScreen from '@/app/totem';

SplashScreen.preventAutoHideAsync();

function AppGate() {
  const { session, authLoading, profileReady, isTotemAccount, currentUser } = useAppState();

  if (authLoading || (Boolean(session) && !profileReady)) {
    return (
      <View className="flex-1 items-center justify-center bg-white gap-3">
        <ActivityIndicator size="large" color="#1e3a5f" />
        <Text className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          Cost Control
        </Text>
      </View>
    );
  }

  // Sem sessão autenticada: renderiza APENAS a tela de login (nada do app)
  if (!session) {
    return <LoginScreen />;
  }

  // Conta exclusiva Totem sem operador autenticado via PIN: bloqueado na tela do Totem
  if (isTotemAccount && !currentUser) {
    return <TotemScreen />;
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: '#f8fafc' },
        animation: 'slide_from_right',
        gestureEnabled: true,
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, animation: 'fade' }} />
      <Stack.Screen
        name="totem"
        options={{
          presentation: 'fullScreenModal',
          animation: 'fade_from_bottom',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="login"
        options={{
          presentation: 'modal',
          animation: 'slide_from_bottom',
          headerShown: false,
        }}
      />
    </Stack>
  );
}

export default function RootLayout() {
  useEffect(() => {
    SplashScreen.hideAsync();
  }, []);

  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style="dark" />
      <AppStateProvider>
        <AppGate />
      </AppStateProvider>
    </ThemeProvider>
  );
}
