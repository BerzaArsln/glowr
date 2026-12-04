// Analiz sunucusunun döndürdüğü yapı. server/src/schema.ts ile uyumlu tutulmalı.

export type Gender = 'male' | 'female';
export type AgeRange = '18-24' | '25-34' | '35-44' | '45+';
export type Goal = 'skin' | 'jawline' | 'hair' | 'overall' | 'style';

export type Profile = {
  gender: Gender;
  age: AgeRange;
  goals: Goal[];
  skincare: 'none' | 'sometimes' | 'daily';
  sleep: '<6' | '6-7' | '7-8' | '8+';
  water: 'low' | 'mid' | 'high';
};

export type MetricKey =
  | 'harmony'
  | 'dimorphism'
  | 'jawline'
  | 'cheekbones'
  | 'eyes'
  | 'eyebrows'
  | 'nose'
  | 'lips'
  | 'skin'
  | 'symmetry'
  | 'hair'
  | 'profile';

export type Metric = { score: number; note: string; tip: string };

export type TaskTime = 'morning' | 'day' | 'evening';

export type Traits = {
  faceShape: string;
  canthalTilt: string;
  facialThirds: string;
  skinType: string;
  skinConcerns: string[];
  hairType: string;
};

export type Analysis = {
  overall: number;
  potential: number;
  /** profile, yandan fotoğraf yoksa null olur */
  metrics: Record<MetricKey, Metric | null>;
  traits: Traits;
  summary: string;
  strengths: string[];
  hairstyles: { name: string; why: string }[];
  products: { category: string; ingredient: string; why: string }[];
  tasks: { title: string; detail: string; area: MetricKey; time: TaskTime }[];
};

export type AnalyzeError =
  | 'no_face' // fotoğrafta net bir yüz yok
  | 'underage' // 18 yaş altı görünüyor
  | 'bad_photo' // çok karanlık / bulanık
  | 'network'
  | 'server';

export type Scan = {
  id: string;
  createdAt: string; // ISO tarih
  photoUri: string;
  sideUri?: string;
  analysis: Analysis;
  /** server: kendi sunucun · claude: claude.ai önizlemesi · demo: örnek veri */
  source?: 'server' | 'claude' | 'demo';
};

/** Günlük alışkanlık kaydı: içilen bardak su, geceki uyku saati. */
export type HabitDay = { water: number; sleep?: number };

export type Settings = {
  taskReminder: boolean;
  reminderHour: number; // 0-23
  weeklyScan: boolean;
};

export type ChatMessage = { id: string; role: 'user' | 'assistant'; text: string; at: string };

export const WATER_GOAL = 8;

/** Koç: ücretsiz kullanıcının günlük mesaj hakkı. */
export const FREE_COACH_MESSAGES = 3;
export const PRO_COACH_MESSAGES = 60;

export const METRIC_ORDER: MetricKey[] = [
  'harmony',
  'dimorphism',
  'jawline',
  'cheekbones',
  'eyes',
  'eyebrows',
  'nose',
  'lips',
  'skin',
  'symmetry',
  'hair',
  'profile',
];

const LABELS: Record<MetricKey, string> = {
  harmony: 'Yüz oranları',
  dimorphism: 'Erkeksi hatlar',
  jawline: 'Çene hattı',
  cheekbones: 'Elmacık kemiği',
  eyes: 'Göz bölgesi',
  eyebrows: 'Kaşlar',
  nose: 'Burun',
  lips: 'Dudaklar',
  skin: 'Cilt kalitesi',
  symmetry: 'Simetri',
  hair: 'Saç',
  profile: 'Yan profil',
};

export function metricLabel(key: MetricKey, gender?: Gender): string {
  if (key === 'dimorphism' && gender === 'female') return 'Kadınsı hatlar';
  return LABELS[key];
}

export const TIME_LABELS: Record<TaskTime, string> = { morning: 'Sabah', day: 'Gün içi', evening: 'Akşam' };

/** Ücretsiz kullanıcıların açık gördüğü ölçümler. */
export const FREE_METRICS: MetricKey[] = ['jawline', 'skin', 'eyes'];

/** Ücretsiz kullanıcıların günlük rutinde gördüğü görev sayısı. */
export const FREE_TASKS = 3;
