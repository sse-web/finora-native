import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';
import { CURRENCIES } from '../../theme/colors';
import { BottomSheetModal } from '../../components/BottomSheetModal';

const AVATAR_SHAPES = [
  { id: 'Circle', label: 'Circle', radiusRatio: 0.5 },
  { id: 'Squircle', label: 'Squircle', radiusRatio: 0.34 },
  { id: 'Rounded', label: 'Rounded', radiusRatio: 0.24 },
  { id: 'Square', label: 'Square', radiusRatio: 0.1 },
];

export function getAvatarRadius(shape: string | undefined, size: number): number {
  const found = AVATAR_SHAPES.find((s) => s.id === shape) || AVATAR_SHAPES[1];
  return Math.round(size * found.radiusRatio);
}

export const EditProfileScreen: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const { root, profile, currency, updateProfile, updateRoot, setCurrency, goBack, showToast } = useFinora();

  const [name, setName] = useState(profile.name);
  const [shape, setShape] = useState(profile.avatarShape || 'Squircle');
  const [selectedCur, setSelectedCur] = useState(profile.currencyCode);
  const [curSheetOpen, setCurSheetOpen] = useState(false);

  const curMeta = CURRENCIES.find((c) => c.code === selectedCur) || currency;

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) {
      showToast('Enter a profile name');
      return;
    }
    updateProfile((p) => ({
      ...p,
      name: trimmed,
      avatarShape: shape,
    }));
    if (selectedCur !== profile.currencyCode) {
      setCurrency(selectedCur, 'relabel');
    }
    showToast('Profile saved');
    goBack();
  };

  const handleDeleteProfile = () => {
    if (root.profiles.length <= 1) {
      showToast('Keep at least one profile');
      return;
    }
    Alert.alert(
      'Delete profile?',
      `Remove "${profile.name}" and all its accounts and transactions from this device?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            updateRoot((r) => {
              const remaining = r.profiles.filter((p) => p.id !== profile.id);
              const next = remaining[0];
              return {
                ...r,
                profiles: remaining,
                activeProfileId: next.id,
                selectedAccountId: next.accounts[0]?.id || '',
                currentScreen: 'home',
              };
            });
            showToast('Profile deleted');
          },
        },
      ]
    );
  };

  const initials = (name.trim() || profile.name).slice(0, 2).toUpperCase();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 16 }}
    >
      {/* Header */}
      <View style={styles.header}>
        <Pressable
          onPress={goBack}
          style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
        >
          <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
        </Pressable>
        <Text style={[styles.title, { color: theme.textPrimary }]}>Edit profile</Text>
        <View style={{ width: 40 }} />
      </View>

      {/* Live Avatar Preview */}
      <View style={{ alignItems: 'center', paddingVertical: 12 }}>
        <View
          style={{
            width: 84,
            height: 84,
            borderRadius: getAvatarRadius(shape, 84),
            backgroundColor: theme.brand,
            alignItems: 'center',
            justifyContent: 'center',
            elevation: 4,
            shadowColor: theme.brand,
            shadowOpacity: 0.25,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: 4 },
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 30, fontWeight: '900' }}>{initials}</Text>
        </View>
        <Text style={{ color: theme.textMuted, fontSize: 12, marginTop: 10 }}>
          {curMeta.name} · {curMeta.code}
        </Text>
      </View>

      {/* Name Field */}
      <View>
        <Text style={[styles.label, { color: theme.textMuted }]}>Profile name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Your name or workspace"
          placeholderTextColor={theme.textMuted}
          style={[
            styles.input,
            { backgroundColor: theme.surface, borderColor: theme.border, color: theme.textPrimary },
          ]}
        />
      </View>

      {/* Main Currency Selector */}
      <Pressable
        onPress={() => setCurSheetOpen(true)}
        style={[
          styles.rowCard,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={[styles.iconBox, { backgroundColor: theme.brandSoft }]}>
            <Text style={{ color: theme.brand, fontWeight: '900', fontSize: 16 }}>{curMeta.symbol}</Text>
          </View>
          <View>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Main currency</Text>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>
              {curMeta.name} ({curMeta.code})
            </Text>
          </View>
        </View>
        <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
      </Pressable>

      {/* Avatar Shape Picker Grid */}
      <View>
        <Text style={[styles.label, { color: theme.textMuted }]}>Avatar shape</Text>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {AVATAR_SHAPES.map((s) => {
            const active = shape === s.id;
            return (
              <Pressable
                key={s.id}
                onPress={() => setShape(s.id)}
                style={[
                  styles.shapeCard,
                  {
                    backgroundColor: active ? theme.brandSoft : theme.surface,
                    borderColor: active ? theme.brand : theme.border,
                    borderRadius: cardRadius,
                  },
                ]}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: Math.round(34 * s.radiusRatio),
                    backgroundColor: active ? theme.brand : theme.surfaceMuted,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '800', color: active ? '#FFF' : theme.textSecondary }}>
                    {initials}
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: active ? theme.brand : theme.textSecondary,
                    marginTop: 6,
                  }}
                >
                  {s.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Save Button */}
      <Pressable onPress={handleSave} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
        <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>Save profile</Text>
      </Pressable>

      {root.profiles.length > 1 && (
        <Pressable
          onPress={handleDeleteProfile}
          style={[styles.dangerBtn, { backgroundColor: theme.dangerSoft }]}
        >
          <Ionicons name="trash-outline" size={17} color={theme.danger} />
          <Text style={{ color: theme.danger, fontWeight: '800', fontSize: 14 }}>Delete this profile</Text>
        </Pressable>
      )}

      {/* Currency Sheet */}
      <BottomSheetModal visible={curSheetOpen} title="Main Currency" onClose={() => setCurSheetOpen(false)}>
        {CURRENCIES.map((c) => (
          <Pressable
            key={c.code}
            onPress={() => {
              setSelectedCur(c.code);
              setCurSheetOpen(false);
            }}
            style={[
              styles.sheetOpt,
              { backgroundColor: selectedCur === c.code ? theme.brandSoft : theme.surfaceMuted },
            ]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
              {c.symbol}  {c.name} ({c.code})
            </Text>
          </Pressable>
        ))}
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: { fontSize: 18, fontWeight: '800' },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6, marginLeft: 2 },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    fontWeight: '600',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 14,
    borderWidth: 1,
  },
  iconBox: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  shapeCard: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderWidth: 1.5,
  },
  primaryBtn: { paddingVertical: 15, borderRadius: 999, alignItems: 'center', marginTop: 4 },
  dangerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
  },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
});
