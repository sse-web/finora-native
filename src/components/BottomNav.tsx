import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import type { ScreenName } from '../types';

const TABS: { id: ScreenName; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'home', label: 'Home', icon: 'home-outline' },
  { id: 'accounts', label: 'Accounts', icon: 'card-outline' },
  { id: 'reports', label: 'Reports', icon: 'pie-chart-outline' },
  { id: 'search', label: 'Search', icon: 'search-outline' },
  { id: 'tools', label: 'Tools', icon: 'grid-outline' },
];

interface BottomNavProps {
  activeScreen: ScreenName;
  onSelect: (screen: ScreenName) => void;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activeScreen, onSelect }) => {
  const { theme } = useTheme();
  const insets = useSafeAreaInsets();

  const resolvedTab: ScreenName = [
    'budget', 'goals', 'networth', 'split', 'lendborrow',
    'recurring', 'converter', 'receipts', 'backup', 'settings', 'customize',
  ].includes(activeScreen)
    ? 'tools'
    : activeScreen === 'account-detail'
    ? 'accounts'
    : activeScreen;

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.navBg,
          borderTopColor: theme.navBorder,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      {TABS.map((t) => {
        const active = resolvedTab === t.id;
        const color = active ? theme.brand : theme.navInactive;
        return (
          <Pressable key={t.id} onPress={() => onSelect(t.id)} style={styles.tab}>
            <Ionicons name={t.icon} size={21} color={color} />
            <Text style={[styles.label, { color, fontWeight: active ? '700' : '500' }]}>
              {t.label}
            </Text>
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
    paddingTop: 8,
    paddingHorizontal: 6,
  },
  tab: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    paddingHorizontal: 8,
    gap: 3,
  },
  label: {
    fontSize: 11,
  },
});
