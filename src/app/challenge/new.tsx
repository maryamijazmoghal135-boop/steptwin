import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C, R, S } from '../../components/theme';
import { Avatar, Button, Card, Header, Screen, SectionTitle, tap } from '../../components/ui';
import { addDays, shortDate } from '../../lib/dates';
import { CHALLENGE_TEMPLATES, nextSaturday } from '../../lib/friends';
import { useStore } from '../../lib/store';

export default function NewChallenge() {
  const { friend } = useLocalSearchParams<{ friend?: string }>();
  const { state, today, createChallenge } = useStore();
  const [tpl, setTpl] = useState(CHALLENGE_TEMPLATES[0].key);
  const [picked, setPicked] = useState<string[]>(friend ? [friend] : []);
  const t = CHALLENGE_TEMPLATES.find((x) => x.key === tpl)!;

  const start = t.key === 'weekend' ? nextSaturday(today) : today;
  const end = addDays(start, t.days - 1);

  const toggle = (id: string) => {
    tap();
    setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  };

  const create = () => {
    const id = createChallenge({ title: t.title, type: t.type, target: t.target, friendIds: picked, start, end });
    router.replace(`/challenge/${id}`);
  };

  return (
    <Screen>
      <Header title="New challenge" close />
      <SectionTitle>Pick a challenge</SectionTitle>
      {CHALLENGE_TEMPLATES.map((c) => {
        const on = c.key === tpl;
        return (
          <Pressable key={c.key} onPress={() => (tap(), setTpl(c.key))}>
            <Card style={[{ flexDirection: 'row', alignItems: 'center', gap: S.md }, on && { borderColor: C.mint, backgroundColor: C.mint + '10' }]}>
              <View style={[st.icon, { backgroundColor: (on ? C.mint : C.yellow) + '22' }]}>
                <Ionicons name={c.icon as 'flag'} size={20} color={on ? C.mint : C.yellow} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.title}>{c.title}</Text>
                <Text style={st.sub}>{c.description}</Text>
              </View>
              <Ionicons name={on ? 'radio-button-on' : 'radio-button-off'} size={22} color={on ? C.mint : C.dim} />
            </Card>
          </Pressable>
        );
      })}
      <Text style={st.sub}>
        {shortDate(start)} – {shortDate(end)}
        {t.type === 'race' ? ` · ends early when someone finishes` : ''}
      </Text>

      <SectionTitle>Invite friends ({picked.length})</SectionTitle>
      <Card style={{ paddingVertical: S.sm }}>
        {state.friends.map((f) => {
          const on = picked.includes(f.id);
          return (
            <Pressable key={f.id} onPress={() => toggle(f.id)} style={st.row}>
              <Avatar name={f.name} color={f.color} size={38} />
              <Text style={[st.title, { flex: 1 }]}>{f.name}</Text>
              <View style={[st.check, on && { backgroundColor: C.mint, borderColor: C.mint }]}>{on ? <Ionicons name="checkmark" size={16} color={C.bg} /> : null}</View>
            </Pressable>
          );
        })}
      </Card>
      <Button label={picked.length === 1 ? 'Start 1-on-1 challenge' : 'Start group challenge'} icon="flag" onPress={create} disabled={picked.length === 0} style={{ marginTop: S.md }} />
    </Screen>
  );
}

const st = StyleSheet.create({
  icon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontSize: 16, fontWeight: '700' },
  sub: { color: C.sub, fontSize: 13, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 9 },
  check: { width: 26, height: 26, borderRadius: R.sm, borderWidth: 2, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
});
