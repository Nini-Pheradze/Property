import { Stack, ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '@/context/AppContext';
import { tr } from '@/i18n/core';

function RootStack() {
  const { colors, theme } = useApp();
  const base = theme === 'dark' ? DarkTheme : DefaultTheme;
  return (
    <ThemeProvider
      value={{
        ...base,
        colors: {
          ...base.colors,
          primary: colors.brand,
          background: colors.page,
          card: colors.surface,
          text: colors.ink,
          border: colors.line,
        },
      }}
    >
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack screenOptions={{ headerTintColor: colors.ink, headerBackTitle: tr('უკან') }}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="property/[id]" options={{ title: '' }} />
        <Stack.Screen name="login" options={{ title: tr('შესვლა'), presentation: 'modal' }} />
        <Stack.Screen name="register" options={{ title: tr('რეგისტრაცია'), presentation: 'modal' }} />
        <Stack.Screen name="my-listings" options={{ title: tr('ჩემი განცხადებები') }} />
      </Stack>
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootStack />
      </AppProvider>
    </SafeAreaProvider>
  );
}
