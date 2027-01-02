import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import type { HomeBalanceStyle } from '../../types';

interface HomeHeroCardProps {
  balanceStyle: HomeBalanceStyle;
  cardRadius: number;
  monthLabel: string;
  totalBalanceStr: string;
  inStr: string;
  outStr: string;
  keptStr: string;
  overByStr: string | null;
  savingsRate: number;
  outPctLabel: string;
  vsLastMonthPct: number;
  includedAccountsCount: number;
  totalAccountsCount: number;
  hideBalance: boolean;
  onPressBalance: () => void;
  onPressPeriod: () => void;
  onToggleHide: () => void;
}

export const HomeHeroCard: React.FC<HomeHeroCardProps> = ({
  balanceStyle,
  cardRadius,
  monthLabel,
  totalBalanceStr,
  inStr,
  outStr,
  keptStr,
  overByStr,
  savingsRate,
  outPctLabel,
  vsLastMonthPct,
  includedAccountsCount,
  totalAccountsCount,
  hideBalance,
  onPressBalance,
  onPressPeriod,
  onToggleHide,
}) => {
  const { theme } = useTheme();
  const radius = Math.max(cardRadius, 24);

  // 1. FROSTED STYLE (exact HTML demo match)
  if (balanceStyle === 'Frosted') {
    return (
      <View
        style={[
          styles.heroCard,
          {
            borderRadius: radius,
            backgroundColor: theme.brandSoft,
            borderWidth: 1,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.rowBetween}>
          <Pressable onPress={onPressBalance} style={styles.rowGap4}>
            <Text style={{ color: theme.brand, fontSize: 12, fontWeight: '700' }}>Total balance</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.brand} />
          </Pressable>
          <View style={styles.rowGap8}>
            <Pressable
              onPress={onPressPeriod}
              style={[styles.pill, { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.brand, fontSize: 11, fontWeight: '700' }}>{monthLabel}</Text>
              <Ionicons name="chevron-down" size={12} color={theme.brand} />
            </Pressable>
            <Pressable
              onPress={onToggleHide}
              style={[styles.eyeBtn, { backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border }]}
            >
              <Ionicons name={hideBalance ? 'eye-outline' : 'eye-off-outline'} size={15} color={theme.textPrimary} />
            </Pressable>
          </View>
        </View>

        <Text style={[styles.bigBal, { color: theme.textPrimary }]}>{totalBalanceStr}</Text>

        <View style={[styles.frostedBadge, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="sparkles" size={11} color={theme.brand} />
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>
            Against last month · {vsLastMonthPct >= 0 ? '+' : ''}
            {vsLastMonthPct}% spending
          </Text>
        </View>

        <View style={styles.threeGrid}>
          <View style={[styles.frostedTile, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.tileLabel, { color: theme.textMuted }]}>In</Text>
            <Text style={[styles.tileVal, { color: theme.brand }]} numberOfLines={1}>
              {inStr}
            </Text>
          </View>
          <View style={[styles.frostedTile, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.tileLabel, { color: theme.textMuted }]}>Out</Text>
            <Text style={[styles.tileVal, { color: theme.danger }]} numberOfLines={1}>
              {outStr}
            </Text>
          </View>
          <View style={[styles.frostedTile, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.tileLabel, { color: theme.textMuted }]}>Kept</Text>
            <Text style={[styles.tileVal, { color: theme.textPrimary }]} numberOfLines={1}>
              {keptStr}
            </Text>
          </View>
        </View>
      </View>
    );
  }

  // 2. COLOURFUL STYLE (exact HTML demo match: clean card + 3 vibrant gradient tiles)
  if (balanceStyle === 'Colourful') {
    return (
      <View
        style={[
          styles.heroCard,
          {
            borderRadius: radius,
            backgroundColor: theme.surface,
            borderWidth: 1,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.rowBetween}>
          <Pressable onPress={onPressBalance} style={styles.rowGap4}>
            <Text style={{ color: theme.textMuted, fontSize: 12, fontWeight: '700' }}>Total balance</Text>
            <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
          </Pressable>
          <View style={styles.rowGap8}>
            <Pressable onPress={onPressPeriod} style={[styles.pill, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={{ color: theme.textPrimary, fontSize: 11, fontWeight: '700' }}>{monthLabel}</Text>
              <Ionicons name="chevron-down" size={12} color={theme.textPrimary} />
            </Pressable>
            <Pressable onPress={onToggleHide} style={[styles.eyeBtn, { backgroundColor: theme.surfaceMuted }]}>
              <Ionicons name={hideBalance ? 'eye-outline' : 'eye-off-outline'} size={15} color={theme.textPrimary} />
            </Pressable>
          </View>
        </View>

        <Text style={[styles.bigBal, { color: theme.textPrimary }]}>{totalBalanceStr}</Text>

        <View style={styles.threeGrid}>
          <LinearGradient colors={['#059669', '#0F7653']} style={styles.colorTile}>
            <Text style={styles.colorTileLabel}>In</Text>
            <Text style={styles.colorTileVal} numberOfLines={1}>
              {inStr}
            </Text>
          </LinearGradient>
          <LinearGradient colors={['#E11D48', '#9F1239']} style={styles.colorTile}>
            <Text style={styles.colorTileLabel}>Out</Text>
            <Text style={styles.colorTileVal} numberOfLines={1}>
              {outStr}
            </Text>
          </LinearGradient>
          <LinearGradient colors={['#2563EB', '#1E40AF']} style={styles.colorTile}>
            <Text style={styles.colorTileLabel}>Net</Text>
            <Text style={styles.colorTileVal} numberOfLines={1}>
              {keptStr}
            </Text>
          </LinearGradient>
        </View>
      </View>
    );
  }

  // 3. BOLD STYLE (default — exact HTML demo hero-grad + 3 individual translucent sub-cards)
  return (
    <LinearGradient
      colors={[theme.brand, theme.brandDark, theme.brandDeep]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.heroCard, { borderRadius: radius }]}
    >
      <View style={styles.rowBetween}>
        <Pressable onPress={onPressBalance} style={styles.rowGap4}>
          <Text style={{ color: 'rgba(255,255,255,0.88)', fontSize: 12, fontWeight: '600' }}>Total balance</Text>
          <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.88)" />
        </Pressable>

        <View style={styles.rowGap8}>
          <Pressable onPress={onPressPeriod} style={styles.boldPill}>
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{monthLabel}</Text>
            <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
          </Pressable>
          <Pressable onPress={onToggleHide} style={styles.boldEye}>
            <Ionicons name={hideBalance ? 'eye-outline' : 'eye-off-outline'} size={15} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <Text style={[styles.bigBal, { color: '#FFFFFF' }]}>{totalBalanceStr}</Text>

      {overByStr ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
          <View style={styles.overBadge}>
            <Ionicons name="trending-up" size={11} color="#FFE4E6" />
            <Text style={{ color: '#FFE4E6', fontSize: 11, fontWeight: '700' }}>Over by {overByStr}</Text>
          </View>
          <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 11 }}>Spent more than came in</Text>
        </View>
      ) : (
        <Text style={{ color: 'rgba(255,255,255,0.82)', fontSize: 11, marginTop: 6 }}>
          On track · {includedAccountsCount} of {totalAccountsCount} accounts included
        </Text>
      )}

      {/* 3 Individual Sub-Cards (exact HTML demo match) */}
      <View style={styles.threeGrid}>
        <View style={styles.boldTile}>
          <View style={styles.boldTileHead}>
            <View style={[styles.miniIconBadge, { backgroundColor: 'rgba(52, 211, 153, 0.25)' }]}>
              <Ionicons name="arrow-down" size={10} color="#A7F3D0" />
            </View>
            <Text style={styles.boldTileLabel}>In</Text>
          </View>
          <Text style={styles.boldTileVal} numberOfLines={1}>
            {inStr}
          </Text>
          <Text style={styles.boldTileSub}>→ 0%</Text>
        </View>

        <View style={styles.boldTile}>
          <View style={styles.boldTileHead}>
            <View style={[styles.miniIconBadge, { backgroundColor: 'rgba(251, 113, 133, 0.25)' }]}>
              <Ionicons name="arrow-up" size={10} color="#FECDD3" />
            </View>
            <Text style={styles.boldTileLabel}>Out</Text>
          </View>
          <Text style={styles.boldTileVal} numberOfLines={1}>
            {outStr}
          </Text>
          <Text style={[styles.boldTileSub, { color: '#FECDD3' }]}>{outPctLabel}</Text>
        </View>

        <View style={styles.boldTile}>
          <View style={styles.boldTileHead}>
            <View style={[styles.miniIconBadge, { backgroundColor: 'rgba(252, 211, 77, 0.25)' }]}>
              <Ionicons name="sparkles" size={10} color="#FDE68A" />
            </View>
            <Text style={styles.boldTileLabel}>Kept</Text>
          </View>
          <Text style={styles.boldTileVal} numberOfLines={1}>
            {keptStr}
          </Text>
          <Text style={styles.boldTileSub}>{savingsRate}%</Text>
        </View>
      </View>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  heroCard: { padding: 16 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  rowGap4: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rowGap8: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  eyeBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  boldPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  boldEye: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bigBal: { fontSize: 32, fontWeight: '900', marginTop: 8, letterSpacing: -0.6 },
  overBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(244, 63, 94, 0.28)',
    borderWidth: 1,
    borderColor: 'rgba(253, 164, 175, 0.35)',
  },
  frostedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    marginTop: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  threeGrid: { flexDirection: 'row', gap: 8, marginTop: 14 },
  boldTile: {
    flex: 1,
    borderRadius: 16,
    padding: 10,
    backgroundColor: 'rgba(255,255,255,0.13)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  boldTileHead: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  miniIconBadge: { width: 16, height: 16, borderRadius: 5, alignItems: 'center', justifyContent: 'center' },
  boldTileLabel: { color: 'rgba(255,255,255,0.88)', fontSize: 11, fontWeight: '600' },
  boldTileVal: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 4 },
  boldTileSub: { color: 'rgba(167, 243, 208, 0.85)', fontSize: 10, marginTop: 2 },
  frostedTile: { flex: 1, borderRadius: 16, padding: 10, borderWidth: 1 },
  tileLabel: { fontSize: 11, fontWeight: '600' },
  tileVal: { fontSize: 14, fontWeight: '800', marginTop: 3 },
  colorTile: { flex: 1, borderRadius: 16, padding: 11 },
  colorTileLabel: { color: 'rgba(255,255,255,0.9)', fontSize: 11, fontWeight: '700' },
  colorTileVal: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 4 },
});
