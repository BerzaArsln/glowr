import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { earnedBadges, type BadgeId } from './badges';
import { clearState, loadState, saveState } from './persist';
import {
  FREE_COACH_MESSAGES,
  FREE_TASKS,
  PRO_COACH_MESSAGES,
  type ChatMessage,
  type HabitDay,
  type Profile,
  type Scan,
  type Settings,
} from './types';

// Telefonda cihazda (persist.ts), web önizlemesinde kişiye özel bulut belgesinde (persist.web.ts) saklanır.
// Hesap açıksa ayrıca Supabase'e yedeklenir (lib/auth.ts).

type Persisted = {
  scans: Scan[]; // en yeni en başta
  done: Record<string, number[]>; // 'YYYY-MM-DD' -> tamamlanan görev indeksleri
  isPro: boolean;
  profile: Profile | null;
  habits: Record<string, HabitDay>;
  settings: Settings;
  chat: ChatMessage[];
  coachUsage: Record<string, number>;
  readGuides: string[];
};

const EMPTY: Persisted = {
  scans: [],
  done: {},
  isPro: false,
  profile: null,
  habits: {},
  settings: { taskReminder: true, reminderHour: 20, weeklyScan: true },
  chat: [],
  coachUsage: {},
  readGuides: [],
};

const MAX_CHAT = 80;

export function dayKey(d = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function hydrate(raw: string | null): Persisted {
  if (!raw) return EMPTY;
  try {
    const p = JSON.parse(raw);
    return { ...EMPTY, ...p, settings: { ...EMPTY.settings, ...(p.settings ?? {}) } };
  } catch {
    return EMPTY;
  }
}

type Store = Persisted & {
  ready: boolean;
  latest: Scan | undefined;
  todayDone: number[];
  taskCount: number;
  streak: number;
  bestStreak: number;
  completeDayKeys: Set<string>;
  badges: Set<BadgeId>;
  todayHabits: HabitDay;
  coachLeft: number;
  addScan: (scan: Scan) => void;
  toggleTask: (index: number) => void;
  setPro: (v: boolean) => void;
  setProfile: (p: Profile) => void;
  setWater: (n: number) => void;
  setSleep: (h: number) => void;
  updateSettings: (s: Partial<Settings>) => void;
  addChat: (m: ChatMessage) => void;
  clearChat: () => void;
  spendCoachCredit: () => void;
  markGuideRead: (id: string) => void;
  exportState: () => string;
  importState: (json: string) => void;
  resetAll: () => Promise<void>;
};

const Ctx = createContext<Store | null>(null);

type Listener = (json: string) => void;
const saveListeners = new Set<Listener>();
/** Her kayıtta çağrılır (ör. bulut yedeği için). */
export function onSave(fn: Listener) {
  saveListeners.add(fn);
  return () => saveListeners.delete(fn);
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Persisted>(EMPTY);
  const [ready, setReady] = useState(false);
  const loaded = useRef(false);

  useEffect(() => {
    loadState()
      .then((raw) => setData(hydrate(raw)))
      .catch(() => {})
      .finally(() => {
        loaded.current = true;
        setReady(true);
      });
  }, []);

  const update = useCallback((fn: (d: Persisted) => Persisted) => {
    setData((prev) => fn(prev));
  }, []);

  // Değişiklikleri kaydet (ilk yüklemeden sonra, yalnızca veri değişince).
  const first = useRef(true);
  useEffect(() => {
    if (!loaded.current) return;
    if (first.current) {
      first.current = false;
      return;
    }
    const json = JSON.stringify(data);
    saveState(json);
    saveListeners.forEach((fn) => fn(json));
  }, [data]);

  const latest = data.scans[0];
  const allTasks = latest?.analysis.tasks.length ?? 0;
  const taskCount = data.isPro ? allTasks : Math.min(allTasks, FREE_TASKS);
  const today = dayKey();
  const todayDone = data.done[today] ?? [];

  const completeDayKeys = useMemo(() => {
    const set = new Set<string>();
    if (!taskCount) return set;
    for (const [k, v] of Object.entries(data.done)) {
      if (v.filter((i) => i < taskCount).length >= taskCount) set.add(k);
    }
    return set;
  }, [data.done, taskCount]);

  // Seri: bugünden (bugün henüz bitmediyse dünden) geriye, tüm görevlerin bittiği ardışık günler.
  const streak = useMemo(() => {
    const d = new Date();
    if (!completeDayKeys.has(dayKey(d))) d.setDate(d.getDate() - 1);
    let n = 0;
    while (completeDayKeys.has(dayKey(d))) {
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }, [completeDayKeys]);

  const bestStreak = useMemo(() => {
    const keys = [...completeDayKeys].sort();
    let best = 0;
    let run = 0;
    let prev: Date | null = null;
    for (const k of keys) {
      const d = new Date(`${k}T12:00:00`);
      run = prev && Math.round((d.getTime() - prev.getTime()) / 86400000) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = d;
    }
    return Math.max(best, streak);
  }, [completeDayKeys, streak]);

  const badges = useMemo(
    () =>
      earnedBadges({
        scans: data.scans,
        bestStreak,
        completeDays: completeDayKeys.size,
        habits: data.habits,
        chat: data.chat,
        readGuides: data.readGuides,
      }),
    [data.scans, bestStreak, completeDayKeys, data.habits, data.chat, data.readGuides],
  );

  const todayHabits = data.habits[today] ?? { water: 0 };
  const coachLeft = Math.max(0, (data.isPro ? PRO_COACH_MESSAGES : FREE_COACH_MESSAGES) - (data.coachUsage[today] ?? 0));

  const setHabit = (patch: Partial<HabitDay>) =>
    update((d) => ({ ...d, habits: { ...d.habits, [today]: { ...(d.habits[today] ?? { water: 0 }), ...patch } } }));

  const value: Store = {
    ...data,
    ready,
    latest,
    todayDone,
    taskCount,
    streak,
    bestStreak,
    completeDayKeys,
    badges,
    todayHabits,
    coachLeft,
    addScan: (scan) => update((d) => ({ ...d, scans: [scan, ...d.scans] })),
    toggleTask: (i) =>
      update((d) => {
        const cur = d.done[today] ?? [];
        const next = cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i];
        return { ...d, done: { ...d.done, [today]: next } };
      }),
    setPro: (v) => update((d) => (d.isPro === v ? d : { ...d, isPro: v })),
    setProfile: (p) => update((d) => ({ ...d, profile: p })),
    setWater: (n) => setHabit({ water: Math.max(0, Math.min(20, n)) }),
    setSleep: (h) => setHabit({ sleep: h }),
    updateSettings: (s) => update((d) => ({ ...d, settings: { ...d.settings, ...s } })),
    addChat: (m) => update((d) => ({ ...d, chat: [...d.chat, m].slice(-MAX_CHAT) })),
    clearChat: () => update((d) => ({ ...d, chat: [] })),
    spendCoachCredit: () => update((d) => ({ ...d, coachUsage: { [today]: (d.coachUsage[today] ?? 0) + 1 } })),
    markGuideRead: (id) => update((d) => (d.readGuides.includes(id) ? d : { ...d, readGuides: [...d.readGuides, id] })),
    exportState: () => JSON.stringify(data),
    importState: (json) => setData(hydrate(json)),
    resetAll: async () => {
      await clearState();
      setData(EMPTY);
    },
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore, StoreProvider içinde kullanılmalı');
  return s;
}
