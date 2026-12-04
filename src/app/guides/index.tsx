import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconCheck, IconLock } from '@/components/icons';
import { Chip, Screen, TopBar, styles as ui } from '@/components/ui';
import { GUIDES, type Guide } from '@/lib/content';
import { useStore } from '@/lib/store';
import { colors, fonts, radius } from '@/theme';

const CATEGORIES = ['Tümü', ...Array.from(new Set(GUIDES.map((g) => g.category)))] as const;

export default function Guides() {
  const { isPro, readGuides } = useStore();
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>('Tümü');
  const list = GUIDES.filter((g) => cat === 'Tümü' || g.category === cat);

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar title="Rehber" />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={ui.body}>Kısa ve uygulanabilir yazılar. Her biri birkaç dakikada okunur.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {CATEGORIES.map((c) => (
            <Chip key={c} label={c} on={c === cat} onPress={() => setCat(c)} />
          ))}
        </ScrollView>
        {list.map((g: Guide) => {
          const locked = !g.free && !isPro;
          const read = readGuides.includes(g.id);
          return (
            <Pressable
              key={g.id}
              accessibilityRole="button"
              accessibilityLabel={`${g.title}${locked ? ', Pro' : ''}${read ? ', okundu' : ''}`}
              onPress={() => router.push({ pathname: '/guides/[id]', params: { id: g.id } })}
              style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
            >
              <View style={{ flex: 1, gap: 4 }}>
                <Text style={s.cat}>
                  {g.category} · {g.minutes} dk
                </Text>
                <Text style={s.title}>{g.title}</Text>
                <Text style={ui.muted} numberOfLines={2}>
                  {g.intro}
                </Text>
              </View>
              {locked ? (
                <View style={s.mark}>
                  <IconLock size={16} color={colors.primary} />
                </View>
              ) : read ? (
                <View style={[s.mark, { backgroundColor: colors.primary }]}>
                  <IconCheck size={16} color={colors.onPrimary} strokeWidth={3} />
                </View>
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 12, paddingBottom: 40 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.xl, backgroundColor: colors.card },
  cat: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.8 },
  title: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  mark: { width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(46,242,166,0.1)', alignItems: 'center', justifyContent: 'center' },
});
