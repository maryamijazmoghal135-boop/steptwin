// Background refresh: every so often the OS wakes the app so it can re-read
// today's steps (iOS) and update the "steps left" reminders.
import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import { Pedometer } from 'expo-sensors';
import { Platform } from 'react-native';
import { dateKey, startOfDay } from './dates';
import { scheduleStepAlerts } from './notify';
import { loadState } from './storage';

export const REFRESH_TASK = 'steptwin-refresh';

if (Platform.OS !== 'web') {
  TaskManager.defineTask(REFRESH_TASK, async () => {
    try {
      const state = await loadState();
      if (!state.profile) return BackgroundTask.BackgroundTaskResult.Success;
      const today = dateKey();
      let sensor = state.sensorSteps[today] ?? 0;
      if (Platform.OS === 'ios') {
        const res = await Pedometer.getStepCountAsync(startOfDay(), new Date());
        sensor = res.steps;
      }
      const steps = sensor + (state.extraSteps[today] ?? 0);
      // Android only counts steps while the app is open, so the saved count may
      // be behind: keep the reminders but don't quote a number.
      await scheduleStepAlerts(steps, state.profile.goal, state.settings, new Date(), Platform.OS === 'ios');
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function registerBackgroundRefresh() {
  if (Platform.OS === 'web') return;
  try {
    const status = await BackgroundTask.getStatusAsync();
    if (status !== BackgroundTask.BackgroundTaskStatus.Available) return;
    const registered = await TaskManager.isTaskRegisteredAsync(REFRESH_TASK);
    if (!registered) await BackgroundTask.registerTaskAsync(REFRESH_TASK, { minimumInterval: 30 });
  } catch (e) {
    console.warn('Background refresh not available', e);
  }
}
