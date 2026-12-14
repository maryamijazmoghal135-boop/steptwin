import { router } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, S } from '../components/theme';
import { Avatar, Card, Empty, Header, Screen } from '../components/ui';
import { useStore } from '../lib/store';

function ago(ts: number): string {
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.round(h / 24)} d ago`;
}

export default function Inbox() {
  const { state, markInboxRead } = useStore();
  const items = state.inbox;

  // Mark as read once the screen has been seen.
  useEffect(() => {
    const t = setTimeout(markInboxRead, 1200);
    return () => clearTimeout(t);
  }, [markInboxRead]);

  return (
    <Screen>
      <Header title="Cheers from friends" close />
      {items.length === 0 ? (
        <Card>
          <Empty icon="chatbubbles-outline" title="No cheers yet" sub="When friends cheer you on, it shows up here." />
        </Card>
      ) : (
        <Card style={{ paddingVertical: S.sm }}>
          {items.map((c) => {
            const f = state.friends.find((x) => x.id === c.fromId);
            const name = f?.name ?? 'A friend';
            return (
              <Pressable key={c.id} style={st.row} onPress={() => f && router.push(`/friend/${f.id}`)}>
                <Avatar name={name} color={f?.color ?? C.sub} size={42} />
                <View style={{ flex: 1 }}>
                  <Text style={st.name}>
                    {name} {!c.read ? <Text style={{ color: C.mint }}>●</Text> : null}
                  </Text>
                  <Text style={st.text}>{c.text}</Text>
                </View>
                <Text style={st.time}>{ago(c.at)}</Text>
              </Pressable>
            );
          })}
        </Card>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10 },
  name: { color: C.text, fontWeight: '700', fontSize: 15 },
  text: { color: C.sub, fontSize: 14, marginTop: 2 },
  time: { color: C.dim, fontSize: 12 },
});
