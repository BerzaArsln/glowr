import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { base64ToBlob, extractJson, getSample } from './claude-bridge';
import { ANALYSIS_FORMAT, ANALYSIS_RULES, describeProfile } from './prompts';
import { METRIC_ORDER, type Analysis, type AnalyzeError, type Metric, type MetricKey, type Profile, type TaskTime } from './types';

// Sunucu adresi .env dosyasından gelir: EXPO_PUBLIC_API_URL=http://192.168.1.20:8787
// Boşsa uygulama "demo modunda" çalışır ve örnek sonuç üretir.
const API_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, '');

export const hasServer = !!API_URL;

/** server: kendi sunucun · claude: claude.ai önizlemesinde doğrudan Claude · demo: örnek veri */
export type AnalysisSource = 'server' | 'claude' | 'demo';

export type AnalyzeResult =
  | { ok: true; analysis: Analysis; source: AnalysisSource }
  | { ok: false; error: AnalyzeError; message?: string };

/** Fotoğrafı küçültür (hem hız hem maliyet için) ve base64 JPEG'e çevirir. */
async function prepareImage(uri: string, width = 768, compress = 0.8): Promise<string> {
  const ref = await ImageManipulator.manipulate(uri).resize({ width }).renderAsync();
  const out = await ref.saveAsync({ base64: true, compress, format: SaveFormat.JPEG });
  if (!out.base64) throw new Error('base64 üretilemedi');
  return out.base64;
}


export async function analyzeFace(frontUri: string, sideUri: string | undefined, profile: Profile | null): Promise<AnalyzeResult> {
  if (API_URL) return analyzeWithServer(frontUri, sideUri, profile);
  const sample = await getSample();
  if (sample) {
    const res = await analyzeWithClaude(sample, frontUri, sideUri, profile);
    if (res) return res;
  }
  await new Promise((r) => setTimeout(r, 2400));
  return { ok: true, analysis: demoAnalysis(profile, !!sideUri), source: 'demo' };
}

