export type Profile = {
  name: string;
  username: string;
  age: number;
  heightCm: number;
  weightKg: number;
  goal: number;
  photoUri: string | null;
  createdAt: string; // date key
  /** Twin growth before this day is forgotten (set when the photo changes). */
  twinSince: string;
};

export type EffectStyle = 'puff' | 'fade';
export type Visibility = 'friends' | 'nobody';

export type Settings = {
  effectStyle: EffectStyle;
  effectStrength: number; // 0.25 .. 1
  alertsEnabled: boolean;
  quietStart: number; // hour, 0-23
  quietEnd: number; // hour, 0-23
  waterReminders: boolean;
  waterIntervalHours: number;
  waterGoal: number; // glasses
  weeklyReport: boolean;
  photoVisibility: Visibility;
  statsVisibility: Visibility;
  demoMode: boolean;
};

export type DayRecord = {
  date: string;
  steps: number;
  goal: number;
  /** epoch ms when the goal was first reached that day */
  goalHitAt?: number;
};

export type Friend = {
  id: string;
  name: string;
  username: string;
  color: string;
  goal: number;
  activity: number; // average fraction of goal they walk, e.g. 0.95
  sharesPhoto: boolean;
  addedByUser: boolean;
  addedAt: string;
};

export type ChallengeType = 'most' | 'race';

export type Challenge = {
  id: string;
  title: string;
  type: ChallengeType;
  target?: number; // for race
  friendIds: string[];
  start: string;
  end: string;
};

export type Cheer = {
  id: string;
  fromId: string;
  text: string;
  at: number;
  read: boolean;
};

export type JourneyProgress = {
  id: string;
  startLifetime: number;
  startedAt: string;
  completedAt?: string;
};

export type AppState = {
  version: 1;
  profile: Profile | null;
  settings: Settings;
  history: Record<string, DayRecord>;
  /** steps added by hand (demo mode / web) per day */
  extraSteps: Record<string, number>;
  /** Android: steps accumulated from the live sensor per day */
  sensorSteps: Record<string, number>;
  water: Record<string, number>;
  questsDone: Record<string, string[]>;
  friends: Friend[];
  challenges: Challenge[];
  cheersSent: Record<string, number>;
  inbox: Cheer[];
  journeys: JourneyProgress[];
  goalSuggestionDismissedAt?: string;
  notified: Record<string, string[]>; // date -> milestone ids already notified
};
