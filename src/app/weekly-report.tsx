import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { BarChart } from '../components/BarChart';
import { C, S } from '../components/theme';
import { Twin } from '../components/Twin';
import { Card, Header, Screen, Segmented, Stat } from '../components/ui';
import { addDays, dayShort, shortDate, weekStart } from '../lib/dates';
import { friendWeekTotal } from '../lib/friends';
import { activeMinutes, caloriesBurned, distanceKm, fmt, fmtKm } from '../lib/health';
import { carriedLevel, hit, twinLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { useAppWidth } from '../lib/useLayout';

export default function WeeklyReport() {
  const { state, now, today, todaySteps } = useStore();
  const p = state.profile!;
  const width = useAppWidth();
  // The weekly notification arrives on Monday morning, when this week has barely
  // started, so open on last week then.
  const [which, setWhich] = useState<'this' | 'last'>(() => (weekStart(today) === today ? 'last' : 'this'));

  const start = which === 'this' ? weekStart(today) : addDays(weekStart(today), -7);
  const keys = Array.from({ length: 7 }, (_, i) => addDays(start, i));
  const end = keys[6];
  const days = keys.map((k) => state.history[k] ?? { date: k, steps: 0, goal: p.goal });
  const counted = days.filter((d) => d.date <= today);
  const total = counted.reduce((s, d) => s + d.steps, 0);
  const goalDays = counted.filter(hit).length;
  const best = counted.reduce((m, d) => (d.steps > m.steps ? d : m), counted[0]);
  const water = keys.reduce((s, k) => s + (state.water[k] ?? 0), 0);
  const quests = keys.reduce((s, k) => s + (state.questsDone[k]?.length ?? 0), 0);

  const levelStart = carriedLevel(state.history, p.twinSince, start);
  // A finished week ends with its last day applied; the current week ends "now",
  // matching the home screen (today counts as in progress, not as a missed day).
  const levelEnd = end < today ? carriedLevel(state.history, p.twinSince, addDays(end, 1)) : twinLevel(state.history, p, todaySteps, now).level;
  const twinW = 100;

  const rank = which === 'last' ? null : 1 + state.friends.filter((f) => friendWeekTotal(f, today) > total).length;

  const headline =
    goalDays >= 5 ? 'An outstanding week! 🌟' : goalDays >= 3 ? 'A solid week 💪' : counted.length <= 2 ? 'Your week is just getting started' : 'Room to grow next week 🌱';

  return (
    <Screen>
      <Header title="Weekly report" />
      <Segmented
        value={which}
        onChange={setWhich}
        options={[
          { label: 'This week', value: 'this' },
          { label: 'Last week', value: 'last' },
        ]}
      />
      <View style={{ height: S.lg }} />

      <Card gradient={['#163A35', '#18203A']}>
        <Text style={st.kicker}>
          {shortDate(start)} – {shortDate(end)}
        </Text>
        <Text style={st.headline}>{headline}</Text>
        <Text style={st.total}>{fmt(total)}</Text>
        <Text style={st.sub}>
          steps · goal reached on {goalDays} of {counted.length} days{rank ? ` · #${rank} among friends` : ''}
        </Text>
      </Card>

      <Card>
        <BarChart width={width - S.lg * 4} data={days.map((d) => ({ label: dayShort(d.date), value: d.steps, goal: d.goal || p.goal, highlight: d.date === today }))} />
      </Card>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat icon="map" value={fmtKm(distanceKm(total, p.heightCm))} label="distance" color={C.cyan} />
          <Stat icon="flame" value={fmt(caloriesBurned(total, p.weightKg))} label="kcal" color={C.orange} />
          <Stat icon="timer" value={fmt(activeMinutes(total))} label="active min" color={C.violet} />
        </View>
        <View style={{ height: 1, backgroundColor: C.border, marginVertical: S.md }} />
        <View style={{ flexDirection: 'row' }}>
          <Stat icon="podium" value={best ? fmt(best.steps) : '0'} label={best ? `best (${dayShort(best.date)})` : 'best day'} color={C.yellow} />
          <Stat icon="water" value={String(water)} label="glasses" color={C.water} />
          <Stat icon="compass" value={String(quests)} label="quests" color={C.mint} />
        </View>
      </Card>

      <Card>
        <Text style={st.cardTitle}>Your twin this week</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginTop: S.md }}>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Twin uri={p.photoUri} level={levelStart * state.settings.effectStrength} style={state.settings.effectStyle} width={twinW} height={(twinW * 5) / 3} rounded={14} />
            <Text style={st.sub}>Start</Text>
          </View>
          <Text style={{ color: C.sub, fontSize: 26 }}>→</Text>
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Twin uri={p.photoUri} level={levelEnd * state.settings.effectStrength} style={state.settings.effectStyle} width={twinW} height={(twinW * 5) / 3} rounded={14} />
            <Text style={st.sub}>{which === 'this' ? 'Now' : 'End'}</Text>
          </View>
        </View>
        <Text style={[st.sub, { textAlign: 'center', marginTop: S.md }]}>
          {levelEnd < levelStart - 0.01 ? 'Your twin slimmed down this week. 🎉' : levelEnd > levelStart + 0.01 ? 'Your twin grew a little — a few more goal days will turn it around.' : 'Your twin held steady.'}
        </Text>
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  kicker: { color: C.sub, fontSize: 13, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  headline: { color: C.text, fontSize: 20, fontWeight: '800', marginTop: 6 },
  total: { color: C.mint, fontSize: 48, fontWeight: '900', letterSpacing: -1.5, marginTop: S.sm },
  sub: { color: C.sub, fontSize: 13 },
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
});
