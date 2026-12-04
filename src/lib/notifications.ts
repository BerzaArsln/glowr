// Yerel bildirimler: günlük görev hatırlatması ve haftalık tarama hatırlatması.
// Sunucu gerekmez; bildirimler telefonda planlanır. (Web'deki karşılığı notifications.web.ts)
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { Settings } from './types';

export const notificationsSupported = true;

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

async function ensurePermission(ask: boolean): Promise<boolean> {
  if (!Device.isDevice) return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Hatırlatmalar',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!ask || !current.canAskAgain) return false;
  return (await Notifications.requestPermissionsAsync()).granted;
}

/**
 * Ayarlara göre tüm hatırlatmaları yeniden planlar.
 * ask=true ise izin henüz verilmediyse kullanıcıya sorulur. İzin yoksa false döner.
 */
export async function syncReminders(settings: Settings, ask = false): Promise<boolean> {
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
    if (!settings.taskReminder && !settings.weeklyScan) return true;
    if (!(await ensurePermission(ask))) return false;

    if (settings.taskReminder) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Glow-up zamanı', body: 'Bugünkü görevlerin seni bekliyor. Serini bozma!' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: settings.reminderHour, minute: 0, channelId: 'reminders' },
      });
    }
    if (settings.weeklyScan) {
      await Notifications.scheduleNotificationAsync({
        content: { title: 'Haftalık tarama', body: 'Yeni bir fotoğraf çek, bu haftaki ilerlemeni gör.' },
        // 1 = Pazar
        trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 1, hour: 11, minute: 0, channelId: 'reminders' },
      });
    }
    return true;
  } catch {
    return false;
  }
}
