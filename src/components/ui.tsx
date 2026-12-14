import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import React from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type StyleProp, type TextInputProps, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { initials } from '../lib/friends';
import { C, GRAD, R, S } from './theme';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function tap() {
  if (Platform.OS !== 'web') Haptics.selectionAsync().catch(() => {});
}

export function Screen({ children, scroll = true, padTop = true }: { children: React.ReactNode; scroll?: boolean; padTop?: boolean }) {
  const insets = useSafeAreaInsets();
  const pad = { paddingTop: padTop ? insets.top + S.md : S.md, paddingBottom: insets.bottom + 110, paddingHorizontal: S.lg };
  return (
    <View style={styles.screen}>
      <LinearGradient colors={['#121A33', C.bg]} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 0, y: 0.5 }} />
      {scroll ? (
        <ScrollView contentContainerStyle={pad} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, pad]}>{children}</View>
      )}
    </View>
  );
}

export function Title({ children, sub, right }: { children: React.ReactNode; sub?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.titleRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.title}>{children}</Text>
        {sub ? <Text style={styles.titleSub}>{sub}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Card({ children, style, gradient }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gradient?: readonly [string, string] }) {
  if (gradient) {
    return (
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.card, { borderWidth: 0 }, style]}>
        {children}
      </LinearGradient>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ children, action, onAction }: { children: React.ReactNode; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.section}>{children}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10}>
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

type BtnProps = {
  label: string;
  onPress?: () => void;
  icon?: IconName;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  disabled?: boolean;
  small?: boolean;
  style?: StyleProp<ViewStyle>;
};

export function Button({ label, onPress, icon, variant = 'primary', disabled, small, style }: BtnProps) {
  const content = (
    <View style={[styles.btnInner, small && { paddingVertical: 9, paddingHorizontal: 14 }]}>
      {icon ? <Ionicons name={icon} size={small ? 16 : 19} color={variant === 'primary' ? '#06201A' : variant === 'danger' ? C.red : C.text} /> : null}
      <Text
        style={[
          styles.btnText,
          small && { fontSize: 14 },
          variant === 'primary' && { color: '#06201A' },
          variant === 'danger' && { color: C.red },
        ]}
      >
        {label}
      </Text>
    </View>
  );
  return (
    <Pressable
      onPress={() => {
        if (disabled) return;
        tap();
        onPress?.();
      }}
      style={({ pressed }) => [{ opacity: disabled ? 0.4 : pressed ? 0.8 : 1, transform: [{ scale: pressed ? 0.98 : 1 }] }, style]}
    >
      {variant === 'primary' ? (
        <LinearGradient colors={GRAD.primary} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.btn}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.btn, variant === 'secondary' && styles.btnSecondary, variant === 'danger' && styles.btnDanger]}>{content}</View>
      )}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, badge, color = C.text }: { icon: IconName; onPress: () => void; badge?: number; color?: string }) {
  return (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => [styles.iconBtn, pressed && { opacity: 0.7 }]}
      hitSlop={6}
    >
      <Ionicons name={icon} size={21} color={color} />
      {badge ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Avatar({ name, color, size = 44 }: { name: string; color: string; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color + '33', borderWidth: 1.5, borderColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color, fontWeight: '800', fontSize: size * 0.36 }}>{initials(name)}</Text>
    </View>
  );
}

export function Chip({ icon, label, color = C.sub, bg }: { icon?: IconName; label: string; color?: string; bg?: string }) {
  return (
    <View style={[styles.chip, { backgroundColor: bg ?? color + '1F' }]}>
      {icon ? <Ionicons name={icon} size={13} color={color} /> : null}
      <Text style={[styles.chipText, { color }]}>{label}</Text>
    </View>
  );
}

export function Stat({ icon, value, label, color }: { icon: IconName; value: string; label: string; color: string }) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: color + '22' }]}>
        <Ionicons name={icon} size={17} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

