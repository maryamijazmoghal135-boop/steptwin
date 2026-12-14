import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Pedometer } from 'expo-sensors';
import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, GRAD, R, S } from '../components/theme';
import { Twin } from '../components/Twin';
import { Button, Field, tap } from '../components/ui';
import { bmi, bmiCategory, fmt } from '../lib/health';
import { requestNotificationPermission } from '../lib/notify';
import { pickPhoto } from '../lib/photo';
import { useStore } from '../lib/store';

const GOALS = [6000, 8000, 10000, 12000, 15000];
const STEPS = ['welcome', 'name', 'body', 'goal', 'photo', 'ready'] as const;

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { completeOnboarding } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [age, setAge] = useState('');
  const [height, setHeight] = useState('');
  const [weight, setWeight] = useState('');
  const [goal, setGoal] = useState(10000);
  const [photo, setPhoto] = useState<string | null>(null);
  const [preview, setPreview] = useState(0);
  const [busy, setBusy] = useState(false);
  const [perms, setPerms] = useState({ motion: false, notif: false });

  const nAge = Number(age);
  const nH = Number(height);
  const nW = Number(weight);
  const cleanUser = username.trim().replace(/^@/, '').toLowerCase();

  const valid = [
    true,
    name.trim().length >= 2 && /^[a-z0-9._]{3,20}$/.test(cleanUser),
    nAge >= 8 && nAge <= 110 && nH >= 100 && nH <= 250 && nW >= 25 && nW <= 300,
    goal >= 1000,
    !!photo,
    true,
  ][step];

  const next = async () => {
    if (step < STEPS.length - 1) return setStep(step + 1);
    setBusy(true);
    await completeOnboarding({
      name: name.trim(),
      username: cleanUser,
      age: nAge,
      heightCm: nH,
      weightKg: nW,
      goal,
      photoUri: photo,
    });
  };

  const choose = async (src: 'camera' | 'library') => {
    const uri = await pickPhoto(src);
    if (uri) setPhoto(uri);
  };

  const askPerms = async () => {
    let motion = false;
    if (Platform.OS !== 'web') {
      try {
        motion = (await Pedometer.requestPermissionsAsync()).granted;
      } catch {}
    }
    const notif = await requestNotificationPermission();
    setPerms({ motion, notif });
  };

  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <LinearGradient colors={['#14204A', C.bg]} style={StyleSheet.absoluteFill} end={{ x: 0.5, y: 0.6 }} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={[st.top, { paddingTop: insets.top + S.md }]}>
          {step > 0 ? (
            <Pressable onPress={() => setStep(step - 1)} hitSlop={12}>
              <Ionicons name="chevron-back" size={26} color={C.text} />
            </Pressable>
          ) : (
            <View style={{ width: 26 }} />
          )}
          <View style={st.dots}>
            {STEPS.map((_, i) => (
              <View key={i} style={[st.dot, i <= step && { backgroundColor: C.mint, width: i === step ? 22 : 8 }]} />
            ))}
          </View>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: S.xl, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {step === 0 && (
            <View style={{ alignItems: 'center', paddingTop: S.xl }}>
              <LinearGradient colors={GRAD.primary} style={st.logo}>
                <Ionicons name="footsteps" size={46} color="#06201A" />
              </LinearGradient>
              <Text style={st.brand}>StepTwin</Text>
              <Text style={st.lead}>Meet your twin — a living version of you that changes with every step you take.</Text>
              {[
                ['camera', 'Snap a full-length photo to create your twin'],
                ['footsteps', 'Set a daily step goal that suits you'],
                ['alert-circle', 'Fall behind and your twin starts to puff up'],
                ['people', 'Walk with friends, earn badges, go on journeys'],
              ].map(([i, t]) => (
                <View key={t} style={st.feature}>
                  <View style={st.featureIcon}>
                    <Ionicons name={i as 'camera'} size={20} color={C.mint} />
                  </View>
                  <Text style={st.featureText}>{t}</Text>
                </View>
              ))}
            </View>
          )}

          {step === 1 && (
            <View>
              <Text style={st.h}>What should we call you?</Text>
              <Text style={st.p}>Your friends will find you by your username.</Text>
              <Field label="Your name" value={name} onChangeText={setName} placeholder="e.g. Sara" autoFocus autoCapitalize="words" />
              <Field
                label="Username"
                value={username}
                onChangeText={(t) => setUsername(t.replace(/\s/g, ''))}
                placeholder="e.g. sara.walks"
                autoCapitalize="none"
                autoCorrect={false}
                hint="3–20 characters: letters, numbers, dots and underscores."
              />
            </View>
          )}

          {step === 2 && (
            <View>
              <Text style={st.h}>A little about you</Text>
              <Text style={st.p}>Used to estimate distance, calories and your BMI. Only stored on this phone.</Text>
              <Field label="Age" value={age} onChangeText={setAge} keyboardType="number-pad" placeholder="years" maxLength={3} />
              <Field label="Height (cm)" value={height} onChangeText={setHeight} keyboardType="number-pad" placeholder="e.g. 165" maxLength={3} />
              <Field label="Weight (kg)" value={weight} onChangeText={setWeight} keyboardType="decimal-pad" placeholder="e.g. 60" maxLength={5} />
              {valid ? (
                <View style={st.bmi}>
                  <Text style={{ color: C.sub }}>Your BMI</Text>
                  <Text style={{ color: bmiCategory(bmi(nW, nH)).color, fontWeight: '800', fontSize: 18 }}>
                    {bmi(nW, nH).toFixed(1)} · {bmiCategory(bmi(nW, nH)).label}
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          {step === 3 && (
            <View>
              <Text style={st.h}>Your daily step goal</Text>
              <Text style={st.p}>Pick something you can hit most days. You can change it anytime, and StepTwin will suggest adjustments.</Text>
              <View style={st.goalBox}>
                <Pressable style={st.goalBtn} onPress={() => (tap(), setGoal(Math.max(1000, goal - 500)))}>
                  <Ionicons name="remove" size={26} color={C.text} />
                </Pressable>
                <View style={{ alignItems: 'center' }}>
                  <Text style={st.goalNum}>{fmt(goal)}</Text>
                  <Text style={{ color: C.sub }}>steps a day</Text>
                </View>
                <Pressable style={st.goalBtn} onPress={() => (tap(), setGoal(Math.min(40000, goal + 500)))}>
                  <Ionicons name="add" size={26} color={C.text} />
                </Pressable>
              </View>
              <View style={st.presets}>
                {GOALS.map((g) => (
                  <Pressable key={g} onPress={() => (tap(), setGoal(g))} style={[st.preset, goal === g && st.presetOn]}>
                    <Text style={[st.presetText, goal === g && { color: C.bg }]}>{g / 1000}k</Text>
                  </Pressable>
                ))}
              </View>
              <Text style={[st.p, { marginTop: S.lg }]}>
                {goal < 7000 ? 'A gentle start — great for building the habit.' : goal <= 10000 ? 'A solid, healthy daily target.' : 'Ambitious! Your twin will love you for it.'}
              </Text>
            </View>
          )}

          {step === 4 && (
            <View>
              <Text style={st.h}>Create your twin</Text>
              <Text style={st.p}>Take a full-length photo: stand straight, arms slightly away from your body, head to toe in the frame, in the middle of the picture.</Text>
              <View style={{ alignItems: 'center', marginVertical: S.lg }}>
                <View style={st.photoFrame}>
                  {photo ? (
                    <Twin uri={photo} level={preview} width={210} height={350} />
                  ) : (
                    <View style={st.photoEmpty}>
                      <Ionicons name="body-outline" size={110} color={C.dim} />
                      <Text style={{ color: C.sub, marginTop: 8 }}>Head-to-toe photo</Text>
                    </View>
                  )}
                </View>
                {photo ? (
                  <Pressable onPress={() => setPreview(preview > 0 ? 0 : 0.8)} style={{ marginTop: S.md }}>
                    <Text style={{ color: C.mint, fontWeight: '700' }}>{preview > 0 ? 'Show my normal twin' : 'Preview: what happens if I skip walking?'}</Text>
                  </Pressable>
                ) : null}
              </View>
              <View style={{ flexDirection: 'row', gap: S.md }}>
                <Button label="Take photo" icon="camera" onPress={() => choose('camera')} style={{ flex: 1 }} variant={photo ? 'secondary' : 'primary'} />
                <Button label="Library" icon="images" onPress={() => choose('library')} variant="secondary" style={{ flex: 1 }} />
              </View>
              <Text style={[st.small, { marginTop: S.md }]}>Your photo never leaves your phone. You can change it at any time in Settings.</Text>
            </View>
          )}

          {step === 5 && (
            <View>
              <Text style={st.h}>Almost there, {name.split(' ')[0]}!</Text>
              <Text style={st.p}>StepTwin needs two permissions to work properly.</Text>
              <View style={st.permCard}>
                <Ionicons name="walk" size={24} color={C.mint} />
                <View style={{ flex: 1 }}>
                  <Text style={st.permTitle}>Motion & fitness</Text>
                  <Text style={st.small}>To count your steps automatically.</Text>
                </View>
                {perms.motion ? <Ionicons name="checkmark-circle" size={24} color={C.mint} /> : null}
              </View>
              <View style={st.permCard}>
                <Ionicons name="notifications" size={24} color={C.yellow} />
                <View style={{ flex: 1 }}>
                  <Text style={st.permTitle}>Notifications</Text>
                  <Text style={st.small}>Reminders with how many steps you have left, plus water breaks.</Text>
                </View>
                {perms.notif ? <Ionicons name="checkmark-circle" size={24} color={C.mint} /> : null}
              </View>
              <Button label="Allow access" icon="shield-checkmark" variant="secondary" onPress={askPerms} style={{ marginTop: S.sm }} />
              {Platform.OS === 'web' ? <Text style={[st.small, { marginTop: S.md }]}>Step counting and notifications need the phone app. In the browser you can add steps by hand to try StepTwin out.</Text> : null}
            </View>
          )}
        </ScrollView>

        <View style={{ padding: S.xl, paddingBottom: insets.bottom + S.lg }}>
          <Button label={step === 0 ? 'Get started' : step === STEPS.length - 1 ? (busy ? 'Creating your twin…' : 'Meet my twin') : 'Continue'} onPress={next} disabled={!valid || busy} icon={step === STEPS.length - 1 ? 'sparkles' : undefined} />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const st = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: S.xl },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.card2 },
  logo: { width: 96, height: 96, borderRadius: 30, alignItems: 'center', justifyContent: 'center', marginBottom: S.lg },
  brand: { color: C.text, fontSize: 40, fontWeight: '900', letterSpacing: -1 },
  lead: { color: C.sub, fontSize: 17, textAlign: 'center', marginTop: S.sm, marginBottom: S.xl, lineHeight: 24 },
  feature: { flexDirection: 'row', alignItems: 'center', gap: S.md, alignSelf: 'stretch', backgroundColor: C.card, borderRadius: R.md, padding: S.md, marginBottom: S.sm, borderWidth: 1, borderColor: C.border },
  featureIcon: { width: 38, height: 38, borderRadius: 12, backgroundColor: C.mint + '1A', alignItems: 'center', justifyContent: 'center' },
  featureText: { color: C.text, fontSize: 15, flex: 1 },
  h: { color: C.text, fontSize: 28, fontWeight: '800', letterSpacing: -0.5, marginBottom: S.sm },
  p: { color: C.sub, fontSize: 15, lineHeight: 22, marginBottom: S.xl },
  small: { color: C.sub, fontSize: 13, lineHeight: 18 },
  bmi: { backgroundColor: C.card, borderRadius: R.md, padding: S.lg, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderWidth: 1, borderColor: C.border },
  goalBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: C.card, borderRadius: R.lg, padding: S.xl, borderWidth: 1, borderColor: C.border },
  goalBtn: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center' },
  goalNum: { color: C.text, fontSize: 44, fontWeight: '900', letterSpacing: -1 },
  presets: { flexDirection: 'row', gap: S.sm, marginTop: S.lg },
  preset: { flex: 1, paddingVertical: 12, borderRadius: R.sm, backgroundColor: C.card, alignItems: 'center', borderWidth: 1, borderColor: C.border },
  presetOn: { backgroundColor: C.mint, borderColor: C.mint },
  presetText: { color: C.text, fontWeight: '700' },
  photoFrame: { borderRadius: 26, padding: 4, backgroundColor: C.card, borderWidth: 1, borderColor: C.border },
  photoEmpty: { width: 210, height: 350, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderStyle: 'dashed', borderColor: C.border },
  permCard: { flexDirection: 'row', alignItems: 'center', gap: S.md, backgroundColor: C.card, borderRadius: R.md, padding: S.lg, marginBottom: S.md, borderWidth: 1, borderColor: C.border },
  permTitle: { color: C.text, fontSize: 16, fontWeight: '700', marginBottom: 2 },
});
