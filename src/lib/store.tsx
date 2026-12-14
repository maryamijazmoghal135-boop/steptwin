/* eslint-disable react-hooks/set-state-in-effect --
 * The effects below keep persisted, derived records (today's history entry,
 * finished quests, journeys, notifications sent) in step with the live step
 * sensor and the clock. Each one bails out when nothing changed, so they settle
 * after a single extra render. */
import { Pedometer } from 'expo-sensors';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState as RNAppState, Platform } from 'react-native';
import { badgeDone, BADGES, type BadgeCtx } from './badges';
import { addDays, dateKey, parseKey, startOfDay } from './dates';
import { challengeStandings, challengeStatus, incomingCheerFor, makeFriend } from './friends';
import { distanceKm, fmt } from './health';
import { JOURNEYS } from './journeys';
import { cancelAllReminders, notifyNow, scheduleStepAlerts, scheduleWaterReminders, scheduleWeeklyReport } from './notify';
import { computeStreak, lifetimeSteps, type History } from './progress';
import { questsForDay } from './quests';
import { uid } from './random';
import { DEFAULT_SETTINGS, defaultState, loadState, persistPhoto, saveState } from './storage';
import type { AppState, Challenge, Friend, JourneyProgress, Profile, Settings } from './types';

export type SensorStatus = 'checking' | 'live' | 'unavailable' | 'denied';

type Store = {
  ready: boolean;
  state: AppState;
  now: Date;
  today: string;
  todaySteps: number;
  sensor: SensorStatus;
  stepsOn: (key: string) => number;
  completeOnboarding: (p: Omit<Profile, 'createdAt' | 'twinSince'>) => Promise<void>;
  updateProfile: (p: Partial<Profile>) => void;
  changePhoto: (uri: string, resetTwin: boolean) => Promise<void>;
  updateSettings: (s: Partial<Settings>) => void;
  addSteps: (n: number) => void;
  addWater: (delta: number) => void;
  toggleQuest: (id: string) => void;
  addFriend: (username: string, name?: string) => Friend | null;
  removeFriend: (id: string) => void;
  sendCheer: (friendId: string, text: string) => boolean;
  markInboxRead: () => void;
  createChallenge: (c: Omit<Challenge, 'id'>) => string;
  deleteChallenge: (id: string) => void;
  startJourney: (id: string) => void;
  setGoal: (goal: number) => void;
  dismissGoalSuggestion: () => void;
  loadDemoHistory: () => void;
  resetAll: () => void;
};

