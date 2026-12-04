import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { IconBook, IconCheck, IconChevron, IconDrop, IconFlame, IconLock, IconMoon, IconPerson, IconScan, IconSparkle } from '@/components/icons';
import { Button, Card, Chip, ScoreBar, Screen, SectionLabel, styles as ui } from '@/components/ui';
import { GUIDES, PROGRAM, PROGRAM_DAYS, programDay, tipOfDay } from '@/lib/content';
import { useStore } from '@/lib/store';
import { FREE_TASKS, metricLabel, TIME_LABELS, WATER_GOAL, type Metric, type MetricKey, type TaskTime } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

function Ring({ pct, label }: { pct: number; label: string }) {
  const size = 64;
  const stroke = 7;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={colors.track} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={colors.primary}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={c * (1 - pct)}
          rotation={-90}
          origin={`${size / 2}, ${size / 2}`}
        />
      </Svg>
      <Text style={s.ringText}>{label}</Text>
    </View>
  );
}

function ProfileButton() {
  const { latest } = useStore();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Profil ve ayarlar" onPress={() => router.push('/profile')} style={s.profileBtn}>
      {latest?.photoUri ? <Image source={{ uri: latest.photoUri }} style={s.profileImg} /> : <IconPerson size={20} color={colors.textSoft} />}
    </Pressable>
  );
}

function Habits() {
  const { todayHabits, setWater, setSleep } = useStore();
  const water = todayHabits.water;
  return (
    <View style={{ gap: 10 }}>
      <SectionLabel>Alışkanlıklar</SectionLabel>
      <Card style={{ gap: 12 }}>
        <View style={s.habitHead}>
          <IconDrop size={20} color={colors.accent} />
          <Text style={s.habitTitle}>Su</Text>
          <Text style={[ui.muted, { marginLeft: 'auto' }]}>
            {water}/{WATER_GOAL} bardak
          </Text>
        </View>
        <View style={s.drops}>
          {Array.from({ length: WATER_GOAL }, (_, i) => {
            const on = i < water;
            return (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={`${i + 1} bardak`}
                onPress={() => setWater(water === i + 1 ? i : i + 1)}
                style={[s.drop, on && s.dropOn]}
              >
                <IconDrop size={18} color={on ? colors.onPrimary : colors.faint} />
              </Pressable>
            );
          })}
        </View>
      </Card>
      <Card style={{ gap: 12 }}>
        <View style={s.habitHead}>
          <IconMoon size={20} color={colors.accent} />
          <Text style={s.habitTitle}>Dün gece kaç saat uyudun?</Text>
        </View>
        <View style={s.chipRow}>
          {[5, 6, 7, 8, 9].map((h) => (
            <Chip key={h} label={h === 9 ? '9+' : `${h} sa`} on={todayHabits.sleep === h} onPress={() => setSleep(h)} />
          ))}
        </View>
      </Card>
    </View>
  );
}

function Extras() {
  return (
    <>
      <Card style={s.tip}>
        <IconSparkle size={20} color={colors.flame} />
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={s.tipLabel}>Günün ipucu</Text>
          <Text style={ui.body}>{tipOfDay()}</Text>
        </View>
      </Card>
      <Pressable accessibilityRole="button" onPress={() => router.push('/guides')} style={({ pressed }) => [s.linkCard, pressed && { opacity: 0.85 }]}>
        <View style={s.linkIcon}>
          <IconBook size={20} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={s.taskTitle}>Rehber</Text>
          <Text style={ui.muted}>{GUIDES.length} kısa yazı: cilt, saç, duruş, uyku, stil</Text>
        </View>
        <IconChevron size={18} color={colors.faint} />
      </Pressable>
    </>
  );
}

