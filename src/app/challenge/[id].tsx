import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { C, R, S } from '../../components/theme';
import { Avatar, Button, Card, Empty, Header, Progress, Screen } from '../../components/ui';
import { daysBetween, prettyDate } from '../../lib/dates';
import { challengeStandings, challengeStatus } from '../../lib/friends';
import { fmt } from '../../lib/health';
import { useStore } from '../../lib/store';

export default function ChallengeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, today, stepsOn, deleteChallenge } = useStore();
  const c = state.challenges.find((x) => x.id === id);
  if (!c) {
    return (
      <Screen>
        <Header title="Challenge" />
        <Empty icon="trophy-outline" title="Challenge not found" />
      </Screen>
    );
  }
  const standings = challengeStandings(c, state.friends, stepsOn, 'You', today);
  const status = challengeStatus(c, standings, today);
  const top = c.type === 'race' && c.target ? c.target : Math.max(1, standings[0]?.steps ?? 1);
  const daysLeft = daysBetween(today, c.end);

  const banner = {
    upcoming: { icon: 'time', color: C.cyan, text: `Starts ${prettyDate(c.start)}` },
    active: { icon: 'flash', color: C.yellow, text: daysLeft === 0 ? 'Last day — give it everything!' : `${daysLeft + 1} days left` },
    won: { icon: 'trophy', color: C.mint, text: 'You won! 🏆' },
    lost: { icon: 'ribbon', color: C.orange, text: `${standings[0]?.name} won this one` },
  }[status];

  return (
    <Screen>
      <Header title={c.title} />
      <Card gradient={['#2A2A16', '#18203A']}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
          <Ionicons name={banner.icon as 'time'} size={34} color={banner.color} />
          <View style={{ flex: 1 }}>
            <Text style={[st.big, { color: banner.color }]}>{banner.text}</Text>
            <Text style={st.sub}>
              {prettyDate(c.start)} → {prettyDate(c.end)}
              {c.type === 'race' && c.target ? ` · first to ${fmt(c.target)}` : ' · most steps wins'}
            </Text>
          </View>
        </View>
      </Card>

      <Card>
        {standings.map((s, i) => (
          <View key={s.id} style={[st.row, s.isMe && st.me]}>
            <Text style={st.rank}>{i === 0 && status !== 'upcoming' ? '👑' : i + 1}</Text>
            <Avatar name={s.name} color={s.color} size={38} />
            <View style={{ flex: 1, gap: 6 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[st.name, s.isMe && { color: C.mint }]}>{s.name}</Text>
                <Text style={st.steps}>{fmt(s.steps)}</Text>
              </View>
              <Progress value={s.steps / top} color={s.color} height={6} />
              {s.finishedOn ? <Text style={st.sub}>Finished {prettyDate(s.finishedOn)}</Text> : null}
            </View>
          </View>
        ))}
      </Card>

      <Button
        label="Delete challenge"
        variant="danger"
        small
        onPress={() => {
          deleteChallenge(c.id);
          router.back();
        }}
        style={{ marginTop: S.md }}
      />
    </Screen>
  );
}

const st = StyleSheet.create({
  big: { fontSize: 20, fontWeight: '800' },
  sub: { color: C.sub, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10, paddingHorizontal: 6, borderRadius: R.sm },
  me: { backgroundColor: C.mint + '12' },
  rank: { color: C.sub, width: 22, fontWeight: '800', textAlign: 'center' },
  name: { color: C.text, fontWeight: '700', fontSize: 15 },
  steps: { color: C.text, fontWeight: '800', fontSize: 15 },
});
