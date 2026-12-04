import { router } from 'expo-router';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router/tabs';
import { IconChat, IconProgress, IconResults, IconScan, IconToday } from '@/components/icons';
import { colors, fonts } from '@/theme';

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.faint,
        tabBarStyle: {
          backgroundColor: colors.tabBar,
          borderTopColor: colors.divider,
          ...(Platform.OS === 'web' ? { height: 72, paddingTop: 6, paddingBottom: 12 } : null),
        },
        tabBarLabelStyle: { fontFamily: fonts.bodySemi, fontSize: 11, lineHeight: 16 },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      <Tabs.Screen name="today" options={{ title: 'Bugün', tabBarIcon: ({ color }) => <IconToday color={color} /> }} />
      <Tabs.Screen name="results" options={{ title: 'Sonuçlar', tabBarIcon: ({ color }) => <IconResults color={color} /> }} />
      <Tabs.Screen
        name="scan-tab"
        options={{ title: 'Tara', tabBarIcon: ({ color }) => <IconScan color={color} /> }}
        listeners={{
          tabPress: (e) => {
            // Bu sekme bir ekran açmaz, tam ekran kamerayı başlatır.
            e.preventDefault();
            router.push('/scan');
          },
        }}
      />
      <Tabs.Screen name="coach" options={{ title: 'Koç', tabBarIcon: ({ color }) => <IconChat color={color} /> }} />
      <Tabs.Screen name="progress" options={{ title: 'İlerleme', tabBarIcon: ({ color }) => <IconProgress color={color} /> }} />
    </Tabs>
  );
}
