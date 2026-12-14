import { addDays, dateKey, dayFraction, parseKey, rangeKeys, weekStart } from './dates';
import type { DayRecord, Profile, Settings } from './types';

export type History = Record<string, DayRecord>;

export function hit(r?: DayRecord): boolean {
  return !!r && r.steps >= r.goal;
}

// ---------------------------------------------------------------------------
// Twin growth
//
// The twin keeps the size it reached on earlier days (it does not reset each
// morning). Missing a day's goal makes it bigger in proportion to how much was
// missed; reaching the goal stops it growing for the day and slims it a little.
// Changing the photo starts a fresh twin.
// ---------------------------------------------------------------------------

const MISS_GAIN = 0.35; // growth for a day with 0 steps
const HIT_RECOVERY = 0.08; // slimming for a day the goal is reached

export function applyDay(level: number, r: DayRecord): number {
  if (r.steps >= r.goal) return Math.max(0, level - HIT_RECOVERY);
  const missed = 1 - r.steps / r.goal;
  return Math.min(1, level + MISS_GAIN * missed);
}

/** A day with no record is a day with no steps counted: a full miss. */
function recordOrMiss(history: History, key: string, goal: number): DayRecord {
  return history[key] ?? { date: key, steps: 0, goal };
}

/**
 * Twin size carried into `today` from every earlier day since `since` (0..1).
 * Days without a record count as missed days.
 */
export function carriedLevel(history: History, since: string, today: string): number {
  let level = 0;
  for (const k of rangeKeys(since, addDays(today, -1))) level = applyDay(level, recordOrMiss(history, k, 1));
  return level;
}

/** How far behind schedule today is, 0..1 (0 once the goal is reached). */
export function todayPuff(steps: number, goal: number, now: Date = new Date()): number {
  if (steps >= goal) return 0;
  const expected = goal * dayFraction(now);
  const behind = Math.max(0, expected - steps) / goal;
  return Math.min(1, behind * 1.6);
}

/** Carried size plus today's in-progress puff. */
function withTodayPuff(carried: number, puff: number): number {
  return Math.min(1, carried + puff * (1 - carried) * 0.6);
}

export function twinLevel(
  history: History,
  profile: Profile,
  steps: number,
  now: Date = new Date(),
): { level: number; carried: number; today: number } {
  const today = dateKey(now);
  const carried = carriedLevel(history, profile.twinSince, today);
  const t = todayPuff(steps, profile.goal, now);
  return { level: withTodayPuff(carried, t), carried, today: t };
}

/**
 * Level at the end of every day since `since` (for the timelapse). Days without
 * a record count as misses. Today is still in progress, so its frame uses the
 * same "behind schedule" puff as the home screen instead of a full-day miss.
 */
export function levelTimeline(
  history: History,
  since: string,
  now: Date,
  todaySteps: number,
  goal: number,
): { date: string; level: number; steps: number; goal: number }[] {
  const today = dateKey(now);
  let level = 0;
  const frames = rangeKeys(since, addDays(today, -1)).map((k) => {
    const r = recordOrMiss(history, k, goal);
    level = applyDay(level, r);
    return { date: k, level, steps: r.steps, goal: r.goal };
  });
  if (since <= today) {
    frames.push({ date: today, level: withTodayPuff(level, todayPuff(todaySteps, goal, now)), steps: todaySteps, goal });
  }
  return frames;
}

export function twinMood(level: number, reached: boolean): { title: string; color: string } {
  if (reached) return { title: 'Goal reached — your twin is holding steady', color: '#3DF5A7' };
  if (level < 0.08) return { title: 'Your twin is looking great', color: '#3DF5A7' };
  if (level < 0.3) return { title: 'Your twin is starting to puff up', color: '#FFC14D' };
  if (level < 0.6) return { title: 'Your twin needs a walk', color: '#FF9A4C' };
  return { title: 'Your twin is struggling — get moving!', color: '#FF6B6B' };
}

export function effectiveLevel(level: number, settings: Settings): number {
  return level * settings.effectStrength;
}

