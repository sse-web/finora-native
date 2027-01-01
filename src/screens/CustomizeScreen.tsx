import React, { useState } from 'react';
import {
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, type CornerStep } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { COLOR_STYLES } from '../theme/colors';
import { APP_ICON_GROUPS, FINORA_APP_ICONS, type FinoraAppIcon } from '../services/appIcon';
import type { ThemeMode } from '../types';

const CORNER_LABELS: { step: CornerStep; label: string }[] = [
  { step: 0, label: 'Sharp' },
  { step: 1, label: 'Balanced' },
  { step: 2, label: 'Round' },
  { step: 3, label: 'Extra round' },
];

export const CustomizeScreen: React.FC = () => {
  const {
    theme,
    mode,
    isDark,
    amoledBlack,
    colorStyle,
    cornerStep,
    cardRadius,
    roundFab,
    appIconId,
    setMode,
    setAmoledBlack,
    setColorStyle,
    setCornerStep,
    setRoundFab,
    setAppIconId,
  } = useTheme();
  const { navigate, showToast } = useFinora();
  const [iconGroup, setIconGroup] = useState<FinoraAppIcon['group']>('Colors');

  const iconsInGroup = FINORA_APP_ICONS.filter((i) => i.group === iconGroup);

  const handleSelectIcon = async (icon: FinoraAppIcon) => {
    const switchedNative = await setAppIconId(icon.id);
    if (switchedNative) {
      showToast(`App icon changed to ${icon.label}`);
    } else {
      showToast(`${icon.label} icon selected`);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 16 }}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={() => navigate('settings')}
          style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: theme.textPrimary }}>Customize</Text>
          <Text style={{ fontSize: 12, color: theme.textMuted }}>Theme, corners, FAB & Finora app icon</Text>
        </View>
      </View>

      {/* Theme Mode */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Appearance</Text>
        <View style={[styles.segRow, { backgroundColor: theme.surfaceMuted }]}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((t) => {
            const active = mode === t;
            return (
              <Pressable
                key={t}
                onPress={() => setMode(t)}
                style={[styles.segBtn, active && { backgroundColor: theme.brand }]}
              >
                <Ionicons
                  name={t === 'system' ? 'phone-portrait-outline' : t === 'light' ? 'sunny-outline' : 'moon-outline'}
                  size={15}
                  color={active ? '#FFFFFF' : theme.textSecondary}
                />
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    textTransform: 'capitalize',
                    color: active ? '#FFFFFF' : theme.textSecondary,
                  }}
                >
                  {t}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.toggleRow, { borderTopColor: theme.border }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Just black (AMOLED)</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>
              Pure #000000 surfaces when dark theme is active
            </Text>
          </View>
          <Switch
            value={amoledBlack}
            onValueChange={(v) => {
              setAmoledBlack(v);
              if (v && !isDark) setMode('dark');
            }}
            trackColor={{ false: theme.border, true: theme.brand }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Color Style Palettes */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Color Style</Text>
        <Text style={{ fontSize: 11, color: theme.textMuted, marginBottom: 12 }}>
          Choose your accent palette across cards, charts, and buttons
        </Text>
        <View style={styles.colorGrid}>
          {COLOR_STYLES.map((c) => {
            const active = colorStyle === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setColorStyle(c.id)}
                style={[
                  styles.colorChip,
                  {
                    backgroundColor: theme.surfaceMuted,
                    borderColor: active ? c.brand : 'transparent',
                    borderWidth: 2,
                  },
                ]}
              >
                <View style={[styles.colorDot, { backgroundColor: c.brand }]}>
                  {active && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
                </View>
                <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                  {c.name.split(' ')[1] || c.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Corners & Action Button */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Corners & Action Button</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
          {CORNER_LABELS.map((c) => {
            const active = cornerStep === c.step;
            return (
              <Pressable
                key={c.step}
                onPress={() => setCornerStep(c.step)}
                style={[
                  styles.cornerPill,
                  {
                    backgroundColor: active ? theme.brand : theme.surfaceMuted,
                    borderRadius: c.step === 0 ? 6 : c.step === 1 ? 10 : c.step === 2 ? 14 : 20,
                  },
                ]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#FFFFFF' : theme.textSecondary }}>
                  {c.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={[styles.toggleRow, { borderTopColor: theme.border, marginTop: 14 }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Round action button</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>
              Use a circular floating + button instead of a squircle
            </Text>
          </View>
          <Switch
            value={roundFab}
            onValueChange={setRoundFab}
            trackColor={{ false: theme.border, true: theme.brand }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* App Icon Picker (All 48 Finora Logos) */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary, marginBottom: 0 }]}>App Icon</Text>
          <View style={[styles.countPill, { backgroundColor: theme.brandSoft }]}>
            <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brand }}>{FINORA_APP_ICONS.length} styles</Text>
          </View>
        </View>
        <Text style={{ fontSize: 11, color: theme.textMuted, marginBottom: 12 }}>
          Updates both the in-app header logo and your Android launcher icon
        </Text>

        {/* Category filter tabs */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {APP_ICON_GROUPS.map((grp) => {
            const active = iconGroup === grp;
            return (
              <Pressable
                key={grp}
                onPress={() => setIconGroup(grp)}
                style={[
                  styles.groupTab,
                  { backgroundColor: active ? theme.brand : theme.surfaceMuted },
                ]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFFFFF' : theme.textSecondary }}>
                  {grp}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Icon Grid */}
        <View style={styles.iconGrid}>
          {iconsInGroup.map((ic) => {
            const active = appIconId === ic.id;
            return (
              <Pressable
                key={ic.id}
                onPress={() => handleSelectIcon(ic)}
                style={[
                  styles.iconTile,
                  {
                    backgroundColor: active ? theme.brandSoft : theme.surfaceMuted,
                    borderColor: active ? theme.brand : 'transparent',
                    borderWidth: 2,
                  },
                ]}
              >
                <Image source={ic.source} style={styles.iconPreview} />
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: active ? '800' : '600',
                    color: active ? theme.brand : theme.textPrimary,
                    marginTop: 6,
                  }}
                  numberOfLines={1}
                >
                  {ic.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: { padding: 16, borderWidth: 1 },
  sectionTitle: { fontSize: 15, fontWeight: '800', marginBottom: 10 },
  segRow: { flexDirection: 'row', padding: 4, borderRadius: 14, gap: 4 },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 10,
    borderRadius: 10,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingTop: 14,
    marginTop: 14,
    borderTopWidth: 1,
  },
  colorGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  colorChip: {
    width: '31%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 9,
    borderRadius: 14,
  },
  colorDot: {
    width: 22,
    height: 22,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cornerPill: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  groupTab: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999 },
  iconGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  iconTile: {
    width: '30.8%',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 6,
    borderRadius: 16,
  },
  iconPreview: { width: 52, height: 52, borderRadius: 14 },
});
