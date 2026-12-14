import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { QuestList } from '../../components/QuestList';
import { C, R, S } from '../../components/theme';
import { Button, Card, Progress, Screen, SectionTitle, Title } from '../../components/ui';
import { BADGES, badgeDone, type Badge } from '../../lib/badges';
import { distanceKm, fmt, fmtKm } from '../../lib/health';
import { journeyById, nextStop } from '../../lib/journeys';
import { lifetimeSteps } from '../../lib/progress';
import { useBadgeCtx, useStore } from '../../lib/store';
import { useAppWidth } from '../../lib/useLayout';

export default function Rewards() {
  const { state, today } = useStore();
  const p = state.profile!;
  const ctx = useBadgeCtx();
  const width = useAppWidth();
  const [open, setOpen] = useState<Badge | null>(null);
  const earned = BADGES.filter((b) => badgeDone(b, ctx)).length;
  const cell = (width - S.lg * 4 - S.md * 2) / 3;

  const activeJ = state.journeys.find((j) => !j.completedAt);
  const jDef = activeJ ? journeyById(activeJ.id) : undefined;
  const jKm = activeJ ? distanceKm(lifetimeSteps(state.history) - activeJ.startLifetime, p.heightCm) : 0;
  const questsToday = (state.questsDone[today] ?? []).length;

  return (
    <Screen>
      <Title sub={`${earned} of ${BADGES.length} badges earned`}>Rewards</Title>

      <SectionTitle>Daily quests · {questsToday}/3</SectionTitle>
      <Card>
        <QuestList />
      </Card>

      <SectionTitle action="All journeys" onAction={() => router.push('/journeys')}>
        Virtual journey
      </SectionTitle>
      {jDef ? (
        <Pressable onPress={() => router.push('/journeys')}>
          <Card gradient={['#14324A', '#18203A']}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: S.md }}>
              <Text style={{ fontSize: 36 }}>{jDef.emoji}</Text>
              <View style={{ flex: 1 }}>
                <Text style={st.cardTitle}>{jDef.title}</Text>
                <Text style={st.muted}>
                  {fmtKm(jKm)} of {fmt(jDef.km)} km · next: {nextStop(jDef, jKm).name}
                </Text>
              </View>
            </View>
            <View style={{ marginTop: S.md }}>
              <Progress value={jKm / jDef.km} color={C.cyan} height={10} />
            </View>
          </Card>
        </Pressable>
      ) : (
        <Card>
          <Text style={st.muted}>Turn your steps into a trip — walk from London to Brighton, along the Camino, or the length of Italy.</Text>
          <Button label="Choose a journey" icon="map" onPress={() => router.push('/journeys')} style={{ marginTop: S.md }} />
        </Card>
      )}

      <SectionTitle>Badges</SectionTitle>
      <View style={st.grid}>
        {BADGES.map((b) => {
          const [cur, target] = b.progress(ctx);
          const done = cur >= target;
          return (
            <Pressable key={b.id} onPress={() => setOpen(b)} style={[st.badge, { width: cell }, done && { borderColor: b.color + '88' }]}>
              <View style={[st.badgeIcon, { backgroundColor: done ? b.color : C.card2 }]}>
                <Ionicons name={b.icon as 'medal'} size={26} color={done ? C.bg : C.dim} />
              </View>
              <Text style={[st.badgeTitle, !done && { color: C.sub }]} numberOfLines={1}>
                {b.title}
              </Text>
              {!done ? (
                <View style={{ width: '100%', marginTop: 6 }}>
                  <Progress value={cur / target} color={b.color} height={4} />
                </View>
              ) : (
                <Text style={[st.small, { color: b.color }]}>Earned</Text>
              )}
            </Pressable>
          );
        })}
      </View>

      <Modal visible={!!open} transparent animationType="fade" onRequestClose={() => setOpen(null)}>
        <Pressable style={st.backdrop} onPress={() => setOpen(null)}>
          {open ? (
            <View style={st.sheet}>
              {(() => {
                const [cur, target] = open.progress(ctx);
                const done = cur >= target;
                return (
                  <>
                    <View style={[st.bigIcon, { backgroundColor: done ? open.color : C.card2 }]}>
                      <Ionicons name={open.icon as 'medal'} size={48} color={done ? C.bg : C.dim} />
                    </View>
                    <Text style={st.sheetTitle}>{open.title}</Text>
                    <Text style={[st.muted, { textAlign: 'center', fontSize: 15 }]}>{open.description}</Text>
                    <View style={{ alignSelf: 'stretch', marginTop: S.lg }}>
                      <Progress value={cur / target} color={open.color} height={10} />
                      <Text style={[st.muted, { textAlign: 'center', marginTop: 8 }]}>
                        {done ? 'Unlocked! 🎉' : `${fmt(Math.min(cur, target))} / ${fmt(target)}`}
                      </Text>
                    </View>
                  </>
                );
              })()}
            </View>
          ) : null}
        </Pressable>
      </Modal>
    </Screen>
  );
}

const st = StyleSheet.create({
  cardTitle: { color: C.text, fontSize: 17, fontWeight: '700' },
  muted: { color: C.sub, fontSize: 13, lineHeight: 19 },
  small: { fontSize: 11, fontWeight: '700', marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: S.md },
  badge: { backgroundColor: C.card, borderRadius: R.md, padding: S.md, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  badgeIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  badgeTitle: { color: C.text, fontWeight: '700', fontSize: 13 },
  backdrop: { flex: 1, backgroundColor: '#000A', alignItems: 'center', justifyContent: 'center', padding: S.xl },
  sheet: { backgroundColor: C.card, borderRadius: R.xl, padding: S.xl, alignItems: 'center', width: '100%', maxWidth: 380, borderWidth: 1, borderColor: C.border },
  bigIcon: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center', marginBottom: S.lg },
  sheetTitle: { color: C.text, fontSize: 24, fontWeight: '800', marginBottom: 6 },
});
