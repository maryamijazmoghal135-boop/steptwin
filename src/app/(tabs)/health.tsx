import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, R, S } from '../../components/theme';
import { Card, Row, Screen, SectionTitle, Stat, Title, tap } from '../../components/ui';
import { activeMinutes, bmi, bmiCategory, caloriesBurned, distanceKm, fmt, fmtKm, strideMeters } from '../../lib/health';
import { useStore } from '../../lib/store';

export default function Health() {
  const { state, today, todaySteps, addWater } = useStore();
  const p = state.profile!;
  const s = state.settings;
  const value = bmi(p.weightKg, p.heightCm);
  const cat = bmiCategory(value);
  const water = state.water[today] ?? 0;
  // Position on a 15..35 BMI scale.
  const pos = Math.max(0, Math.min(1, (value - 15) / 20));

  return (
    <Screen>
      <Title sub="Your body & daily habits">Health</Title>

      <Card>
        <Text style={st.cardTitle}>Today’s activity</Text>
        <View style={{ flexDirection: 'row', marginTop: S.lg }}>
          <Stat icon="flame" value={fmt(caloriesBurned(todaySteps, p.weightKg))} label="kcal burned" color={C.orange} />
          <Stat icon="map" value={fmtKm(distanceKm(todaySteps, p.heightCm))} label="distance" color={C.cyan} />
          <Stat icon="timer" value={String(activeMinutes(todaySteps))} label="active min" color={C.violet} />
        </View>
        <Text style={[st.small, { marginTop: S.lg }]}>
          Estimated from your height ({p.heightCm} cm → {Math.round(strideMeters(p.heightCm) * 100)} cm stride) and weight ({p.weightKg} kg).
        </Text>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <View>
            <Text style={st.cardTitle}>Body Mass Index</Text>
            <Text style={st.small}>
              {p.heightCm} cm · {p.weightKg} kg · {p.age} yrs
            </Text>
          </View>
          <Pressable onPress={() => router.push('/settings')}>
            <Text style={{ color: C.mint, fontWeight: '700' }}>Update</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: S.md }}>
          <Text style={[st.big, { color: cat.color }]}>{value.toFixed(1)}</Text>
          <Text style={[st.catLabel, { color: cat.color }]}>{cat.label}</Text>
        </View>
        <View style={st.scale}>
          {[
            ['#5AB8FF', 3.5],
            ['#3DF5A7', 6.5],
            ['#FFC14D', 5],
            ['#FF7A59', 5],
          ].map(([c, f], i) => (
            <View key={i} style={{ flex: f as number, backgroundColor: c as string, height: 8 }} />
          ))}
          <View style={[st.marker, { left: `${pos * 100}%` }]} />
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
          {['15', '18.5', '25', '30', '35'].map((t) => (
            <Text key={t} style={st.tick}>
              {t}
            </Text>
          ))}
        </View>
        <Text style={[st.small, { marginTop: S.md }]}>BMI is a rough guide and doesn’t account for muscle, age or body shape. Talk to a doctor for personal advice.</Text>
      </Card>

      <Card>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <View>
            <Text style={st.cardTitle}>Water</Text>
            <Text style={st.small}>
              {water} of {s.waterGoal} glasses {water >= s.waterGoal ? '· goal reached 💧' : ''}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: S.sm }}>
            <Pressable style={st.waterBtn} onPress={() => (tap(), addWater(-1))}>
              <Ionicons name="remove" size={20} color={C.text} />
            </Pressable>
            <Pressable style={[st.waterBtn, { backgroundColor: C.water }]} onPress={() => (tap(), addWater(1))}>
              <Ionicons name="add" size={20} color={C.bg} />
            </Pressable>
          </View>
        </View>
        <View style={st.glasses}>
          {Array.from({ length: Math.max(s.waterGoal, water) }).map((_, i) => (
            <Pressable key={i} onPress={() => (tap(), addWater(i < water ? -(water - i) : i + 1 - water))}>
              <Ionicons name={i < water ? 'water' : 'water-outline'} size={30} color={i < water ? C.water : C.dim} />
            </Pressable>
          ))}
        </View>
        <Text style={st.small}>{s.waterReminders ? `Reminders every ${s.waterIntervalHours} hours outside quiet hours.` : 'Water reminders are off.'}</Text>
      </Card>

      <SectionTitle>Reports</SectionTitle>
      <Card>
        <Row icon="document-text" color={C.cyan} title="Weekly summary" sub="Steps, goal days, calories and your twin" onPress={() => router.push('/weekly-report')} />
        <View style={{ height: 1, backgroundColor: C.border, marginVertical: 4 }} />
        <Row icon="notifications" color={C.yellow} title="Reminders & alerts" sub={s.alertsEnabled ? `On · quiet ${s.quietStart}:00–${s.quietEnd}:00` : 'Off'} onPress={() => router.push('/settings')} />
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  small: { color: C.sub, fontSize: 13, lineHeight: 18, marginTop: 2 },
  big: { fontSize: 44, fontWeight: '900', letterSpacing: -1 },
  catLabel: { fontSize: 16, fontWeight: '700', marginBottom: 9 },
  scale: { flexDirection: 'row', borderRadius: 6, overflow: 'visible', marginTop: S.md, gap: 3 },
  marker: { position: 'absolute', top: -5, width: 4, height: 18, borderRadius: 2, backgroundColor: C.text, marginLeft: -2 },
  tick: { color: C.dim, fontSize: 11 },
  waterBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  glasses: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: S.md, padding: S.md, backgroundColor: C.bg2, borderRadius: R.md },
});
