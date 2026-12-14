export type BadgeCtx = {
  lifetime: number;
  bestDay: number;
  goalDays: number;
  bestStreak: number;
  earlyBird: boolean;
  questsCompleted: number;
  friendsAdded: number;
  cheersSent: number;
  challengesWon: number;
  journeysDone: number;
  waterGoalDays: number;
};

export type Badge = {
  id: string;
  title: string;
  description: string;
  icon: string; // Ionicons
  color: string;
  progress: (c: BadgeCtx) => [number, number]; // [current, target]
};

const b = (
  id: string,
  title: string,
  description: string,
  icon: string,
  color: string,
  progress: (c: BadgeCtx) => [number, number],
): Badge => ({ id, title, description, icon, color, progress });

export const BADGES: Badge[] = [
  b('first-goal', 'First Win', 'Reach your daily goal for the first time', 'checkmark-circle', '#3DF5A7', (c) => [c.goalDays, 1]),
  b('10k-day', 'Ten Thousand', 'Walk 10,000 steps in one day', 'footsteps', '#5AB8FF', (c) => [c.bestDay, 10000]),
  b('20k-day', 'Marathoner', 'Walk 20,000 steps in one day', 'flame', '#FF7A59', (c) => [c.bestDay, 20000]),
  b('streak-3', 'Hat Trick', 'Reach your goal 3 days in a row', 'flash', '#FFC14D', (c) => [c.bestStreak, 3]),
  b('streak-7', 'Week Strong', '7-day streak', 'calendar', '#C084FC', (c) => [c.bestStreak, 7]),
  b('streak-30', 'Unstoppable', '30-day streak', 'infinite', '#F472B6', (c) => [c.bestStreak, 30]),
  b('100k', '100K Club', '100,000 lifetime steps', 'medal', '#7C8CFF', (c) => [c.lifetime, 100000]),
  b('1m', 'Millionaire', '1,000,000 lifetime steps', 'diamond', '#4FD1C5', (c) => [c.lifetime, 1000000]),
  b('early-bird', 'Early Bird', 'Reach your goal before noon', 'sunny', '#FFB547', (c) => [c.earlyBird ? 1 : 0, 1]),
  b('quests-10', 'Quest Hunter', 'Complete 10 daily quests', 'compass', '#A3E635', (c) => [c.questsCompleted, 10]),
  b('friend', 'Social Walker', 'Add a friend', 'person-add', '#FF7A90', (c) => [c.friendsAdded, 1]),
  b('cheer-5', 'Cheerleader', 'Send 5 cheers to friends', 'megaphone', '#FFC14D', (c) => [c.cheersSent, 5]),
  b('challenge-win', 'Champion', 'Win a challenge', 'trophy', '#FFD166', (c) => [c.challengesWon, 1]),
  b('journey', 'Explorer', 'Finish a virtual journey', 'map', '#5AB8FF', (c) => [c.journeysDone, 1]),
  b('hydrated', 'Hydrated', 'Reach your water goal on 3 days', 'water', '#38BDF8', (c) => [c.waterGoalDays, 3]),
];

export function badgeDone(badge: Badge, c: BadgeCtx): boolean {
  const [cur, target] = badge.progress(c);
  return cur >= target;
}
