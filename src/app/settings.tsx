import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { C, S } from '../components/theme';
import { Twin } from '../components/Twin';
import { Button, Card, Field, Header, Screen, SectionTitle, Segmented, tap } from '../components/ui';
import { fmt } from '../lib/health';
import { pickPhoto } from '../lib/photo';
import { useStore } from '../lib/store';

function Stepper({ value, onChange, step = 1, min, max, format = String }: { value: number; onChange: (v: number) => void; step?: number; min: number; max: number; format?: (v: number) => string }) {
  return (
    <View style={st.stepper}>
      <Pressable style={st.stepBtn} onPress={() => (tap(), onChange(Math.max(min, value - step)))} hitSlop={6}>
        <Ionicons name="remove" size={18} color={C.text} />
      </Pressable>
      <Text style={st.stepVal}>{format(value)}</Text>
      <Pressable style={st.stepBtn} onPress={() => (tap(), onChange(Math.min(max, value + step)))} hitSlop={6}>
        <Ionicons name="add" size={18} color={C.text} />
      </Pressable>
    </View>
  );
}

function Line({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return (
    <View style={st.line}>
      <View style={{ flex: 1 }}>
        <Text style={st.lineTitle}>{title}</Text>
        {sub ? <Text style={st.lineSub}>{sub}</Text> : null}
      </View>
      {children}
    </View>
  );
}

const Toggle = ({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) => (
  <Switch value={value} onValueChange={onChange} trackColor={{ true: C.mint, false: C.card2 }} thumbColor="#fff" />
);

const hour = (h: number) => `${String(h).padStart(2, '0')}:00`;

function confirm(title: string, msg: string, ok: () => void) {
  if (Platform.OS === 'web') {
    if (globalThis.confirm?.(`${title}\n\n${msg}`)) ok();
    return;
  }
  Alert.alert(title, msg, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'OK', style: 'destructive', onPress: ok },
  ]);
}

