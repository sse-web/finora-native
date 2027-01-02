import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Easing, StyleSheet, View } from 'react-native';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { resolveAmbientEffect } from '../services/weatherAmbient';
import type { AmbientMode } from '../types';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');

interface ParticleSpec {
  id: number;
  startX: number;
  driftX: number;
  size: number;
  duration: number;
  delay: number;
  color: string;
  riseUp: boolean;
  shape: 'circle' | 'rain' | 'petal' | 'lantern' | 'confetti' | 'star' | 'moon';
}

function buildParticles(
  effect: Exclude<AmbientMode, 'auto'>,
  count: number,
  isDark: boolean
): ParticleSpec[] {
  const list: ParticleSpec[] = [];
  for (let i = 0; i < count; i++) {
    const startX = ((i * 73 + (i % 5) * 19) % 100) * 0.01 * SCREEN_W;
    const delay = (i * 290) % 4200;
    const driftX = ((i % 2 === 0 ? 1 : -1) * (14 + (i % 4) * 9));

    if (effect === 'monsoon') {
      list.push({
        id: i,
        startX,
        driftX: -28,
        size: 12 + (i % 3) * 5,
        duration: 950 + (i % 4) * 180,
        delay: (i * 110) % 1200,
        color: isDark ? 'rgba(110, 231, 183, 0.45)' : 'rgba(15, 118, 83, 0.32)',
        riseUp: false,
        shape: 'rain',
      });
    } else if (effect === 'spring') {
      const cols = ['#F9A8D4', '#F472B6', '#FBCFE8', '#A7F3D0'];
      list.push({
        id: i,
        startX,
        driftX: 28 + (i % 3) * 10,
        size: 8 + (i % 3) * 3,
        duration: 6200 + (i % 5) * 900,
        delay,
        color: cols[i % cols.length],
        riseUp: false,
        shape: 'petal',
      });
    } else if (effect === 'summer') {
      const cols = ['#FBBF24', '#FDE68A', '#34D399'];
      list.push({
        id: i,
        startX,
        driftX,
        size: 6 + (i % 4) * 3,
        duration: 7500 + (i % 4) * 1100,
        delay,
        color: cols[i % cols.length],
        riseUp: true,
        shape: 'circle',
      });
    } else if (effect === 'autumn') {
      const cols = ['#EA580C', '#D97706', '#B45309', '#DC2626', '#CA8A04'];
      list.push({
        id: i,
        startX,
        driftX: driftX * 1.4,
        size: 10 + (i % 3) * 3,
        duration: 5800 + (i % 5) * 850,
        delay,
        color: cols[i % cols.length],
        riseUp: false,
        shape: 'petal',
      });
    } else if (effect === 'diwali') {
      const isLantern = i % 2 === 0;
      list.push({
        id: i,
        startX,
        driftX: driftX * 0.7,
        size: isLantern ? 14 + (i % 3) * 4 : 6 + (i % 3) * 2,
        duration: 6800 + (i % 5) * 1000,
        delay,
        color: isLantern ? '#F97316' : '#FBBF24',
        riseUp: true,
        shape: isLantern ? 'lantern' : 'circle',
      });
    } else if (effect === 'holi') {
      const cols = ['#EC4899', '#8B5CF6', '#F59E0B', '#10B981', '#06B6D4', '#EF4444'];
      list.push({
        id: i,
        startX,
        driftX: driftX * 1.5,
        size: 12 + (i % 4) * 5,
        duration: 5600 + (i % 4) * 900,
        delay,
        color: cols[i % cols.length],
        riseUp: false,
        shape: 'circle',
      });
    } else if (effect === 'eid') {
      list.push({
        id: i,
        startX,
        driftX: driftX * 0.6,
        size: i % 3 === 0 ? 13 : 7,
        duration: 7200 + (i % 4) * 950,
        delay,
        color: '#F59E0B',
        riseUp: false,
        shape: i % 3 === 0 ? 'moon' : 'star',
      });
    } else if (effect === 'new-year' || effect === 'tricolor') {
      const cols =
        effect === 'tricolor'
          ? ['#FF9933', '#FFFFFF', '#138808']
          : ['#0F7653', '#10B981', '#F59E0B', '#E11D48', '#3B82F6', '#8B5CF6'];
      list.push({
        id: i,
        startX,
        driftX: driftX * 1.3,
        size: 8 + (i % 3) * 3,
        duration: 4600 + (i % 5) * 700,
        delay,
        color: cols[i % cols.length],
        riseUp: false,
        shape: 'confetti',
      });
    } else {
      // winter & christmas
      const isHolidayStar = effect === 'christmas' && i % 4 === 0;
      list.push({
        id: i,
        startX,
        driftX,
        size: isHolidayStar ? 9 : 5 + (i % 4) * 2.2,
        duration: 6000 + (i % 5) * 1000,
        delay,
        color: isHolidayStar ? (i % 8 === 0 ? '#F59E0B' : '#E11D48') : '#FFFFFF',
        riseUp: false,
        shape: isHolidayStar ? 'star' : 'circle',
      });
    }
  }
  return list;
}

