import React, { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Linking,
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
import { Phase2Screens, ALL_PROFILE_SHORTCUTS } from '../screens/Phase2Screens';
import { MoreAppsScreen } from '../screens/settings/MoreAppsScreen';
import { ExchangeRatesScreen } from '../screens/settings/ExchangeRatesScreen';
import { EditProfileScreen, getAvatarRadius } from '../screens/settings/EditProfileScreen';
import { CurrencyConverterScreen } from '../screens/tools/CurrencyConverterScreen';
import { BackupScreen } from '../screens/tools/BackupScreen';
import { BottomNav } from '../components/BottomNav';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { Toast } from '../components/Toast';
import { AmbientOverlay } from '../components/AmbientOverlay';
import { UpdateModal } from '../components/UpdateModal';
import { startUpdates } from '../services/updater';
import type { ScreenName, ThemeMode, Transaction } from '../types';

const TAB_SCREENS: ScreenName[] = ['home', 'accounts', 'reports', 'search'];

const PHASE2_SCREENS: ScreenName[] = [
  'seasons-festivals',
  'widgets-gallery',
  'formats',
  'nav-bar',
  'home-layout',
  'profile-shortcuts',
  'icon-style',
  'tx-row-layout',
  'reorder-accounts',
  'exchange-rates',
  'web-companion',
  'security-reminders',
  'labs',
  'feedback-beta',
  'legal-info',
  'privacy-policy',
  'changelog',
  'terms-of-use',
  'licenses',
];

function sheetBadgeRadius(shape: string, size: number): number {
  if (shape === 'Circle') return size / 2;
  if (shape === 'Square') return 6;
  if (shape === 'Rounded') return Math.round(size * 0.28);
  return Math.round(size * 0.34);
}

export const AppNavigator: React.FC = () => {
  const { theme, isDark, mode, roundFab, setMode } = useTheme();
  const {
    root,
    profile,
    currency,
    phase2,
    toastMsg,
    showToast,
    navigate,
    goBack,
    openNewAccount,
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
  const [profilesExpanded, setProfilesExpanded] = useState(false);
  const [addingProfile, setAddingProfile] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);

  const screen = root.currentScreen;
  const activeTabs =
    phase2.navBar.customEnabled && phase2.navBar.destinations.length >= 2
      ? phase2.navBar.destinations
      : TAB_SCREENS;
  const showBottomBar = TAB_SCREENS.includes(screen) || activeTabs.includes(screen);

  // Start background differential update checks
  useEffect(() => startUpdates(), []);

  // Handle Android Home Screen Widget deep links (sse.world.finora://widget?action=...)
  useEffect(() => {
    const handleWidgetUrl = (url: string | null) => {
      if (!url || !url.includes('widget')) return;
      const match = url.match(/[?&]action=([^&]+)/);
      const action = match ? decodeURIComponent(match[1]) : 'open';
      if (action === 'add-expense') openNewTx('expense');
      else if (action === 'add-income') openNewTx('income');
      else if (action === 'accounts') navigate('accounts');
      else navigate('home');
    };
    Linking.getInitialURL().then(handleWidgetUrl).catch(() => {});
    const sub = Linking.addEventListener('url', (e) => handleWidgetUrl(e.url));
    return () => sub.remove();
  }, [openNewTx, navigate]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selectedTx) {
        setSelectedTx(null);
        return true;
      }
      if (profileSheetOpen) {
        setProfileSheetOpen(false);
        return true;
      }
      if (screen === 'onboarding') return false;
      return goBack();
    });
    return () => sub.remove();
  }, [screen, selectedTx, profileSheetOpen, goBack]);

  const renderScreen = () => {
    if (screen === 'edit-profile') return <EditProfileScreen />;
    if (screen === 'more-apps') return <MoreAppsScreen />;
    if (screen === 'exchange-rates') return <ExchangeRatesScreen />;
    if (screen === 'converter') return <CurrencyConverterScreen />;
    if (screen === 'backup') return <BackupScreen />;
    if (PHASE2_SCREENS.includes(screen)) {
      return <Phase2Screens />;
    }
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
        return <SearchScreen onSelectTx={setSelectedTx} onOpenProfile={() => setProfileSheetOpen(true)} />;
      case 'customize':
        return <CustomizeScreen />;
      default:
        return <ToolsScreen onSelectTx={setSelectedTx} onOpenProfile={() => setProfileSheetOpen(true)} />;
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
    setProfilesExpanded(false);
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

  const handleProfileShortcut = (id: string) => {
    setProfileSheetOpen(false);
    switch (id) {
      case 'hide-amounts':
        updateRoot((r) => ({ ...r, hideBalance: !r.hideBalance }));
        break;
      case 'data-backup':
        navigate('backup');
        break;
      case 'export':
        navigate('reports');
        break;
      case 'customize':
        navigate('customize');
        break;
      case 'web-companion':
        navigate('web-companion');
        break;
      case 'currency-converter':
        navigate('converter');
        break;
      case 'seasons-festivals':
        navigate('seasons-festivals');
        break;
      case 'search':
        navigate('search');
        break;
      default:
        navigate('settings');
        break;
    }
  };

  const txCat = selectedTx ? getCatMeta(selectedTx.category) : null;
  const activeShortcutItems = phase2.profileShortcuts
    .map((id) => ALL_PROFILE_SHORTCUTS.find((s) => s.id === id))
    .filter((x): x is (typeof ALL_PROFILE_SHORTCUTS)[number] => Boolean(x));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.bg }]} edges={['top', 'left', 'right']}>
      <StatusBar style={isDark ? 'light' : 'dark'} />

      <View style={{ flex: 1 }}>
        {renderScreen()}
        <AmbientOverlay />
      </View>

      {showBottomBar && (
        <>
          <TouchableOpacity
            onPress={() => (screen === 'accounts' ? openNewAccount() : openNewTx('expense'))}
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

      {/* Profile & Shortcuts Sheet (Expandable Profile Switcher + Edit Profile Pencil) */}
      <BottomSheetModal
        visible={profileSheetOpen}
        title="Profile & Shortcuts"
        onClose={() => {
          setProfileSheetOpen(false);
          setAddingProfile(false);
          setProfilesExpanded(false);
        }}
      >
        <View style={[styles.profileBlock, { backgroundColor: theme.surfaceMuted }]}>
          <View style={styles.profileCard}>
            <TouchableOpacity
              onPress={() => {
                setProfileSheetOpen(false);
                navigate('edit-profile');
              }}
              style={[
                styles.avatar,
                {
                  backgroundColor: theme.brand,
                  borderRadius: getAvatarRadius(profile.avatarShape, 46),
                },
              ]}
            >
              <Text style={{ color: '#FFF', fontWeight: '800', fontSize: 18 }}>
                {profile.name.slice(0, 2).toUpperCase()}
              </Text>
              <View style={[styles.avatarPencil, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Ionicons name="pencil" size={9} color={theme.textPrimary} />
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setProfilesExpanded((v) => !v)}
              style={{ flex: 1 }}
              activeOpacity={0.75}
            >
              <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary }}>{profile.name}</Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                {currency.name} · {currency.code}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => {
                setProfileSheetOpen(false);
                navigate('edit-profile');
              }}
              style={[styles.iconCircle, { backgroundColor: theme.surface }]}
              accessibilityLabel="Edit profile"
            >
              <Ionicons name="create-outline" size={16} color={theme.brand} />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => setProfilesExpanded((v) => !v)}
              style={[styles.iconCircle, { backgroundColor: theme.surface }]}
              accessibilityLabel="Toggle profiles"
            >
              <Ionicons name={profilesExpanded ? 'chevron-up' : 'chevron-down'} size={17} color={theme.textPrimary} />
            </TouchableOpacity>
          </View>

          {profilesExpanded && (
            <View style={[styles.expandedProfiles, { borderTopColor: theme.border }]}>
              {root.profiles.map((p) => {
                const active = p.id === profile.id;
                return (
                  <TouchableOpacity
                    key={p.id}
                    onPress={() => {
                      updateRoot((r) => ({
                        ...r,
                        activeProfileId: p.id,
                        selectedAccountId: p.accounts[0]?.id || '',
                      }));
                      showToast(`Switched to ${p.name}`);
                    }}
                    style={[
                      styles.profileSwitchRow,
                      { backgroundColor: active ? theme.brandSoft : 'transparent' },
                    ]}
                  >
                    <View
                      style={{
                        width: 30,
                        height: 30,
                        borderRadius: getAvatarRadius(p.avatarShape, 30),
                        backgroundColor: active ? theme.brand : theme.surface,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 11, fontWeight: '800', color: active ? '#FFF' : theme.textPrimary }}>
                        {p.name.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>
                      {p.name}
                    </Text>
                    {active && <Ionicons name="checkmark-circle" size={18} color={theme.brand} />}
                  </TouchableOpacity>
                );
              })}

              <TouchableOpacity
                onPress={() => setAddingProfile((v) => !v)}
                style={styles.profileActionRow}
              >
                <Ionicons name="person-add-outline" size={17} color={theme.brand} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
                  Add another profile
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setProfileSheetOpen(false);
                  navigate('edit-profile');
                }}
                style={styles.profileActionRow}
              >
                <Ionicons name="people-outline" size={17} color={theme.textSecondary} />
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textSecondary }}>
                  Manage profiles on this device
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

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

        {/* Dynamic Profile Shortcuts Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>QUICK SHORTCUTS</Text>
          <TouchableOpacity
            onPress={() => {
              setProfileSheetOpen(false);
              navigate('profile-shortcuts');
            }}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Edit</Text>
          </TouchableOpacity>
        </View>

        {/* Dynamic 2x2 Shortcuts */}
        <View style={styles.shortcutGrid}>
          {activeShortcutItems.map((sc) => {
            const isHide = sc.id === 'hide-amounts';
            const iconName = isHide
              ? root.hideBalance
                ? 'eye-outline'
                : 'eye-off-outline'
              : sc.icon;
            const titleText = isHide
              ? root.hideBalance
                ? 'Show amounts'
                : 'Hide amounts'
              : sc.title;
            return (
              <TouchableOpacity
                key={sc.id}
                onPress={() => handleProfileShortcut(sc.id)}
                style={[styles.shortcutCard, { backgroundColor: theme.surfaceMuted }]}
              >
                <View
                  style={{
                    width: 34,
                    height: 34,
                    borderRadius: sheetBadgeRadius(phase2.iconStyle.shape, 34),
                    backgroundColor: theme.brandSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name={iconName} size={18} color={theme.brand} />
                </View>
                <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary, marginTop: 8 }} numberOfLines={1}>
                  {titleText}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={{ gap: 8 }}>
          <TouchableOpacity
            onPress={() => {
              setProfileSheetOpen(false);
              navigate('seasons-festivals');
            }}
            style={[styles.settingsBar, { backgroundColor: theme.surfaceMuted }]}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: sheetBadgeRadius(phase2.iconStyle.shape, 32),
                backgroundColor: theme.brandSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="snow-outline" size={16} color={theme.brand} />
            </View>
            <Text style={{ fontWeight: '700', color: theme.textPrimary, flex: 1 }}>Seasons, Festivals & Weather</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => {
              setProfileSheetOpen(false);
              navigate('settings');
            }}
            style={[styles.settingsBar, { backgroundColor: theme.surfaceMuted }]}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: sheetBadgeRadius(phase2.iconStyle.shape, 32),
                backgroundColor: theme.brandSoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="settings-outline" size={16} color={theme.brand} />
            </View>
            <Text style={{ fontWeight: '700', color: theme.textPrimary, flex: 1 }}>Settings</Text>
            <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
          </TouchableOpacity>
        </View>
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
              <View style={[styles.txIcon, { backgroundColor: txCat.bg, borderRadius: sheetBadgeRadius(phase2.iconStyle.shape, 44) }]}>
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

      <UpdateModal />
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
  profileBlock: {
    borderRadius: 18,
    marginBottom: 12,
    overflow: 'hidden',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarPencil: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 17,
    height: 17,
    borderRadius: 9,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  expandedProfiles: {
    borderTopWidth: 1,
    padding: 10,
    gap: 6,
  },
  profileSwitchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 12,
  },
  profileActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 8,
    paddingHorizontal: 10,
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
