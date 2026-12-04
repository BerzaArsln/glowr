import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { Image, PanResponder, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { IconChevron, IconLock, IconPlus } from '@/components/icons';
import { Button, Card, Chip, Screen, SectionLabel, styles as ui } from '@/components/ui';
import { dayKey, useStore } from '@/lib/store';
import { FREE_METRICS, METRIC_ORDER, metricLabel, WATER_GOAL, type MetricKey, type Scan } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

type Series = 'overall' | MetricKey;

const CHART_H = 130;
const MIN = 40;

const pick = (scan: Scan, key: Series): number | undefined =>
  key === 'overall' ? scan.analysis.overall : scan.analysis.metrics[key]?.score;

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' });

/** Önce/sonra fotoğrafını sürükleyerek karşılaştırma. */
function CompareSlider({ before, after }: { before: Scan; after: Scan }) {
  const [width, setWidth] = useState(0);
  const [pos, setPos] = useState(0.5);
  const widthRef = useRef(0);
  const posRef = useRef(0.5);
  const startRef = useRef(0.5);

  const move = (p: number) => {
    const v = Math.max(0.02, Math.min(0.98, p));
    posRef.current = v;
    setPos(v);
  };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: () => {
          startRef.current = posRef.current;
        },
        onPanResponderMove: (_e, g) => {
          if (widthRef.current) move(startRef.current + g.dx / widthRef.current);
        },
      }),
    [],
  );

  const x = width * pos;
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel="Önce ve sonra karşılaştırması"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(pos * 100) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) => move(posRef.current + (e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1))}
      onLayout={(e) => {
        widthRef.current = e.nativeEvent.layout.width;
        setWidth(e.nativeEvent.layout.width);
      }}
      style={s.compare}
      {...pan.panHandlers}
    >
      <Image source={{ uri: after.photoUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      <View style={[s.clip, { width: x }]}>
        <Image source={{ uri: before.photoUri }} style={{ width, height: '100%' }} resizeMode="cover" />
      </View>
      <View pointerEvents="none" style={[s.handleLine, { left: x - 1 }]} />
      <View pointerEvents="none" style={[s.knob, { left: x - 18 }]}>
        <Text style={s.knobText}>‹ ›</Text>
      </View>
      <View pointerEvents="none" style={[s.tag, { left: 10 }]}>
        <Text style={s.tagText}>Önce · {shortDate(before.createdAt)}</Text>
      </View>
      <View pointerEvents="none" style={[s.tag, { right: 10 }]}>
        <Text style={[s.tagText, { color: colors.primary }]}>Sonra · {shortDate(after.createdAt)}</Text>
      </View>
    </View>
  );
}

function Calendar() {
  const { done, taskCount, completeDayKeys } = useStore();
  const days = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (27 - i));
    return dayKey(d);
  });
  const today = dayKey();
  return (
    <Card style={{ gap: 12 }}>
      <View style={s.calendar}>
        {days.map((k) => {
          const full = completeDayKeys.has(k);
          const some = !full && taskCount > 0 && (done[k] ?? []).some((i) => i < taskCount);
          return (
            <View
              key={k}
              accessibilityLabel={`${k} ${full ? 'tamamlandı' : some ? 'kısmen' : 'yapılmadı'}`}
              style={[
                s.cell,
                full && { backgroundColor: colors.primary },
                some && { backgroundColor: 'rgba(46,242,166,0.3)' },
                k === today && { borderWidth: 2, borderColor: colors.text },
              ]}
            />
          );
        })}
      </View>
      <View style={s.legend}>
        <View style={[s.legendDot, { backgroundColor: colors.primary }]} />
        <Text style={ui.muted}>Tamamlandı</Text>
        <View style={[s.legendDot, { backgroundColor: 'rgba(46,242,166,0.3)' }]} />
        <Text style={ui.muted}>Kısmen</Text>
      </View>
    </Card>
  );
}

function HabitWeek() {
  const { habits } = useStore();
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return { key: dayKey(d), label: d.toLocaleDateString('tr-TR', { weekday: 'short' }) };
  });
  return (
    <Card style={{ gap: 12 }}>
      <View style={s.habitRow}>
        {days.map(({ key, label }) => {
          const h = habits[key];
          const water = Math.min(1, (h?.water ?? 0) / WATER_GOAL);
          return (
            <View key={key} style={s.habitCol}>
              <View style={s.habitTrack}>
                <View style={[s.habitFill, { height: `${water * 100}%` }]} />
              </View>
              <Text style={s.habitSleep}>{h?.sleep ? `${h.sleep}s` : '–'}</Text>
              <Text style={s.habitDay}>{label}</Text>
            </View>
          );
        })}
      </View>
      <Text style={ui.muted}>Çubuk: su hedefi · alttaki sayı: uyku saati</Text>
    </Card>
  );
}

