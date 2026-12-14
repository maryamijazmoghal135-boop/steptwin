// Fake friends. Their step counts are generated deterministically from the
// friend id and the date, so they look alive and stay consistent.
import { addDays, dateKey, dayFraction, rangeKeys, weekStart } from './dates';
import { rand01, seeded, uid } from './random';
import type { Challenge, Friend } from './types';

const COLORS = ['#FF7A90', '#7C8CFF', '#FFB547', '#4FD1C5', '#C084FC', '#5AB8FF', '#F472B6', '#A3E635'];

export function seedFriends(today: string): Friend[] {
  const base: Omit<Friend, 'id' | 'color' | 'addedByUser' | 'addedAt'>[] = [
    { name: 'Aisha Khan', username: 'aisha.walks', goal: 10000, activity: 1.08, sharesPhoto: true },
    { name: 'Leo Martins', username: 'leo_m', goal: 8000, activity: 0.86, sharesPhoto: true },
    { name: 'Priya Nair', username: 'priyastrides', goal: 12000, activity: 1.02, sharesPhoto: false },
    { name: 'Marco Rossi', username: 'marco.r', goal: 7000, activity: 0.72, sharesPhoto: true },
    { name: 'Hana Sato', username: 'hana_s', goal: 9000, activity: 1.12, sharesPhoto: true },
  ];
  return base.map((f, i) => ({
    ...f,
    id: `seed-${i}`,
    color: COLORS[i % COLORS.length],
    addedByUser: false,
    addedAt: today,
  }));
}

export function makeFriend(username: string, name?: string): Friend {
  const clean = username.trim().replace(/^@/, '').toLowerCase();
  const r = seeded(clean);
  const pretty =
    name?.trim() ||
    clean
      .split(/[._-]/)
      .filter(Boolean)
      .map((p) => p[0].toUpperCase() + p.slice(1))
      .join(' ');
  return {
    id: uid(),
    name: pretty || clean,
    username: clean,
    color: COLORS[Math.floor(r() * COLORS.length)],
    goal: 6000 + Math.round(r() * 8) * 500,
    activity: 0.7 + r() * 0.5,
    sharesPhoto: r() > 0.3,
    addedByUser: true,
    addedAt: dateKey(),
  };
}

/** Steps a friend has on a given date (partial for today). */
export function friendSteps(f: Friend, key: string, now: Date = new Date()): number {
  const today = dateKey(now);
  if (key > today) return 0;
  const r = rand01(`${f.id}:${key}`);
  const full = Math.round(f.goal * f.activity * (0.55 + r * 0.9));
  if (key < today) return full;
  // Today: follow an S-curve over the day with a little per-friend jitter.
  const t = dayFraction(now);
  const shift = (rand01(`${f.id}:${key}:shift`) - 0.5) * 0.25;
  const x = Math.min(1, Math.max(0, t + shift));
  const curve = x * x * (3 - 2 * x);
  return Math.round(full * curve);
}

export function friendWeekTotal(f: Friend, today: string): number {
  return rangeKeys(weekStart(today), today).reduce((s, k) => s + friendSteps(f, k), 0);
}

export function friendStreak(f: Friend, today: string): number {
  let n = 0;
  let k = addDays(today, -1);
  while (n < 365 && friendSteps(f, k) >= f.goal) {
    n++;
    k = addDays(k, -1);
  }
  return n + (friendSteps(f, today) >= f.goal ? 1 : 0);
}

/** A friend's twin level, using the same rule as yours over the last 2 weeks. */
export function friendLevel(f: Friend, today: string): number {
  let level = 0;
  for (let i = 14; i >= 1; i--) {
    const s = friendSteps(f, addDays(today, -i));
    level = s >= f.goal ? Math.max(0, level - 0.08) : Math.min(1, level + 0.35 * (1 - s / f.goal));
  }
  const s = friendSteps(f, today);
  if (s < f.goal) {
    const behind = Math.max(0, f.goal * dayFraction() - s) / f.goal;
    level = Math.min(1, level + Math.min(1, behind * 1.6) * (1 - level) * 0.6);
  }
  return level;
}

export function initials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

// ---------------------------------------------------------------------------
// Challenges
// ---------------------------------------------------------------------------

