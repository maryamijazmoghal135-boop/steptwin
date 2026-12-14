import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { fmt, minutesToWalk } from './health';
import type { Settings } from './types';

const enabled = Platform.OS !== 'web';

export function configureNotifications() {
  if (!enabled) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
  if (Platform.OS === 'android') {
    Notifications.setNotificationChannelAsync('default', {
      name: 'Step reminders',
      // eslint-disable-next-line import/namespace -- re-exported via export *, which the lint resolver misses
      importance: Notifications.AndroidImportance.HIGH,
    }).catch(() => {});
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!enabled) return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    const res = await Notifications.requestPermissionsAsync();
    return res.granted;
  } catch {
    return false;
  }
}

async function cancelWithPrefix(prefix: string) {
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    all.filter((n) => n.identifier.startsWith(prefix)).map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

function inQuietHours(hour: number, s: Settings): boolean {
  if (s.quietStart === s.quietEnd) return false;
  if (s.quietStart > s.quietEnd) return hour >= s.quietStart || hour < s.quietEnd;
  return hour >= s.quietStart && hour < s.quietEnd;
}

/** Cancel every reminder this app has scheduled (used when all data is reset). */
export async function cancelAllReminders() {
  if (!enabled) return;
  try {
    await Notifications.cancelAllScheduledNotificationsAsync();
  } catch (e) {
    console.warn('cancelAllReminders failed', e);
  }
}

/** Show a notification right away, unless it is quiet hours. */
export async function notifyNow(title: string, body: string, s: Settings, now = new Date()) {
  if (!enabled || inQuietHours(now.getHours(), s)) return;
  try {
    await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null });
  } catch {
    // permission denied
  }
}

const REMINDER_HOURS: { hour: number; title: string }[] = [
  { hour: 10, title: 'Morning check-in ☀️' },
  { hour: 12, title: 'Midday nudge 🚶' },
  { hour: 14, title: 'Afternoon check-in' },
  { hour: 16, title: 'Keep your twin in shape' },
  { hour: 18, title: 'Evening push 💪' },
  { hour: 20, title: 'Your twin is waiting' },
  { hour: 21, title: 'Last call for today 🌙' },
];

/**
 * Reschedule today's "steps left" reminders using the latest step count.
 * Called whenever steps change (throttled) and from the background task.
 * Pass `exact: false` when the count may be out of date (Android in the
 * background, where the step sensor isn't read), so the reminders don't quote it.
 */
export async function scheduleStepAlerts(steps: number, goal: number, s: Settings, now = new Date(), exact = true) {
  if (!enabled) return;
  try {
    await cancelWithPrefix('steps-');
    if (!s.alertsEnabled || steps >= goal) return;
    const left = goal - steps;
    for (const r of REMINDER_HOURS) {
      if (inQuietHours(r.hour, s)) continue;
      const at = new Date(now.getFullYear(), now.getMonth(), now.getDate(), r.hour, 0, 0);
      if (at <= now) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `steps-${r.hour}`,
        content: {
          title: r.title,
          body: exact
            ? `${fmt(left)} steps to go — about a ${minutesToWalk(left)}-minute walk. Don’t let your twin grow!`
            : 'Open StepTwin to see how many steps are left today. Don’t let your twin grow!',
        },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: at },
      });
    }
  } catch (e) {
    console.warn('scheduleStepAlerts failed', e);
  }
}

export async function scheduleWaterReminders(s: Settings) {
  if (!enabled) return;
  try {
    await cancelWithPrefix('water-');
    if (!s.waterReminders) return;
    const start = Math.max(s.quietEnd + 1, 8);
    for (let h = start; h < 24; h += s.waterIntervalHours) {
      if (inQuietHours(h, s)) continue;
      await Notifications.scheduleNotificationAsync({
        identifier: `water-${h}`,
        content: { title: 'Water break 💧', body: 'Have a glass of water and log it in StepTwin.' },
        trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: h, minute: 30 },
      });
    }
  } catch (e) {
    console.warn('scheduleWaterReminders failed', e);
  }
}

export async function scheduleWeeklyReport(s: Settings) {
  if (!enabled) return;
  try {
    await cancelWithPrefix('weekly');
    if (!s.weeklyReport) return;
    // Weeks run Monday-Sunday, so send the report on Monday morning once the
    // week is complete (weekday 2 = Monday), after quiet hours end.
    await Notifications.scheduleNotificationAsync({
      identifier: 'weekly-report',
      content: { title: 'Your weekly StepTwin report 📊', body: 'See how last week went and how your twin changed.' },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.WEEKLY, weekday: 2, hour: Math.max(9, s.quietEnd), minute: 0 },
    });
  } catch (e) {
    console.warn('scheduleWeeklyReport failed', e);
  }
}