// ---------------------------------------------------------------------------
// Streaks — one free "freeze" per Monday-Sunday week covers a missed day.
// ---------------------------------------------------------------------------

export type StreakInfo = {
  streak: number;
  frozenDays: string[];
  freezeAvailable: boolean; // still unused this week
  best: number;
};

export function computeStreak(history: History, createdAt: string, today: string): StreakInfo {
  const frozenWeeks = new Set<string>();
  const frozenDays: string[] = [];
  let streak = hit(history[today]) ? 1 : 0;
  let k = addDays(today, -1);
  while (k >= createdAt) {
    if (hit(history[k])) {
      streak++;
    } else {
      const wk = weekStart(k);
      if (!frozenWeeks.has(wk) && streak > 0 && addDays(k, -1) >= createdAt && hit(history[addDays(k, -1)])) {
        frozenWeeks.add(wk);
        frozenDays.push(k);
      } else break;
    }
    k = addDays(k, -1);
  }
  return {
    streak,
    frozenDays,
    freezeAvailable: !frozenWeeks.has(weekStart(today)),
    best: Math.max(bestStreak(history, createdAt, today), streak),
  };
}

/**
 * Longest streak ever, with the same freeze rule as the current streak: one
 * missed day per Monday-Sunday week is covered when the days on both sides of
 * it were goal days.
 */
function bestStreak(history: History, createdAt: string, today: string): number {
  const first = Object.keys(history).reduce((m, k) => (k < m ? k : m), createdAt);
  const usedWeeks = new Set<string>();
  let best = 0;
  let run = 0;
  for (const k of rangeKeys(first, today)) {
    if (hit(history[k])) {
      run++;
      best = Math.max(best, run);
      continue;
    }
    if (k === today) break; // today is still in progress
    const wk = weekStart(k);
    if (run > 0 && !usedWeeks.has(wk) && hit(history[addDays(k, 1)])) {
      usedWeeks.add(wk);
      continue;
    }
    run = 0;
  }
  return best;
}

// ---------------------------------------------------------------------------
// Aggregates
// ---------------------------------------------------------------------------

export function lifetimeSteps(history: History): number {
  return Object.values(history).reduce((s, r) => s + r.steps, 0);
}

export function weekTotal(history: History, today: string): number {
  let total = 0;
  let k = weekStart(today);
  while (k <= today) {
    total += history[k]?.steps ?? 0;
    k = addDays(k, 1);
  }
  return total;
}

export function lastNDays(history: History, today: string, n: number): DayRecord[] {
  const out: DayRecord[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const k = addDays(today, -i);
    out.push(history[k] ?? { date: k, steps: 0, goal: 0 });
  }
  return out;
}

// ---------------------------------------------------------------------------
// Adaptive goal
// ---------------------------------------------------------------------------

export type GoalSuggestion = { direction: 'up' | 'down'; goal: number; reason: string };

const round500 = (n: number) => Math.round(n / 500) * 500;

export function suggestGoal(history: History, goal: number, today: string): GoalSuggestion | null {
  const days = Object.values(history).filter((r) => r.date < today && r.date >= addDays(today, -14));
  if (days.length < 7) return null;
  const hits = days.filter(hit).length;
  const rate = hits / days.length;
  const avg = days.reduce((s, r) => s + r.steps, 0) / days.length;
  if (rate >= 0.8 && avg > goal * 1.05) {
    const g = round500(Math.max(goal + 500, Math.min(avg, goal * 1.15)));
    return {
      direction: 'up',
      goal: g,
      reason: `You reached your goal on ${hits} of the last ${days.length} days, averaging ${Math.round(avg).toLocaleString()} steps.`,
    };
  }
  if (rate <= 0.3) {
    const g = round500(Math.max(2000, avg * 1.1));
    if (g < goal) {
      return {
        direction: 'down',
        goal: g,
        reason: `You reached your goal on ${hits} of the last ${days.length} days. A slightly lower goal keeps the wins coming — you can raise it later.`,
      };
    }
  }
  return null;
}

export function isWeekend(key: string): boolean {
  const d = parseKey(key).getDay();
  return d === 0 || d === 6;
}
