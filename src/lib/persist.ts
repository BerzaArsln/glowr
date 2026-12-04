// Telefonda kalıcı kayıt: veriler AsyncStorage'da, fotoğraflar uygulamanın belge klasöründe.
// (Web önizlemesindeki karşılığı persist.web.ts; Metro platforma göre doğru dosyayı seçer.)
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory, File, Paths } from 'expo-file-system';

const KEY = 'glowr:v3';
const OLD_KEYS = ['glowr:v2'];

export async function loadState(): Promise<string | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (raw) return raw;
  for (const k of OLD_KEYS) {
    const old = await AsyncStorage.getItem(k);
    if (old) return old;
  }
  return null;
}

export function saveState(json: string) {
  AsyncStorage.setItem(KEY, json).catch(() => {});
}

export async function clearState() {
  await AsyncStorage.multiRemove([KEY, ...OLD_KEYS]).catch(() => {});
  try {
    const dir = new Directory(Paths.document, 'scans');
    if (dir.exists) dir.delete();
  } catch {
    // klasör yoksa sorun değil
  }
}

/**
 * Kameranın verdiği dosya geçici önbellektedir ve sistem onu silebilir.
 * Taramalar kalıcı olsun diye fotoğraf belge klasörüne kopyalanır.
 */
export async function keepPhoto(uri: string, name: string): Promise<string> {
  try {
    const dir = new Directory(Paths.document, 'scans');
    dir.create({ intermediates: true, idempotent: true });
    const dest = new File(dir, `${name}.jpg`);
    if (dest.exists) dest.delete();
    await new File(uri).copy(dest);
    return dest.uri;
  } catch {
    return uri;
  }
}
