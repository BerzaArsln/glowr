// Web önizlemesinde kalıcı kayıt (claude.ai artifact'ı).
// Ana durum tek belgede, her tarama (fotoğraflarıyla) ayrı belgede tutulur; böylece belge boyutu sınırına takılmaz.
// Belgeler kişiye özeldir: data/users/<kişi>/... yolunu başka kimse, sayfanın sahibi bile okuyamaz.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { userDoc } from './claude-bridge';
import type { Scan } from './types';

const KEY = 'glowr:v3';

const savedScans = new Set<string>();

async function readJson(name: string): Promise<any | null> {
  const doc = await userDoc(name);
  if (!doc) return null;
  try {
    const snap = await doc.get();
    if (!snap?.exists) return null;
    const data = snap.data();
    return typeof data?.json === 'string' ? JSON.parse(data.json) : null;
  } catch {
    return null;
  }
}

export async function loadState(): Promise<string | null> {
  const main = await readJson('app');
  if (main) {
    const ids: string[] = Array.isArray(main.scanIds) ? main.scanIds : [];
    const scans = (await Promise.all(ids.map((id) => readJson(`scan-${id}`)))).filter(Boolean) as Scan[];
    scans.forEach((s) => savedScans.add(s.id));
    delete main.scanIds;
    return JSON.stringify({ ...main, scans });
  }
  try {
    return await AsyncStorage.getItem(KEY);
  } catch {
    return null; // sandbox'ta localStorage kapalı olabilir
  }
}

// Yazmalar sırayla yapılır (aynı belgeye aynı anda tek yazma) ve arka arkaya gelenler birleştirilir.
let chain: Promise<void> = Promise.resolve();
let pending: string | null = null;

export function saveState(json: string) {
  try {
    AsyncStorage.setItem(KEY, json).catch(() => {});
  } catch {
    // yok say
  }
  pending = json;
  chain = chain.then(flush, flush);
}

async function flush() {
  if (pending === null) return;
  const data = JSON.parse(pending);
  pending = null;
  const scans: Scan[] = data.scans ?? [];
  const ids = scans.map((s) => s.id);

  for (const scan of scans) {
    if (savedScans.has(scan.id)) continue;
    const doc = await userDoc(`scan-${scan.id}`);
    if (!doc) return;
    try {
      await doc.set({ json: JSON.stringify(scan), createdAt: scan.createdAt });
      savedScans.add(scan.id);
    } catch {
      return; // bir sonraki değişiklikte yeniden denenir
    }
  }
  for (const id of [...savedScans]) {
    if (ids.includes(id)) continue;
    const doc = await userDoc(`scan-${id}`);
    try {
      await doc?.delete();
      savedScans.delete(id);
    } catch {
      // yok say
    }
  }
  const main = await userDoc('app');
  if (!main) return;
  try {
    await main.set({ json: JSON.stringify({ ...data, scans: undefined, scanIds: ids }), savedAt: new Date().toISOString() });
  } catch {
    // yok say
  }
}

export async function clearState() {
  try {
    await AsyncStorage.removeItem(KEY);
  } catch {
    // yok say
  }
}

/** Önizlemede fotoğraf küçük bir kopya olarak taramayla birlikte saklanır. */
export async function keepPhoto(uri: string, _name: string): Promise<string> {
  try {
    const ref = await ImageManipulator.manipulate(uri).resize({ width: 360 }).renderAsync();
    const out = await ref.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
    return out.base64 ? `data:image/jpeg;base64,${out.base64}` : uri;
  } catch {
    return uri;
  }
}
