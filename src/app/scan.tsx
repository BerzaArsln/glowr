import { CameraView, useCameraPermissions, type CameraType } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { IconBack, IconFlip, IconGallery } from '@/components/icons';
import { Button, Screen } from '@/components/ui';
import { colors, fonts, radius } from '@/theme';

const COPY = {
  front: {
    title: 'Önden fotoğraf',
    hint: 'Yüzünü çerçevenin içine ortala',
    tips: ['Aydınlık bir ortamda, ışık yüzüne gelsin', 'Gözlük ve şapka olmasın', 'Nötr ifade, telefon göz hizasında'],
  },
  side: {
    title: 'Yandan fotoğraf',
    hint: 'Başını 90° sağa çevir, profilin görünsün',
    tips: ['Çene, burun ve boyun çizgin görünsün', 'Saçını kulağının arkasına al', 'Bu adım isteğe bağlı: yan profil puanı için'],
  },
} as const;

export default function ScanScreen() {
  const params = useLocalSearchParams<{ step?: string; front?: string }>();
  const step = params.step === 'side' && params.front ? 'side' : 'front';
  const copy = COPY[step];
  const [permission, requestPermission] = useCameraPermissions();
  const [facing, setFacing] = useState<CameraType>('front');
  const [busy, setBusy] = useState(false);
  const camera = useRef<CameraView>(null);

  // Önden fotoğraftan sonra yandan fotoğrafa geçilir; yandan adımı atlanabilir.
  const goAnalyze = (uri: string) => {
    if (step === 'front') router.replace({ pathname: '/scan', params: { step: 'side', front: uri } });
    else router.replace({ pathname: '/analyzing', params: { front: params.front!, side: uri } });
  };
  const skipSide = () => router.replace({ pathname: '/analyzing', params: { front: params.front! } });

  const capture = async () => {
    if (!camera.current || busy) return;
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    try {
      const photo = await camera.current.takePictureAsync({ quality: 0.9 });
      if (photo?.uri) goAnalyze(photo.uri);
    } finally {
      setBusy(false);
    }
  };

  const pickFromGallery = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.9 });
    if (!res.canceled && res.assets[0]) goAnalyze(res.assets[0].uri);
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={s.header}>
        <Pressable accessibilityLabel="Geri" onPress={close} style={s.iconBtn}>
          <IconBack />
        </Pressable>
        <View style={{ alignItems: 'center' }}>
          <Text style={s.headerTitle}>{copy.title}</Text>
          <Text style={s.stepText}>Adım {step === 'front' ? 1 : 2} / 2</Text>
        </View>
        {step === 'side' ? (
          <Pressable accessibilityRole="button" onPress={skipSide} style={s.skip}>
            <Text style={s.skipText}>Atla</Text>
          </Pressable>
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>

      <View style={s.viewfinder}>
        {permission?.granted ? (
          <CameraView ref={camera} style={StyleSheet.absoluteFill} facing={facing} mirror={facing === 'front'} />
        ) : (
          <View style={s.permission}>
            <Text style={s.permissionText}>Yüzünü analiz edebilmemiz için kamera iznine ihtiyacımız var.</Text>
            <Button label="Kameraya izin ver" onPress={requestPermission} />
            <Button label="Galeriden fotoğraf seç" variant="ghost" onPress={pickFromGallery} />
          </View>
        )}
        {permission?.granted && (
          <>
            <View pointerEvents="none" style={s.ovalWrap}>
              <View style={[s.oval, step === 'side' && { width: '56%' }]} />
            </View>
            <View pointerEvents="none" style={s.hint}>
              <Text style={s.hintText}>{copy.hint}</Text>
            </View>
          </>
        )}
      </View>

      <View style={s.tips}>
        {copy.tips.map((t) => (
          <View key={t} style={s.tipRow}>
            <View style={s.dot} />
            <Text style={s.tipText}>{t}</Text>
          </View>
        ))}
      </View>

      <View style={s.controls}>
        <Pressable accessibilityLabel="Galeriden seç" onPress={pickFromGallery} style={s.sideBtn}>
          <IconGallery />
        </Pressable>
        <Pressable
          accessibilityLabel="Fotoğraf çek ve analiz et"
          onPress={capture}
          disabled={!permission?.granted || busy}
          style={({ pressed }) => [s.shutter, pressed && { transform: [{ scale: 0.95 }] }]}
        >
          <View style={s.shutterInner} />
        </Pressable>
        <Pressable
          accessibilityLabel="Kamerayı çevir"
          onPress={() => setFacing((f) => (f === 'front' ? 'back' : 'front'))}
          style={s.sideBtn}
        >
          <IconFlip />
        </Pressable>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 8 },
  headerTitle: { fontFamily: fonts.displayMedium, fontSize: 20, color: colors.text },
  stepText: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, marginTop: 2 },
  skip: { minWidth: 44, height: 44, paddingHorizontal: 10, alignItems: 'center', justifyContent: 'center' },
  skipText: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.primary },
  iconBtn: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  viewfinder: {
    flex: 1,
    marginHorizontal: 20,
    marginTop: 8,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: '#121519',
    borderWidth: 1,
    borderColor: '#22272E',
  },
  permission: { flex: 1, alignItems: 'stretch', justifyContent: 'center', padding: 24, gap: 16 },
  permissionText: { fontFamily: fonts.body, fontSize: 15, color: colors.textSoft, textAlign: 'center', lineHeight: 22 },
  ovalWrap: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  oval: {
    width: '62%',
    aspectRatio: 0.73,
    borderRadius: 999,
    borderWidth: 3,
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },
  hint: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    padding: 12,
    borderRadius: radius.md,
    backgroundColor: 'rgba(11,13,16,0.85)',
  },
  hintText: { fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.textSoft, textAlign: 'center' },
  tips: { paddingHorizontal: 24, paddingTop: 18, gap: 8 },
  tipRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary },
  tipText: { fontFamily: fonts.body, fontSize: 14, color: colors.muted },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, paddingVertical: 20 },
  sideBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutter: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 4,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterInner: { width: 64, height: 64, borderRadius: 32, backgroundColor: colors.primary },
});
