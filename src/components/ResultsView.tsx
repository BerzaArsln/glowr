import { router } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useRef, type ComponentRef, type ReactNode } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { IconChat, IconLock, IconPerson, IconPlus, IconShare } from '@/components/icons';
import { Button, Card, ScoreBar, SectionLabel, styles as ui } from '@/components/ui';
import { useStore } from '@/lib/store';
import { FREE_METRICS, METRIC_ORDER, metricLabel, type Metric, type MetricKey, type Scan } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

function ProLock({ children, locked, label }: { children: ReactNode; locked: boolean; label: string }) {
  if (!locked) return <>{children}</>;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={() => router.push('/paywall')} style={s.lockBox}>
      <IconLock size={20} color={colors.primary} />
      <Text style={s.lockText}>{label}</Text>
      <Text style={s.proBadge}>PRO</Text>
    </Pressable>
  );
}

function TraitRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={s.traitRow}>
      <Text style={ui.muted}>{label}</Text>
      <Text style={s.traitValue}>{value}</Text>
    </View>
  );
}

const cap = (t: string) => t.charAt(0).toLocaleUpperCase('tr-TR') + t.slice(1);

/** Bir taramanın tüm sonuçları. Sonuçlar sekmesinde ve geçmiş taramalarda kullanılır. */
export function ResultsView({ scan, previous, title = 'Sonuçların', isLatest = true }: { scan: Scan; previous?: Scan; title?: string; isLatest?: boolean }) {
  const { isPro, profile } = useStore();
  const shareRef = useRef<ComponentRef<typeof View>>(null);

  const { analysis, photoUri, createdAt } = scan;
  const gender = profile?.gender;
  const date = new Date(createdAt).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
  const metrics = METRIC_ORDER.map((k) => [k, analysis.metrics[k]] as const).filter(
    (e): e is readonly [MetricKey, Metric] => !!e[1],
  );
  const lockedCount = isPro ? 0 : metrics.filter(([k]) => !FREE_METRICS.includes(k)).length;
  const { traits } = analysis;

  const share = async () => {
    try {
      if (!(await Sharing.isAvailableAsync())) return;
      const uri = await captureRef(shareRef, { format: 'png', quality: 1 });
      await Sharing.shareAsync(uri, { dialogTitle: 'Glowr sonucunu paylaş' });
    } catch {
      // paylaşım iptal edildi veya desteklenmiyor
    }
  };

  return (
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <Text style={ui.h1}>{title}</Text>
          <Text style={ui.muted}>{date}</Text>
        </View>
        {(!scan.source || scan.source === 'demo') && (
          <Text style={s.demo}>Demo sürümü: puanlar örnektir, fotoğrafın gerçekten analiz edilmedi.</Text>
        )}
        {scan.source === 'claude' && <Text style={s.source}>Claude ile analiz edildi</Text>}

        {/* Paylaşılan görsel bu View'dan alınır */}
        <View ref={shareRef} collapsable={false} style={{ gap: 10, backgroundColor: colors.bg }}>
          <Card style={s.topCard}>
            <View style={s.avatar}>
              {photoUri ? <Image source={{ uri: photoUri }} style={s.avatarImg} /> : <IconPerson size={40} color="#5A626D" />}
            </View>
            <View style={{ flex: 1, gap: 10 }}>
              <View style={s.bigScores}>
                <View style={{ flex: 1 }}>
                  <Text style={ui.muted}>Genel</Text>
                  <View style={s.valueRow}>
                    <Text style={s.big}>{analysis.overall}</Text>
                    <Delta now={analysis.overall} before={previous?.analysis.overall} />
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={ui.muted}>Potansiyel</Text>
                  <Text style={[s.big, { color: colors.primary }]}>{analysis.potential}</Text>
                </View>
              </View>
              <ScoreBar value={analysis.overall} />
            </View>
          </Card>

          <View style={s.grid}>
            {metrics.map(([k, m]) => {
              const locked = !isPro && !FREE_METRICS.includes(k);
              return (
                <Pressable
                  key={k}
                  accessibilityRole="button"
                  accessibilityLabel={`${metricLabel(k, gender)} ${locked ? 'kilitli' : m.score}`}
                  onPress={() =>
                    locked ? router.push('/paywall') : router.push({ pathname: '/metric/[key]', params: { key: k, scan: scan.id } })
                  }
                  style={({ pressed }) => [s.metric, pressed && { opacity: 0.85 }]}
                >
                  <Text style={ui.muted} numberOfLines={1}>
                    {metricLabel(k, gender)}
                  </Text>
                  {locked ? (
                    <View style={s.lockedValue}>
                      <IconLock size={18} color={colors.faint} />
                    </View>
                  ) : (
                    <View style={s.valueRow}>
                      <Text style={s.metricValue}>{m.score}</Text>
                      <Delta now={m.score} before={previous?.analysis.metrics[k]?.score} />
                    </View>
                  )}
                  <ScoreBar value={locked ? 0 : m.score} />
                </Pressable>
              );
            })}
          </View>
          <Text style={s.watermark}>glowr</Text>
        </View>

        {lockedCount > 0 ? (
          <ProLock locked label={`${lockedCount} ölçümün kilidini aç`}>
            {null}
          </ProLock>
        ) : (
          <Text style={[ui.muted, { textAlign: 'center' }]}>Ayrıntılar için bir ölçüme dokun.</Text>
        )}

        <Card style={{ gap: 8 }}>
          <Text style={s.cardTitle}>Özet</Text>
          <Text style={ui.body}>{analysis.summary}</Text>
          {analysis.strengths.length > 0 && (
            <View style={s.chips}>
              {analysis.strengths.map((t) => (
                <Text key={t} style={s.chipGood}>
                  {t}
                </Text>
              ))}
            </View>
          )}
        </Card>

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/coach', params: { q: 'Sonuçlarımı yorumlar mısın? En çok neye odaklanmalıyım?' } })}
          style={({ pressed }) => [s.coachCard, pressed && { opacity: 0.85 }]}
        >
          <View style={s.coachIcon}>
            <IconChat size={20} color={colors.onPrimary} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={s.recTitle}>Sonuçlarını koçla konuş</Text>
            <Text style={ui.muted}>Neye odaklanman gerektiğini birlikte belirleyin.</Text>
          </View>
        </Pressable>

        <SectionLabel>Yüz analizi</SectionLabel>
        <Card style={{ gap: 2 }}>
          <TraitRow label="Yüz şekli" value={cap(traits.faceShape)} />
          <TraitRow label="Göz açısı" value={cap(traits.canthalTilt)} />
          <TraitRow label="Yüz bölümleri" value={cap(traits.facialThirds)} />
          <TraitRow label="Cilt tipi" value={cap(traits.skinType)} />
          <TraitRow label="Saç tipi" value={cap(traits.hairType)} />
          {traits.skinConcerns.length > 0 && (
            <View style={{ gap: 8, paddingTop: 10 }}>
              <Text style={ui.muted}>Cilt sorunları</Text>
              <View style={s.chips}>
                {traits.skinConcerns.map((c) => (
                  <Text key={c} style={s.chip}>
                    {cap(c)}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </Card>

        <SectionLabel>Sana uygun saç modelleri</SectionLabel>
        <ProLock locked={!isPro} label="Saç modeli önerilerini aç">
          <View style={{ gap: 10 }}>
            {analysis.hairstyles.map((h, i) => (
              <Card key={h.name} style={s.recRow}>
                <Text style={s.recIndex}>{i + 1}</Text>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={s.recTitle}>{h.name}</Text>
                  <Text style={ui.muted}>{h.why}</Text>
                </View>
              </Card>
            ))}
          </View>
        </ProLock>

        <SectionLabel>Önerilen ürünler</SectionLabel>
        <ProLock locked={!isPro} label="Ürün önerilerini aç">
          <View style={{ gap: 10 }}>
            {analysis.products.map((p) => (
              <Card key={p.category + p.ingredient} style={{ gap: 4 }}>
                <Text style={s.productCat}>{p.category}</Text>
                <Text style={s.recTitle}>{p.ingredient}</Text>
                <Text style={ui.muted}>{p.why}</Text>
              </Card>
            ))}
          </View>
        </ProLock>

        <View style={s.actions}>
          <Button label="Paylaş" variant="light" icon={<IconShare size={18} color={colors.onPrimary} />} onPress={share} style={{ flex: 1 }} />
          {isLatest && (
            <Button label="Yeni tarama" icon={<IconPlus size={18} color={colors.onPrimary} />} onPress={() => router.push('/scan')} style={{ flex: 1 }} />
          )}
        </View>
      </ScrollView>
  );
}

function Delta({ now, before }: { now: number; before?: number }) {
  if (typeof before !== 'number' || before === now) return null;
  const up = now > before;
  return (
    <Text style={[s.delta, { color: up ? colors.primary : colors.danger }]}>
      {up ? '+' : ''}
      {now - before}
    </Text>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 14, paddingBottom: 32 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  demo: { fontFamily: fonts.body, fontSize: 12, color: colors.flame },
  source: { fontFamily: fonts.body, fontSize: 12, color: colors.faint },
  valueRow: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  delta: { fontFamily: fonts.bodyBold, fontSize: 13 },
  coachCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: radius.xl,
    backgroundColor: 'rgba(124,245,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(124,245,255,0.3)',
  },
  coachIcon: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  topCard: { flexDirection: 'row', alignItems: 'center', gap: 18 },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: '#22272E',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: { width: '100%', height: '100%' },
  bigScores: { flexDirection: 'row' },
  big: { fontFamily: fonts.display, fontSize: 40, color: colors.text },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  metric: { width: '48.5%', backgroundColor: colors.card, borderRadius: radius.lg, padding: 14, gap: 6 },
  metricValue: { fontFamily: fonts.display, fontSize: 28, color: colors.text },
  lockedValue: { height: 33, justifyContent: 'center' },
  watermark: { fontFamily: fonts.display, fontSize: 12, color: colors.faint, textAlign: 'right' },
  lockBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: 'rgba(46,242,166,0.4)',
    backgroundColor: 'rgba(46,242,166,0.06)',
  },
  lockText: { flex: 1, fontFamily: fonts.bodySemi, fontSize: 14, color: colors.text },
  proBadge: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.primary },
  cardTitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.textSoft,
    backgroundColor: colors.track,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  chipGood: {
    fontFamily: fonts.bodySemi,
    fontSize: 13,
    color: colors.primary,
    backgroundColor: 'rgba(46,242,166,0.1)',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  traitRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  traitValue: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  recRow: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  recIndex: { fontFamily: fonts.display, fontSize: 22, color: colors.primary, width: 22, textAlign: 'center' },
  recTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.text },
  productCat: { fontFamily: fonts.bodySemi, fontSize: 12, color: colors.accent, textTransform: 'uppercase', letterSpacing: 0.8 },
  actions: { flexDirection: 'row', gap: 10 },
});
