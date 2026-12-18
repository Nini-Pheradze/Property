import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useApp } from '@/context/AppContext';
import { tr } from '@/i18n/core';

type IconName = keyof typeof Ionicons.glyphMap;

function icon(name: IconName, active: IconName) {
  const TabIcon = ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <Ionicons name={focused ? active : name} size={size} color={color as string} />
  );
  return TabIcon;
}

export default function TabsLayout() {
  const { colors } = useApp();
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.ink,
        headerTitleStyle: { fontWeight: '800' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: tr('მთავარი'), headerShown: false, tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="search" options={{ title: tr('ძებნა'), tabBarIcon: icon('search-outline', 'search') }} />
      <Tabs.Screen name="add" options={{ title: tr('დამატება'), tabBarIcon: icon('add-circle-outline', 'add-circle') }} />
      <Tabs.Screen name="favorites" options={{ title: tr('რჩეულები'), tabBarIcon: icon('heart-outline', 'heart') }} />
      <Tabs.Screen name="profile" options={{ title: tr('პროფილი'), tabBarIcon: icon('person-outline', 'person') }} />
    </Tabs>
  );
}