const ParticleView: React.FC<{ spec: ParticleSpec; isDark: boolean; effect: string }> = React.memo(
  ({ spec, isDark, effect }) => {
    const progress = useRef(new Animated.Value(0)).current;

    useEffect(() => {
      progress.setValue(0);
      const anim = Animated.loop(
        Animated.sequence([
          Animated.delay(spec.delay),
          Animated.timing(progress, {
            toValue: 1,
            duration: spec.duration,
            easing: Easing.linear,
            useNativeDriver: true,
          }),
        ])
      );
      anim.start();
      return () => anim.stop();
    }, [progress, spec]);

    const translateY = progress.interpolate({
      inputRange: [0, 1],
      outputRange: spec.riseUp ? [SCREEN_H + 30, -30] : [-30, SCREEN_H + 30],
    });
    const translateX = progress.interpolate({
      inputRange: [0, 0.5, 1],
      outputRange: [spec.startX, spec.startX + spec.driftX, spec.startX + spec.driftX * 0.4],
    });
    const rotate = progress.interpolate({
      inputRange: [0, 1],
      outputRange: ['0deg', spec.shape === 'rain' ? '14deg' : '240deg'],
    });
    const opacity = progress.interpolate({
      inputRange: [0, 0.12, 0.88, 1],
      outputRange: [0, effect === 'holi' ? 0.36 : 0.78, effect === 'holi' ? 0.36 : 0.78, 0],
    });

    const styleBase: any = {
      position: 'absolute',
      top: 0,
      left: 0,
      opacity,
      transform: [{ translateX }, { translateY }, { rotate }],
    };

    if (spec.shape === 'rain') {
      return (
        <Animated.View
          style={[
            styleBase,
            { width: 2, height: spec.size, borderRadius: 2, backgroundColor: spec.color },
          ]}
        />
      );
    }

    if (spec.shape === 'lantern') {
      return (
        <Animated.View
          style={[
            styleBase,
            {
              width: spec.size * 0.85,
              height: spec.size * 1.15,
              borderRadius: 5,
              backgroundColor: '#FB923C',
              borderWidth: 1.5,
              borderColor: '#FEF08A',
              shadowColor: '#F97316',
              shadowOpacity: 0.7,
              shadowRadius: 8,
            },
          ]}
        />
      );
    }

    if (spec.shape === 'petal' || spec.shape === 'confetti') {
      return (
        <Animated.View
          style={[
            styleBase,
            {
              width: spec.size,
              height: spec.size * 0.58,
              borderRadius: spec.shape === 'petal' ? spec.size : 2,
              backgroundColor: spec.color,
            },
          ]}
        />
      );
    }

    return (
      <Animated.View
        style={[
          styleBase,
          {
            width: spec.size,
            height: spec.size,
            borderRadius: spec.size / 2,
            backgroundColor: spec.color,
            borderWidth: effect === 'winter' || effect === 'christmas' ? 1 : 0,
            borderColor: isDark ? 'rgba(255,255,255,0.28)' : 'rgba(15,118,83,0.28)',
          },
        ]}
      />
    );
  }
);

export const AmbientOverlay: React.FC = () => {
  const { isDark } = useTheme();
  const { phase2 } = useFinora();
  const ambient = phase2.ambient;

  const resolved = useMemo(() => resolveAmbientEffect(ambient), [ambient]);

  const count = useMemo(() => {
    if (ambient.intensity === 'subtle') return 12;
    if (ambient.intensity === 'festive') return 30;
    return 20;
  }, [ambient.intensity]);

  const particles = useMemo(
    () => buildParticles(resolved.effect, count, isDark),
    [resolved.effect, count, isDark]
  );

  if (!ambient.enabled) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      {particles.map((p) => (
        <ParticleView key={`${resolved.effect}-${count}-${p.id}`} spec={p} isDark={isDark} effect={resolved.effect} />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 50,
    elevation: 50,
    overflow: 'hidden',
  },
});
