import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { C, R, S } from '../components/theme';
import { Twin } from '../components/Twin';
import { Empty, Header, Screen, tap } from '../components/ui';
import { prettyDate, shortDate } from '../lib/dates';
import { fmt } from '../lib/health';
import { levelTimeline } from '../lib/progress';
import { useStore } from '../lib/store';
import { useAppWidth } from '../lib/useLayout';

export default function Timelapse() {
  const { state, now, todaySteps } = useStore();
  const p = state.profile!;
  const width = useAppWidth();
  const frames = useMemo(() => levelTimeline(state.history, p.twinSince, now, todaySteps, p.goal), [state.history, p.twinSince, now, todaySteps, p.goal]);
  const [i, setI] = useState(Math.max(0, frames.length - 1));
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      setI((x) => {
        if (x >= frames.length - 1) {
          setPlaying(false);
          return x;
        }
        return x + 1;
      });
    }, 700);
    return () => clearInterval(t);
  }, [playing, frames.length]);

  const twinW = Math.min(240, width * 0.6);
  const f = frames[i];

  return (
    <Screen>
      <Header title="Twin timelapse" />
      {!f ? (
        <Empty icon="film-outline" title="Nothing to play yet" sub="Come back after a few days of walking." />
      ) : (
        <>
          <View style={{ alignItems: 'center' }}>
            <View style={st.frame}>
              <Twin uri={p.photoUri} level={f.level * state.settings.effectStrength} style={state.settings.effectStyle} width={twinW} height={(twinW * 5) / 3} />
            </View>
            <Text style={st.date}>{prettyDate(f.date)}</Text>
            <Text style={[st.steps, { color: f.steps >= f.goal ? C.mint : C.orange }]}>
              {fmt(f.steps)} steps {f.steps >= f.goal ? '· goal reached' : `· ${fmt(f.goal - f.steps)} short`}
            </Text>
          </View>

          <View style={st.controls}>
            <Pressable onPress={() => (tap(), setI(Math.max(0, i - 1)))} style={st.ctrl}>
              <Ionicons name="play-back" size={22} color={C.text} />
            </Pressable>
            <Pressable
              onPress={() => {
                tap();
                if (!playing && i >= frames.length - 1) setI(0);
                setPlaying(!playing);
              }}
              style={[st.ctrl, st.play]}
            >
              <Ionicons name={playing ? 'pause' : 'play'} size={28} color={C.bg} />
            </Pressable>
            <Pressable onPress={() => (tap(), setI(Math.min(frames.length - 1, i + 1)))} style={st.ctrl}>
              <Ionicons name="play-forward" size={22} color={C.text} />
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, paddingVertical: S.md }}>
            {frames.map((fr, idx) => (
              <Pressable key={fr.date} onPress={() => (tap(), setPlaying(false), setI(idx))} style={[st.thumb, idx === i && st.thumbOn]}>
                <View style={[st.bar, { height: 8 + fr.level * 40, backgroundColor: fr.steps >= fr.goal ? C.mint : C.orange }]} />
                <Text style={st.thumbText}>{shortDate(fr.date).split(' ')[0]}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Text style={st.hint}>Bars show your twin’s size at the end of each day. Green = goal reached.</Text>
        </>
      )}
    </Screen>
  );
}

const st = StyleSheet.create({
  frame: { padding: 4, borderRadius: 28, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  date: { color: C.text, fontSize: 22, fontWeight: '800', marginTop: S.lg },
  steps: { fontSize: 15, fontWeight: '600', marginTop: 4 },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: S.xl, marginVertical: S.lg },
  ctrl: { width: 48, height: 48, borderRadius: 24, backgroundColor: C.card, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  play: { width: 64, height: 64, borderRadius: 32, backgroundColor: C.mint, borderWidth: 0 },
  thumb: { width: 30, height: 70, borderRadius: R.sm, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 4, backgroundColor: C.card },
  thumbOn: { backgroundColor: C.card2, borderWidth: 1, borderColor: C.mint },
  bar: { width: 10, borderRadius: 5, marginBottom: 4 },
  thumbText: { color: C.dim, fontSize: 10 },
  hint: { color: C.sub, fontSize: 12, textAlign: 'center' },
});
