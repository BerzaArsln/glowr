// Rozetler veriden hesaplanır; ayrıca saklanmaz. Böylece veri silinince ya da geri yüklenince hep doğru kalır.
import { WATER_GOAL, type ChatMessage, type HabitDay, type Scan } from './types';

export type BadgeIcon = 'scan' | 'check' | 'flame' | 'progress' | 'drop' | 'moon' | 'chat' | 'book' | 'star';

export const BADGES = [
  { id: 'first_scan', title: 'İlk adım', desc: 'İlk taramanı yap', icon: 'scan' },
  { id: 'side_scan', title: 'Tam profil', desc: 'Yandan fotoğrafla tara', icon: 'scan' },
  { id: 'perfect_day', title: 'Kusursuz gün', desc: 'Bir günün tüm görevlerini bitir', icon: 'check' },
  { id: 'streak3', title: 'Isınma', desc: '3 günlük seri yap', icon: 'flame' },
  { id: 'streak7', title: 'Bir hafta', desc: '7 günlük seri yap', icon: 'flame' },
  { id: 'streak30', title: 'Disiplin', desc: '30 günlük seri yap', icon: 'flame' },
  { id: 'scans4', title: 'Takipçi', desc: '4 tarama yap', icon: 'progress' },
  { id: 'improve5', title: 'Yükseliş', desc: 'Genel puanını 5 artır', icon: 'star' },
  { id: 'hydrated', title: 'Su gibi', desc: '7 gün su hedefini tuttur', icon: 'drop' },
  { id: 'sleeper', title: 'Dinç', desc: '7 gece 7+ saat uyu', icon: 'moon' },
  { id: 'coach', title: 'Sohbet', desc: 'Koça ilk sorunu sor', icon: 'chat' },
  { id: 'reader', title: 'Meraklı', desc: '3 rehber oku', icon: 'book' },
] as const satisfies readonly { id: string; title: string; desc: string; icon: BadgeIcon }[];

export type BadgeId = (typeof BADGES)[number]['id'];

type Input = {
  scans: Scan[];
  bestStreak: number;
  completeDays: number;
  habits: Record<string, HabitDay>;
  chat: ChatMessage[];
  readGuides: string[];
};

export function earnedBadges({ scans, bestStreak, completeDays, habits, chat, readGuides }: Input): Set<BadgeId> {
  const out = new Set<BadgeId>();
  const habitDays = Object.values(habits);
  const first = scans[scans.length - 1];
  const best = Math.max(0, ...scans.map((s) => s.analysis.overall));
  if (scans.length >= 1) out.add('first_scan');
  if (scans.some((s) => !!s.sideUri)) out.add('side_scan');
  if (completeDays >= 1) out.add('perfect_day');
  if (bestStreak >= 3) out.add('streak3');
  if (bestStreak >= 7) out.add('streak7');
  if (bestStreak >= 30) out.add('streak30');
  if (scans.length >= 4) out.add('scans4');
  if (first && best - first.analysis.overall >= 5) out.add('improve5');
  if (habitDays.filter((h) => h.water >= WATER_GOAL).length >= 7) out.add('hydrated');
  if (habitDays.filter((h) => (h.sleep ?? 0) >= 7).length >= 7) out.add('sleeper');
  if (chat.some((m) => m.role === 'user')) out.add('coach');
  if (readGuides.length >= 3) out.add('reader');
  return out;
}
