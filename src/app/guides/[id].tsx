import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconChat, IconLock } from '@/components/icons';
import { Button, Card, Screen, TopBar, styles as ui } from '@/components/ui';
import { GUIDES } from '@/lib/content';
import { useStore } from '@/lib/store';
import { colors, fonts, radius } from '@/theme';

export default function GuideDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isPro, markGuideRead } = useStore();
  const guide = GUIDES.find((g) => g.id === id);
  const locked = !!guide && !guide.free && !isPro;

  useEffect(() => {
    if (guide && !locked) markGuideRead(guide.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guide?.id, locked]);

  if (!guide) {
    return (
      <Screen edges={['top', 'bottom']}>
        <TopBar fallback="/guides" />
        <Text style={[ui.body, { padding: 20 }]}>Bu yazı bulunamadı.</Text>
      </Screen>
    );
  }

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar fallback="/guides" />
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.cat}>
          {guide.category} · {guide.minutes} dk okuma
        </Text>
        <Text style={ui.h1}>{guide.title}</Text>
        <Text style={[ui.body, { fontSize: 16, lineHeight: 24 }]}>{guide.intro}</Text>

        {locked ? (
          <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={s.lock}>
            <IconLock size={22} color={colors.primary} />
            <Text style={s.lockText}>Bu rehberin devamı Pro'da</Text>
            <Text style={s.pro}>PRO</Text>
          </Pressable>
        ) : (
          guide.sections.map((sec) => (
            <View key={sec.heading} style={{ gap: 8 }}>
              <Text style={s.heading}>{sec.heading}</Text>
              {sec.body ? <Text style={ui.body}>{sec.body}</Text> : null}
              {sec.bullets?.map((b) => (
                <View key={b} style={s.bullet}>
                  <View style={s.dot} />
                  <Text style={[ui.body, { flex: 1 }]}>{b}</Text>
                </View>
              ))}
            </View>
          ))
        )}

        <Card style={{ gap: 10 }}>
          <Text style={s.heading}>Sorun mu var?</Text>
          <Text style={ui.muted}>Bu konuyu kendi durumuna göre koçuna sorabilirsin.</Text>
          <Button
            label="Koça sor"
            variant="ghost"
            icon={<IconChat size={18} color={colors.text} />}
            onPress={() => router.push({ pathname: '/coach', params: { q: `"${guide.title}" konusunda bana özel ne önerirsin?` } })}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 16, paddingBottom: 40 },
  cat: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.8 },
  heading: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.text },
  bullet: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.primary, marginTop: 8 },
  lock: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 18,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(46,242,166,0.4)',
    backgroundColor: 'rgba(46,242,166,0.06)',
  },
  lockText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  pro: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.primary },
});
