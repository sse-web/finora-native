import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import type { ScreenName } from '../types';

const ALL_TAB_META: Record<string, { id: ScreenName; label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  home: { id: 'home', label: 'Home', icon: 'home-outline' },
  accounts: { id: 'accounts', label: 'Accounts', icon: 'card-outline' },
  reports: { id: 'reports', label: 'Reports', icon: 'pie-chart-outline' },
  search: { id: 'search', label: 'Search', icon: 'search-outline' },
  tools: { id: 'tools', label: 'Tools', icon: 'grid-outline' },
  budget: { id: 'budget', label: 'Budgets', icon: 'wallet-outline' },
  goals: { id: 'goals', label: 'Goals', icon: 'flag-outline' },
  networth: { id: 'networth', label: 'Net Worth', icon: 'trending-up-outline' },
  split: { id: 'split', label: 'Split', icon: 'people-outline' },
  recurring: { id: 'recurring', label: 'Bills', icon: 'repeat-outline' },
  settings: { id: 'settings', label: 'Settings', icon: 'settings-outline' },
};

const DEFAULT_TABS: ScreenName[] = ['home', 'accounts', 'reports', 'search', 'tools'];

interface BottomNavProps {
  activeScreen: ScreenName;
  onSelect: (screen: ScreenName) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeScreen, onSelect }) => {
  const { theme, isDark } = useTheme();
  const { phase2 } = useFinora();
  const insets = useSafeAreaInsets();
  const nav = phase2.navBar;

  const dests =
    nav.customEnabled && nav.destinations.length >= 2 ? nav.destinations : DEFAULT_TABS;
  const tabs = dests
    .map((id) => ALL_TAB_META[id])
    .filter((t): t is { id: ScreenName; label: string; icon: keyof typeof Ionicons.glyphMap } => Boolean(t));

  const resolvedTab: ScreenName = dests.includes(activeScreen)
    ? activeScreen
    : [
        'budget', 'goals', 'networth', 'split', 'lendborrow',
        'recurring', 'converter', 'receipts', 'backup', 'settings', 'customize',
      ].includes(activeScreen)
    ? 'tools'
    : activeScreen === 'account-detail'
    ? 'accounts'
    : activeScreen;

  const isFloating = nav.customEnabled && nav.style === 'Floating pill';
  const isGlass = nav.customEnabled && nav.style === 'Liquid glass';
  const minHeight = nav.customEnabled ? Math.max(54, Math.min(84, nav.barHeight)) : 60;
  const iconOnly = nav.customEnabled && nav.itemContent === 'Icon only';
  const selectedOnlyLabel = nav.customEnabled && nav.labelVisibility === 'Selected only';
  const isSolidIndicator = nav.customEnabled && nav.selectedStyle === 'Solid';
  const isUnderline = nav.customEnabled && nav.indicatorShape === 'Underline';
  const isCircle = nav.customEnabled && nav.indicatorShape === 'Circle';

  const containerStyle = [
    styles.bar,
    {
      minHeight,
      backgroundColor: isGlass
        ? isDark
          ? 'rgba(15, 23, 42, 0.84)'
          : 'rgba(255, 255, 255, 0.86)'
        : theme.navBg,
      borderTopColor: theme.navBorder,
      paddingBottom: isFloating ? 8 : Math.max(insets.bottom, 10),
    },
    isFloating && {
      marginHorizontal: 14,
      marginBottom: Math.max(insets.bottom, 10),
      borderRadius: 999,
      borderWidth: 1,
      borderColor: theme.border,
      borderTopWidth: 1,
      elevation: 8,
      shadowColor: '#000',
      shadowOpacity: 0.14,
      shadowRadius: 12,
      shadowOffset: { width: 0, height: 4 },
    },
  ];

  return (
    <View style={containerStyle}>
      {tabs.map((t) => {
        const active = resolvedTab === t.id;
        const showLabel = !iconOnly && (!selectedOnlyLabel || active);
        const pillBg = active
          ? isUnderline
            ? 'transparent'
            : isSolidIndicator
            ? theme.brand
            : theme.brandSoft
          : 'transparent';
        const iconColor = active
          ? isSolidIndicator && !isUnderline
            ? '#FFFFFF'
            : theme.brand
          : theme.navInactive;
        const textColor = active ? theme.brand : theme.navInactive;

        return (
          <Pressable key={t.id} onPress={() => onSelect(t.id)} style={styles.tab}>
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: pillBg,
                  borderRadius: isCircle ? 999 : 14,
                  paddingHorizontal: isCircle ? 9 : 14,
                  borderBottomWidth: active && isUnderline ? 2.5 : 0,
                  borderBottomColor: theme.brand,
                },
              ]}
            >
              <Ionicons name={t.icon} size={20} color={iconColor} />
            </View>
            {showLabel && (
              <Text style={[styles.label, { color: textColor, fontWeight: active ? '700' : '500' }]}>
                {t.label}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
};

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    paddingTop: 6,
    paddingHorizontal: 6,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
    paddingHorizontal: 4,
    gap: 3,
  },
  iconWrap: {
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 11,
  },
});
