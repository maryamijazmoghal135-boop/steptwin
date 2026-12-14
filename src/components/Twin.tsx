import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Animated, Easing, Image, StyleSheet, Text, View } from 'react-native';
import type { EffectStyle } from '../lib/types';
import { C } from './theme';

/**
 * The user's photo, reshaped by `level` (0 = normal, 1 = maximum).
 *
 * "puff": the photo is cut into thin horizontal strips and each strip is
 * stretched sideways by a different amount — most around the belly and hips,
 * least at the head and feet — so the person looks wider in a natural way.
 * "fade": the photo stays the same shape but looks tired: it dims, loses
 * colour and slumps a little.
 */

const STRIPS = 36;
const MAX_WIDEN = 0.75;

// How much each height of the body widens (0 = top of photo, 1 = bottom).
function widthProfile(y: number): number {
  const belly = Math.exp(-Math.pow((y - 0.47) / 0.17, 2)); // torso & belly
  const hips = 0.75 * Math.exp(-Math.pow((y - 0.64) / 0.12, 2)); // hips & thighs
  const face = 0.35 * Math.exp(-Math.pow((y - 0.12) / 0.07, 2)); // cheeks
  const legs = y > 0.7 ? 0.35 * (1 - (y - 0.7) / 0.3) : 0;
  return Math.min(1, 0.12 + belly + hips + face + legs);
}

const PROFILE = Array.from({ length: STRIPS }, (_, i) => widthProfile((i + 0.5) / STRIPS));

type Props = {
  uri: string | null;
  level: number;
  style?: EffectStyle;
  width: number;
  height: number;
  rounded?: number;
};

export function Twin({ uri, level, style = 'puff', width, height, rounded = 24 }: Props) {
  const [anim] = useState(() => new Animated.Value(level));
  const [breathe] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(anim, { toValue: level, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [level, anim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(breathe, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(breathe, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [breathe]);

  // The photo fills the frame; widened strips are cropped at the frame edges,
  // so the photo border never shows a staircase.
  const imgW = width;
  const left = 0;
  const stripH = height / STRIPS;

  if (!uri) {
    return (
      <View style={[styles.empty, { width, height, borderRadius: rounded }]}>
        <Ionicons name="person" size={width * 0.35} color={C.dim} />
        <Text style={styles.emptyText}>No photo yet</Text>
      </View>
    );
  }

  const breatheScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.006] });

  if (style === 'fade') {
    const slump = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.93] });
    const tired = anim.interpolate({ inputRange: [0, 1], outputRange: [0, 0.62] });
    const tilt = anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '-2.5deg'] });
    return (
      <View style={{ width, height, borderRadius: rounded, overflow: 'hidden' }}>
        <Animated.View style={{ position: 'absolute', left, top: 0, width: imgW, height, transform: [{ translateY: height * 0.04 }, { scaleY: slump }, { rotate: tilt }, { scale: breatheScale }] }}>
          <Image source={{ uri }} style={{ width: imgW, height }} resizeMode="cover" />
        </Animated.View>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: '#3A4058', opacity: tired }]} />
      </View>
    );
  }

  return (
    <Animated.View style={{ width, height, borderRadius: rounded, overflow: 'hidden', transform: [{ scale: breatheScale }] }}>
      {/* Unstretched copy underneath hides hairline gaps between strips. */}
      <Image source={{ uri }} style={{ position: 'absolute', left, top: 0, width: imgW, height }} resizeMode="cover" />
      {PROFILE.map((k, i) => {
        // Strips overlap by 1px so no seams show between them.
        const top = Math.floor(i * stripH);
        const scaleX = anim.interpolate({ inputRange: [0, 1], outputRange: [1, 1 + MAX_WIDEN * k] });
        return (
          <View key={i} style={{ position: 'absolute', left: 0, top, width, height: Math.ceil(stripH) + 1, overflow: 'hidden' }}>
            <Animated.View style={{ position: 'absolute', left, top: -top, width: imgW, height, transform: [{ scaleX }] }}>
              <Image source={{ uri }} style={{ width: imgW, height }} resizeMode="cover" />
            </Animated.View>
          </View>
        );
      })}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  empty: { backgroundColor: C.card2, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.border },
  emptyText: { color: C.sub, marginTop: 8 },
});
