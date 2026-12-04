import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Linking, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import {
  IconBell,
  IconBook,
  IconChat,
  IconCheck,
  IconDrop,
  IconFlame,
  IconLock,
  IconMail,
  IconMoon,
  IconPerson,
  IconProgress,
  IconScan,
  IconSettings,
  IconStar,
  IconTrash,
} from '@/components/icons';
import { Card, Chip, ListRow, Screen, SectionLabel, Toggle, TopBar, styles as ui } from '@/components/ui';
import { authEnabled, useSession } from '@/lib/auth';
import { BADGES, type BadgeIcon } from '@/lib/badges';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '@/lib/links';
import { notificationsSupported, syncReminders } from '@/lib/notifications';
import { manageSubscriptions, purchasesLive, restore } from '@/lib/purchases';
import { useStore } from '@/lib/store';
import type { Settings } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

const BADGE_ICONS: Record<BadgeIcon, (p: { size?: number; color?: string }) => React.ReactElement> = {
  scan: IconScan,
  check: IconCheck,
  flame: IconFlame,
  progress: IconProgress,
  drop: IconDrop,
  moon: IconMoon,
  chat: IconChat,
  book: IconBook,
  star: IconStar,
};

const GENDER = { male: 'Erkek', female: 'Kadın' } as const;
const GOALS = { skin: 'cilt', jawline: 'yüz hatları', hair: 'saç', overall: 'genel görünüm', style: 'stil' } as const;
const HOURS = [8, 12, 19, 20, 21, 22];

