import { LinearGradient } from 'expo-linear-gradient';
import { Redirect, router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { IconChat, IconProgress, IconScan, IconToday } from '@/components/icons';
import { Button, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';
import { colors, fonts } from '@/theme';

const FEATURES = [
  { Icon: IconScan, text: '12 ölçümlü detaylı yüz analizi' },
  { Icon: IconToday, text: 'Sana özel sabah-akşam rutini' },
  { Icon: IconChat, text: 'Sorularını yanıtlayan AI koç' },
  { Icon: IconProgress, text: 'Önce/sonra karşılaştırmalı ilerleme' },
];

export default function Welcome() {
  const { latest, profile } = useStore();
  if (latest) return <Redirect href="/today" />;

  return (
    <Screen edges={['top', 'bottom']}>
      <LinearGradient
        colors={['rgba(46,242,166,0.16)', 'rgba(46,242,166,0)']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0.1 }}
        end={{ x: 0.5, y: 0.6 }}
      />
      <View style={s.container}>
        <View style={s.hero}>
          <View style={s.logo}>
            <Text style={s.logoText}>G</Text>
          </View>
          <Text style={s.title}>Glowr</Text>
          <Text style={s.tagline}>Yüzünü analiz et, sana özel rutinle en iyi haline ulaş.</Text>
        </View>

        <View style={{ gap: 14 }}>
          <View style={{ gap: 12, marginBottom: 8 }}>
            {FEATURES.map(({ Icon, text }) => (
              <View key={text} style={s.feature}>
                <Icon color={colors.primary} />
                <Text style={s.featureText}>{text}</Text>
              </View>
            ))}
          </View>

          <Text style={s.ageText}>18 yaş ve üzeri içindir. Puanlar eğlence ve kişisel gelişim amaçlıdır.</Text>

          <Button label="Hemen başla" onPress={() => router.push(profile ? '/scan' : '/onboarding')} />
        </View>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 28, paddingBottom: 24, justifyContent: 'space-between' },
  hero: { alignItems: 'center', gap: 14, paddingTop: 90 },
  logo: {
    width: 120,
    height: 120,
    borderRadius: 32,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.cardBorder,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    shadowColor: colors.primary,
    shadowOpacity: 0.35,
    shadowRadius: 30,
    shadowOffset: { width: 0, height: 0 },
  },
  logoText: {
    fontFamily: fonts.display,
    fontSize: 72,
    lineHeight: 80,
    color: colors.primary,
    textShadowColor: 'rgba(46,242,166,0.7)',
    textShadowRadius: 20,
  },
  title: { fontFamily: fonts.display, fontSize: 48, color: colors.text, letterSpacing: -1 },
  tagline: { fontFamily: fonts.body, fontSize: 18, lineHeight: 26, color: colors.muted, textAlign: 'center', maxWidth: 290 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureText: { fontFamily: fonts.bodyMedium, fontSize: 15, color: colors.textSoft },
  ageText: { fontFamily: fonts.body, fontSize: 12, lineHeight: 18, color: colors.faint, textAlign: 'center' },
});
