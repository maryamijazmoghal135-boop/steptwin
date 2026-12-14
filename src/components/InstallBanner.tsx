// Web only: invites people to add StepTwin to their home screen, so it opens
// full screen like an app. Hidden once installed or dismissed.
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R, S } from './theme';

const DISMISS_KEY = 'steptwin:install-dismissed';

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> };

function isStandalone(): boolean {
  const w = globalThis as any;
  return !!(w.matchMedia?.('(display-mode: standalone)').matches || w.navigator?.standalone);
}

function isIosBrowser(): boolean {
  const nav = (globalThis as any).navigator;
  if (!nav) return false;
  const ua: string = nav.userAgent ?? '';
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Macintosh') && nav.maxTouchPoints > 1);
  return ios;
}

function readDismissed(): boolean {
  try {
    return (globalThis as any).localStorage?.getItem(DISMISS_KEY) === '1';
  } catch {
    return false;
  }
}

export function InstallBanner() {
  const insets = useSafeAreaInsets();
  const [prompt, setPrompt] = useState<InstallEvent | null>(() => (globalThis as any).__steptwinInstall ?? null);
  const [hidden, setHidden] = useState(() => Platform.OS !== 'web' || isStandalone() || readDismissed());

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const w = globalThis as any;
    const onInstallable = () => setPrompt(w.__steptwinInstall ?? null);
    const onInstalled = () => setHidden(true);
    w.addEventListener?.('steptwin-installable', onInstallable);
    w.addEventListener?.('appinstalled', onInstalled);
    return () => {
      w.removeEventListener?.('steptwin-installable', onInstallable);
      w.removeEventListener?.('appinstalled', onInstalled);
    };
  }, []);

  const ios = isIosBrowser();
  if (hidden || (!prompt && !ios)) return null;

  const dismiss = () => {
    setHidden(true);
    try {
      (globalThis as any).localStorage?.setItem(DISMISS_KEY, '1');
    } catch {
      // private mode: it just shows again next time
    }
  };

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const { outcome } = await prompt.userChoice;
    (globalThis as any).__steptwinInstall = null;
    setPrompt(null);
    if (outcome === 'accepted') setHidden(true);
  };

  return (
    <View style={[st.wrap, { top: insets.top + S.sm }]} pointerEvents="box-none">
      <View style={st.card}>
        <View style={st.icon}>
          <Ionicons name="phone-portrait" size={20} color={C.mint} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={st.title}>Add StepTwin to your home screen</Text>
          {prompt ? (
            <Text style={st.sub}>It opens full screen, like an app, and works offline.</Text>
          ) : (
            <Text style={st.sub}>
              Tap <Ionicons name="share-outline" size={13} color={C.text} /> Share, then “Add to Home Screen”.
            </Text>
          )}
        </View>
        {prompt ? (
          <Pressable onPress={install} style={st.btn} accessibilityRole="button">
            <Text style={st.btnText}>Install</Text>
          </Pressable>
        ) : null}
        <Pressable onPress={dismiss} hitSlop={10} accessibilityRole="button" accessibilityLabel="Dismiss">
          <Ionicons name="close" size={20} color={C.sub} />
        </Pressable>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  wrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center', paddingHorizontal: S.md, zIndex: 50 },
  card: {
    width: '100%',
    maxWidth: 456,
    flexDirection: 'row',
    alignItems: 'center',
    gap: S.md,
    padding: S.md,
    borderRadius: R.md,
    backgroundColor: C.card2,
    borderWidth: 1,
    borderColor: C.border,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  icon: { width: 36, height: 36, borderRadius: 10, backgroundColor: '#3DF5A71F', alignItems: 'center', justifyContent: 'center' },
  title: { color: C.text, fontWeight: '700', fontSize: 14 },
  sub: { color: C.sub, fontSize: 12, marginTop: 2 },
  btn: { backgroundColor: C.mint, paddingHorizontal: S.md, paddingVertical: S.sm, borderRadius: 999 },
  btnText: { color: '#06201A', fontWeight: '800', fontSize: 13 },
});