export default function Settings() {
  const { state, updateProfile, updateSettings, changePhoto, setGoal, loadDemoHistory, resetAll } = useStore();
  const p = state.profile!;
  const s = state.settings;
  const [name, setName] = useState(p.name);
  const [age, setAge] = useState(String(p.age));
  const [height, setHeight] = useState(String(p.heightCm));
  const [weight, setWeight] = useState(String(p.weightKg));
  const [freshTwin, setFreshTwin] = useState(true);
  const [saved, setSaved] = useState(false);

  const saveProfile = () => {
    const a = Number(age);
    const h = Number(height);
    const w = Number(weight);
    if (!(name.trim().length >= 2 && a >= 8 && a <= 110 && h >= 100 && h <= 250 && w >= 25 && w <= 300)) {
      Alert.alert('Check your details', 'Please enter a valid name, age, height and weight.');
      return;
    }
    updateProfile({ name: name.trim(), age: a, heightCm: h, weightKg: w });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const newPhoto = async (src: 'camera' | 'library') => {
    const uri = await pickPhoto(src);
    if (uri) await changePhoto(uri, freshTwin);
  };

  return (
    <Screen>
      <Header title="Settings" close />

      <SectionTitle>Your twin</SectionTitle>
      <Card>
        <View style={{ flexDirection: 'row', gap: S.lg }}>
          <Twin uri={p.photoUri} level={0} width={96} height={160} rounded={14} />
          <View style={{ flex: 1, justifyContent: 'space-between' }}>
            <Text style={st.lineSub}>Want a new look? Take or choose a new full-length photo.</Text>
            <Button small label="Take photo" icon="camera" onPress={() => newPhoto('camera')} />
            <Button small variant="secondary" label="From library" icon="images" onPress={() => newPhoto('library')} />
          </View>
        </View>
        <Line title="Start a fresh twin" sub="New photo starts at normal size. Turn off to keep your current twin size.">
          <Toggle value={freshTwin} onChange={setFreshTwin} />
        </Line>
        <Text style={[st.lineTitle, { marginTop: S.md, marginBottom: S.sm }]}>When you fall behind, your twin…</Text>
        <Segmented
          value={s.effectStyle}
          onChange={(v) => updateSettings({ effectStyle: v })}
          options={[
            { label: 'Puffs up', value: 'puff' },
            { label: 'Looks tired', value: 'fade' },
          ]}
        />
        <Text style={[st.lineTitle, { marginTop: S.lg, marginBottom: S.sm }]}>Effect strength</Text>
        <Segmented
          value={s.effectStrength}
          onChange={(v) => updateSettings({ effectStrength: v })}
          options={[
            { label: 'Subtle', value: 0.35 },
            { label: 'Medium', value: 0.65 },
            { label: 'Full', value: 1 },
          ]}
        />
      </Card>

      <SectionTitle>Daily goal</SectionTitle>
      <Card>
        <Line title={`${fmt(p.goal)} steps`} sub="Changes apply from today">
          <Stepper value={p.goal} min={1000} max={40000} step={500} onChange={setGoal} format={(v) => `${v / 1000}k`} />
        </Line>
      </Card>

      <SectionTitle>Profile</SectionTitle>
      <Card>
        <Field label="Name" value={name} onChangeText={setName} />
        <View style={{ flexDirection: 'row', gap: S.md }}>
          <View style={{ flex: 1 }}>
            <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" maxLength={3} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Height cm" value={height} onChangeText={setHeight} keyboardType="number-pad" maxLength={3} />
          </View>
          <View style={{ flex: 1 }}>
            <Field label="Weight kg" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" maxLength={5} />
          </View>
        </View>
        <Text style={[st.lineSub, { marginBottom: S.md }]}>Username: @{p.username}</Text>
        <Button label={saved ? 'Saved ✓' : 'Save profile'} variant="secondary" onPress={saveProfile} />
      </Card>

      <SectionTitle>Step alerts</SectionTitle>
      <Card>
        <Line title="Steps-left reminders" sub="Through the day, plus 50%, 75% and goal milestones">
          <Toggle value={s.alertsEnabled} onChange={(v) => updateSettings({ alertsEnabled: v })} />
        </Line>
        <Line title="Quiet hours start">
          <Stepper value={s.quietStart} min={18} max={23} onChange={(v) => updateSettings({ quietStart: v })} format={hour} />
        </Line>
        <Line title="Quiet hours end">
          <Stepper value={s.quietEnd} min={5} max={11} onChange={(v) => updateSettings({ quietEnd: v })} format={hour} />
        </Line>
        <Line title="Weekly report" sub="Sunday evenings">
          <Toggle value={s.weeklyReport} onChange={(v) => updateSettings({ weeklyReport: v })} />
        </Line>
      </Card>

      <SectionTitle>Water</SectionTitle>
      <Card>
        <Line title="Water reminders">
          <Toggle value={s.waterReminders} onChange={(v) => updateSettings({ waterReminders: v })} />
        </Line>
        <Line title="Remind every">
          <Stepper value={s.waterIntervalHours} min={1} max={4} onChange={(v) => updateSettings({ waterIntervalHours: v })} format={(v) => `${v} h`} />
        </Line>
        <Line title="Daily goal">
          <Stepper value={s.waterGoal} min={4} max={15} onChange={(v) => updateSettings({ waterGoal: v })} format={(v) => `${v} 🥛`} />
        </Line>
      </Card>

      <SectionTitle>Privacy</SectionTitle>
      <Card>
        <Text style={[st.lineTitle, { marginBottom: S.sm }]}>Who can see your photo twin</Text>
        <Segmented
          value={s.photoVisibility}
          onChange={(v) => updateSettings({ photoVisibility: v })}
          options={[
            { label: 'Friends', value: 'friends' },
            { label: 'Only me', value: 'nobody' },
          ]}
        />
        <Text style={[st.lineSub, { marginTop: 6 }]}>When hidden, friends see a drawn silhouette instead.</Text>
        <Text style={[st.lineTitle, { marginTop: S.lg, marginBottom: S.sm }]}>Who can see your steps</Text>
        <Segmented
          value={s.statsVisibility}
          onChange={(v) => updateSettings({ statsVisibility: v })}
          options={[
            { label: 'Friends', value: 'friends' },
            { label: 'Only me', value: 'nobody' },
          ]}
        />
      </Card>

      <SectionTitle>Try it out</SectionTitle>
      <Card>
        <Line title="Demo mode" sub="Show buttons on the Today screen to add steps by hand">
          <Toggle value={s.demoMode} onChange={(v) => updateSettings({ demoMode: v })} />
        </Line>
        <Button
          small
          variant="secondary"
          icon="calendar"
          label="Fill last 5 weeks with sample data"
          onPress={() => confirm('Load sample history?', 'This replaces your step history for the last 34 days with made-up data, so you can see charts, streaks and badges.', loadDemoHistory)}
          style={{ marginTop: S.sm }}
        />
      </Card>

      <Button
        variant="danger"
        icon="trash"
        label="Delete my data & start over"
        onPress={() => confirm('Delete everything?', 'Your profile, photo, history and friends will be removed from this phone.', resetAll)}
        style={{ marginTop: S.lg }}
      />
      <Text style={[st.lineSub, { textAlign: 'center', marginTop: S.lg }]}>StepTwin 1.0 · All data stays on this device</Text>
    </Screen>
  );
}

const st = StyleSheet.create({
  line: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10 },
  lineTitle: { color: C.text, fontSize: 15, fontWeight: '600' },
  lineSub: { color: C.sub, fontSize: 13, marginTop: 2, lineHeight: 18 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  stepVal: { color: C.text, fontWeight: '800', fontSize: 15, minWidth: 52, textAlign: 'center' },
});
