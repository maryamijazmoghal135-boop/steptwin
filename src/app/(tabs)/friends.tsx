import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { confirmCheer } from '../../components/cheer';
import { C, R, S } from '../../components/theme';
import { Avatar, Button, Card, Chip, Empty, IconButton, Progress, Screen, SectionTitle, Segmented, Title } from '../../components/ui';
import { shortDate } from '../../lib/dates';
import { challengeStandings, challengeStatus, friendSteps, friendWeekTotal } from '../../lib/friends';
import { fmt } from '../../lib/health';
import { weekTotal } from '../../lib/progress';
import { useStore } from '../../lib/store';

export default function Friends() {
  const { state, today, now, todaySteps, stepsOn, sendCheer } = useStore();
  const p = state.profile!;
  const [board, setBoard] = useState<'today' | 'week'>('week');
  const [toast, setToast] = useState<string | null>(null);

  const rows = useMemo(() => {
    const list = state.friends.map((f) => ({
      id: f.id,
      name: f.name,
      color: f.color,
      goal: f.goal,
      steps: board === 'today' ? friendSteps(f, today, now) : friendWeekTotal(f, today),
      me: false,
    }));
    list.push({ id: 'me', name: p.name, color: C.mint, goal: p.goal, steps: board === 'today' ? todaySteps : weekTotal(state.history, today), me: true });
    return list.sort((a, b) => b.steps - a.steps);
  }, [state.friends, state.history, board, today, now, todaySteps, p]);
  const top = rows[0]?.steps || 1;

  const challenges = state.challenges.map((c) => {
    const standings = challengeStandings(c, state.friends, stepsOn, 'You', today);
    return { c, standings, status: challengeStatus(c, standings, today) };
  });
  const active = challenges.filter((x) => x.status === 'active' || x.status === 'upcoming');
  const finished = challenges.filter((x) => x.status === 'won' || x.status === 'lost');

  const cheer = (id: string, name: string) =>
    confirmCheer(name, (text) => {
      const ok = sendCheer(id, text);
      setToast(ok ? `Sent “${text}” to ${name.split(' ')[0]}` : `You already cheered ${name.split(' ')[0]} this hour`);
      setTimeout(() => setToast(null), 2500);
    });

  return (
    <Screen>
      <Title sub={`${state.friends.length} friends`} right={<IconButton icon="person-add" color={C.mint} onPress={() => router.push('/add-friend')} />}>
        Friends
      </Title>

      {toast ? (
        <View style={st.toast}>
          <Ionicons name="megaphone" size={16} color={C.bg} />
          <Text style={st.toastText}>{toast}</Text>
        </View>
      ) : null}

      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: S.md }}>
          <Text style={st.cardTitle}>Leaderboard</Text>
          <View style={{ width: 170 }}>
            <Segmented
              value={board}
              onChange={setBoard}
              options={[
                { label: 'Today', value: 'today' },
                { label: 'This week', value: 'week' },
              ]}
            />
          </View>
        </View>
        {board === 'week' ? <Text style={[st.muted, { marginBottom: S.sm }]}>Resets every Monday</Text> : null}
        {rows.map((r, i) => (
          <Pressable key={r.id} disabled={r.me} onPress={() => router.push(`/friend/${r.id}`)} style={[st.lbRow, r.me && st.lbMe]}>
            <View style={[st.medal, i < 3 && { backgroundColor: ['#FFD166', '#C9D2E3', '#E0A36E'][i] }]}>
              <Text style={[st.medalText, i < 3 && { color: C.bg }]}>{i + 1}</Text>
            </View>
            <Avatar name={r.name} color={r.color} size={36} />
            <View style={{ flex: 1, gap: 5 }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <Text style={[st.lbName, r.me && { color: C.mint }]} numberOfLines={1}>
                  {r.me ? `${r.name} (you)` : r.name}
                </Text>
                <Text style={st.lbSteps}>{fmt(r.steps)}</Text>
              </View>
              <Progress value={r.steps / top} color={r.color} height={5} />
            </View>
          </Pressable>
        ))}
      </Card>

      <SectionTitle action="New challenge" onAction={() => router.push('/challenge/new')}>
        Challenges
      </SectionTitle>
      {active.length === 0 ? (
        <Card>
          <Empty icon="trophy-outline" title="No active challenges" sub="Challenge a friend to a daily duel or a race to 50k." />
          <Button label="Start a challenge" icon="add" onPress={() => router.push('/challenge/new')} />
        </Card>
      ) : (
        active.map(({ c, standings, status }) => {
          const myPos = standings.findIndex((s) => s.isMe) + 1;
          return (
            <Pressable key={c.id} onPress={() => router.push(`/challenge/${c.id}`)}>
              <Card>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
                  <View style={st.chIcon}>
                    <Ionicons name={c.type === 'race' ? 'flag' : 'trophy'} size={20} color={C.yellow} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={st.cardTitle}>{c.title}</Text>
                    <Text style={st.muted}>
                      {shortDate(c.start)} – {shortDate(c.end)} · {c.friendIds.length + 1} people
                    </Text>
                  </View>
                  {status === 'upcoming' ? <Chip label="Starts soon" color={C.cyan} /> : <Chip label={`You’re #${myPos}`} color={myPos === 1 ? C.mint : C.orange} />}
                </View>
                <View style={{ flexDirection: 'row', marginTop: S.md, gap: -8 }}>
                  {standings.slice(0, 5).map((s) => (
                    <Avatar key={s.id} name={s.name} color={s.color} size={28} />
                  ))}
                </View>
              </Card>
            </Pressable>
          );
        })
      )}
      {finished.length ? (
        <Card>
          <Text style={[st.cardTitle, { marginBottom: S.sm }]}>Finished</Text>
          {finished.map(({ c, status }) => (
            <Pressable key={c.id} onPress={() => router.push(`/challenge/${c.id}`)} style={st.finRow}>
              <Ionicons name={status === 'won' ? 'trophy' : 'ribbon-outline'} size={18} color={status === 'won' ? C.yellow : C.dim} />
              <Text style={[st.lbName, { flex: 1 }]}>{c.title}</Text>
              <Text style={{ color: status === 'won' ? C.mint : C.sub, fontWeight: '700' }}>{status === 'won' ? 'Won' : 'Lost'}</Text>
            </Pressable>
          ))}
        </Card>
      ) : null}

      <SectionTitle>Your friends</SectionTitle>
      <Card style={{ paddingVertical: S.sm }}>
        {state.friends.length === 0 ? <Empty icon="people-outline" title="No friends yet" sub="Add friends by username or QR code." /> : null}
        {state.friends.map((f) => {
          const steps = friendSteps(f, today, now);
          return (
            <Pressable key={f.id} onPress={() => router.push(`/friend/${f.id}`)} style={st.friendRow}>
              <Avatar name={f.name} color={f.color} size={44} />
              <View style={{ flex: 1 }}>
                <Text style={st.lbName}>{f.name}</Text>
                <Text style={st.muted}>
                  {fmt(steps)} / {fmt(f.goal)} {steps >= f.goal ? '✅' : ''}
                </Text>
              </View>
              <Pressable onPress={() => cheer(f.id, f.name)} style={st.cheerBtn} hitSlop={6}>
                <Ionicons name="megaphone" size={16} color={C.mint} />
                <Text style={{ color: C.mint, fontWeight: '700', fontSize: 13 }}>Cheer</Text>
              </Pressable>
            </Pressable>
          );
        })}
      </Card>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
        <Ionicons name="lock-closed" size={20} color={C.sub} />
        <Text style={[st.muted, { flex: 1 }]}>
          Friends can see your photo: <Text style={{ color: C.text }}>{state.settings.photoVisibility === 'friends' ? 'Yes' : 'No'}</Text> · your steps:{' '}
          <Text style={{ color: C.text }}>{state.settings.statsVisibility === 'friends' ? 'Yes' : 'No'}</Text>
        </Text>
        <Pressable onPress={() => router.push('/settings')}>
          <Text style={{ color: C.mint, fontWeight: '700' }}>Change</Text>
        </Pressable>
      </Card>
    </Screen>
  );
}

const st = StyleSheet.create({
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  muted: { color: C.sub, fontSize: 13 },
  lbRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 8, paddingHorizontal: 6, borderRadius: R.sm },
  lbMe: { backgroundColor: C.mint + '12' },
  medal: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: C.card2 },
  medalText: { color: C.sub, fontWeight: '800', fontSize: 12 },
  lbName: { color: C.text, fontSize: 15, fontWeight: '600', flexShrink: 1 },
  lbSteps: { color: C.text, fontSize: 15, fontWeight: '800' },
  chIcon: { width: 42, height: 42, borderRadius: 14, backgroundColor: C.yellow + '22', alignItems: 'center', justifyContent: 'center' },
  finRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 8 },
  friendRow: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10 },
  cheerBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: C.mint + '18', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  toast: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: C.mint, borderRadius: R.md, padding: S.md, marginBottom: S.md },
  toastText: { color: C.bg, fontWeight: '700', flex: 1 },
});
