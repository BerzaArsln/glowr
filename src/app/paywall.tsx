import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconCheck, IconClose } from '@/components/icons';
import { Button, Screen } from '@/components/ui';
import { PRIVACY_URL, TERMS_URL } from '@/lib/links';
import { loadPlans, PLANS, purchase, purchasesLive, restore, type PlanId } from '@/lib/purchases';
import { useStore } from '@/lib/store';
import { colors, fonts, radius } from '@/theme';

const FEATURES = [
  '12 ölçümün tamamı ve detaylı açıklamaları',
  'AI koçla neredeyse sınırsız sohbet',
  'Yüz şekline uygun saç modeli ve ürün önerileri',
  'Sabah-akşam tam glow-up rutini',
  'Tüm ölçümlerde ilerleme grafiği ve karşılaştırma',
  'Tüm rehberler: akne, duruş, stil ve daha fazlası',
];

export default function Paywall() {
  const { setPro } = useStore();
  const [plan, setPlan] = useState<PlanId>('yearly');
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState(PLANS);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    loadPlans().then(setPlans);
  }, []);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/today'));

  const buy = async () => {
    setLoading(true);
    setNote(null);
    try {
      const outcome = await purchase(plan);
      if (outcome === 'success') {
        setPro(true);
        close();
      } else if (outcome === 'error') {
        setNote('Satın alma tamamlanamadı. Tekrar dene.');
      }
    } finally {
      setLoading(false);
    }
  };

  const onRestore = async () => {
    setNote(null);
    const found = await restore();
    if (found) {
      setPro(true);
      close();
    } else {
      setNote(found === false ? 'Bu hesapta geri yüklenecek bir abonelik bulunamadı.' : 'Geri yükleme şu an yapılamıyor.');
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <LinearGradient colors={['rgba(46,242,166,0.2)', 'rgba(46,242,166,0)']} style={s.glow} />
      <ScrollView contentContainerStyle={s.content}>
        <Pressable accessibilityLabel="Kapat" onPress={close} style={s.close}>
          <IconClose size={20} />
        </Pressable>

        <View style={{ gap: 10 }}>
          <Text style={s.badge}>GLOWR PRO</Text>
          <Text style={s.title}>Potansiyeline ulaşmanın en hızlı yolu</Text>
        </View>

        <View style={{ gap: 9 }}>
          {FEATURES.map((f) => (
            <View key={f} style={s.feature}>
              <IconCheck size={20} color={colors.primary} strokeWidth={2.5} />
              <Text style={s.featureText}>{f}</Text>
            </View>
          ))}
        </View>

        <View accessibilityRole="radiogroup" style={{ gap: 12 }}>
          {plans.map((p) => {
            const on = p.id === plan;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                  aria-checked={on}
                onPress={() => setPlan(p.id)}
                style={[s.plan, { borderColor: on ? colors.primary : colors.cardBorder }]}
              >
                <View style={[s.radio, on && s.radioOn]} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.planName}>{p.name}</Text>
                  <Text style={s.planSub}>{p.sub}</Text>
                </View>
                <Text style={s.planPrice}>{p.price}</Text>
                {p.badge && <Text style={s.planBadge}>{p.badge}</Text>}
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={s.footer}>
        {note && <Text style={s.note}>{note}</Text>}
        <Button label="Devam et" onPress={buy} loading={loading} />
        {!purchasesLive && <Text style={s.cancel}>Önizleme: ödeme alınmaz, Pro hemen açılır.</Text>}
        <Text style={s.cancel}>İstediğin zaman iptal edebilirsin. Abonelik, iptal edilmedikçe otomatik yenilenir.</Text>
        <View style={s.links}>
          <Text style={s.link} onPress={onRestore}>Geri yükle</Text>
          <Text style={s.link} onPress={() => Linking.openURL(TERMS_URL)}>Kullanım koşulları</Text>
          <Text style={s.link} onPress={() => Linking.openURL(PRIVACY_URL)}>Gizlilik</Text>
        </View>
      </View>
    </Screen>
  );
}

const s = StyleSheet.create({
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  content: { padding: 24, paddingTop: 12, gap: 18 },
  close: { alignSelf: 'flex-end', width: 44, height: 44, borderRadius: 22, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  badge: {
    alignSelf: 'flex-start',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(46,242,166,0.12)',
    color: colors.primary,
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    letterSpacing: 1.2,
    overflow: 'hidden',
  },
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 33, color: colors.text },
  feature: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  featureText: { flex: 1, fontFamily: fonts.bodyMedium, fontSize: 14, color: colors.text },
  plan: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    borderWidth: 2,
    backgroundColor: colors.card,
  },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#3A414B' },
  radioOn: { borderWidth: 7, borderColor: colors.primary, backgroundColor: colors.bg },
  planName: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  planSub: { fontFamily: fonts.body, fontSize: 13, color: colors.muted },
  planPrice: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  planBadge: {
    position: 'absolute',
    top: -11,
    right: 16,
    paddingVertical: 3,
    paddingHorizontal: 10,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    color: colors.onPrimary,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    overflow: 'hidden',
  },
  footer: { paddingHorizontal: 24, paddingBottom: 12, gap: 10 },
  cancel: { fontFamily: fonts.body, fontSize: 12, color: colors.faint, textAlign: 'center' },
  note: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.flame, textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', gap: 18 },
  link: { fontFamily: fonts.body, fontSize: 12, color: colors.muted, paddingVertical: 6 },
});