export default function Profile() {
  const store = useStore();
  const { latest, scans, isPro, profile, settings, updateSettings, badges, bestStreak, setPro, resetAll } = store;
  const session = useSession();
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const changeSettings = async (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    updateSettings(patch);
    if (!notificationsSupported) return;
    const ok = await syncReminders(next, true);
    setNotice(ok ? null : 'Bildirim izni kapalı. Telefonunun ayarlarından Glowr için bildirimlere izin ver.');
  };

  const onRestore = async () => {
    const found = await restore();
    if (found) setPro(true);
    setNotice(found ? 'Pro aboneliğin geri yüklendi.' : found === false ? 'Geri yüklenecek bir abonelik bulunamadı.' : 'Geri yükleme şu an yapılamıyor.');
  };

  const onDelete = async () => {
    if (!confirmDelete) {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 4000);
      return;
    }
    await resetAll();
    router.replace('/');
  };

  const open = (url: string) => Linking.openURL(url).catch(() => {});

  return (
    <Screen edges={['top', 'bottom']}>
      <TopBar title="Profil" />
      <ScrollView contentContainerStyle={s.content}>
        <Card style={s.hero}>
          <View style={s.avatar}>
            {latest?.photoUri ? <Image source={{ uri: latest.photoUri }} style={s.avatarImg} /> : <IconPerson size={34} color="#5A626D" />}
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={[s.plan, isPro && { color: colors.primary }]}>{isPro ? 'GLOWR PRO' : 'ÜCRETSİZ PLAN'}</Text>
            <Text style={s.heroTitle}>{profile ? `${GENDER[profile.gender]} · ${profile.age}` : 'Profil yok'}</Text>
            {profile && profile.goals.length > 0 && (
              <Text style={ui.muted}>Hedefler: {profile.goals.map((g) => GOALS[g]).join(', ')}</Text>
            )}
          </View>
        </Card>

        <View style={s.stats}>
          <Card style={s.stat}>
            <Text style={s.statValue}>{scans.length}</Text>
            <Text style={ui.muted}>tarama</Text>
          </Card>
          <Card style={s.stat}>
            <Text style={s.statValue}>{bestStreak}</Text>
            <Text style={ui.muted}>en uzun seri</Text>
          </Card>
          <Card style={s.stat}>
            <Text style={s.statValue}>
              {badges.size}/{BADGES.length}
            </Text>
            <Text style={ui.muted}>rozet</Text>
          </Card>
        </View>

        <SectionLabel>Rozetler</SectionLabel>
        <View style={s.badges}>
          {BADGES.map((b) => {
            const on = badges.has(b.id);
            const Icon = BADGE_ICONS[b.icon];
            return (
              <View key={b.id} accessibilityLabel={`${b.title}: ${b.desc}${on ? ', kazanıldı' : ''}`} style={[s.badge, !on && { opacity: 0.45 }]}>
                <View style={[s.badgeIcon, on && { backgroundColor: colors.primary }]}>
                  {on ? <Icon size={20} color={colors.onPrimary} /> : <IconLock size={18} color={colors.faint} />}
                </View>
                <Text style={s.badgeTitle} numberOfLines={1}>
                  {b.title}
                </Text>
                <Text style={s.badgeDesc} numberOfLines={2}>
                  {b.desc}
                </Text>
              </View>
            );
          })}
        </View>

        {notice && <Text style={s.notice}>{notice}</Text>}

        {authEnabled && (
          <>
            <SectionLabel>Hesap</SectionLabel>
            <Card style={s.list}>
              <ListRow
                icon={<IconMail size={18} color={colors.textSoft} />}
                label={session ? 'Hesabım' : 'Giriş yap'}
                sub={session ? (session.user.email ?? 'Giriş yapıldı') : 'Verilerini yedekle, başka cihazda devam et'}
                onPress={() => router.push('/account')}
                last
              />
            </Card>
          </>
        )}

        <SectionLabel>Abonelik</SectionLabel>
        <Card style={s.list}>
          {isPro ? (
            <ListRow
              icon={<IconStar size={18} color={colors.primary} />}
              label="Glowr Pro aktif"
              sub={purchasesLive ? 'Aboneliğini mağaza üzerinden yönet' : 'Önizleme modunda açıldı'}
              onPress={purchasesLive ? manageSubscriptions : undefined}
            />
          ) : (
            <ListRow icon={<IconStar size={18} color={colors.primary} />} label="Pro'ya geç" sub="Tüm ölçümler, koç, rehberler" onPress={() => router.push('/paywall')} />
          )}
          <ListRow icon={<IconProgress size={18} color={colors.textSoft} />} label="Satın alımları geri yükle" onPress={onRestore} last />
        </Card>

        <SectionLabel>Bildirimler</SectionLabel>
        <Card style={s.list}>
          <ListRow
            icon={<IconBell size={18} color={colors.textSoft} />}
            label="Günlük rutin hatırlatması"
            sub={`Her gün ${String(settings.reminderHour).padStart(2, '0')}:00`}
            right={<Toggle label="Günlük rutin hatırlatması" value={settings.taskReminder} onChange={(v) => changeSettings({ taskReminder: v })} />}
          />
          {settings.taskReminder && (
            <View style={s.hours}>
              {HOURS.map((h) => (
                <Chip key={h} label={`${String(h).padStart(2, '0')}:00`} on={settings.reminderHour === h} onPress={() => changeSettings({ reminderHour: h })} />
              ))}
            </View>
          )}
          <ListRow
            icon={<IconScan size={18} color={colors.textSoft} />}
            label="Haftalık tarama hatırlatması"
            sub="Pazar 11:00"
            right={<Toggle label="Haftalık tarama hatırlatması" value={settings.weeklyScan} onChange={(v) => changeSettings({ weeklyScan: v })} />}
            last
          />
        </Card>
        {!notificationsSupported && <Text style={ui.muted}>Bildirimler mobil uygulamada çalışır; tercihlerin kaydedilir.</Text>}

        <SectionLabel>Uygulama</SectionLabel>
        <Card style={s.list}>
          <ListRow icon={<IconSettings size={18} color={colors.textSoft} />} label="Profil bilgilerini düzenle" onPress={() => router.push({ pathname: '/onboarding', params: { edit: '1' } })} />
          <ListRow icon={<IconBook size={18} color={colors.textSoft} />} label="Rehber" onPress={() => router.push('/guides')} />
          <ListRow icon={<IconMail size={18} color={colors.textSoft} />} label="Destek" sub={SUPPORT_EMAIL} onPress={() => open(`mailto:${SUPPORT_EMAIL}`)} />
          <ListRow label="Gizlilik politikası" onPress={() => open(PRIVACY_URL)} />
          <ListRow label="Kullanım koşulları" onPress={() => open(TERMS_URL)} last />
        </Card>

        <SectionLabel>Verilerin</SectionLabel>
        <Card style={s.list}>
          <ListRow
            icon={<IconTrash size={18} color={colors.danger} />}
            label={confirmDelete ? 'Emin misin? Silmek için tekrar dokun' : 'Tüm verilerimi sil'}
            sub="Taramalar, fotoğraflar, rutin ve sohbet bu cihazdan kalıcı olarak silinir"
            onPress={onDelete}
            danger
            last
          />
        </Card>
        <Text style={s.privacy}>
          Fotoğrafların yalnızca analiz için kullanılır ve {Platform.OS === 'web' ? 'sana özel alanda' : 'cihazında'} saklanır. Glowr bir tıbbi
          değerlendirme değildir.
        </Text>
        <Text style={s.version}>Glowr 1.0.0</Text>
      </ScrollView>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { padding: 20, paddingTop: 4, gap: 14, paddingBottom: 40 },
  hero: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: '#22272E',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: { width: '100%', height: '100%' },
  plan: { fontFamily: fonts.bodyBold, fontSize: 11, letterSpacing: 1.2, color: colors.muted },
  heroTitle: { fontFamily: fonts.display, fontSize: 22, color: colors.text },
  stats: { flexDirection: 'row', gap: 10 },
  stat: { flex: 1, padding: 14, gap: 2, alignItems: 'center' },
  statValue: { fontFamily: fonts.display, fontSize: 24, color: colors.text },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { width: '31%', flexGrow: 1, padding: 12, gap: 6, borderRadius: radius.lg, backgroundColor: colors.card, alignItems: 'center' },
  badgeIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.track, alignItems: 'center', justifyContent: 'center' },
  badgeTitle: { fontFamily: fonts.bodyBold, fontSize: 13, color: colors.text },
  badgeDesc: { fontFamily: fonts.body, fontSize: 11, color: colors.muted, textAlign: 'center' },
  list: { paddingVertical: 2 },
  hours: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: colors.divider },
  notice: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.flame },
  privacy: { fontFamily: fonts.body, fontSize: 12, color: colors.faint, lineHeight: 18 },
  version: { fontFamily: fonts.body, fontSize: 12, color: colors.faint, textAlign: 'center' },
});
