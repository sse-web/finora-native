import React, { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useFinora, createProfileData } from '../context/FinoraContext';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { AddTransactionScreen } from '../screens/AddTransactionScreen';
import { AccountsScreen } from '../screens/AccountsScreen';
import { ReportsScreen } from '../screens/ReportsScreen';
import { SearchScreen } from '../screens/SearchScreen';
import { ToolsScreen } from '../screens/ToolsScreen';
import { CustomizeScreen } from '../screens/CustomizeScreen';
import { BottomNav } from '../components/BottomNav';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { Toast } from '../components/Toast';
import type { ScreenName, ThemeMode, Transaction } from '../types';

const TAB_SCREENS: ScreenName[] = ['home', 'accounts', 'reports', 'search', 'tools'];

export const AppNavigator: React.FC = () => {
  const { theme, isDark, mode, roundFab, setMode } = useTheme();
  const {
    root,
    profile,
    currency,
    toastMsg,
    showToast,
    navigate,
    updateRoot,
    updateProfile,
    fmtMoney,
    getAccountById,
    curOf,
    getCatMeta,
    openEditTx,
    openNewTx,
  } = useFinora();

  const [profileSheetOpen, setProfileSheetOpen] = useState(false);
  const [addingProfile, setAddingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const screen = root.currentScreen;
  const showBottomBar = TAB_SCREENS.includes(screen);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (screen === 'home' || screen === 'onboarding') return false;
      if (screen === 'customize') {
        navigate('settings');
        return true;
      }
      const tools: ScreenName[] = ['budget', 'goals', 'networth', 'split', 'lendborrow', 'recurring', 'converter', 'receipts', 'backup', 'settings'];
      navigate(screen === 'account-detail' || screen === 'edit-account' ? 'accounts' : tools.includes(screen) ? 'tools' : 'home');
      return true;
    });
    return () => sub.remove();
  }, [screen, navigate]);

  const renderScreen = () => {
    switch (screen) {
      case 'onboarding':
        return <OnboardingScreen />;
      case 'home':
        return <HomeScreen onOpenProfile={() => setProfileSheetOpen(true)} onSelectTx={setSelectedTx} />;
      case 'add-tx':
        return <AddTransactionScreen />;
      case 'accounts':
      case 'account-detail':
      case 'edit-account':
        return <AccountsScreen onSelectTx={setSelectedTx} />;
      case 'reports':
        return <ReportsScreen />;
      case 'search':
        return <SearchScreen onSelectTx={setSelectedTx} />;
      case 'customize':
        return <CustomizeScreen />;
      default:
        return <ToolsScreen onSelectTx={setSelectedTx} />;
    }
  };

  const handleCreateProfile = () => {
    const trimmed = newProfileName.trim();
    if (!trimmed) return showToast('Enter a profile name');
    const fresh = createProfileData(trimmed, profile.currencyCode, false);
    updateRoot((r) => ({
      ...r,
      activeProfileId: fresh.id,
      selectedAccountId: fresh.accounts[0].id,
      profiles: [...r.profiles, fresh],
    }));
    setNewProfileName('');
    setAddingProfile(false);
    setProfileSheetOpen(false);
    showToast(`Switched to ${trimmed}`);
  };

  const handleDeleteTx = (tx: Transaction) => {
    Alert.alert('Delete Transaction?', `Remove "${tx.title}" (${fmtMoney(tx.amount, curOf(tx.accountId))})?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          updateProfile((p) => ({
            ...p,
            transactions: p.transactions.filter((t) => t.id !== tx.id),
          }));
          setSelectedTx(null);
          showToast('Transaction deleted');
        },
      },
    ]);
  };

  const txCat = selectedTx ? getCatMeta(selectedTx.category) : null;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top', 'left', 'right']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={{ flex: 1 }}>{renderScreen()}</View>

      {showBottomBar && (
        <>
          <TouchableOpacity
            onPress={() => openNewTx('expense')}
            style={[
              styles.fab,
              {
                backgroundColor: theme.brand,
                borderRadius: roundFab ? 28 : 20,
              },
            ]}
            activeOpacity={0.9}
          >
            <Ionicons name="add" size={28} color="#FFFFFF" />
          </TouchableOpacity>

          <BottomNav activeScreen={screen} onSelect={navigate} />
        </>
      )}

      {/* Profile & Shortcuts Sheet */}
      <BottomSheetModal
        visible={profileSheetOpen}
        title="Profile & Shortcuts"
        onClose={() => {
          setProfileSheetOpen(false);
          setAddingProfile(false);
        }}
      >
        <View style={[styles.profileCard, { backgroundColor: theme.surfaceMuted }]}>
          <View style={[styles.avatar, { backgroundColor: theme.brand }]}>
            <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 18 }}>
              {profile.name.slice(0, 2).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>{profile.name}</Text>
            <Text style={{ fontSize: 12, color: theme.textSecondary }}>
              {currency.name} · {currency.code}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => setAddingProfile((v) => !v)}
            style={[styles.smallPill, { backgroundColor: theme.brandSoft }]}
          >
            <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 12 }}>+ Profile</Text>
          </TouchableOpacity>
        </View>

        {root.profiles.length > 1 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
            {root.profiles.map((p) => (
              <TouchableOpacity
                key={p.id}
                onPress={() => {
                  updateRoot((r) => ({ ...r, activeProfileId: p.id }));
                  showToast(`Switched to ${p.name}`);
                }}
                style={[
                  styles.smallPill,
                  {
                    backgroundColor: p.id === profile.id ? theme.brand : theme.surfaceMuted,
                  },
                ]}
              >
                <Text style={{ color: p.id === profile.id ? '#FFF' : theme.textPrimary, fontWeight: '700', fontSize: 12 }}>
                  {p.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {addingProfile && (
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <TextInput
              value={newProfileName}
              onChangeText={setNewProfileName}
              placeholder="Profile name (e.g. Business)"
              placeholderTextColor={theme.textMuted}
              style={[styles.input, { flex: 1, backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
            />
            <TouchableOpacity onPress={handleCreateProfile} style={[styles.smallPill, { backgroundColor: theme.brand, justifyContent: 'center', paddingHorizontal: 14 }]}>
              <Text style={{ color: '#FFF', fontWeight: '700' }}>Create</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Theme Switcher */}
        <View style={[styles.themeRow, { backgroundColor: theme.surfaceMuted }]}>
          {(['system', 'light', 'dark'] as ThemeMode[]).map((t) => (
            <TouchableOpacity
              key={t}
              onPress={() => setMode(t)}
              style={[styles.themeBtn, mode === t && { backgroundColor: theme.brand }]}
            >
              <Text style={{ fontWeight: '700', fontSize: 13, color: mode === t ? '#FFF' : theme.textSecondary, textTransform: 'capitalize' }}>
                {t}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* 2x2 Shortcuts */}
        <View style={styles.shortcutGrid}>
          <TouchableOpacity
            onPress={() => {
              updateRoot((r) => ({ ...r, hideBalance: !r.hideBalance }));
              setProfileSheetOpen(false);
            }}
            style={[styles.shortcutCard, { backgroundColor: theme.surfaceMuted }]}
          >
            <Ionicons name={root.hideBalance ? 'eye-outline' : 'eye-off-outline'} size={20} color={theme.brand} />
            <Text style={{ fontWeight: '700', color: theme.textPrimary, marginTop: 6 }}>
              {root.hideBalance ? 'Show amounts' : 'Hide amounts'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setProfileSheetOpen(false);
              navigate('backup');
            }}
            style={[styles.shortcutCard, { backgroundColor: theme.surfaceMuted }]}
          >
            <Ionicons name="cloud-upload-outline" size={20} color={theme.brand} />
            <Text style={{ fontWeight: '700', color: theme.textPrimary, marginTop: 6 }}>Data & Backup</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setProfileSheetOpen(false);
              navigate('reports');
            }}
            style={[styles.shortcutCard, { backgroundColor: theme.surfaceMuted }]}
          >
            <Ionicons name="share-outline" size={20} color={theme.brand} />
            <Text style={{ fontWeight: '700', color: theme.textPrimary, marginTop: 6 }}>Export & PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setProfileSheetOpen(false);
              navigate('customize');
            }}
            style={[styles.shortcutCard, { backgroundColor: theme.surfaceMuted }]}
          >
            <Ionicons name="color-palette-outline" size={20} color={theme.brand} />
            <Text style={{ fontWeight: '700', color: theme.textPrimary, marginTop: 6 }}>Customize</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          onPress={() => {
            setProfileSheetOpen(false);
            navigate('settings');
          }}
          style={[styles.settingsBar, { backgroundColor: theme.surfaceMuted }]}
        >
          <Ionicons name="settings-outline" size={20} color={theme.textPrimary} />
          <Text style={{ fontWeight: '700', color: theme.textPrimary, flex: 1 }}>Settings</Text>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </TouchableOpacity>
      </BottomSheetModal>

      {/* Transaction Detail Sheet */}
      <BottomSheetModal
        visible={!!selectedTx}
        title="Transaction Details"
        onClose={() => setSelectedTx(null)}
      >
        {selectedTx && txCat && (
          <View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 }}>
              <View style={[styles.txIcon, { backgroundColor: txCat.bg }]}>
                <Ionicons name={txCat.icon as keyof typeof Ionicons.glyphMap} size={22} color={txCat.text} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary }}>{selectedTx.title}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {selectedTx.category} · {selectedTx.date} {selectedTx.time}
                </Text>
              </View>
              <Text
                style={{
                  fontSize: 18,
                  fontWeight: '800',
                  color:
                    selectedTx.type === 'income'
                      ? theme.brand
                      : selectedTx.type === 'transfer'
                        ? theme.textSecondary
                        : theme.danger,
                }}
              >
                {selectedTx.type === 'income' ? '+' : selectedTx.type === 'expense' ? '-' : ''}
                {fmtMoney(selectedTx.amount, curOf(selectedTx.accountId))}
              </Text>
            </View>

            <View style={[styles.detailBox, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={{ fontSize: 13, color: theme.textSecondary }}>
                Account: <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{getAccountById(selectedTx.accountId).name}</Text>
                {selectedTx.type === 'transfer' && selectedTx.toAccountId
                  ? ` → ${getAccountById(selectedTx.toAccountId).name}`
                  : ''}
              </Text>
              {!!selectedTx.description && (
                <Text style={{ fontSize: 13, color: theme.textSecondary, marginTop: 6 }}>
                  Note: <Text style={{ color: theme.textPrimary }}>{selectedTx.description}</Text>
                </Text>
              )}
              {!!selectedTx.attachmentName && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 }}>
                  <Ionicons name="attach" size={16} color={theme.brand} />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>{selectedTx.attachmentName}</Text>
                </View>
              )}
              {selectedTx.labels.length > 0 && (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                  {selectedTx.labels.map((lb) => (
                    <View key={lb} style={[styles.smallPill, { backgroundColor: theme.brandSoft }]}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>#{lb}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>

            <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
              <TouchableOpacity
                onPress={() => {
                  const tx = selectedTx;
                  setSelectedTx(null);
                  openEditTx(tx);
                }}
                style={[styles.modalBtn, { flex: 1, backgroundColor: theme.brand }]}
              >
                <Ionicons name="create-outline" size={18} color="#FFF" />
                <Text style={{ color: '#FFF', fontWeight: '800' }}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => handleDeleteTx(selectedTx)}
                style={[styles.modalBtn, { backgroundColor: theme.dangerSoft, paddingHorizontal: 18 }]}
              >
                <Ionicons name="trash-outline" size={18} color={theme.danger} />
                <Text style={{ color: theme.danger, fontWeight: '800' }}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      </BottomSheetModal>

      <Toast message={toastMsg} />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1 },
  fab: {
    position: 'absolute',
    right: 18,
    bottom: 84,
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 6,
    shadowColor: '#0F7653',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 18,
    marginBottom: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  smallPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  input: {
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 46,
    fontSize: 14,
  },
  themeRow: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 14,
    marginBottom: 12,
  },
  themeBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 11,
    alignItems: 'center',
  },
  shortcutGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  shortcutCard: {
    width: '48%',
    padding: 14,
    borderRadius: 16,
  },
  settingsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 14,
    borderRadius: 16,
  },
  txIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  detailBox: {
    padding: 14,
    borderRadius: 16,
  },
  modalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 14,
  },
});
