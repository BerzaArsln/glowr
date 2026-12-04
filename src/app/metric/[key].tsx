import { router, useLocalSearchParams } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconBack, IconChat, IconCheck } from '@/components/icons';
import { Button, Card, ScoreBar, Screen, SectionLabel, styles as ui } from '@/components/ui';
import { useStore } from '@/lib/store';
import { METRIC_ORDER, metricLabel, TIME_LABELS, type MetricKey } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

function level(score: number): { text: string; color: string } {
  if (score >= 85) return { text: 'Çok güçlü', color: colors.primary };
  if (score >= 75) return { text: 'Ortalamanın üstünde', color: colors.primary };
  if (score >= 62) return { text: 'Ortalama', color: colors.accent };
  return { text: 'Gelişime açık', color: colors.flame };
}

export default function MetricDetail() {
  const { key, scan: scanId } = useLocalSearchParams<{ key: string; scan?: string }>();
  const { latest: newest, scans, profile } = useStore();
  const latest = scans.find((x) => x.id === scanId) ?? newest;
  const k = (METRIC_ORDER as string[]).includes(key ?? '') ? (key as MetricKey) : null;
  const metric = k && latest ? latest.analysis.metrics[k] : null;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/results'));

  if (!k || !metric || !latest) {
    return (
      <Screen style={{ alignItems: 'center', justifyContent: 'center', padding: 28 }}>
        <Text style={ui.body}>Bu ölçüm bulunamadı.</Text>
      </Screen>
    );
  }

  const lv = level(metric.score);
  const tasks = latest.analysis.tasks.filter((t) => t.area === k);
  const history = [...scans]
    .reverse()
    .map((s) => ({ id: s.id, date: s.createdAt, score: s.analysis.metrics[k]?.score }))
    .filter((h): h is { id: string; date: string; score: number } => typeof h.score === 'number')
    .slice(-6);

  return (
    <Screen edges={['top', 'bottom']}>
      <View style={s.header}>
        <Pressable accessibilityLabel="Geri" onPress={close} style={s.iconBtn}>
          <IconBack />
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={ui.h1}>{metricLabel(k, profile?.gender)}</Text>

        <Card style={{ gap: 12 }}>
          <View style={s.scoreRow}>
            <Text style={s.score}>{metric.score}</Text>
            <Text style={[s.level, { color: lv.color }]}>{lv.text}</Text>
          </View>
          <ScoreBar value={metric.score} height={8} />
        </Card>

        <SectionLabel>Neden bu puan?</SectionLabel>
        <Text style={ui.body}>{metric.note}</Text>

        <SectionLabel>Nasıl geliştirirsin?</SectionLabel>
        <Card style={s.tipCard}>
          <Text style={[ui.body, { color: colors.text }]}>{metric.tip}</Text>
        </Card>

        {tasks.length > 0 && (
          <>
            <SectionLabel>Rutinindeki ilgili görevler</SectionLabel>
            <View style={{ gap: 8 }}>
              {tasks.map((t) => (
                <View key={t.title} style={s.task}>
                  <IconCheck size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <Text style={s.taskTitle}>{t.title}</Text>
                    <Text style={ui.muted}>
                      {TIME_LABELS[t.time]} · {t.detail}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </>
        )}

        <Button
          label="Koça sor"
          variant="ghost"
          icon={<IconChat size={18} color={colors.text} />}
          onPress={() =>
            router.push({
              pathname: '/coach',
              params: { q: `${metricLabel(k, profile?.gender)} puanım ${metric.score}. Bunu geliştirmek için adım adım ne yapmalıyım?` },
            })
          }
        />

        {history.length > 1 && (
          <>
            <SectionLabel>Geçmiş</SectionLabel>
            <Card style={{ gap: 10 }}>
              {history.map((h) => (
                <View key={h.id} style={s.histRow}>
                  <Text style={[ui.muted, { width: 64 }]}>
                    {new Date(h.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' })}
                  </Text>
                  <View style={{ flex: 1 }}>
                    <ScoreBar value={h.score} />
                  </View>
                  <Text style={s.histScore}>{h.score}</Text>
                </View>
              ))}
            </Card>
          </>
        )}
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingVertical: 8 },
  iconBtn: { width: 44, height: 44, borderRadius: radius.md, backgroundColor: colors.card, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 20, paddingTop: 4, gap: 14, paddingBottom: 40 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  score: { fontFamily: fonts.display, fontSize: 56, color: colors.text },
  level: { fontFamily: fonts.bodyBold, fontSize: 15 },
  tipCard: { borderWidth: 1, borderColor: 'rgba(46,242,166,0.35)', backgroundColor: 'rgba(46,242,166,0.06)' },
  task: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: radius.lg, backgroundColor: colors.card },
  taskTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  histScore: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text, width: 28, textAlign: 'right' },
});