export const CHALLENGE_TEMPLATES: {
  key: string;
  title: string;
  description: string;
  type: Challenge['type'];
  target?: number;
  days: number;
  icon: string;
}[] = [
  { key: 'duel', title: 'Daily Duel', description: 'Most steps today wins.', type: 'most', days: 1, icon: 'flash' },
  { key: 'weekend', title: 'Weekend Warrior', description: 'Most steps across Saturday and Sunday.', type: 'most', days: 2, icon: 'sunny' },
  { key: 'week', title: 'Week Showdown', description: 'Most steps over the next 7 days.', type: 'most', days: 7, icon: 'trophy' },
  { key: 'race50', title: 'Race to 50k', description: 'First to 50,000 steps wins.', type: 'race', target: 50000, days: 10, icon: 'flag' },
  { key: 'race100', title: 'Century Race', description: 'First to 100,000 steps wins.', type: 'race', target: 100000, days: 21, icon: 'rocket' },
];

export function nextSaturday(today: string): string {
  let k = today;
  for (let i = 0; i < 7; i++) {
    const d = new Date(k + 'T12:00:00').getDay();
    if (d === 6) return k;
    if (d === 0) return addDays(k, -1); // already Sunday: the weekend that is happening
    k = addDays(k, 1);
  }
  return today;
}

export type Standing = { id: string; name: string; color: string; steps: number; isMe: boolean; finishedOn?: string };

export function challengeStandings(
  c: Challenge,
  friends: Friend[],
  mySteps: (key: string) => number,
  myName: string,
  today: string,
): Standing[] {
  const end = c.end < today ? c.end : today;
  const keys = c.start <= end ? rangeKeys(c.start, end) : [];
  const total = (fn: (k: string) => number) => {
    let sum = 0;
    let finishedOn: string | undefined;
    for (const k of keys) {
      sum += fn(k);
      if (c.type === 'race' && c.target && !finishedOn && sum >= c.target) finishedOn = k;
    }
    return { sum, finishedOn };
  };
  const me = total(mySteps);
  const list: Standing[] = [{ id: 'me', name: myName, color: '#3DF5A7', steps: me.sum, isMe: true, finishedOn: me.finishedOn }];
  for (const id of c.friendIds) {
    const f = friends.find((x) => x.id === id);
    if (!f) continue;
    const t = total((k) => friendSteps(f, k));
    list.push({ id: f.id, name: f.name, color: f.color, steps: t.sum, isMe: false, finishedOn: t.finishedOn });
  }
  return list.sort((a, b) => {
    if (c.type === 'race') {
      if (a.finishedOn && b.finishedOn) return a.finishedOn.localeCompare(b.finishedOn) || b.steps - a.steps;
      if (a.finishedOn) return -1;
      if (b.finishedOn) return 1;
    }
    return b.steps - a.steps;
  });
}

export function challengeStatus(c: Challenge, standings: Standing[], today: string): 'upcoming' | 'active' | 'won' | 'lost' {
  if (c.start > today) return 'upcoming';
  const raceDone = c.type === 'race' && standings.some((s) => s.finishedOn);
  if (c.end < today || raceDone) return standings[0]?.isMe ? 'won' : 'lost';
  return 'active';
}

// ---------------------------------------------------------------------------
// Cheers
// ---------------------------------------------------------------------------

export const CHEERS = ['Let’s go! 🔥', 'You’ve got this 💪', 'Walk with me? 🚶', 'Almost there! 🎯', 'Proud of you 👏'];

const INCOMING = [
  'Saw your streak — keep it going! 🔥',
  'Race you to the goal today 🏃',
  'Evening walk? 🌙',
  'Your twin is counting on you 😄',
  'Nice work yesterday! 👏',
];

/** One deterministic cheer from a friend per day (if any). */
export function incomingCheerFor(friends: Friend[], today: string): { fromId: string; text: string } | null {
  if (!friends.length) return null;
  const r = seeded(`cheer:${today}`);
  if (r() < 0.25) return null;
  const f = friends[Math.floor(r() * friends.length)];
  return { fromId: f.id, text: INCOMING[Math.floor(r() * INCOMING.length)] };
}
