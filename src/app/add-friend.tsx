import { Ionicons } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { router } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { C, R, S } from '../components/theme';
import { Button, Card, Field, Header, Screen, Segmented } from '../components/ui';
import { useStore } from '../lib/store';

const QR_PREFIX = 'steptwin://add/';

export default function AddFriend() {
  const { state, addFriend } = useStore();
  const p = state.profile!;
  const [mode, setMode] = useState<'username' | 'qr' | 'scan'>('username');
  const [username, setUsername] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [perm, requestPerm] = useCameraPermissions();
  const scanned = useRef(false);

  const add = (u: string) => {
    const clean = u.trim().replace(/^@/, '').toLowerCase();
    if (!/^[a-z0-9._]{3,20}$/.test(clean)) return setMsg({ ok: false, text: 'Usernames are 3–20 letters, numbers, dots or underscores.' });
    if (clean === p.username) return setMsg({ ok: false, text: 'That’s you! 😄' });
    const f = addFriend(clean);
    if (!f) return setMsg({ ok: false, text: `@${clean} is already your friend.` });
    setMsg({ ok: true, text: `${f.name} added! 🎉` });
    setUsername('');
    setTimeout(() => router.replace(`/friend/${f.id}`), 900);
  };

  return (
    <Screen>
      <Header title="Add a friend" close />
      <Segmented
        value={mode}
        onChange={(m) => {
          setMode(m);
          setMsg(null);
          scanned.current = false;
        }}
        options={[
          { label: 'Username', value: 'username' },
          { label: 'My code', value: 'qr' },
          { label: 'Scan', value: 'scan' },
        ]}
      />
      <View style={{ height: S.lg }} />

      {mode === 'username' && (
        <Card>
          <Field
            label="Friend’s username"
            value={username}
            onChangeText={(t) => setUsername(t.replace(/\s/g, ''))}
            placeholder="@username"
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={() => add(username)}
            returnKeyType="done"
          />
          <Button label="Add friend" icon="person-add" onPress={() => add(username)} disabled={username.length < 3} />
          <Text style={st.note}>Friends are simulated in this version — any username you add becomes a friend with their own steps.</Text>
        </Card>
      )}

      {mode === 'qr' && (
        <Card style={{ alignItems: 'center' }}>
          <Text style={st.big}>@{p.username}</Text>
          <Text style={st.note}>Let a friend scan this in StepTwin to add you.</Text>
          <View style={st.qrBox}>
            <QRCode value={`${QR_PREFIX}${p.username}`} size={200} color="#0A0E1A" backgroundColor="#FFFFFF" />
          </View>
        </Card>
      )}

      {mode === 'scan' && (
        <Card>
          {Platform.OS === 'web' ? (
            <Text style={st.note}>Scanning works in the phone app. Add your friend by username instead.</Text>
          ) : !perm?.granted ? (
            <View style={{ alignItems: 'center', gap: S.md }}>
              <Ionicons name="qr-code" size={48} color={C.sub} />
              <Text style={st.note}>StepTwin needs the camera to scan a friend’s code.</Text>
              <Button label="Allow camera" icon="camera" onPress={requestPerm} />
            </View>
          ) : (
            <View style={st.cam}>
              <CameraView
                style={StyleSheet.absoluteFill}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
                onBarcodeScanned={({ data }) => {
                  if (scanned.current) return;
                  if (data.startsWith(QR_PREFIX)) {
                    scanned.current = true;
                    add(data.slice(QR_PREFIX.length));
                  }
                }}
              />
              <View style={st.reticle} />
            </View>
          )}
        </Card>
      )}

      {msg ? (
        <View style={[st.msg, { backgroundColor: (msg.ok ? C.mint : C.orange) + '22' }]}>
          <Ionicons name={msg.ok ? 'checkmark-circle' : 'alert-circle'} size={20} color={msg.ok ? C.mint : C.orange} />
          <Text style={{ color: C.text, flex: 1 }}>{msg.text}</Text>
        </View>
      ) : null}
    </Screen>
  );
}

const st = StyleSheet.create({
  note: { color: C.sub, fontSize: 13, lineHeight: 19, marginTop: S.md, textAlign: 'center' },
  big: { color: C.text, fontSize: 22, fontWeight: '800' },
  qrBox: { backgroundColor: '#fff', padding: 18, borderRadius: R.lg, marginTop: S.lg },
  cam: { height: 320, borderRadius: R.md, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  reticle: { width: 200, height: 200, borderWidth: 3, borderColor: C.mint, borderRadius: 24 },
  msg: { flexDirection: 'row', alignItems: 'center', gap: S.sm, padding: S.md, borderRadius: R.md, marginTop: S.md },
});
