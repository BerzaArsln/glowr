import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import { Button, Screen } from '@/components/ui';
import { analyzeFace, ERROR_TEXT } from '@/lib/analyze';
import { syncReminders } from '@/lib/notifications';
import { keepPhoto } from '@/lib/persist';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme';

const STEPS = ['Yüz noktaları bulunuyor…', 'Yüz oranları ölçülüyor…', 'Simetri hesaplanıyor…', 'Cilt inceleniyor…', 'Yüz şeklin belirleniyor…', 'Rutinin hazırlanıyor…'];
const SIZE = 220;

export default function Analyzing() {
  const { front: uri, side } = useLocalSearchParams<{ front: string; side?: string }>();
  const { addScan, profile, scans, settings } = useStore();
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const line = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(line, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(line, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    anim.start();
    const t = setInterval(() => setStep((s) => Math.min(s + 1, STEPS.length - 1)), 1100);
    return () => {
      anim.stop();
      clearInterval(t);
    };
  }, [line]);

  useEffect(() => {
    if (!uri) return;
    let cancelled = false;
    (async () => {
      const res = await analyzeFace(uri, side, profile);
      if (cancelled) return;
      if (!res.ok) {
        setError(res.message ?? ERROR_TEXT[res.error]);
        return;
      }
      const id = String(Date.now());
      const [photoUri, sideUri] = await Promise.all([keepPhoto(uri, `${id}-front`), side ? keepPhoto(side, `${id}-side`) : undefined]);
      if (cancelled) return;
      addScan({ id, createdAt: new Date().toISOString(), photoUri, sideUri, analysis: res.analysis, source: res.source });
      // İlk taramadan sonra hatırlatmalar için izin istenir.
      if (scans.length === 0) syncReminders(settings, true);
      // Sekmeler zaten yığındaysa onlara dön (yenisini açma); yoksa bu ekranın yerine aç.
      router.dismissTo('/results');
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uri]);

  const translateY = line.interpolate({ inputRange: [0, 1], outputRange: [0, SIZE - 4] });

  return (
    <Screen edges={['top', 'bottom']} style={s.root}>
      <View style={s.photoWrap}>
        {uri ? <Image source={{ uri }} style={s.photo} /> : null}
        {!error && <Animated.View style={[s.scanLine, { transform: [{ translateY }] }]} />}
      </View>

      {error ? (
        <View style={s.textBlock}>
          <Text style={s.title}>Analiz yapılamadı</Text>
          <Text style={s.sub}>{error}</Text>
          <Button label="Tekrar dene" onPress={() => router.replace('/scan')} style={{ marginTop: 12, alignSelf: 'stretch' }} />
        </View>
      ) : (
        <View style={s.textBlock}>
          <Text style={s.title}>Analiz ediliyor</Text>
          <Text style={s.sub}>{STEPS[step]}</Text>
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  photoWrap: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.card,
  },
  photo: { width: '100%', height: '100%' },
  scanLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  textBlock: { alignItems: 'center', gap: 8, marginTop: 36, width: '100%' },
  title: { fontFamily: fonts.display, fontSize: 26, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 22 },
});
