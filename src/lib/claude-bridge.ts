// Web önizlemesi claude.ai'de bir "artifact" olarak açıldığında, sayfa sunucu olmadan
// doğrudan Claude'a soru sorabilir (sample) ve verileri kalıcı saklayabilir (db).
// Mobil uygulamada bu nesneler yoktur; her fonksiyon null döner ve uygulama kendi sunucusunu kullanır.
import { Platform } from 'react-native';

type SampleOpts = {
  images?: Blob[];
  modelTier?: 'quick' | 'default' | 'complex';
  cache?: boolean;
  onText?: (e: { text: string; delta: string }) => void;
  signal?: AbortSignal;
};
type SampleInput = string | { role: 'user' | 'assistant'; content: string }[];
export type SampleFn = ((input: SampleInput, opts?: SampleOpts) => Promise<{ text: string; truncated?: boolean }>) & {
  json?: (input: SampleInput, opts?: SampleOpts) => Promise<unknown>;
  limits?: () => Promise<{ images?: boolean }>;
};

type DocRef = {
  get: () => Promise<{ exists: boolean; data: () => Record<string, any> | undefined }>;
  set: (data: Record<string, unknown>) => Promise<void>;
  delete: () => Promise<void>;
};
type Db = { doc: (path: string) => DocRef };
type User = { id: () => Promise<string | null> };

const host = (): { use: (name: string) => Promise<any> } | null => {
  if (Platform.OS !== 'web' || typeof globalThis === 'undefined') return null;
  const c = (globalThis as any).claude;
  return c && typeof c.use === 'function' ? c : null;
};

const cache = new Map<string, Promise<any>>();
function use<T>(name: string): Promise<T | null> {
  if (!cache.has(name)) {
    const h = host();
    const p = h
      ? Promise.race([h.use(name).catch(() => null), new Promise((r) => setTimeout(() => r(null), 10000))])
      : Promise.resolve(null);
    cache.set(name, p);
  }
  return cache.get(name)! as Promise<T | null>;
}

export const getSample = () => use<SampleFn>('sample');

/** "data:image/jpeg;base64,..." -> Blob (fetch kullanmadan, sayfa kısıtlarına takılmaz). */
export function base64ToBlob(base64: string, type = 'image/jpeg'): Blob {
  const bin = atob(base64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
}

/** Modelin cevabından ilk JSON nesnesini çıkarır. */
export function extractJson(text: string): any {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end <= start) throw new Error('JSON bulunamadı');
  return JSON.parse(text.slice(start, end + 1));
}

// ---------- Kalıcı kayıt (kişiye özel, yalnızca o kişi okuyabilir) ----------

let userPrefix: Promise<string | null> | null = null;
function prefix(): Promise<string | null> {
  if (!userPrefix) {
    userPrefix = (async () => {
      const [db, user] = await Promise.all([use<Db>('db'), use<User>('user')]);
      if (!db || !user) return null;
      const id = await user.id();
      return id ? `data/users/${id}` : null;
    })().catch(() => null);
  }
  return userPrefix;
}

/** Kişinin kendi alanındaki bir belge (data/users/<id>/<name>), yoksa null. */
export async function userDoc(name: string): Promise<DocRef | null> {
  const [p, db] = await Promise.all([prefix(), use<Db>('db')]);
  if (!p || !db) return null;
  return db.doc(`${p}/${name}`);
}
