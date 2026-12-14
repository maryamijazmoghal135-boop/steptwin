import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { Directory, File, Paths } from 'expo-file-system';
import { dateKey } from './dates';
import { seedFriends } from './friends';
import type { AppState, Settings } from './types';

export const STORAGE_KEY = 'steptwin:state:v1';

export const DEFAULT_SETTINGS: Settings = {
  effectStyle: 'puff',
  effectStrength: 1,
  alertsEnabled: true,
  quietStart: 22,
  quietEnd: 8,
  waterReminders: true,
  waterIntervalHours: 2,
  waterGoal: 8,
  weeklyReport: true,
  photoVisibility: 'friends',
  statsVisibility: 'friends',
  demoMode: Platform.OS === 'web',
};

export function defaultState(): AppState {
  return {
    version: 1,
    profile: null,
    settings: DEFAULT_SETTINGS,
    history: {},
    extraSteps: {},
    sensorSteps: {},
    water: {},
    questsDone: {},
    friends: seedFriends(dateKey()),
    challenges: [],
    cheersSent: {},
    inbox: [],
    journeys: [],
    notified: {},
  };
}

export async function loadState(): Promise<AppState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = defaultState();
    return { ...base, ...parsed, settings: { ...base.settings, ...(parsed.settings ?? {}) } };
  } catch {
    return defaultState();
  }
}

export async function saveState(state: AppState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not save StepTwin data', e);
  }
}

/**
 * Copy a picked photo into the app's document folder so the OS can't clear it.
 * On web the picker already returns a self-contained URI.
 */
export async function persistPhoto(uri: string, previous?: string | null): Promise<string> {
  if (Platform.OS === 'web') return webDataUrl(uri);
  try {
    const dir = new Directory(Paths.document, 'twin');
    dir.create({ idempotent: true, intermediates: true });
    const dest = new File(dir, `photo-${Date.now()}.jpg`);
    await new File(uri).copy(dest);
    if (previous && previous.startsWith(dir.uri)) {
      try {
        new File(previous).delete();
      } catch {
        // old photo already gone
      }
    }
    return dest.uri;
  } catch (e) {
    console.warn('Could not copy photo, using original URI', e);
    return uri;
  }
}

/**
 * Web only: the picker returns a temporary blob: URL that dies on reload, so
 * shrink the image and keep it as a data: URL that can be saved with the app data.
 */
async function webDataUrl(uri: string, maxW = 600): Promise<string> {
  if (uri.startsWith('data:') && uri.length < 1_500_000) return uri;
  try {
    const doc = (globalThis as any).document;
    const img = new (globalThis as any).Image();
    img.src = uri;
    await img.decode();
    const scale = Math.min(1, maxW / img.naturalWidth);
    const canvas = doc.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.85);
  } catch {
    return uri;
  }
}
