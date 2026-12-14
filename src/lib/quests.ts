import { addDays } from './dates';
import { seeded } from './random';
import type { History } from './progress';

export type QuestCtx = {
  steps: number;
  goal: number;
  now: Date;
  history: History;
  today: string;
};

export type Quest = {
  id: string;
  title: string;
  icon: string; // Ionicons name
  auto?: (c: QuestCtx) => boolean; // completes itself when this is true
};

const AUTO: Quest[] = [
  { id: 'early25', title: 'Reach 25% of your goal before 10am', icon: 'sunny', auto: (c) => c.now.getHours() < 10 && c.steps >= c.goal * 0.25 },
  { id: 'half-noon', title: 'Be halfway to your goal by 1pm', icon: 'time', auto: (c) => c.now.getHours() < 13 && c.steps >= c.goal * 0.5 },
  { id: 'five-k', title: 'Hit 5,000 steps', icon: 'footsteps', auto: (c) => c.steps >= 5000 },
  {
    id: 'beat-yday',
    title: 'Beat yesterday’s step count',
    icon: 'trending-up',
    auto: (c) => {
      const y = c.history[addDays(c.today, -1)]?.steps ?? 0;
      return y > 0 && c.steps > y;
    },
  },
  { id: 'goal-6pm', title: 'Reach your goal before 6pm', icon: 'flag', auto: (c) => c.now.getHours() < 18 && c.steps >= c.goal },
  { id: 'over-110', title: 'Go 10% past your goal', icon: 'rocket', auto: (c) => c.steps >= c.goal * 1.1 },
];

const MANUAL: Quest[] = [
  { id: 'lunch-walk', title: 'Take a 10-minute walk after lunch', icon: 'restaurant' },
  { id: 'stairs', title: 'Take the stairs instead of the lift', icon: 'trending-up' },
  { id: 'phone-walk', title: 'Walk while you’re on a phone call', icon: 'call' },
  { id: 'far-park', title: 'Get off a stop early or park further away', icon: 'car' },
  { id: 'stretch', title: 'Stretch for 5 minutes', icon: 'body' },
  { id: 'walk-friend', title: 'Go for a walk with a friend', icon: 'people' },
  { id: 'sunset', title: 'Take an evening walk outside', icon: 'moon' },
  { id: 'no-elevator', title: 'Walk around while you wait for something', icon: 'hourglass' },
];

export const ALL_QUESTS = [...AUTO, ...MANUAL];

/** Three quests for the day: two automatic, one you tick off yourself. */
export function questsForDay(day: string): Quest[] {
  const r = seeded(`quests:${day}`);
  const pick = <T,>(arr: T[], n: number) => {
    const copy = [...arr];
    const out: T[] = [];
    while (out.length < n && copy.length) out.push(copy.splice(Math.floor(r() * copy.length), 1)[0]);
    return out;
  };
  return [...pick(AUTO, 2), ...pick(MANUAL, 1)];
}
