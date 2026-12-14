import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { questsForDay } from '../lib/quests';
import { useStore } from '../lib/store';
import { C, S } from './theme';
import { tap } from './ui';

export function QuestList() {
  const { today, state, toggleQuest } = useStore();
  const quests = questsForDay(today);
  const done = state.questsDone[today] ?? [];
  return (
    <View>
      {quests.map((q) => {
        const isDone = done.includes(q.id);
        return (
          <Pressable
            key={q.id}
            disabled={!!q.auto}
            onPress={() => {
              tap();
              toggleQuest(q.id);
            }}
            style={({ pressed }) => [st.row, pressed && { opacity: 0.7 }]}
          >
            <View style={[st.icon, { backgroundColor: (isDone ? C.mint : C.violet) + '22' }]}>
              <Ionicons name={q.icon as 'flag'} size={18} color={isDone ? C.mint : C.violet} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[st.title, isDone && st.done]}>{q.title}</Text>
              <Text style={st.sub}>{q.auto ? 'Completes automatically' : 'Tap when you’ve done it'}</Text>
            </View>
            <Ionicons name={isDone ? 'checkmark-circle' : 'ellipse-outline'} size={26} color={isDone ? C.mint : C.dim} />
          </Pressable>
        );
      })}
    </View>
  );
}

const st = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 9 },
  icon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontSize: 15, fontWeight: '600' },
  done: { color: C.sub, textDecorationLine: 'line-through' },
  sub: { color: C.dim, fontSize: 12, marginTop: 2 },
});
