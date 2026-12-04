// AI Koç: kendi sunucun varsa oraya, claude.ai önizlemesindeysen doğrudan Claude'a, ikisi de yoksa demo cevaplara gider.
import { getSample } from './claude-bridge';
import { COACH_RULES, coachContext } from './prompts';
import type { Analysis, ChatMessage, Profile } from './types';

const API_URL = process.env.EXPO_PUBLIC_API_URL;
const WINDOW = 16; // modele gönderilen son mesaj sayısı

export type CoachResult = { ok: true; text: string } | { ok: false; error: 'rate_limited' | 'network' | 'refused' };

type Ctx = { profile: Profile | null; analysis: Analysis | undefined };

let tokenProvider: () => Promise<string | null> = async () => null;
export function setCoachTokenProvider(fn: () => Promise<string | null>) {
  tokenProvider = fn;
}

function windowed(history: ChatMessage[]) {
  const msgs = history.slice(-WINDOW).map((m) => ({ role: m.role, content: m.text }));
  while (msgs.length && msgs[0].role !== 'user') msgs.shift();
  return msgs;
}

export async function askCoach(history: ChatMessage[], ctx: Ctx, onText?: (full: string) => void): Promise<CoachResult> {
  const messages = windowed(history);
  if (!messages.length) return { ok: false, error: 'network' };

  if (API_URL) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const token = await tokenProvider().catch(() => null);
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch(`${API_URL}/coach`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ messages, context: coachContext(ctx.profile, ctx.analysis) }),
      });
      const body = await res.json();
      if (res.status === 429) return { ok: false, error: 'rate_limited' };
      if (!res.ok || typeof body?.reply !== 'string') return { ok: false, error: body?.error === 'refused' ? 'refused' : 'network' };
      onText?.(body.reply);
      return { ok: true, text: body.reply };
    } catch {
      return { ok: false, error: 'network' };
    }
  }

  const sample = await getSample();
  if (sample) {
    // Kurallar ve kullanıcı bağlamı ilk kullanıcı mesajının başına eklenir.
    const primed = messages.map((m, i) =>
      i === 0
        ? {
            ...m,
            content: `${COACH_RULES}\n\n[Kullanıcı hakkında]\n${coachContext(ctx.profile, ctx.analysis)}\n\n[Kullanıcının mesajı]\n${m.content}`,
          }
        : m,
    );
    try {
      const { text } = await sample(primed, { modelTier: 'default', cache: false, onText: onText ? (e) => onText(e.text) : undefined });
      return { ok: true, text: text.trim() };
    } catch (e: any) {
      if (e?.code === 'rate_limited') return { ok: false, error: 'rate_limited' };
      // izin verilmediyse demo'ya düş
    }
  }

  const text = demoReply(messages[messages.length - 1].content, ctx);
  // Yazıyormuş gibi göster
  for (let i = 12; i < text.length; i += 12) {
    onText?.(text.slice(0, i));
    await new Promise((r) => setTimeout(r, 25));
  }
  onText?.(text);
  return { ok: true, text };
}

export const COACH_ERRORS: Record<'rate_limited' | 'network' | 'refused', string> = {
  rate_limited: 'Çok sık mesaj gönderildi. Biraz sonra tekrar dene.',
  network: 'Koça ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.',
  refused: 'Bu soruya cevap veremiyorum. Bakım ve stil hakkında başka bir şey sorabilirsin.',
};

export function coachSuggestions(analysis: Analysis | undefined): string[] {
  const base = ['Sabah-akşam cilt rutinim nasıl olmalı?', 'Yüz şekline göre hangi saç modeli yakışır?', 'Çene hattımı nasıl daha belirgin gösterebilirim?', 'Göz altı morluklarım için ne yapabilirim?'];
  if (!analysis) return base;
  const weakest = Object.entries(analysis.metrics)
    .filter(([, m]) => !!m)
    .sort((a, b) => a[1]!.score - b[1]!.score)[0]?.[0];
  const map: Record<string, string> = {
    skin: 'Cilt kalitemi en hızlı nasıl artırırım?',
    jawline: 'Çene hattımı nasıl daha belirgin gösterebilirim?',
    hair: 'Saçım için ne önerirsin?',
    eyes: 'Göz bölgem için ne yapabilirim?',
    eyebrows: 'Kaşlarımı nasıl şekillendirmeliyim?',
    profile: 'Yan profilim nasıl daha iyi görünür?',
    symmetry: 'Yüzüm daha dengeli görünsün diye ne yapabilirim?',
  };
  const first = weakest && map[weakest];
  return first ? [first, ...base.filter((b) => b !== first)].slice(0, 4) : base;
}

