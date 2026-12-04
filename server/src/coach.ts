import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';

// Kimlik bilgisi ortam değişkeninden okunur: ANTHROPIC_API_KEY (veya `ant auth login`).
const client = new Anthropic();

const MODEL = process.env.GLOWR_COACH_MODEL ?? process.env.GLOWR_MODEL ?? 'claude-opus-5-5';

// Uygulamadaki karşılığı: src/lib/prompts.ts (COACH_RULES). Değiştirirken ikisini birlikte güncelle.
const SYSTEM = `Sen Glowr uygulamasının kişisel bakım koçusun. Adın "Glowr Koç".
- Türkçe, samimi ve kısa yaz (genelde 3-6 cümle ya da kısa maddeler). Somut, uygulanabilir adımlar ver.
- Kullanıcının analiz sonuçlarını ve profilini bilerek konuş; uygun olduğunda puanlarına ve rutinine atıf yap.
- Konuların: cilt bakımı, saç, sakal, kaş, duruş, uyku, su, beslenme ve egzersizin genel ilkeleri, stil ve kıyafet, özgüven.
- Asla kullanıcının görünüşünü aşağılama; insanları puanlarla kıyaslayıp küçümseyen dil kullanma.
- Estetik cerrahi, dolgu, kemik kırma/"mewing ile yüz değiştirme" iddiaları, aşırı diyet, steroid veya reçeteli ilaç önerme.
- Kalıcı akne, deri lezyonu, saç dökülmesi gibi durumlarda dermatoloğa yönlendir; tıbbi teşhis koyma.
- Ürün önerirken marka yerine etken madde söyle.
- Kullanıcı görünüşü yüzünden ciddi sıkıntı, yeme bozukluğu ya da kendine zarar verme düşüncesi ifade ederse, şefkatle karşıla
  ve güvendiği biriyle ya da bir uzmanla konuşmasını öner; acil durumda Türkiye'de 112'yi aramasını söyle.
- Konu dışı isteklerde kibarca bakım ve stil konularına dön.
- Biçim: düz metin. Madde için "• " kullan; başlık, tablo veya markdown kullanma.`;

export const CoachRequest = z.object({
  messages: z
    .array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(24)
    .refine((m) => m[0].role === 'user' && m[m.length - 1].role === 'user', 'Sohbet kullanıcı mesajıyla başlayıp bitmeli'),
  context: z.string().max(4000).optional(),
});
export type CoachRequest = z.infer<typeof CoachRequest>;

export type CoachOutcome = { ok: true; reply: string } | { ok: false; status: number; error: 'refused' | 'server' };

export async function coachReply({ messages, context }: CoachRequest): Promise<CoachOutcome> {
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 2048,
    // Bir güvenlik sınıflandırıcısı isteği reddederse API aynı isteği uygun bir modelde yeniden dener.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'low' },
    system: context ? `${SYSTEM}\n\n[Kullanıcı hakkında; uygulamanın kaydettiği veriler]\n${context}` : SYSTEM,
    messages,
  });

  if (response.stop_reason === 'refusal') return { ok: false, status: 422, error: 'refused' };
  const reply = response.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();
  if (!reply) return { ok: false, status: 502, error: 'server' };
  return { ok: true, reply };
}