export default function Progress() {
  const { scans, isPro, profile, bestStreak, completeDayKeys } = useStore();
  const [series, setSeries] = useState<Series>('overall');
  const [baseline, setBaseline] = useState<'first' | 'previous'>('first');

  if (scans.length === 0) {
    return (
      <Screen style={s.empty}>
        <Text style={ui.h1}>İlerlemen burada</Text>
        <Text style={[ui.body, { textAlign: 'center' }]}>Her hafta bir tarama yap, gelişimini grafikte gör.</Text>
        <Button label="Taramaya başla" onPress={() => router.push('/scan')} style={{ alignSelf: 'stretch' }} />
      </Screen>
    );
  }

  const latest = scans[0];
  const first = scans[scans.length - 1];
  const base = baseline === 'first' ? first : (scans[1] ?? first);
  const available: Series[] = ['overall', ...METRIC_ORDER.filter((k) => scans.some((x) => x.analysis.metrics[k]))];
  const locked = series !== 'overall' && !isPro && !FREE_METRICS.includes(series);

  const history = [...scans]
    .reverse()
    .map((scan) => ({ scan, v: pick(scan, series) }))
    .filter((h): h is { scan: Scan; v: number } => typeof h.v === 'number')
    .slice(-6);
  const current = history[history.length - 1]?.v ?? 0;
  const gain = current - (history[0]?.v ?? current);
  const totalGain = latest.analysis.overall - first.analysis.overall;

  const deltas = METRIC_ORDER.map((k) => ({ k, now: latest.analysis.metrics[k]?.score, then: base.analysis.metrics[k]?.score }))
    .filter((d): d is { k: MetricKey; now: number; then: number } => typeof d.now === 'number' && typeof d.then === 'number')
    .sort((a, b) => b.now - b.then - (a.now - a.then));

  const label = (k: Series) => (k === 'overall' ? 'Genel' : metricLabel(k, profile?.gender));

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={ui.h1}>İlerlemen</Text>

        <View style={s.stats}>
          <Card style={s.stat}>
            <Text style={s.statValue}>{scans.length}</Text>
            <Text style={ui.muted}>tarama</Text>
          </Card>
          <Card style={s.stat}>
            <Text style={[s.statValue, { color: totalGain >= 0 ? colors.primary : colors.danger }]}>
              {totalGain >= 0 ? '+' : ''}
              {totalGain}
            </Text>
            <Text style={ui.muted}>genel puan</Text>
          </Card>
          <Card style={s.stat}>
            <Text style={s.statValue}>{bestStreak}</Text>
            <Text style={ui.muted}>en uzun seri</Text>
          </Card>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {available.map((k) => (
            <Chip key={k} label={label(k)} on={k === series} onPress={() => setSeries(k)} />
          ))}
        </ScrollView>

        <Card style={{ gap: 16 }}>
          {locked ? (
            <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={s.lockedChart}>
              <IconLock size={22} color={colors.primary} />
              <Text style={s.lockText}>{label(series)} grafiği Pro'da</Text>
            </Pressable>
          ) : (
            <>
              <View style={s.chartHeader}>
                <Text style={s.current}>{current}</Text>
                <Text style={[s.gain, gain < 0 && { color: colors.danger }]}>
                  {gain >= 0 ? '+' : ''}
                  {gain} puan · {history.length} tarama
                </Text>
              </View>
              <View style={s.chart}>
                {history.map(({ scan, v }, i) => {
                  const h = Math.max(6, ((v - MIN) / (100 - MIN)) * CHART_H);
                  const isLast = i === history.length - 1;
                  return (
                    <View key={scan.id} style={s.barCol}>
                      <Text style={s.barValue}>{v}</Text>
                      {isLast ? (
                        <LinearGradient colors={[colors.accent, colors.primary]} style={[s.bar, { height: h }]} />
                      ) : (
                        <View style={[s.bar, { height: h, backgroundColor: colors.track }]} />
                      )}
                      <Text style={s.barLabel}>{shortDate(scan.createdAt)}</Text>
                    </View>
                  );
                })}
              </View>
            </>
          )}
        </Card>

        <SectionLabel>Önce / sonra</SectionLabel>
        {scans.length > 1 ? (
          <>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label="İlk taramaya göre" on={baseline === 'first'} onPress={() => setBaseline('first')} />
              <Chip label="Önceki taramaya göre" on={baseline === 'previous'} onPress={() => setBaseline('previous')} />
            </View>
            <CompareSlider before={base} after={latest} />
            <Text style={[ui.muted, { textAlign: 'center' }]}>Karşılaştırmak için çizgiyi sağa sola sürükle.</Text>
          </>
        ) : (
          <Card style={{ alignItems: 'center', gap: 6 }}>
            <Text style={s.recTitle}>İkinci taramandan sonra açılır</Text>
            <Text style={[ui.muted, { textAlign: 'center' }]}>Bir hafta sonra aynı ışıkta yeni fotoğraf çek, farkı yan yana gör.</Text>
          </Card>
        )}

        {scans.length > 1 && (
          <>
            <SectionLabel>Ölçüm değişimleri</SectionLabel>
            <Card style={{ gap: 2 }}>
              {deltas.map(({ k, now, then }, i) => {
                const lockedRow = !isPro && !FREE_METRICS.includes(k);
                const d = now - then;
                return (
                  <View key={k} style={[s.deltaRow, i < deltas.length - 1 && s.rowBorder]}>
                    <Text style={[s.deltaLabel, { flex: 1 }]}>{metricLabel(k, profile?.gender)}</Text>
                    {lockedRow ? (
                      <IconLock size={16} color={colors.faint} />
                    ) : (
                      <>
                        <Text style={ui.muted}>
                          {then} → {now}
                        </Text>
                        <Text style={[s.deltaValue, { color: d > 0 ? colors.primary : d < 0 ? colors.danger : colors.muted }]}>
                          {d > 0 ? '+' : ''}
                          {d}
                        </Text>
                      </>
                    )}
                  </View>
                );
              })}
            </Card>
          </>
        )}

        <SectionLabel>{`Son 28 gün · ${completeDayKeys.size} tam gün`}</SectionLabel>
        <Calendar />

        <SectionLabel>Bu hafta su ve uyku</SectionLabel>
        <HabitWeek />

        <SectionLabel>Tüm taramalar</SectionLabel>
        <Card style={{ gap: 2, paddingVertical: 6 }}>
          {scans.map((scan, i) => (
            <Pressable
              key={scan.id}
              accessibilityRole="button"
              onPress={() => router.push({ pathname: '/history/[id]', params: { id: scan.id } })}
              style={[s.histRow, i < scans.length - 1 && s.rowBorder]}
            >
              <Image source={{ uri: scan.photoUri }} style={s.histImg} />
              <View style={{ flex: 1 }}>
                <Text style={s.recTitle}>{new Date(scan.createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
                <Text style={ui.muted}>
                  Genel {scan.analysis.overall} · Potansiyel {scan.analysis.potential}
                </Text>
              </View>
              <IconChevron size={18} color={colors.faint} />
            </Pressable>
          ))}
        </Card>

        <Button label="Bu haftanın fotoğrafını çek" icon={<IconPlus size={18} color={colors.onPrimary} />} onPress={() => router.push('/scan')} />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  empty: { alignItems: 'center', justifyContent: 'center', gap: 14, padding: 28 },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, padding: 14, gap: 2, alignItems: 'center' },
  statValue: { fontFamily: fonts.display, fontSize: 26, color: colors.text },
  chartHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' },
  current: { fontFamily: fonts.display, fontSize: 40, color: colors.text },
  gain: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.primary },
  chart: { flexDirection: 'row', gap: 12, alignItems: 'flex-end', height: CHART_H + 44 },
  barCol: { flex: 1, alignItems: 'center', gap: 6, maxWidth: 64 },
  bar: { width: '100%', borderTopLeftRadius: 10, borderTopRightRadius: 10, borderBottomLeftRadius: 4, borderBottomRightRadius: 4 },
  barValue: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.textSoft },
  barLabel: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  lockedChart: { height: CHART_H, alignItems: 'center', justifyContent: 'center', gap: 10 },
  lockText: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.text },
  compare: { height: 320, borderRadius: 20, overflow: 'hidden', backgroundColor: colors.card },
  clip: { position: 'absolute', top: 0, bottom: 0, left: 0, overflow: 'hidden' },
  handleLine: { position: 'absolute', top: 0, bottom: 0, width: 2, backgroundColor: colors.primary },
  knob: {
    position: 'absolute',
    top: '50%',
    marginTop: -18,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  knobText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.onPrimary },
  tag: { position: 'absolute', bottom: 10, paddingVertical: 5, paddingHorizontal: 10, borderRadius: radius.pill, backgroundColor: 'rgba(11,13,16,0.8)' },
  tagText: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.textSoft },
  recTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  deltaRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 11 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: colors.divider },
  deltaLabel: { fontFamily: fonts.bodySemi, fontSize: 14, color: colors.text },
  deltaValue: { fontFamily: fonts.bodyBold, fontSize: 14, width: 36, textAlign: 'right' },
  calendar: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  cell: { width: '12.4%', aspectRatio: 1, borderRadius: 8, backgroundColor: colors.track },
  legend: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 12, height: 12, borderRadius: 4, marginLeft: 6 },
  habitRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  habitCol: { flex: 1, alignItems: 'center', gap: 6 },
  habitTrack: { width: '100%', maxWidth: 28, height: 80, borderRadius: 8, backgroundColor: colors.track, justifyContent: 'flex-end', overflow: 'hidden' },
  habitFill: { width: '100%', backgroundColor: colors.accent, borderRadius: 8 },
  habitSleep: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.textSoft },
  habitDay: { fontFamily: fonts.body, fontSize: 11, color: colors.muted },
  histRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 },
  histImg: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.track },
});