export function Progress({ value, color = C.mint, height = 8, track = C.card2 }: { value: number; color?: string; height?: number; track?: string }) {
  return (
    <View style={{ height, borderRadius: height, backgroundColor: track, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(1, value)) * 100}%`, height, borderRadius: height, backgroundColor: color }} />
    </View>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ marginBottom: S.lg }}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor={C.dim} style={styles.input} {...props} />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange }: { options: { label: string; value: T }[]; value: T; onChange: (v: T) => void }) {
  return (
    <View style={styles.seg}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            style={[styles.segItem, active && styles.segActive]}
            onPress={() => {
              tap();
              onChange(o.value);
            }}
          >
            <Text style={[styles.segText, active && { color: C.bg }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Row({ icon, title, sub, right, onPress, color = C.sub }: { icon?: IconName; title: string; sub?: string; right?: React.ReactNode; onPress?: () => void; color?: string }) {
  const inner = (
    <View style={styles.row}>
      {icon ? (
        <View style={[styles.rowIcon, { backgroundColor: color + '1F' }]}>
          <Ionicons name={icon} size={18} color={color} />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={styles.rowTitle}>{title}</Text>
        {sub ? <Text style={styles.rowSub}>{sub}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={18} color={C.dim} /> : null)}
    </View>
  );
  return onPress ? (
    <Pressable
      onPress={() => {
        tap();
        onPress();
      }}
      style={({ pressed }) => pressed && { opacity: 0.7 }}
    >
      {inner}
    </Pressable>
  ) : (
    inner
  );
}

export function Empty({ icon, title, sub }: { icon: IconName; title: string; sub?: string }) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: S.xl }}>
      <Ionicons name={icon} size={36} color={C.dim} />
      <Text style={[styles.rowTitle, { marginTop: 10 }]}>{title}</Text>
      {sub ? <Text style={[styles.rowSub, { textAlign: 'center', marginTop: 4 }]}>{sub}</Text> : null}
    </View>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  titleRow: { flexDirection: 'row', alignItems: 'center', marginBottom: S.lg, gap: S.sm },
  title: { color: C.text, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  titleSub: { color: C.sub, fontSize: 15, marginTop: 2 },
  card: { backgroundColor: C.card, borderRadius: R.lg, padding: S.lg, borderWidth: 1, borderColor: C.border, marginBottom: S.md },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: S.md, marginBottom: S.sm },
  section: { color: C.text, fontSize: 18, fontWeight: '700' },
  sectionAction: { color: C.mint, fontSize: 14, fontWeight: '600' },
  btn: { borderRadius: R.md, alignItems: 'center', justifyContent: 'center' },
  btnInner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 15, paddingHorizontal: 20 },
  btnSecondary: { backgroundColor: C.card2, borderWidth: 1, borderColor: C.border },
  btnDanger: { backgroundColor: C.red + '18', borderWidth: 1, borderColor: C.red + '55' },
  btnText: { color: C.text, fontWeight: '700', fontSize: 16 },
  iconBtn: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.card, borderWidth: 1, borderColor: C.border, alignItems: 'center', justifyContent: 'center' },
  badge: { position: 'absolute', top: -3, right: -3, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: C.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 11, fontWeight: '800' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, alignSelf: 'flex-start' },
  chipText: { fontSize: 12, fontWeight: '700' },
  stat: { flex: 1, alignItems: 'center', gap: 4 },
  statIcon: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', marginBottom: 2 },
  statValue: { color: C.text, fontSize: 17, fontWeight: '800' },
  statLabel: { color: C.sub, fontSize: 12 },
  fieldLabel: { color: C.sub, fontSize: 13, fontWeight: '600', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 0.6 },
  fieldHint: { color: C.dim, fontSize: 12, marginTop: 6 },
  input: { backgroundColor: C.card, borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingHorizontal: 16, paddingVertical: 14, color: C.text, fontSize: 17 },
  seg: { flexDirection: 'row', backgroundColor: C.card2, borderRadius: R.md, padding: 4, gap: 4 },
  segItem: { flex: 1, paddingVertical: 10, borderRadius: R.sm, alignItems: 'center' },
  segActive: { backgroundColor: C.mint },
  segText: { color: C.sub, fontWeight: '700', fontSize: 14 },
  row: { flexDirection: 'row', alignItems: 'center', gap: S.md, paddingVertical: 10 },
  rowIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  rowTitle: { color: C.text, fontSize: 16, fontWeight: '600' },
  rowSub: { color: C.sub, fontSize: 13, marginTop: 2 },
});

/** Top bar for pushed screens and modals. */
export function Header({ title, close, right }: { title: string; close?: boolean; right?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: S.lg, gap: S.md }}>
      <IconButton icon={close ? 'close' : 'chevron-back'} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
      <Text style={{ flex: 1, color: C.text, fontSize: 20, fontWeight: '800' }} numberOfLines={1}>
        {title}
      </Text>
      {right}
    </View>
  );
}
