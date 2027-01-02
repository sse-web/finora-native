import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';

const SSE_APPS = [
  {
    name: 'FocusFlow',
    tagline: 'Pomodoro timer, study tracker & daily wellness lock',
    icon: 'timer-outline' as const,
    color: '#2563EB',
    bg: '#EFF6FF',
    url: 'https://github.com/sseworld',
  },
  {
    name: 'SSE Vault',
    tagline: 'Zero-knowledge offline password & encrypted notes vault',
    icon: 'shield-checkmark-outline' as const,
    color: '#0F7653',
    bg: '#ECFDF5',
    url: 'https://github.com/sseworld',
  },
  {
    name: 'SSE To-Do',
    tagline: 'Fast offline tasks, checklists & study milestones',
    icon: 'checkbox-outline' as const,
    color: '#7C3AED',
    bg: '#F5F3FF',
    url: 'https://github.com/sseworld',
  },
  {
    name: 'SSE Connect',
    tagline: 'Community & ecosystem hub for SSE projects',
    icon: 'planet-outline' as const,
    color: '#D97706',
    bg: '#FFFBEB',
    url: 'https://github.com/sseworld',
  },
];

export const MoreAppsScreen: React.FC = () => {
  const { theme, cardRadius, isDark } = useTheme();
  const { goBack, showToast } = useFinora();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 44, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-back" size={19} color={theme.textPrimary} />
        </Pressable>
        <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary, flex: 1, textAlign: 'center' }}>
          More SSE Apps
        </Text>
        <View style={{ width: 38 }} />
      </View>

      <Text style={{ fontSize: 12.5, color: theme.textMuted, paddingHorizontal: 4 }}>
        Privacy-first, offline-capable apps crafted in the SSE ecosystem.
      </Text>

      {SSE_APPS.map((app) => (
        <Pressable
          key={app.name}
          onPress={() => {
            Linking.openURL(app.url).catch(() => showToast(`Opening ${app.name}`));
          }}
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
          ]}
        >
          <View
            style={[
              styles.iconBox,
              { backgroundColor: isDark ? theme.brandSoft : app.bg },
            ]}
          >
            <Ionicons name={app.icon} size={22} color={app.color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{app.name}</Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>{app.tagline}</Text>
          </View>
          <Ionicons name="open-outline" size={18} color={theme.textMuted} />
        </Pressable>
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  card: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderWidth: 1 },
  iconBox: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
