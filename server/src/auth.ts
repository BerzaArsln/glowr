// İsteğe bağlı hesap doğrulama (Supabase) ve Pro kontrolü (RevenueCat).
// Ortam değişkenleri yoksa sunucu herkese açık çalışır ve yalnızca IP başına sınır uygular.

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const REVENUECAT_SECRET_KEY = process.env.REVENUECAT_SECRET_KEY;

/** true ise giriş yapmamış istekler reddedilir. */
export const authRequired = process.env.REQUIRE_AUTH === 'true' && !!SUPABASE_URL;
export const proCheckEnabled = !!REVENUECAT_SECRET_KEY;

const userCache = new Map<string, { id: string | null; until: number }>();

/** "Bearer <token>" başlığından Supabase kullanıcı kimliğini doğrular. */
export async function verifyUser(authorization: string | undefined): Promise<string | null> {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY || !authorization?.startsWith('Bearer ')) return null;
  const hit = userCache.get(authorization);
  if (hit && hit.until > Date.now()) return hit.id;
  let id: string | null = null;
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: authorization } });
    if (res.ok) {
      const user = (await res.json()) as { id?: unknown };
      id = typeof user.id === 'string' ? user.id : null;
    }
  } catch {
    id = null;
  }
  userCache.set(authorization, { id, until: Date.now() + 60_000 });
  return id;
}

/** Kullanıcıyı ve (cascade ile) yedeğini kalıcı olarak siler. */
export async function deleteUser(id: string): Promise<boolean> {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) return false;
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { apikey: SUPABASE_SERVICE_ROLE_KEY, Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}` },
  });
  return res.ok;
}

const proCache = new Map<string, { pro: boolean; until: number }>();

/** RevenueCat'te "pro" yetkisi aktif mi? (Uygulama, girişte RevenueCat'e aynı kullanıcı kimliğini verir.) */
export async function isPro(userId: string): Promise<boolean> {
  if (!REVENUECAT_SECRET_KEY) return false;
  const hit = proCache.get(userId);
  if (hit && hit.until > Date.now()) return hit.pro;
  let pro = false;
  try {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      headers: { Authorization: `Bearer ${REVENUECAT_SECRET_KEY}` },
    });
    if (res.ok) {
      const body = (await res.json()) as { subscriber?: { entitlements?: Record<string, { expires_date: string | null }> } };
      const ent = body.subscriber?.entitlements?.pro;
      pro = !!ent && (ent.expires_date === null || new Date(ent.expires_date).getTime() > Date.now());
    }
  } catch {
    pro = false;
  }
  proCache.set(userId, { pro, until: Date.now() + 5 * 60_000 });
  return pro;
}
