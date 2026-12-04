import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconBack, IconCheck } from '@/components/icons';
import { Button, Screen } from '@/components/ui';
import { useStore } from '@/lib/store';
import type { Profile } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

type Answers = Partial<Profile> & { underage?: boolean };

type Step = {
  key: keyof Profile;
  title: string;
  sub?: string;
  multi?: boolean;
  options: { value: string; label: string }[];
};

const STEPS: Step[] = [
  {
    key: 'gender',
    title: 'Cinsiyetin ne?',
    sub: 'Puanlar ve öneriler buna göre ayarlanır.',
    options: [
      { value: 'male', label: 'Erkek' },
      { value: 'female', label: 'Kadın' },
    ],
  },
  {
    key: 'age',
    title: 'Kaç yaşındasın?',
    options: [
      { value: 'under18', label: "18'den küçüğüm" },
      { value: '18-24', label: '18 – 24' },
      { value: '25-34', label: '25 – 34' },
      { value: '35-44', label: '35 – 44' },
      { value: '45+', label: '45 ve üzeri' },
    ],
  },
  {
    key: 'goals',
    title: 'Neyi geliştirmek istiyorsun?',
    sub: 'Birden fazla seçebilirsin.',
    multi: true,
    options: [
      { value: 'skin', label: 'Cildimi' },
      { value: 'jawline', label: 'Yüz hatlarımı' },
      { value: 'hair', label: 'Saçımı' },
      { value: 'style', label: 'Stilimi' },
      { value: 'overall', label: 'Genel görünümümü' },
    ],
  },
  {
    key: 'skincare',
    title: 'Cilt bakımı yapıyor musun?',
    options: [
      { value: 'none', label: 'Hiç yapmıyorum' },
      { value: 'sometimes', label: 'Ara sıra' },
      { value: 'daily', label: 'Her gün' },
    ],
  },
  {
    key: 'sleep',
    title: 'Gecede kaç saat uyuyorsun?',
    options: [
      { value: '<6', label: '6 saatten az' },
      { value: '6-7', label: '6 – 7 saat' },
      { value: '7-8', label: '7 – 8 saat' },
      { value: '8+', label: '8 saatten fazla' },
    ],
  },
  {
    key: 'water',
    title: 'Günde ne kadar su içiyorsun?',
    options: [
      { value: 'low', label: '1 litreden az' },
      { value: 'mid', label: '1 – 2 litre' },
      { value: 'high', label: '2 litreden fazla' },
    ],
  },
];

export default function Onboarding() {
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const { setProfile, profile } = useStore();
  const editing = edit === '1' && !!profile;
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Answers>(editing && profile ? { ...profile } : { goals: [] });

  if (answers.underage) {
    return (
      <Screen edges={['top', 'bottom']} style={s.blocked}>
        <Text style={s.title}>Glowr 18 yaş ve üzeri içindir</Text>
        <Text style={[s.sub, { textAlign: 'center' }]}>
          Yüz analizi ve puanlama yetişkinler için tasarlandı. İlginiz için teşekkürler.
        </Text>
        <Button label="Geri dön" variant="ghost" onPress={() => router.replace('/')} style={{ alignSelf: 'stretch' }} />
      </Screen>
    );
  }

  const step = STEPS[i];
  const value = answers[step.key];
  const selected = (v: string) => (step.multi ? (value as string[] | undefined)?.includes(v) : value === v);

  const next = (a: Answers) => {
    if (i < STEPS.length - 1) {
      setI(i + 1);
      return;
    }
    setProfile(a as Profile);
    if (editing) router.back();
    else router.replace('/scan');
  };

  const pick = (v: string) => {
    if (step.key === 'age' && v === 'under18') {
      setAnswers({ ...answers, underage: true });
      return;
    }
    if (step.multi) {
      const cur = (value as string[]) ?? [];
      setAnswers({ ...answers, [step.key]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] });
      return;
    }
    const a = { ...answers, [step.key]: v };
    setAnswers(a);
    setTimeout(() => next(a), 180);
  };

  const back = () => (i > 0 ? setI(i - 1) : router.canGoBack() ? router.back() : router.replace('/'));
  const canContinue = step.multi ? ((value as string[]) ?? []).length > 0 : !!value;

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={s.top}>
        <Pressable accessibilityLabel="Geri" onPress={back} style={s.iconBtn}>
          <IconBack />
        </Pressable>
        <View style={s.progress}>
          <View style={[s.progressFill, { width: `${((i + 1) / STEPS.length) * 100}%` }]} />
        </View>
        <Text style={s.count}>
          {i + 1}/{STEPS.length}
        </Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>{step.title}</Text>
        {step.sub && <Text style={s.sub}>{step.sub}</Text>}
        <View style={{ gap: 12, marginTop: 12 }}>
          {step.options.map((o) => {
            const on = !!selected(o.value);
            return (
              <Pressable
                key={o.value}
                accessibilityRole={step.multi ? 'checkbox' : 'radio'}
                accessibilityState={{ checked: on }}
                  aria-checked={on}
                onPress={() => pick(o.value)}
                style={[s.option, on && s.optionOn]}
              >
                <Text style={[s.optionText, on && { color: colors.text }]}>{o.label}</Text>
                <View style={[s.mark, step.multi ? { borderRadius: 7 } : null, on && s.markOn]}>
                  {on && <IconCheck size={14} color={colors.onPrimary} strokeWidth={3} />}
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {step.multi && (
        <View style={s.footer}>
          <Button label="Devam et" disabled={!canContinue} onPress={() => next(answers)} />
        </View>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  progress: { flex: 1, height: 6, borderRadius: 3, backgroundColor: colors.track, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: colors.primary, borderRadius: 3 },
  count: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.muted, minWidth: 28, textAlign: 'right' },
  content: { padding: 24, gap: 6 },
  title: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, color: colors.text },
  sub: { fontFamily: fonts.body, fontSize: 15, color: colors.muted, lineHeight: 22 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60,
    paddingHorizontal: 18,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.card,
  },
  optionOn: { borderColor: colors.primary, backgroundColor: 'rgba(46,242,166,0.08)' },
  optionText: { fontFamily: fonts.bodySemi, fontSize: 16, color: colors.textSoft },
  mark: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: '#3A414B', alignItems: 'center', justifyContent: 'center' },
  markOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  footer: { paddingHorizontal: 24, paddingBottom: 12 },
  blocked: { alignItems: 'center', justifyContent: 'center', gap: 16, padding: 28 },
});
