import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

// without a handler, notifications are not shown while the app is open
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }),
});

/** Schedules or cancels the 8 pm reminder. Returns false if notifications aren't allowed. */
export async function syncReminder(enabled: boolean) {
  await Notifications.cancelAllScheduledNotificationsAsync();
  if (!enabled) return true;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('daily', { name: 'Daily reminder', importance: Notifications.AndroidImportance.DEFAULT });
  }
  let status = await Notifications.getPermissionsAsync();
  if (!status.granted) status = await Notifications.requestPermissionsAsync();
  if (!status.granted) return false;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'Finora', body: "Don't forget to log today's expenses." },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 20, minute: 0, channelId: 'daily' },
  });
  return true;
}
