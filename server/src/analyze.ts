import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { ModelOutput, type Profile } from './schema.js';

// Kimlik bilgisi ortam değişkeninden okunur: ANTHROPIC_API_KEY (veya `ant auth login`).
const client = new Anthropic();

const MODEL = process.env.GLOWR_MODEL ?? 'claude-opus-5-5';

const SYSTEM = `Sen Glowr adlı bir kişisel bakım ve stil uygulamasının analiz motorusun.
Kullanıcı kendi yüz fotoğraflarını (önden, varsa yandan) ve kısa bir profil gönderir. Yüzü 12 alanda puanlar,
yüzün özelliklerini çıkarır ve kişiye özel bir gelişim rutini hazırlarsın.

Kurallar:
- Tüm metinleri Türkçe yaz. Ton: dürüst ama destekleyici, motive edici; asla aşağılayıcı değil.
- Puanlar 0-100 arası tam sayı. Kalibrasyon: çoğu insan 55-80 aralığında, ortalama yaklaşık 68. 90 üstü nadirdir.
  Herkese benzer puan verme; fotoğrafta gördüğün farkları puanlara yansıt.
- Her ölçümün "note" alanı fotoğrafta gördüğün somut bir gözleme dayansın; "tip" alanı uygulanabilir olsun.
- "potential", düzenli rutinle 3-6 ayda gerçekçi olarak ulaşılabilecek puandır; overall'dan en fazla 15 puan yüksek olur.
- Burun, dudak ve kemik yapısı gibi değişmeyen alanlarda öneriyi bakım, stil, saç, sakal, makyaj veya duruş üzerinden ver.
- Irk, etnik köken, ten rengi, kilo veya beden hakkında yorum yapma; bunları puana yansıtma.
- Tıbbi teşhis koyma, reçeteli ilaç önerme. Estetik cerrahi, dolgu, aşırı diyet veya kemik yapısını değiştirme iddiası olan öneriler verme.
- Ürün önerilerinde marka adı verme; etken madde veya ürün özelliği yaz.
- Görevler güvenli, ucuz ve evde yapılabilir olsun; her biri tek bir somut eylem. Kullanıcının hedeflerini ve alışkanlıklarını dikkate al.
- Önden fotoğrafta net bir yüz yoksa faceDetected=false; kişi 18 yaşından küçük görünüyorsa veya emin değilsen appearsAdult=false yap.
  Bu durumlarda puanları 0, metinleri kısa, listeleri boş bırak.`;

const PROFILE_TEXT: Record<string, Record<string, string>> = {
  gender: { male: 'erkek', female: 'kadın' },
  skincare: { none: 'cilt bakımı yapmıyor', sometimes: 'ara sıra cilt bakımı yapıyor', daily: 'her gün cilt bakımı yapıyor' },
  water: { low: 'az su içiyor', mid: 'orta düzeyde su içiyor', high: 'bol su içiyor' },
  goals: { skin: 'cilt', jawline: 'yüz hatları', hair: 'saç', overall: 'genel görünüm', style: 'stil' },
};

function describeProfile(p: Profile | undefined): string {
  if (!p) return 'Profil bilgisi yok.';
  return [
    `Cinsiyet: ${PROFILE_TEXT.gender[p.gender]}`,
    `Yaş aralığı: ${p.age}`,
    `Hedefler: ${p.goals.map((g) => PROFILE_TEXT.goals[g]).join(', ') || 'belirtilmedi'}`,
    `Alışkanlıklar: ${PROFILE_TEXT.skincare[p.skincare]}, gecede ${p.sleep} saat uyuyor, ${PROFILE_TEXT.water[p.water]}`,
  ].join('\n');
}

export type AnalyzeInput = { imageBase64: string; sideImageBase64?: string; profile?: Profile };

export type AnalyzeOutcome =
  | { ok: true; analysis: unknown }
  | { ok: false; status: number; error: 'no_face' | 'underage' | 'bad_photo' | 'server'; message?: string };

const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

export async function analyzeImage({ imageBase64, sideImageBase64, profile }: AnalyzeInput): Promise<AnalyzeOutcome> {
  const content: Anthropic.Beta.BetaContentBlockParam[] = [
    { type: 'text', text: 'Önden fotoğraf:' },
    { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: imageBase64 } },
  ];
  if (sideImageBase64) {
    content.push(
      { type: 'text', text: 'Yandan (profil) fotoğraf:' },
      { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: sideImageBase64 } },
    );
  }
  content.push({
    type: 'text',
    text: `${describeProfile(profile)}\n\n${sideImageBase64 ? '' : 'Yandan fotoğraf yok. '}Bu kişiyi analiz et ve şemaya uygun JSON döndür.`,
  });

  const response = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    // Bir güvenlik sınıflandırıcısı isteği reddederse API aynı isteği uygun bir modelde yeniden dener.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'medium', format: betaZodOutputFormat(ModelOutput) },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  });

  if (response.stop_reason === 'refusal') {
    return { ok: false, status: 422, error: 'server', message: 'Bu fotoğraf analiz edilemedi.' };
  }
  const out = response.parsed_output;
  if (!out) return { ok: false, status: 502, error: 'server' };

  if (!out.faceDetected) return { ok: false, status: 422, error: 'no_face' };
  if (!out.appearsAdult) return { ok: false, status: 422, error: 'underage' };
  if (!out.photoUsable) return { ok: false, status: 422, error: 'bad_photo' };

  const overall = clamp(out.overall);
  const metrics = Object.fromEntries(
    Object.entries(out.metrics).map(([k, m]) => [k, { ...m, score: clamp(m.score) }]),
  ) as Record<string, { score: number; note: string; tip: string } | null>;
  // Yandan fotoğraf yoksa profil puanı tahmine dayanır; uygulamada göstermiyoruz.
  if (!sideImageBase64) metrics.profile = null;

  return {
    ok: true,
    analysis: {
      overall,
      potential: Math.min(clamp(out.potential), overall + 15),
      metrics,
      traits: out.traits,
      summary: out.summary,
      strengths: out.strengths.slice(0, 3),
      hairstyles: out.hairstyles.slice(0, 3),
      products: out.products.slice(0, 4),
      tasks: out.tasks.slice(0, 8),
    },
  };
}