async function analyzeWithServer(frontUri: string, sideUri: string | undefined, profile: Profile | null): Promise<AnalyzeResult> {
  let imageBase64: string;
  let sideImageBase64: string | undefined;
  try {
    imageBase64 = await prepareImage(frontUri);
    if (sideUri) sideImageBase64 = await prepareImage(sideUri);
  } catch {
    return { ok: false, error: 'bad_photo' };
  }

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    const token = await getAuthToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_URL}/analyze`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ imageBase64, sideImageBase64, profile }),
    });
    const body = await res.json();
    if (!res.ok) {
      return { ok: false, error: (body?.error as AnalyzeError) ?? 'server', message: body?.message };
    }
    return { ok: true, analysis: body.analysis as Analysis, source: 'server' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

// Hesap sistemi açıksa sunucuya kimlik belirteci gönderilir (bkz. lib/auth.ts).
let tokenProvider: () => Promise<string | null> = async () => null;
export function setAuthTokenProvider(fn: () => Promise<string | null>) {
  tokenProvider = fn;
}
const getAuthToken = () => tokenProvider().catch(() => null);

/** claude.ai önizlemesi: fotoğraflar doğrudan Claude'a gider. null dönerse demo'ya düşülür. */
async function analyzeWithClaude(
  sample: NonNullable<Awaited<ReturnType<typeof getSample>>>,
  frontUri: string,
  sideUri: string | undefined,
  profile: Profile | null,
): Promise<AnalyzeResult | null> {
  try {
    const limits = await sample.limits?.();
    if (limits && !limits.images) return null;
    const images = [base64ToBlob(await prepareImage(frontUri))];
    if (sideUri) images.push(base64ToBlob(await prepareImage(sideUri)));

    const prompt = [
      ANALYSIS_RULES,
      '',
      describeProfile(profile),
      '',
      sideUri ? 'Ekte iki fotoğraf var: ilki önden, ikincisi yandan (profil).' : 'Ekte yalnızca önden fotoğraf var; yandan fotoğraf yok.',
      '',
      ANALYSIS_FORMAT,
    ].join('\n');

    const { text } = await sample(prompt, { images, modelTier: 'default', cache: false });
    const raw = extractJson(text);
    if (raw.faceDetected === false) return { ok: false, error: 'no_face' };
    if (raw.appearsAdult === false) return { ok: false, error: 'underage' };
    if (raw.photoUsable === false) return { ok: false, error: 'bad_photo' };
    return { ok: true, analysis: normalizeAnalysis(raw, !!sideUri), source: 'claude' };
  } catch (e: any) {
    if (e?.code === 'rate_limited') return { ok: false, error: 'server', message: 'Çok sık analiz yapıldı. Biraz sonra tekrar dene.' };
    // izin verilmedi / desteklenmiyor / çözümlenemedi: demo'ya düş
    return null;
  }
}

const clamp = (n: unknown) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)));
const str = (v: unknown, d = '') => (typeof v === 'string' ? v : d);
const TIMES: TaskTime[] = ['morning', 'day', 'evening'];

/** Modelden gelen JSON'u uygulamanın beklediği yapıya oturtur; eksik alanları güvenli değerlerle doldurur. */
export function normalizeAnalysis(raw: any, hasSide: boolean): Analysis {
  const metrics = {} as Record<MetricKey, Metric | null>;
  for (const k of METRIC_ORDER) {
    const m = raw?.metrics?.[k];
    metrics[k] = m ? { score: clamp(m.score), note: str(m.note), tip: str(m.tip) } : null;
  }
  if (!hasSide) metrics.profile = null;
  const overall = clamp(raw?.overall);
  const t = raw?.traits ?? {};
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  return {
    overall,
    potential: Math.min(clamp(raw?.potential), overall + 15),
    metrics,
    traits: {
      faceShape: str(t.faceShape, 'oval'),
      canthalTilt: str(t.canthalTilt, 'nötr'),
      facialThirds: str(t.facialThirds, 'dengeli'),
      skinType: str(t.skinType, 'normal'),
      skinConcerns: arr(t.skinConcerns).map((x) => str(x)).filter(Boolean),
      hairType: str(t.hairType, 'düz'),
    },
    summary: str(raw?.summary),
    strengths: arr(raw?.strengths).map((x) => str(x)).filter(Boolean).slice(0, 3),
    hairstyles: arr(raw?.hairstyles).map((h: any) => ({ name: str(h?.name), why: str(h?.why) })).filter((h) => h.name).slice(0, 3),
    products: arr(raw?.products)
      .map((p: any) => ({ category: str(p?.category), ingredient: str(p?.ingredient), why: str(p?.why) }))
      .filter((p) => p.category)
      .slice(0, 4),
    tasks: arr(raw?.tasks)
      .map((x: any) => ({
        title: str(x?.title),
        detail: str(x?.detail),
        area: (METRIC_ORDER as string[]).includes(x?.area) ? (x.area as MetricKey) : 'skin',
        time: TIMES.includes(x?.time) ? (x.time as TaskTime) : 'day',
      }))
      .filter((x) => x.title)
      .slice(0, 8),
  };
}

export const ERROR_TEXT: Record<AnalyzeError, string> = {
  no_face: 'Fotoğrafta net bir yüz bulamadık. Yüzün çerçevenin içinde ve önden görünür olsun.',
  underage: 'Glowr yalnızca 18 yaş ve üzeri kullanıcılar içindir.',
  bad_photo: 'Fotoğraf çok karanlık ya da bulanık. Aydınlık bir yerde tekrar dene.',
  network: 'Sunucuya ulaşılamadı. İnternet bağlantını kontrol et.',
  server: 'Analiz şu an yapılamadı. Biraz sonra tekrar dene.',
};

// ---------- Demo verisi (sunucu bağlı değilken) ----------

function demoAnalysis(profile: Profile | null, hasSide: boolean): Analysis {
  const female = profile?.gender === 'female';
  const j = () => Math.round(Math.random() * 6 - 3);
  const m = (score: number, note: string, tip: string): Metric => ({ score: score + j(), note, tip });

  const metrics: Record<MetricKey, Metric | null> = {
    harmony: m(76, 'Yüzün üç bölümü birbirine yakın; alt bölüm hafif kısa.', 'Alnı biraz açan, üstte hacim veren bir saç kesimi oranları dengeler.'),
    dimorphism: female
      ? m(78, 'Yumuşak hatlar ve belirgin göz bölgesi kadınsı bir görünüm veriyor.', 'Kaş kemerini hafif belirginleştirmek ve dudak nemini korumak hatları öne çıkarır.')
      : m(79, 'Kaş çıkıntısı ve çene genişliği belirgin, erkeksi bir yapı.', 'Dik duruş ve düzenli bir sakal çizgisi bu hatları daha da öne çıkarır.'),
    jawline: m(82, 'Çene hattı net, kulak altından çeneye geçiş belirgin.', 'Başı öne uzatmadan dik dur; dil damağa yaslı kalsın.'),
    cheekbones: m(74, 'Elmacık kemikleri orta yükseklikte, ışıkta hafif görünüyor.', female ? 'Elmacık kemiğinin üstüne hafif aydınlatıcı kullan.' : 'Yanakları kısa tutan bir sakal formu kemikleri öne çıkarır.'),
    eyes: m(71, 'Göz altında hafif morluk ve şişlik var.', 'Uyku saatini düzenle, sabah soğuk kompres uygula.'),
    eyebrows: m(73, 'Kaşlar dolgun ama orta kısımda dağınık tüyler var.', 'Kaş arasını temizle, tüyleri kaş jeliyle yukarı tara.'),
    nose: m(77, 'Burun yüz genişliğiyle orantılı, sırtı düz.', 'Burun üstündeki yağlanma ve siyah noktalar için haftada 2 kez BHA kullan.'),
    lips: m(75, 'Dudak oranı dengeli, hafif kuruluk var.', 'Gün içinde SPF\'li dudak nemlendiricisi kullan.'),
    skin: m(66, 'T bölgesinde yağlanma ve birkaç küçük sivilce izi var.', 'Sabah-akşam nazik temizleyici ve her sabah güneş kremi kullan.'),
    symmetry: m(86, 'Gözler ve ağız köşeleri neredeyse aynı hizada.', 'Tek taraflı çiğneme ve yüzüstü uyuma alışkanlığından kaçın.'),
    hair: m(69, 'Saç hacimsiz ve şekilsiz duruyor.', 'Yüz şekline uygun bir kesim ve hafif bir şekillendirici kullan.'),
    profile: hasSide ? m(72, 'Çene ucu hafif geride, boyun açısı yumuşak.', 'Başı öne uzatmadan dik dur; boyun esneme egzersizleri yap.') : null,
  };

  const scores = Object.values(metrics).filter((x): x is Metric => !!x).map((x) => x.score);
  const overall = Math.round(scores.reduce((a, b) => a + b, 0) / scores.length);

  return {
    overall,
    potential: Math.min(97, overall + 12),
    metrics,
    traits: {
      faceShape: 'oval',
      canthalTilt: 'pozitif',
      facialThirds: 'dengeli',
      skinType: 'karma',
      skinConcerns: ['yağlanma', 'göz altı morluğu', 'siyah nokta'],
      hairType: 'dalgalı',
    },
    summary:
      'Demo sonucu: simetrin ve çene hattın güçlü. En hızlı gelişimi cilt bakımı, göz altı ve saç düzeninde görebilirsin; 8 haftalık düzenli rutinle potansiyeline yaklaşabilirsin.',
    strengths: ['Yüksek simetri', 'Belirgin çene hattı', 'Pozitif göz açısı'],
    hairstyles: female
      ? [
          { name: 'Uzun katlı kesim', why: 'Oval yüzde hacmi dengeler ve elmacık kemiklerini öne çıkarır.' },
          { name: 'Perdeli kakül', why: 'Alnı yumuşatır, gözlere dikkat çeker.' },
          { name: 'Omuz hizası lob', why: 'Dalgalı saçla doğal hacim verir.' },
        ]
      : [
          { name: 'Textured crop', why: 'Üstte doku, yanlarda kısa; oval yüzü keskinleştirir.' },
          { name: 'Orta boy quiff', why: 'Alnı açar, yüz oranlarını dengeler.' },
          { name: 'Dalgalı orta uzunluk', why: 'Doğal dalgaları kullanır, yumuşak ama düzenli durur.' },
        ],
    products: [
      { category: 'Temizleyici', ingredient: 'Salisilik asit (BHA) içeren jel', why: 'T bölgesindeki yağlanma ve siyah noktaları azaltır.' },
      { category: 'Nemlendirici', ingredient: 'Yağsız, niasinamid içeren', why: 'Karma ciltte nemi dengeler, gözenek görünümünü küçültür.' },
      { category: 'Güneş kremi', ingredient: 'SPF 50, hafif dokulu', why: 'Leke ve erken yaşlanmayı önlemenin en etkili yolu.' },
      { category: 'Göz kremi', ingredient: 'Kafein içeren', why: 'Göz altı şişlik ve morluk görünümünü azaltır.' },
    ],
    tasks: [
      { title: 'Sabah cilt bakımı', detail: 'Temizleyici, nemlendirici, SPF 50', area: 'skin', time: 'morning' },
      { title: 'Soğuk kompres', detail: 'Göz altına 2 dakika', area: 'eyes', time: 'morning' },
      { title: '2,5 litre su iç', detail: 'Gün boyuna yay', area: 'skin', time: 'day' },
      { title: 'Duruş kontrolü', detail: 'Dik otur, dil damağa yaslı', area: 'jawline', time: 'day' },
      { title: 'Saçını şekillendir', detail: 'Mat krem veya deniz tuzu spreyi', area: 'hair', time: 'morning' },
      { title: 'Kaşlarını tara', detail: 'Kaş jeliyle yukarı doğru', area: 'eyebrows', time: 'morning' },
      { title: 'Akşam cilt bakımı', detail: 'Çift temizleme ve nemlendirici', area: 'skin', time: 'evening' },
      { title: "23:30'dan önce uyu", detail: 'En az 7 saat', area: 'eyes', time: 'evening' },
    ],
  };
}
