import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { QuestList } from '../../components/QuestList';
import { Ring } from '../../components/Ring';
import { C, GRAD, R, S } from '../../components/theme';
import { Twin } from '../../components/Twin';
import { Avatar, Button, Card, Chip, IconButton, Progress, Screen, SectionTitle, Stat } from '../../components/ui';
import { addDays, greeting } from '../../lib/dates';
import { friendSteps } from '../../lib/friends';
import { activeMinutes, caloriesBurned, distanceKm, fmt, fmtKm, minutesToWalk } from '../../lib/health';
import { computeStreak, suggestGoal, twinLevel, twinMood } from '../../lib/progress';
import { useStore } from '../../lib/store';
import { useAppWidth } from '../../lib/useLayout';

export default function Home() {
  const store = useStore();
  const { state, now, today, todaySteps, sensor, addSteps, setGoal, dismissGoalSuggestion } = store;
  const p = state.profile!;
  const s = state.settings;
  const width = useAppWidth();

  const reached = todaySteps >= p.goal;
  const twin = useMemo(() => twinLevel(state.history, p, todaySteps, now), [state.history, p, todaySteps, now]);
  const shownLevel = twin.level * s.effectStrength;
  const mood = twinMood(twin.level, reached);
  const streak = useMemo(() => computeStreak(state.history, p.createdAt, today), [state.history, p.createdAt, today]);
  const left = Math.max(0, p.goal - todaySteps);
  const suggestion = useMemo(() => suggestGoal(state.history, p.goal, today), [state.history, p.goal, today]);
  const showSuggestion = suggestion && !(state.goalSuggestionDismissedAt && state.goalSuggestionDismissedAt > addDays(today, -7));
  const unread = state.inbox.filter((c) => !c.read).length;

  const inner = width - S.lg * 2 - S.lg * 2;
  const twinW = Math.round(inner * 0.5);
  const twinH = Math.round((twinW * 5) / 3);
  const ringSize = Math.min(150, inner - twinW - S.md);

  const board = useMemo(() => {
    const rows = state.friends.map((f) => ({ id: f.id, name: f.name, color: f.color, steps: friendSteps(f, today, now), me: false }));
    rows.push({ id: 'me', name: p.name, color: C.mint, steps: todaySteps, me: true });
    return rows.sort((a, b) => b.steps - a.steps);
  }, [state.friends, today, now, p.name, todaySteps]);
  const myRank = board.findIndex((r) => r.me) + 1;

  return (
    <Screen>
      <View style={st.header}>
        <View style={{ flex: 1 }}>
          <Text style={st.hello}>{greeting(now)},</Text>
          <Text style={st.name}>{p.name.split(' ')[0]}</Text>
        </View>
        <IconButton icon="chatbubble-ellipses-outline" onPress={() => router.push('/inbox')} badge={unread} />
        <IconButton icon="settings-outline" onPress={() => router.push('/settings')} />
      </View>

      {/* Twin hero */}
      <Card style={{ padding: S.lg }}>
        <View style={{ flexDirection: 'row', gap: S.md }}>
          <Pressable onPress={() => router.push('/timelapse')}>
            <View style={[st.twinFrame, { borderColor: mood.color + '88' }]}>
              <Twin uri={p.photoUri} level={shownLevel} style={s.effectStyle} width={twinW} height={twinH} rounded={20} />
            </View>
          </Pressable>
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'space-between' }}>
            <Ring size={ringSize} stroke={13} progress={todaySteps / p.goal} colors={reached ? GRAD.primary : [C.cyan, C.violet]}>
              <Ionicons name="footsteps" size={18} color={C.mint} />
              <Text style={st.ringSteps}>{fmt(todaySteps)}</Text>
              <Text style={st.ringGoal}>of {fmt(p.goal)}</Text>
            </Ring>
            <View style={{ alignSelf: 'stretch' }}>
              <Text style={[st.moodTitle, { color: mood.color }]}>{mood.title}</Text>
              <Text style={st.meterLabel}>Twin size</Text>
              <Progress value={twin.level} color={mood.color} height={7} />
              <View style={st.meterScale}>
                <Text style={st.meterTick}>fit</Text>
                <Text style={st.meterTick}>puffed</Text>
              </View>
            </View>
          </View>
        </View>

        <View style={[st.leftBanner, { backgroundColor: (reached ? C.mint : C.orange) + '18' }]}>
          <Ionicons name={reached ? 'trophy' : 'walk'} size={20} color={reached ? C.mint : C.orange} />
          <Text style={st.leftText}>
            {reached ? (
              <>
                Goal smashed! <Text style={{ color: C.mint }}>+{fmt(todaySteps - p.goal)}</Text> extra steps today.
              </>
            ) : (
              <>
                <Text style={{ fontWeight: '800', color: C.text }}>{fmt(left)} steps</Text> to go — about a {minutesToWalk(left)}-min walk.
              </>
            )}
          </Text>
        </View>
      </Card>

      {/* Stats */}
      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat icon="map" value={fmtKm(distanceKm(todaySteps, p.heightCm))} label="distance" color={C.cyan} />
          <Stat icon="flame" value={fmt(caloriesBurned(todaySteps, p.weightKg))} label="kcal" color={C.orange} />
          <Stat icon="timer" value={`${activeMinutes(todaySteps)}`} label="active min" color={C.violet} />
          <Stat icon="flash" value={`${streak.streak}`} label="day streak" color={C.yellow} />
        </View>
        {streak.frozenDays.length > 0 || streak.freezeAvailable ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: S.md }}>
            <Chip icon="snow" color={C.water} label={streak.freezeAvailable ? 'Streak freeze ready this week' : 'Streak freeze used this week'} />
          </View>
        ) : null}
      </Card>

      {(s.demoMode || sensor !== 'live') && (
        <Card style={{ borderColor: C.violet + '55' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: S.sm }}>
            <Ionicons name="flask" size={18} color={C.violet} />
            <Text style={st.cardTitle}>Add steps</Text>
          </View>
          <Text style={st.muted}>
            {sensor === 'denied'
              ? 'Motion access is off, so steps can’t be counted automatically. Turn it on in your phone settings, or add steps here.'
              : sensor === 'unavailable'
                ? 'This device has no step sensor, so add steps here to try StepTwin out.'
                : 'Demo mode is on: add steps by hand to see your twin react.'}
          </Text>
          <View style={{ flexDirection: 'row', gap: S.sm, marginTop: S.md }}>
            {[500, 1000, 2500].map((n) => (
              <Button key={n} small variant="secondary" label={`+${fmt(n)}`} onPress={() => addSteps(n)} style={{ flex: 1 }} />
            ))}
            <Button small variant="secondary" label="−1k" onPress={() => addSteps(-1000)} style={{ flex: 1 }} />
          </View>
        </Card>
      )}

      {showSuggestion && suggestion ? (
        <Card gradient={suggestion.direction === 'up' ? ['#163A35', '#142033'] : ['#3A2A16', '#1E1A2E']}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Ionicons name={suggestion.direction === 'up' ? 'trending-up' : 'options'} size={20} color={suggestion.direction === 'up' ? C.mint : C.yellow} />
            <Text style={st.cardTitle}>{suggestion.direction === 'up' ? 'Ready for more?' : 'Let’s adjust your goal'}</Text>
          </View>
          <Text style={[st.muted, { marginVertical: S.sm }]}>{suggestion.reason}</Text>
          <Text style={{ color: C.text, fontSize: 16, marginBottom: S.md }}>
            Try <Text style={{ fontWeight: '800' }}>{fmt(suggestion.goal)}</Text> steps a day?
          </Text>
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Button small label={`Set ${fmt(suggestion.goal)}`} onPress={() => setGoal(suggestion.goal)} style={{ flex: 1 }} />
            <Button small variant="secondary" label="Not now" onPress={dismissGoalSuggestion} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : null}

      <SectionTitle action="All rewards" onAction={() => router.push('/rewards')}>
        Today’s quests
      </SectionTitle>
      <Card>
        <QuestList />
      </Card>

      <SectionTitle action="See all" onAction={() => router.push('/friends')}>
        Today with friends
      </SectionTitle>
      <Card>
        <Text style={[st.muted, { marginBottom: S.sm }]}>You’re #{myRank} of {board.length} today</Text>
        {board.slice(0, 4).map((r, i) => (
          <Pressable key={r.id} onPress={() => (r.me ? null : router.push(`/friend/${r.id}`))} style={st.boardRow}>
            <Text style={st.rank}>{i + 1}</Text>
            <Avatar name={r.name} color={r.color} size={34} />
            <Text style={[st.boardName, r.me && { color: C.mint }]} numberOfLines={1}>
              {r.me ? 'You' : r.name}
            </Text>
            <Text style={st.boardSteps}>{fmt(r.steps)}</Text>
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: S.sm, marginBottom: S.lg },
  hello: { color: C.sub, fontSize: 15 },
  name: { color: C.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  twinFrame: { borderRadius: 24, borderWidth: 2, padding: 2 },
  ringSteps: { color: C.text, fontSize: 26, fontWeight: '900', letterSpacing: -0.5, marginTop: 2 },
  ringGoal: { color: C.sub, fontSize: 12 },
  moodTitle: { fontSize: 14, fontWeight: '700', textAlign: 'center', marginBottom: S.md },
  meterLabel: { color: C.sub, fontSize: 11, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: 6 },
  meterScale: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  meterTick: { color: C.dim, fontSize: 11 },
  leftBanner: { flexDirection: 'row', alignItems: 'center', gap: S.sm, borderRadius: R.md, padding: S.md, marginTop: S.lg },
  leftText: { color: C.sub, fontSize: 14, flex: 1 },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  muted: { color: C.sub, fontSize: 14, lineHeight: 20 },
  boardRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 7 },
  rank: { color: C.dim, width: 16, fontWeight: '800' },
  boardName: { color: C.text, flex: 1, fontSize: 15, fontWeight: '600' },
  boardSteps: { color: C.text, fontWeight: '800', fontSize: 15 },
});
