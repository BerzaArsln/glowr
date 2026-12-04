// Bellek içi kullanım sınırları. Birden fazla sunucu örneği çalıştıracaksan Redis gibi ortak bir depoya taşı.

type Kind = 'analyze' | 'coach';

const HOURLY: Record<Kind, number> = {
  analyze: Number(process.env.RATE_LIMIT_PER_HOUR ?? 10),
  coach: Number(process.env.COACH_LIMIT_PER_HOUR ?? 40),
};

// Günlük sınırlar yalnızca giriş yapmış kullanıcılara ve Pro kontrolü açıkken uygulanır.
const DAILY: Record<Kind, { free: number; pro: number }> = {
  analyze: { free: Number(process.env.FREE_SCANS_PER_DAY ?? 2), pro: Number(process.env.PRO_SCANS_PER_DAY ?? 10) },
  coach: { free: Number(process.env.FREE_COACH_PER_DAY ?? 5), pro: Number(process.env.PRO_COACH_PER_DAY ?? 80) },
};

const hits = new Map<string, number[]>();

function count(key: string, windowMs: number, limit: number): boolean {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    hits.set(key, recent);
    return false;
  }
  recent.push(now);
  hits.set(key, recent);
  return true;
}

/** İsteğe izin verilirse true. who: kullanıcı kimliği ya da IP. */
export function allow(kind: Kind, who: string, opts: { daily?: 'free' | 'pro' } = {}): boolean {
  if (!count(`${kind}:h:${who}`, 3600_000, HOURLY[kind])) return false;
  if (opts.daily && !count(`${kind}:d:${who}`, 86_400_000, DAILY[kind][opts.daily])) return false;
  return true;
}

// Bellek şişmesin diye eski kayıtları saatte bir temizle.
setInterval(() => {
  const now = Date.now();
  for (const [k, v] of hits) if (v.every((t) => now - t > 86_400_000)) hits.delete(k);
}, 3600_000).unref();
