// Web'de yerel bildirim planlanamaz; ayarlar yine de kaydedilir ve mobil uygulamada çalışır.
import type { Settings } from './types';

export const notificationsSupported = false;

export async function syncReminders(_settings: Settings, _ask = false): Promise<boolean> {
  return false;
}
