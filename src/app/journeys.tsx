import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { C, S } from '../components/theme';
import { Button, Card, Chip, Header, Progress, Screen, SectionTitle } from '../components/ui';
import { prettyDate } from '../lib/dates';
import { distanceKm, fmt, fmtKm, strideMeters } from '../lib/health';
import { JOURNEYS, journeyById, nextStop } from '../lib/journeys';
import { lifetimeSteps } from '../lib/progress';
import { useStore } from '../lib/store';

export default function Journeys() {
  const { state, startJourney } = useStore();
  const p = state.profile!;
  const lifetime = lifetimeSteps(state.history);
  const active = state.journeys.find((j) => !j.completedAt);
  const def = active ? journeyById(active.id) : undefined;
  const km = active ? distanceKm(lifetime - active.startLifetime, p.heightCm) : 0;
  const done = state.journeys.filter((j) => j.completedAt);

  const start = (id: string) => {
    if (!active) return startJourney(id);
    const go = () => startJourney(id);
    if (Platform.OS === 'web') return go();
    Alert.alert('Switch journey?', 'Your progress on the current journey will be lost.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Switch', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <Screen>
      <Header title="Virtual journeys" />

      {def && active ? (
        <Card gradient={['#14324A', '#18203A']}>
          <Text style={{ fontSize: 40 }}>{def.emoji}</Text>
          <Text style={st.title}>{def.title}</Text>
          <Text style={st.sub}>
            {fmtKm(km)} of {fmt(def.km)} km · about {fmt(Math.max(0, def.km - km) / (strideMeters(p.heightCm) / 1000))} steps to go
          </Text>
          <View style={{ marginVertical: S.lg }}>
            <Progress value={km / def.km} color={C.cyan} height={12} />
          </View>
          {def.stops.map((s, i) => {
            const reached = km >= s.km;
            const isNext = s === nextStop(def, km) && !reached;
            return (
              <View key={s.name} style={st.stop}>
                <View style={{ alignItems: 'center', width: 20 }}>
                  <View style={[st.node, reached && { backgroundColor: C.cyan, borderColor: C.cyan }, isNext && { borderColor: C.mint }]} />
                  {i < def.stops.length - 1 ? <View style={[st.line, reached && { backgroundColor: C.cyan }]} /> : null}
                </View>
                <View style={{ flex: 1, paddingBottom: S.md }}>
                  <Text style={[st.stopName, !reached && { color: C.sub }]}>{s.name}</Text>
                  <Text style={st.small}>{s.km} km {isNext ? `· ${fmtKm(s.km - km)} away` : ''}</Text>
                </View>
              </View>
            );
          })}
        </Card>
      ) : null}

      <SectionTitle>{active ? 'Other journeys' : 'Choose a journey'}</SectionTitle>
      {JOURNEYS.filter((j) => j.id !== active?.id).map((j) => {
        const finished = done.find((d) => d.id === j.id);
        return (
          <Card key={j.id} style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
            <Text style={{ fontSize: 32 }}>{j.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={st.cardTitle}>{j.title}</Text>
              <Text style={st.small}>
                {j.subtitle} · {fmt(j.km)} km
              </Text>
              {finished?.completedAt ? (
                <View style={{ marginTop: 6 }}>
                  <Chip icon="checkmark-circle" color={C.mint} label={`Finished ${prettyDate(finished.completedAt)}`} />
                </View>
              ) : null}
            </View>
            <Button small variant="secondary" label={finished ? 'Again' : 'Start'} onPress={() => start(j.id)} />
          </Card>
        );
      })}
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', marginTop: S.md }}>
        <Ionicons name="information-circle" size={16} color={C.dim} />
        <Text style={st.small}>Every step you take after starting counts toward the route.</Text>
      </View>
    </Screen>
  );
}

const st = StyleSheet.create({
  title: { color: C.text, fontSize: 24, fontWeight: '800', marginTop: S.sm },
  cardTitle: { color: C.text, fontSize: 16, fontWeight: '700' },
  sub: { color: C.sub, fontSize: 14, marginTop: 4 },
  small: { color: C.sub, fontSize: 12, marginTop: 2 },
  stop: { flexDirection: 'row', gap: S.md },
  node: { width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: C.dim, backgroundColor: C.bg },
  line: { width: 2, flex: 1, backgroundColor: C.border, marginVertical: 2 },
  stopName: { color: C.text, fontWeight: '700', fontSize: 15 },
});