// ---------- Demo cevaplar (sunucu ve Claude yokken) ----------

const DEMO: { keys: string[]; reply: string }[] = [
  {
    keys: ['cilt', 'rutin', 'nemlendir', 'temizle'],
    reply:
      'Basit ve düzenli bir rutin en iyisidir:\n\n• Sabah: nazik temizleyici, nemlendirici, SPF 30+ güneş kremi\n• Akşam: temizle, haftada 2-3 gece niasinamid ya da salisilik asit, nemlendirici\n\nYeni ürünleri tek tek ekle ve 4-8 hafta bekle. Analizine göre en çok kazanacağın alan cilt; bu rutini 2 hafta aksatmadan yaparsan farkı görürsün.',
  },
  {
    keys: ['sivilce', 'akne', 'siyah nokta'],
    reply:
      'Sivilce için:\n\n• Günde 2 kez nazik temizleme, sıkma yok\n• Siyah nokta için salisilik asit (%0,5-2), iltihaplı sivilce için benzoil peroksit (%2,5-5)\n• Yastık kılıfını haftada 2 kez değiştir\n\nDerin, ağrılı ya da iz bırakan sivilcelerde mutlaka bir dermatoloğa görün.',
  },
  {
    keys: ['saç', 'model', 'kesim'],
    reply:
      '{shape} bir yüz şeklin var. Yanları kısa, üstü dokulu bir kesim yüz hatlarını öne çıkarır. Saç tipine uygun bir şekillendirici (düz saça kil, dalgalıya krem) formu gün boyu korur. Berbere beğendiğin modelin 2-3 fotoğrafını götür; Rehber bölümündeki "Yüz şekline göre saç modeli" yazısına da göz at.',
  },
  {
    keys: ['çene', 'jawline', 'hat'],
    reply:
      'Çene hattını belirgin göstermek için:\n\n• Duruş: günde 2 set çene geri çekme egzersizi (5 sn tut, 10 tekrar)\n• Ekranı göz hizasına kaldır\n• Sakalın varsa boyun çizgisini net tut\n• Akşamları daha az tuz: yüzdeki şişliği azaltır\n\nBu adımlar kemik yapısını değiştirmez ama hattı daha net gösterir.',
  },
  {
    keys: ['göz', 'morluk', 'şişlik'],
    reply:
      'Göz altı için: 7+ saat düzenli uyku, sabah 1-2 dakika soğuk kompres, akşamları daha az tuz ve göz çevresine de güneş kremi. Kafeinli bir göz kremi şişliği geçici olarak azaltabilir.',
  },
  {
    keys: ['uyku', 'uyu'],
    reply: 'Her gün aynı saatte yatıp kalkmayı dene ve yatmadan 1 saat önce ekranı bırak. 7-9 saat uyku göz altında ve cilt tonunda bir iki hafta içinde fark yaratır.',
  },
  {
    keys: ['sakal', 'kaş'],
    reply:
      'Sakalda boyun çizgisini Adem elmasının iki parmak üstünden al, yanak çizgisini doğal bırak. Kaşlarda yalnızca aradaki ve dağınık tüyleri al; kaşı yukarı tarayıp taşan uçları kısalt. Şeffaf kaş jeli düzenli gösterir.',
  },
  {
    keys: ['stil', 'kıyafet', 'giy', 'renk'],
    reply: 'Oturan kıyafet her şeydir: omuz dikişi omuz bitiminde, pantolon paçası hafif kırık. Yüzüne yakın giydiğin renkler önemli; damarların yeşilse krem ve toprak tonlar, mavi-morsa lacivert ve gri sana daha çok yakışır.',
  },
];

function demoReply(question: string, ctx: Ctx): string {
  const q = question.toLocaleLowerCase('tr-TR');
  const hit = DEMO.find((d) => d.keys.some((k) => q.includes(k)));
  if (hit) {
    const shape = ctx.analysis?.traits.faceShape ?? 'oval';
    return hit.reply.replace('{shape}', shape.charAt(0).toLocaleUpperCase('tr-TR') + shape.slice(1));
  }
  const score = ctx.analysis ? ` Genel puanın ${ctx.analysis.overall}, potansiyelin ${ctx.analysis.potential}.` : '';
  return `Güzel soru!${score} En hızlı ilerlemeyi günlük rutinini aksatmadan yaparak alırsın: cilt bakımı, 7+ saat uyku, 8 bardak su ve duruş. Cilt, saç, sakal, stil ya da çene hattı hakkında daha ayrıntılı bir şey sormak ister misin?\n\n(Demo sürümü: cevaplar örnektir.)`;
}