export default function Today() {
  const { latest, scans, todayDone, toggleTask, streak, isPro, profile } = useStore();

  if (!latest) {
    return (
      <Screen>
        <ScrollView contentContainerStyle={s.content}>
          <View style={s.header}>
            <Text style={ui.h1}>Bugün</Text>
            <ProfileButton />
          </View>
          <Card style={{ gap: 12, alignItems: 'center', paddingVertical: 28 }}>
            <Text style={[ui.h1, { fontSize: 22 }]}>Rutinin seni bekliyor</Text>
            <Text style={[ui.body, { textAlign: 'center' }]}>İlk taramandan sonra sana özel günlük görevler burada olacak.</Text>
            <Button label="Taramaya başla" onPress={() => router.push('/scan')} style={{ alignSelf: 'stretch' }} />
          </Card>
          <Habits />
          <Extras />
        </ScrollView>
      </Screen>
    );
  }

  const first = scans[scans.length - 1];
  const day = programDay(first?.createdAt);
  const week = PROGRAM[Math.min(PROGRAM.length - 1, Math.floor((day - 1) / 7))];
  const daysSinceScan = Math.floor((Date.now() - new Date(latest.createdAt).getTime()) / 86400000);

  const tasks = latest.analysis.tasks;
  const visible = isPro ? tasks : tasks.slice(0, FREE_TASKS);
  const done = todayDone.filter((i) => i < visible.length).length;
  const pct = visible.length ? done / visible.length : 0;
  const allDone = done === visible.length && visible.length > 0;

  const weakest = (Object.entries(latest.analysis.metrics) as [MetricKey, Metric | null][])
    .filter((e): e is [MetricKey, Metric] => !!e[1])
    .sort((a, b) => a[1].score - b[1].score)
    .slice(0, 2)
    .map(([k]) => metricLabel(k, profile?.gender).toLocaleLowerCase('tr-TR'));

  // Görevler orijinal sıralarıyla (tamamlama kaydı indekse bağlı) zaman dilimlerine ayrılır.
  const groups = (['morning', 'day', 'evening'] as TaskTime[])
    .map((time) => ({ time, items: visible.map((t, i) => ({ t, i })).filter(({ t }) => (t.time ?? 'day') === time) }))
    .filter((g) => g.items.length > 0);

  const toggle = (i: number) => {
    Haptics.selectionAsync().catch(() => {});
    toggleTask(i);
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.header}>
          <Text style={ui.h1}>Bugün</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={s.streak}>
              <IconFlame size={18} color={colors.flame} />
              <Text style={s.streakText}>{streak} gün seri</Text>
            </View>
            <ProfileButton />
          </View>
        </View>

        {daysSinceScan >= 7 && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/scan')} style={s.rescan}>
            <IconScan size={20} color={colors.onPrimary} />
            <View style={{ flex: 1 }}>
              <Text style={s.rescanTitle}>Haftalık tarama zamanı</Text>
              <Text style={s.rescanSub}>Son taraman {daysSinceScan} gün önceydi. İlerlemeni gör.</Text>
            </View>
          </Pressable>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/guides/[id]', params: { id: week.guide } })}
          style={({ pressed }) => [s.program, pressed && { opacity: 0.9 }]}
        >
          <Text style={s.programLabel}>
            {day > PROGRAM_DAYS ? '30 GÜNLÜK PROGRAM TAMAMLANDI' : `30 GÜNLÜK PROGRAM · GÜN ${day}/${PROGRAM_DAYS}`}
          </Text>
          <Text style={s.programTitle}>
            {day > PROGRAM_DAYS ? 'Tebrikler! Yeni bir tarama yap ve farkı gör.' : `Hafta ${week.week}: ${week.title}`}
          </Text>
          {day <= PROGRAM_DAYS && <Text style={ui.muted}>{week.focus}</Text>}
          <ScoreBar value={(Math.min(day, PROGRAM_DAYS) / PROGRAM_DAYS) * 100} />
        </Pressable>

        <Card style={s.summary}>
          <Ring pct={pct} label={`${done}/${visible.length}`} />
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={s.summaryTitle}>{allDone ? 'Harika! Bugünü tamamladın' : `Bugün %${Math.round(pct * 100)} tamamlandı`}</Text>
            <Text style={ui.muted}>Görevler en düşük puanlarına göre seçildi: {weakest.join(' ve ')}.</Text>
          </View>
        </Card>

        {groups.map((g) => (
          <View key={g.time} style={{ gap: 10 }}>
            <SectionLabel>{TIME_LABELS[g.time]}</SectionLabel>
            {g.items.map(({ t, i }) => {
              const on = todayDone.includes(i);
              return (
                <Pressable
                  key={`${t.title}-${i}`}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  aria-checked={on}
                  onPress={() => toggle(i)}
                  style={[s.task, on && s.taskOn]}
                >
                  <View style={[s.box, on && s.boxOn]}>{on && <IconCheck size={16} color={colors.onPrimary} strokeWidth={3} />}</View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[s.taskTitle, on && s.taskTitleDone]}>{t.title}</Text>
                    <Text style={s.taskMeta}>
                      {metricLabel(t.area, profile?.gender)} · {t.detail}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
        {!isPro && tasks.length > FREE_TASKS && (
          <Pressable accessibilityRole="button" onPress={() => router.push('/paywall')} style={[s.task, s.lockedTask]}>
            <IconLock size={20} color={colors.primary} />
            <Text style={[s.taskTitle, { flex: 1 }]}>{tasks.length - FREE_TASKS} görev daha Pro'da</Text>
            <Text style={s.proBadge}>PRO</Text>
          </Pressable>
        )}

        <Habits />
        <Extras />
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, gap: 16, paddingBottom: 32 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streak: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    backgroundColor: colors.card,
  },
  streakText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.text },
  summary: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  summaryTitle: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.text },
  ringText: { fontFamily: fonts.display, fontSize: 16, color: colors.text },
  task: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 64,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.card,
  },
  taskOn: { backgroundColor: 'rgba(46,242,166,0.08)', borderColor: 'rgba(46,242,166,0.4)' },
  lockedTask: { borderColor: 'rgba(46,242,166,0.35)', borderStyle: 'dashed' },
  box: { width: 28, height: 28, borderRadius: 9, borderWidth: 2, borderColor: '#3A414B', alignItems: 'center', justifyContent: 'center' },
  boxOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  taskTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  taskTitleDone: { color: colors.muted, textDecorationLine: 'line-through' },
  taskMeta: { fontFamily: fonts.body, fontSize: 12, color: colors.muted },
  proBadge: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.primary },
  profileBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.cardBorder,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileImg: { width: '100%', height: '100%' },
  rescan: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.lg, backgroundColor: colors.primary },
  rescanTitle: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.onPrimary },
  rescanSub: { fontFamily: fonts.body, fontSize: 13, color: colors.onPrimary, opacity: 0.8 },
  program: {
    gap: 8,
    padding: 18,
    borderRadius: radius.xl,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: 'rgba(124,245,255,0.25)',
  },
  programLabel: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1, color: colors.accent },
  programTitle: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.text },
  habitHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  habitTitle: { fontFamily: fonts.bodySemi, fontSize: 15, color: colors.text },
  drops: { flexDirection: 'row', justifyContent: 'space-between', gap: 6 },
  drop: { flex: 1, height: 40, maxWidth: 44, borderRadius: 12, backgroundColor: colors.track, alignItems: 'center', justifyContent: 'center' },
  dropOn: { backgroundColor: colors.accent },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tip: { flexDirection: 'row', gap: 14, alignItems: 'flex-start', borderWidth: 1, borderColor: 'rgba(255,181,71,0.25)' },
  tipLabel: { fontFamily: fonts.bodyBold, fontSize: 12, letterSpacing: 0.8, color: colors.flame, textTransform: 'uppercase' },
  linkCard: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16, borderRadius: radius.xl, backgroundColor: colors.card },
  linkIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: 'rgba(46,242,166,0.1)', alignItems: 'center', justifyContent: 'center' },
});