const Ctx = createContext<Store | null>(null);

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore must be used inside StoreProvider');
  return s;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(defaultState);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [sensor, setSensor] = useState<SensorStatus>('checking');
  // iOS: today's count read from the system, tagged with the day it belongs to
  // so a reading from before midnight is never used for the new day.
  const [iosSensor, setIosSensor] = useState<{ day: string; steps: number } | null>(null);
  const iosSync = useRef<(() => Promise<void>) | null>(null);
  const today = dateKey(now);

  // ---- load & persist ------------------------------------------------------
  useEffect(() => {
    loadState().then((s) => {
      setState(s);
      setReady(true);
    });
  }, []);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!ready) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => saveState(state), 400);
  }, [state, ready]);

  // ---- clock: re-render every 30s, and when the app comes back -------------
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30000);
    const sub = RNAppState.addEventListener('change', (s) => s === 'active' && setNow(new Date()));
    return () => {
      clearInterval(t);
      sub.remove();
    };
  }, []);

  // ---- step sensor ---------------------------------------------------------
  const hasProfile = !!state.profile;
  useEffect(() => {
    if (!ready || !hasProfile) return;
    if (Platform.OS === 'web') {
      setSensor('unavailable');
      return;
    }
    let cancelled = false;
    let sub: { remove: () => void } | null = null;
    let poll: ReturnType<typeof setInterval> | null = null;

    (async () => {
      try {
        const available = await Pedometer.isAvailableAsync();
        if (!available) return setSensor('unavailable');
        const perm = await Pedometer.requestPermissionsAsync();
        if (!perm.granted) return setSensor('denied');
        if (cancelled) return;
        setSensor('live');

        if (Platform.OS === 'ios') {
          // iOS keeps its own step history: read it directly.
          const refresh = async () => {
            const start = startOfDay();
            const day = dateKey(start);
            try {
              const r = await Pedometer.getStepCountAsync(start, new Date());
              if (!cancelled) setIosSensor({ day, steps: r.steps });
            } catch {}
          };
          // Back-fill the last week from the system's full-day counts, so days
          // the app was only open for part of (or not at all) get their real
          // totals and history/streaks aren't empty on day one.
          const backfill = async () => {
            const todayKey = dateKey();
            for (let i = 1; i <= 7; i++) {
              const day = addDays(todayKey, -i);
              try {
                const r = await Pedometer.getStepCountAsync(parseKey(day), parseKey(addDays(day, 1)));
                if (cancelled) return;
                setState((s) => backfillDay(s, day, r.steps));
              } catch {}
            }
          };
          const sync = async () => {
            await backfill();
            await refresh();
          };
          await sync();
          if (cancelled) return;
          iosSync.current = sync;
          sub = Pedometer.watchStepCount(() => refresh());
          poll = setInterval(refresh, 60000);
        } else {
          // Android: the live sensor counts from when we subscribe, so add deltas.
          let last = 0;
          sub = Pedometer.watchStepCount(({ steps }) => {
            const delta = steps - last;
            last = steps;
            if (delta <= 0) return;
            const day = dateKey();
            setState((s) => ({ ...s, sensorSteps: { ...s.sensorSteps, [day]: (s.sensorSteps[day] ?? 0) + delta } }));
          });
        }
      } catch {
        setSensor('unavailable');
      }
    })();

    return () => {
      cancelled = true;
      iosSync.current = null;
      sub?.remove();
      if (poll) clearInterval(poll);
    };
  }, [ready, hasProfile]);

  // iOS: when the day changes (midnight, or reopening the app the next
  // morning), finish off yesterday's record and read the new day's count.
  useEffect(() => {
    iosSync.current?.();
  }, [today]);

  const sensorToday =
    Platform.OS === 'ios' && iosSensor !== null && iosSensor.day === today ? iosSensor.steps : (state.sensorSteps[today] ?? 0);
  const todaySteps = sensorToday + (state.extraSteps[today] ?? 0);
  const goal = state.profile?.goal ?? 10000;

  // ---- keep today's record in history -------------------------------------
  useEffect(() => {
    if (!ready || !state.profile) return;
    setState((s) => {
      const prev = s.history[today];
      if (prev && prev.steps === todaySteps && prev.goal === goal) return s;
      // Keep the first time the goal was reached, but drop it if the day no
      // longer meets the goal (goal raised, or hand-added steps removed).
      const goalHitAt = todaySteps >= goal ? (prev?.goalHitAt ?? Date.now()) : undefined;
      return {
        ...s,
        sensorSteps: Platform.OS === 'ios' ? { ...s.sensorSteps, [today]: sensorToday } : s.sensorSteps,
        history: { ...s.history, [today]: { date: today, steps: todaySteps, goal, goalHitAt } },
      };
    });
  }, [ready, today, todaySteps, goal, sensorToday, state.profile]);

  // ---- milestone alerts ----------------------------------------------------
  useEffect(() => {
    if (!ready || !state.profile) return;
    const pct = todaySteps / goal;
    const milestones: [string, number, string, string][] = [
      ['50', 0.5, 'Halfway there! 🎉', `${fmt(goal - todaySteps)} steps left to keep your twin in shape.`],
      ['75', 0.75, 'Three quarters done 🔥', `Only ${fmt(goal - todaySteps)} steps to go!`],
      ['100', 1, 'Goal reached! 🏆', `${fmt(todaySteps)} steps today. Your twin is holding steady.`],
    ];
    const done = state.notified[today] ?? [];
    const fresh = milestones.filter(([id, p]) => pct >= p && !done.includes(id));
    if (fresh.length) {
      if (state.settings.alertsEnabled) {
        const [, , title, body] = fresh[fresh.length - 1];
        notifyNow(title, body, state.settings);
      }
      setState((s) => ({ ...s, notified: { ...s.notified, [today]: [...done, ...fresh.map((m) => m[0])] } }));
    }
  }, [ready, todaySteps, goal, today, state.profile, state.settings, state.notified]);

  // ---- "steps left" reminders ---------------------------------------------
  // Rescheduling is throttled to once a minute while walking, with a trailing
  // run so the reminders always end up with the latest count. A new day,
  // reaching the goal or a settings change reschedules straight away.
  const alertArgs = useRef<{ steps: number; goal: number; settings: Settings; day: string } | null>(null);
  const lastAlertRun = useRef<{ at: number; reached: boolean; settings: Settings | null; day: string }>({ at: 0, reached: false, settings: null, day: '' });
  const alertTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelAlertTimer = () => {
    if (alertTimer.current) clearTimeout(alertTimer.current);
    alertTimer.current = null;
  };
  useEffect(() => {
    if (!ready || !hasProfile) return;
    alertArgs.current = { steps: todaySteps, goal, settings: state.settings, day: today };
    const run = () => {
      cancelAlertTimer();
      const a = alertArgs.current;
      if (!a) return;
      lastAlertRun.current = { at: Date.now(), reached: a.steps >= a.goal, settings: a.settings, day: a.day };
      scheduleStepAlerts(a.steps, a.goal, a.settings);
    };
    const last = lastAlertRun.current;
    const reached = todaySteps >= goal;
    if (last.settings !== state.settings || last.day !== today || last.reached !== reached) return run();
    if (reached) return cancelAlertTimer(); // already cancelled for today
    const wait = 60000 - (Date.now() - last.at);
    if (wait <= 0) run();
    else if (!alertTimer.current) alertTimer.current = setTimeout(run, wait);
  }, [ready, hasProfile, todaySteps, goal, today, state.settings]);
  useEffect(() => cancelAlertTimer, []);

  // Water + weekly report schedules follow settings.
  const { waterReminders, waterIntervalHours, quietStart, quietEnd, weeklyReport } = state.settings;
  useEffect(() => {
    if (!ready || !hasProfile) return;
    const sched = { ...DEFAULT_SETTINGS, waterReminders, waterIntervalHours, quietStart, quietEnd, weeklyReport };
    scheduleWaterReminders(sched);
    scheduleWeeklyReport(sched);
  }, [ready, hasProfile, waterReminders, waterIntervalHours, quietStart, quietEnd, weeklyReport]);

  // ---- auto quests ---------------------------------------------------------
  useEffect(() => {
    if (!ready || !state.profile) return;
    const done = state.questsDone[today] ?? [];
    const ctx = { steps: todaySteps, goal, now, history: state.history, today };
    const newly = questsForDay(today).filter((q) => q.auto && !done.includes(q.id) && q.auto(ctx));
    if (newly.length) setState((s) => ({ ...s, questsDone: { ...s.questsDone, [today]: [...done, ...newly.map((q) => q.id)] } }));
  }, [ready, todaySteps, today, now, goal, state.profile, state.questsDone, state.history]);

  // ---- journeys: mark complete --------------------------------------------
  useEffect(() => {
    if (!ready || !state.profile) return;
    const active = state.journeys.find((j) => !j.completedAt);
    if (!active) return;
    const def = JOURNEYS.find((j) => j.id === active.id);
    if (!def) return;
    const km = distanceKm(lifetimeSteps(state.history) - active.startLifetime, state.profile.heightCm);
    if (km >= def.km) {
      setState((s) => ({ ...s, journeys: s.journeys.map((j) => (j === active ? { ...j, completedAt: today } : j)) }));
      if (state.settings.alertsEnabled) notifyNow('Journey complete! 🗺️', `You walked all of ${def.title}.`, state.settings);
    }
  }, [ready, state.history, state.journeys, state.profile, today, state.settings]);

  // ---- a friendly cheer from a (fake) friend each day ----------------------
  useEffect(() => {
    if (!ready || !state.profile || now.getHours() < 9) return;
    const id = `in-${today}`;
    if (state.inbox.some((c) => c.id === id)) return;
    const c = incomingCheerFor(state.friends, today);
    if (!c) return;
    setState((s) => ({ ...s, inbox: [{ id, ...c, at: Date.now(), read: false }, ...s.inbox].slice(0, 30) }));
  }, [ready, today, now, state.profile, state.inbox, state.friends]);

  // ---- actions --------------------------------------------------------------
  const stepsOn = useCallback((key: string) => (key === today ? todaySteps : (state.history[key]?.steps ?? 0)), [today, todaySteps, state.history]);

  const completeOnboarding = useCallback(async (p: Omit<Profile, 'createdAt' | 'twinSince'>) => {
    const photoUri = p.photoUri ? await persistPhoto(p.photoUri) : null;
    const d = dateKey();
    setState((s) => ({ ...s, profile: { ...p, photoUri, createdAt: d, twinSince: d } }));
  }, []);

  const updateProfile = useCallback((p: Partial<Profile>) => {
    setState((s) => (s.profile ? { ...s, profile: { ...s.profile, ...p } } : s));
  }, []);

  const changePhoto = useCallback(async (uri: string, resetTwin: boolean) => {
    const prev = state.profile?.photoUri;
    const photoUri = await persistPhoto(uri, prev);
    setState((s) => (s.profile ? { ...s, profile: { ...s.profile, photoUri, twinSince: resetTwin ? dateKey() : s.profile.twinSince } } : s));
  }, [state.profile?.photoUri]);

  const updateSettings = useCallback((p: Partial<Settings>) => {
    setState((s) => ({ ...s, settings: { ...s.settings, ...p } }));
  }, []);

  const addSteps = useCallback((n: number) => {
    const d = dateKey();
    setState((s) => ({ ...s, extraSteps: { ...s.extraSteps, [d]: Math.max(0, (s.extraSteps[d] ?? 0) + n) } }));
  }, []);

  const addWater = useCallback((delta: number) => {
    const d = dateKey();
    setState((s) => ({ ...s, water: { ...s.water, [d]: Math.max(0, Math.min(20, (s.water[d] ?? 0) + delta)) } }));
  }, []);

  const toggleQuest = useCallback((id: string) => {
    const d = dateKey();
    setState((s) => {
      const done = s.questsDone[d] ?? [];
      return { ...s, questsDone: { ...s.questsDone, [d]: done.includes(id) ? done.filter((x) => x !== id) : [...done, id] } };
    });
  }, []);

  const addFriend = useCallback(
    (username: string, name?: string) => {
      const clean = username.trim().replace(/^@/, '').toLowerCase();
      if (!clean || clean === state.profile?.username) return null;
      if (state.friends.some((f) => f.username === clean)) return null;
      const f = makeFriend(clean, name);
      setState((s) => ({ ...s, friends: [...s.friends, f] }));
      return f;
    },
    [state.friends, state.profile?.username],
  );

  const removeFriend = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      friends: s.friends.filter((f) => f.id !== id),
      challenges: s.challenges.map((c) => ({ ...c, friendIds: c.friendIds.filter((x) => x !== id) })),
    }));
  }, []);

  const sendCheer = useCallback(
    (friendId: string, _text: string) => {
      const last = state.cheersSent[friendId] ?? 0;
      if (Date.now() - last < 60 * 60 * 1000) return false; // one per friend per hour
      setState((s) => ({ ...s, cheersSent: { ...s.cheersSent, [friendId]: Date.now(), _count: (s.cheersSent._count ?? 0) + 1 } }));
      return true;
    },
    [state.cheersSent],
  );

  const markInboxRead = useCallback(() => {
    setState((s) => (s.inbox.some((c) => !c.read) ? { ...s, inbox: s.inbox.map((c) => ({ ...c, read: true })) } : s));
  }, []);

  const createChallenge = useCallback((c: Omit<Challenge, 'id'>) => {
    const id = uid();
    setState((s) => ({ ...s, challenges: [{ ...c, id }, ...s.challenges] }));
    return id;
  }, []);

  const deleteChallenge = useCallback((id: string) => {
    setState((s) => ({ ...s, challenges: s.challenges.filter((c) => c.id !== id) }));
  }, []);

  const startJourney = useCallback((id: string) => {
    setState((s) => ({
      ...s,
      // Starting a new journey abandons any unfinished one.
      journeys: [...s.journeys.filter((j) => j.completedAt), { id, startLifetime: lifetimeSteps(s.history), startedAt: dateKey() }],
    }));
  }, []);

  const setGoal = useCallback((g: number) => {
    setState((s) => (s.profile ? { ...s, profile: { ...s.profile, goal: g } } : s));
  }, []);

  const dismissGoalSuggestion = useCallback(() => {
    setState((s) => ({ ...s, goalSuggestionDismissedAt: dateKey() }));
  }, []);

  const loadDemoHistory = useCallback(() => {
    setState((s) => {
      if (!s.profile) return s;
      const t = dateKey();
      const history = { ...s.history };
      const water = { ...s.water };
      const questsDone = { ...s.questsDone };
      const start = addDays(t, -34);
      for (let i = 34; i >= 1; i--) {
        const k = addDays(t, -i);
        const r = Math.random();
        const ratio = r < 0.22 ? 0.35 + Math.random() * 0.45 : 0.95 + Math.random() * 0.55;
        const steps = Math.round(s.profile.goal * ratio);
        history[k] = {
          date: k,
          steps,
          goal: s.profile.goal,
          goalHitAt: steps >= s.profile.goal ? new Date(k + `T${Math.random() < 0.2 ? '11' : '18'}:30:00`).getTime() : undefined,
        };
        water[k] = Math.floor(4 + Math.random() * 6);
        questsDone[k] = questsForDay(k)
          .filter(() => Math.random() < 0.5)
          .map((q) => q.id);
      }
      return {
        ...s,
        history,
        water,
        questsDone,
        // Demo days fall before an active journey started: don't count them toward it.
        journeys: rebaseJourneys(s.journeys, s.history, history),
        profile: { ...s.profile, createdAt: start < s.profile.createdAt ? start : s.profile.createdAt, twinSince: start < s.profile.twinSince ? start : s.profile.twinSince },
      };
    });
  }, []);

  const resetAll = useCallback(() => {
    cancelAlertTimer();
    lastAlertRun.current = { at: 0, reached: false, settings: null, day: '' };
    cancelAllReminders();
    setState(defaultState());
    setIosSensor(null);
  }, []);

  const value = useMemo<Store>(
    () => ({
      ready,
      state,
      now,
      today,
      todaySteps,
      sensor,
      stepsOn,
      completeOnboarding,
      updateProfile,
      changePhoto,
      updateSettings,
      addSteps,
      addWater,
      toggleQuest,
      addFriend,
      removeFriend,
      sendCheer,
      markInboxRead,
      createChallenge,
      deleteChallenge,
      startJourney,
      setGoal,
      dismissGoalSuggestion,
      loadDemoHistory,
      resetAll,
    }),
    [ready, state, now, today, todaySteps, sensor, stepsOn, completeOnboarding, updateProfile, changePhoto, updateSettings, addSteps, addWater, toggleQuest, addFriend, removeFriend, sendCheer, markInboxRead, createChallenge, deleteChallenge, startJourney, setGoal, dismissGoalSuggestion, loadDemoHistory, resetAll],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// ---- helpers ---------------------------------------------------------------

/** Steps recorded on days before `day`. */
function stepsBefore(history: History, day: string): number {
  return Object.values(history).reduce((n, r) => (r.date < day ? n + r.steps : n), 0);
}

/**
 * Journeys measure lifetime steps since they started. When history changes for
 * days before an unfinished journey started, move its baseline by the same
 * amount so those steps don't count toward it.
 */
function rebaseJourneys(journeys: JourneyProgress[], before: History, after: History): JourneyProgress[] {
  return journeys.map((j) => {
    if (j.completedAt) return j;
    const delta = stepsBefore(after, j.startedAt) - stepsBefore(before, j.startedAt);
    return delta ? { ...j, startLifetime: j.startLifetime + delta } : j;
  });
}

/**
 * iOS: put the system's full-day step count for a past day into history. Days
 * whose record didn't come from the sensor (demo history) are left alone, and a
 * day is only ever raised, never lowered.
 */
function backfillDay(s: AppState, day: string, systemSteps: number): AppState {
  if (!s.profile || day < s.profile.createdAt) return s;
  const prev = s.history[day];
  const known = s.sensorSteps[day];
  if (prev && known === undefined) return s;
  if (known !== undefined && known >= systemSteps) return s;
  const steps = systemSteps + (s.extraSteps[day] ?? 0);
  const goal = prev?.goal ?? s.profile.goal;
  const history = { ...s.history, [day]: { date: day, steps, goal, goalHitAt: steps >= goal ? prev?.goalHitAt : undefined } };
  return {
    ...s,
    sensorSteps: { ...s.sensorSteps, [day]: systemSteps },
    history,
    journeys: rebaseJourneys(s.journeys, s.history, history),
  };
}

// ---- derived selectors -----------------------------------------------------

export function useBadgeCtx(): BadgeCtx {
  const { state, today, stepsOn } = useStore();
  return useMemo(() => {
    const p = state.profile;
    const records = Object.values(state.history);
    const streak = computeStreak(state.history, p?.createdAt ?? today, today);
    const challengesWon = state.challenges.filter((c) => {
      const st = challengeStandings(c, state.friends, stepsOn, 'You', today);
      return challengeStatus(c, st, today) === 'won';
    }).length;
    return {
      lifetime: lifetimeSteps(state.history),
      bestDay: records.reduce((m, r) => Math.max(m, r.steps), 0),
      goalDays: records.filter((r) => r.steps >= r.goal).length,
      bestStreak: streak.best,
      earlyBird: records.some((r) => r.goalHitAt && new Date(r.goalHitAt).getHours() < 12),
      questsCompleted: Object.values(state.questsDone).reduce((n, l) => n + l.length, 0),
      friendsAdded: state.friends.filter((f) => f.addedByUser).length,
      cheersSent: state.cheersSent._count ?? 0,
      challengesWon,
      journeysDone: state.journeys.filter((j) => j.completedAt).length,
      waterGoalDays: Object.values(state.water).filter((w) => w >= state.settings.waterGoal).length,
    };
  }, [state, today, stepsOn]);
}

export function useEarnedBadgeCount(): number {
  const ctx = useBadgeCtx();
  return BADGES.filter((b) => badgeDone(b, ctx)).length;
}
