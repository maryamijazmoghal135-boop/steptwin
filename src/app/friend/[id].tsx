import { router, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { BarChart } from '../../components/BarChart';
import { confirmCheer } from '../../components/cheer';
import { Ring } from '../../components/Ring';
import { Silhouette } from '../../components/Silhouette';
import { C, S } from '../../components/theme';
import { Avatar, Button, Card, Chip, Empty, Header, Screen, Stat } from '../../components/ui';
import { addDays, dayShort } from '../../lib/dates';
import { friendLevel, friendSteps, friendStreak, friendWeekTotal } from '../../lib/friends';
import { fmt } from '../../lib/health';
import { twinMood } from '../../lib/progress';
import { useStore } from '../../lib/store';
import { useAppWidth } from '../../lib/useLayout';

export default function FriendScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, today, now, sendCheer, removeFriend } = useStore();
  const width = useAppWidth();
  const [note, setNote] = useState<string | null>(null);
  const f = state.friends.find((x) => x.id === id);

  const week = useMemo(
    () => (f ? Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((k) => ({ label: dayShort(k), value: friendSteps(f, k, now), goal: f.goal, highlight: k === today })) : []),
    [f, today, now],
  );

  if (!f) {
    return (
      <Screen>
        <Header title="Friend" />
        <Empty icon="person-outline" title="Friend not found" />
      </Screen>
    );
  }

  const steps = friendSteps(f, today, now);
  const level = friendLevel(f, today);
  const mood = twinMood(level, steps >= f.goal);

  const remove = () => {
    const go = () => {
      removeFriend(f.id);
      router.back();
    };
    if (Platform.OS === 'web') return go();
    Alert.alert(`Remove ${f.name}?`, 'You can add them again later.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: go },
    ]);
  };

  return (
    <Screen>
      <Header title={f.name} />
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.lg }}>
          <View style={st.twinBox}>
            <Silhouette level={level} color={f.color} size={170} />
          </View>
          <View style={{ flex: 1, alignItems: 'center', gap: S.md }}>
            <Avatar name={f.name} color={f.color} size={52} />
            <Text style={st.user}>@{f.username}</Text>
            <Ring size={120} stroke={11} progress={steps / f.goal} colors={[f.color, C.cyan]}>
              <Text style={st.ringNum}>{fmt(steps)}</Text>
              <Text style={st.ringSub}>of {fmt(f.goal)}</Text>
            </Ring>
          </View>
        </View>
        <Text style={[st.mood, { color: mood.color }]}>{mood.title.replace('Your twin', `${f.name.split(' ')[0]}’s twin`)}</Text>
        {!f.sharesPhoto ? (
          <View style={{ alignItems: 'center', marginTop: 6 }}>
            <Chip icon="lock-closed" label="Keeps their photo private" />
          </View>
        ) : null}
      </Card>

      <Card>
        <View style={{ flexDirection: 'row' }}>
          <Stat icon="flash" value={String(friendStreak(f, today))} label="day streak" color={C.yellow} />
          <Stat icon="calendar" value={fmt(friendWeekTotal(f, today))} label="this week" color={C.cyan} />
          <Stat icon="flag" value={`${Math.round((steps / f.goal) * 100)}%`} label="of goal" color={f.color} />
        </View>
      </Card>

      <Card>
        <Text style={st.title}>Last 7 days</Text>
        <View style={{ height: S.md }} />
        <BarChart data={week} width={width - S.lg * 4} height={120} />
      </Card>

      {note ? <Text style={st.note}>{note}</Text> : null}
      <View style={{ flexDirection: 'row', gap: S.md }}>
        <Button
          label="Send cheer"
          icon="megaphone"
          style={{ flex: 1 }}
          onPress={() =>
            confirmCheer(f.name, (t) => {
              setNote(sendCheer(f.id, t) ? `Sent “${t}” 🎉` : 'You already cheered them this hour.');
            })
          }
        />
        <Button label="Challenge" icon="trophy" variant="secondary" style={{ flex: 1 }} onPress={() => router.push({ pathname: '/challenge/new', params: { friend: f.id } })} />
      </View>
      <Button label="Remove friend" variant="danger" small style={{ marginTop: S.xl }} onPress={remove} />
    </Screen>
  );
}

const st = StyleSheet.create({
  twinBox: { backgroundColor: C.bg2, borderRadius: 20, padding: S.md, alignItems: 'center' },
  user: { color: C.sub, fontSize: 14 },
  ringNum: { color: C.text, fontSize: 20, fontWeight: '900' },
  ringSub: { color: C.sub, fontSize: 11 },
  mood: { textAlign: 'center', fontWeight: '700', marginTop: S.md, fontSize: 15 },
  title: { color: C.text, fontSize: 17, fontWeight: '700' },
  note: { color: C.mint, textAlign: 'center', marginBottom: S.md, fontWeight: '600' },
});
