import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart } from '../../components/BarChart';
import { C, S } from '../../components/theme';
import { Twin } from '../../components/Twin';
import { Card, Chip, Row, Screen, Segmented, Stat, Title } from '../../components/ui';
import { addDays, dayShort, parseKey, weekStart } from '../../lib/dates';
import { distanceKm, fmt, fmtKm } from '../../lib/health';
import { computeStreak, hit, lastNDays, lifetimeSteps, levelTimeline, weekTotal } from '../../lib/progress';
import { useStore } from '../../lib/store';
import { useAppWidth } from '../../lib/useLayout';

export default function ProgressScreen() {
  const { state, now, today, todaySteps } = useStore();
  const p = state.profile!;
  const width = useAppWidth();
  const [range, setRange] = useState<7 | 30>(7);
  const chartW = width - S.lg * 4;

  const days = useMemo(() => lastNDays(state.history, today, range), [state.history, today, range]);
  const streak = useMemo(() => computeStreak(state.history, p.createdAt, today), [state.history, p.createdAt, today]);
  const recorded = Object.values(state.history);
  const lifetime = lifetimeSteps(state.history);
  const past = recorded.filter((r) => r.date < today);
  const avg = past.length ? past.reduce((s, r) => s + r.steps, 0) / past.length : todaySteps;
  const best = recorded.reduce((m, r) => (r.steps > m.steps ? r : m), { steps: 0, date: today, goal: p.goal });
  const goalDays = recorded.filter(hit).length;
  const thisWeek = weekTotal(state.history, today);
  const lastWeek = useMemo(() => {
    const start = addDays(weekStart(today), -7);
    let t = 0;
    for (let i = 0; i < 7; i++) t += state.history[addDays(start, i)]?.steps ?? 0;
    return t;
  }, [state.history, today]);
  const timeline = useMemo(() => levelTimeline(state.history, p.twinSince, now, todaySteps, p.goal), [state.history, p.twinSince, now, todaySteps, p.goal]);

  // Last 7 days as dots: hit / frozen / missed.
  const streakDots = lastNDays(state.history, today, 7);

  return (
    <Screen>
      <Title sub="Every step, every day">Progress</Title>

      <Card gradient={['#2A2140', '#16203A']}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <Text style={st.kicker}>Current streak</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Text style={st.big}>{streak.streak}</Text>
              <Text style={st.bigUnit}>{streak.streak === 1 ? 'day' : 'days'}</Text>
            </View>
            <Text style={st.muted}>Best: {streak.best} days</Text>
          </View>
          <Ionicons name="flame" size={64} color={C.orange} />
        </View>
        <View style={st.dotsRow}>
          {streakDots.map((d) => {
            const frozen = streak.frozenDays.includes(d.date);
            const ok = d.date === today ? todaySteps >= p.goal : hit(d);
            return (
              <View key={d.date} style={{ alignItems: 'center', gap: 6 }}>
                <View style={[st.dot, ok ? { backgroundColor: C.mint } : frozen ? { backgroundColor: C.water } : d.date === today ? st.dotToday : null]}>
                  <Ionicons name={ok ? 'checkmark' : frozen ? 'snow' : d.date === today ? 'ellipsis-horizontal' : 'close'} size={14} color={ok || frozen ? C.bg : C.dim} />
                </View>
                <Text style={st.dotLabel}>{dayShort(d.date)[0]}</Text>
              </View>
            );
          })}
        </View>
        <View style={{ marginTop: S.md }}>
          <Chip icon="snow" color={C.water} label={streak.freezeAvailable ? '1 streak freeze available this week' : 'This week’s freeze has been used'} />
        </View>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: S.lg }}>
          <Text style={st.cardTitle}>Steps</Text>
          <View style={{ width: 150 }}>
            <Segmented
              value={range}
              onChange={setRange}
              options={[
                { label: 'Week', value: 7 },
                { label: 'Month', value: 30 },
              ]}
            />
          </View>
        </View>
        <BarChart
          width={chartW}
          data={days.map((d) => ({
            label: range === 7 ? dayShort(d.date) : parseKey(d.date).getDate() % 5 === 0 ? String(parseKey(d.date).getDate()) : '',
            value: d.date === today ? todaySteps : d.steps,
            goal: d.goal || p.goal,
            highlight: d.date === today,
          }))}
        />
        <View style={{ flexDirection: 'row', gap: S.lg, marginTop: S.lg }}>
          <Chip icon="ellipse" color={C.mint} label="Goal reached" />
          <Chip icon="ellipse" color={C.orange} label="Below goal" />
        </View>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat icon="analytics" value={fmt(avg)} label="daily avg" color={C.cyan} />
          <Stat icon="podium" value={fmt(best.steps)} label="best day" color={C.yellow} />
          <Stat icon="checkmark-done" value={String(goalDays)} label="goal days" color={C.mint} />
        </View>
        <View style={[st.divider]} />
        <View style={{ flexDirection: 'row' }}>
          <Stat icon="footsteps" value={fmt(lifetime)} label="lifetime steps" color={C.violet} />
          <Stat icon="earth" value={fmtKm(distanceKm(lifetime, p.heightCm))} label="lifetime distance" color={C.water} />
        </View>
      </Card>

      <Card>
        <Text style={st.cardTitle}>This week vs last week</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: S.md, gap: S.md }}>
          <View style={{ flex: 1 }}>
            <Text style={st.weekNum}>{fmt(thisWeek)}</Text>
            <Text style={st.muted}>this week</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[st.weekNum, { color: C.sub }]}>{fmt(lastWeek)}</Text>
            <Text style={st.muted}>last week</Text>
          </View>
          {lastWeek > 0 ? (
            <Chip
              icon={thisWeek >= lastWeek ? 'arrow-up' : 'arrow-down'}
              color={thisWeek >= lastWeek ? C.mint : C.orange}
              label={`${Math.round(Math.abs(thisWeek / lastWeek - 1) * 100)}%`}
            />
          ) : null}
        </View>
      </Card>

      <Card>
        <Row icon="film" color={C.violet} title="Twin timelapse" sub={`Watch how your twin changed over ${timeline.length} day${timeline.length === 1 ? '' : 's'}`} onPress={() => router.push('/timelapse')} right={<Twin uri={p.photoUri} level={(timeline.at(-1)?.level ?? 0) * state.settings.effectStrength} style={state.settings.effectStyle} width={36} height={60} rounded={8} />} />
        <View style={st.divider} />
        <Row icon="document-text" color={C.cyan} title="Weekly report" sub="Your week in numbers" onPress={() => router.push('/weekly-report')} />
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  kicker: { color: C.sub, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  big: { color: C.text, fontSize: 56, fontWeight: '900', letterSpacing: -2, lineHeight: 62 },
  bigUnit: { color: C.sub, fontSize: 18, marginBottom: 10 },
  muted: { color: C.sub, fontSize: 13 },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  dotsRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: S.lg },
  dot: { width: 30, height: 30, borderRadius: 15, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  dotToday: { borderWidth: 1.5, borderColor: C.mint, borderStyle: 'dashed' },
  dotLabel: { color: C.dim, fontSize: 11, fontWeight: '700' },
  divider: { height: 1, backgroundColor: C.border, marginVertical: S.md },
  weekNum: { color: C.text, fontSize: 24, fontWeight: '800' },
});
