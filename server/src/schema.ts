import { z } from 'zod';

// Claude'dan istenen yapılandırılmış çıktı. Mobil uygulamadaki src/lib/types.ts ile uyumlu tutulmalı.
export const AREAS = [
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
] as const;

const Metric = z.object({
  score: z.number().describe('0-100 tam sayı'),
  note: z.string().describe('Bu puanın nedeni: fotoğrafta görülen somut gözlem, 1-2 kısa cümle'),
  tip: z.string().describe('Bu alanı geliştirmek için en etkili, güvenli öneri, 1-2 kısa cümle'),
});

export const Profile = z.object({
  gender: z.enum(['male', 'female']),
  age: z.enum(['18-24', '25-34', '35-44', '45+']),
  goals: z.array(z.enum(['skin', 'jawline', 'hair', 'overall', 'style'])),
  skincare: z.enum(['none', 'sometimes', 'daily']),
  sleep: z.enum(['<6', '6-7', '7-8', '8+']),
  water: z.enum(['low', 'mid', 'high']),
});
export type Profile = z.infer<typeof Profile>;

export const ModelOutput = z.object({
  faceDetected: z.boolean().describe('Önden fotoğrafta tek, net, önden görünen bir insan yüzü var mı'),
  photoUsable: z.boolean().describe('Işık ve netlik değerlendirme için yeterli mi'),
  appearsAdult: z.boolean().describe('Kişi açıkça 18 yaş ve üzeri görünüyor mu; emin değilsen false'),
  overall: z.number().describe('0-100 genel puan'),
  potential: z.number().describe('0-100, rutinle 3-6 ayda ulaşılabilecek gerçekçi puan'),
  metrics: z.object({
    harmony: Metric.describe('Yüz oranları ve üçlü bölümlerin dengesi'),
    dimorphism: Metric.describe('Cinsiyete özgü hatların belirginliği (erkekse erkeksi, kadınsa kadınsı)'),
    jawline: Metric,
    cheekbones: Metric,
    eyes: Metric.describe('Göz bölgesi: göz altı, göz açısı, bakım'),
    eyebrows: Metric,
    nose: Metric,
    lips: Metric,
    skin: Metric,
    symmetry: Metric,
    hair: Metric,
    profile: Metric.describe('Yan profil: çene ucu, burun-dudak hattı, boyun açısı. Yandan fotoğraf yoksa önden fotoğraftan tahmin et'),
  }),
  traits: z.object({
    faceShape: z.enum(['oval', 'kare', 'yuvarlak', 'kalp', 'uzun', 'elmas', 'üçgen']),
    canthalTilt: z.enum(['pozitif', 'nötr', 'negatif']).describe('Göz dış köşesinin iç köşeye göre açısı'),
    facialThirds: z.enum(['dengeli', 'üst bölüm uzun', 'orta bölüm uzun', 'alt bölüm uzun']),
    skinType: z.enum(['normal', 'yağlı', 'kuru', 'karma']),
    skinConcerns: z.array(
      z.enum(['akne', 'siyah nokta', 'kızarıklık', 'göz altı morluğu', 'geniş gözenek', 'leke', 'kuruluk', 'yağlanma']),
    ),
    hairType: z.enum(['düz', 'dalgalı', 'kıvırcık', 'çok kıvırcık', 'çok kısa / görünmüyor']),
  }),
  summary: z.string().describe('2-3 cümlelik, destekleyici Türkçe özet'),
  strengths: z.array(z.string()).describe('2-3 kısa güçlü yön'),
  hairstyles: z
    .array(z.object({ name: z.string(), why: z.string().describe('Bu yüz şekline neden uyduğu, tek cümle') }))
    .describe('Yüz şekli ve saç tipine uygun 3 saç modeli'),
  products: z
    .array(
      z.object({
        category: z.string().describe('Ürün türü, ör. Temizleyici, Nemlendirici, Güneş kremi, Serum'),
        ingredient: z.string().describe('Aranacak etken madde veya özellik; marka adı verme'),
        why: z.string().describe('Bu kişiye neden uygun, tek cümle'),
      }),
    )
    .describe('Cilt tipine ve sorunlarına uygun 3-4 ürün önerisi'),
  tasks: z
    .array(
      z.object({
        title: z.string().describe('Kısa görev başlığı, en fazla 30 karakter'),
        detail: z.string().describe('Kısa açıklama, en fazla 50 karakter'),
        area: z.enum(AREAS),
        time: z.enum(['morning', 'day', 'evening']),
      }),
    )
    .describe('6-8 günlük görev; en düşük puanlı alanlara ve kullanıcının hedeflerine öncelik ver'),
});

export type ModelOutput = z.infer<typeof ModelOutput>;
