// Yalnızca kullanılan ağırlıklar alınır; paketin tamamı uygulamayı büyütür.
import { useFonts } from '@expo-google-fonts/inter/useFonts';
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { SpaceGrotesk_600SemiBold } from '@expo-google-fonts/space-grotesk/600SemiBold';
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold';
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { setAuthTokenProvider } from '@/lib/analyze';
import { authEnabled, getToken, scheduleBackup, useSession } from '@/lib/auth';
import { setCoachTokenProvider } from '@/lib/coach';
import { syncReminders } from '@/lib/notifications';
import { checkPro, identify } from '@/lib/purchases';
import { onSave, StoreProvider, useStore } from '@/lib/store';

// Hesap açıksa sunucuya giden isteklere oturum belirteci eklenir.
if (authEnabled) {
  setAuthTokenProvider(getToken);
  setCoachTokenProvider(getToken);
}
import { colors } from '@/theme';

const theme = {
  ...DarkTheme,
  colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, primary: colors.primary, text: colors.text, border: colors.divider },
};

/** Arka plan işleri: abonelik doğrulama, hatırlatmalar, hesap bağlama ve otomatik yedek. */
function Bootstrap() {
  const { ready, settings, setPro } = useStore();
  const session = useSession();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!ready) return;
    identify(userId).then(() => checkPro().then((pro) => pro !== null && setPro(pro)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, userId]);

  useEffect(() => {
    if (ready) syncReminders(settings, false);
  }, [ready, settings]);

  useEffect(() => {
    if (!userId) return;
    const off = onSave(scheduleBackup);
    return () => {
      off();
    };
  }, [userId]);

  return null;
}

function RootStack() {
  const { ready } = useStore();
  if (!ready) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="onboarding" />
      <Stack.Screen name="metric/[key]" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="scan" options={{ animation: 'slide_from_bottom' }} />
      <Stack.Screen name="analyzing" options={{ gestureEnabled: false }} />
      <Stack.Screen name="paywall" options={{ presentation: 'modal' }} />
      <Stack.Screen name="profile" />
      <Stack.Screen name="account" />
      <Stack.Screen name="guides/index" />
      <Stack.Screen name="guides/[id]" />
      <Stack.Screen name="history/[id]" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
  });
  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: colors.bg }} />;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <StoreProvider>
          <StatusBar style="light" />
          <Bootstrap />
          <RootStack />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
