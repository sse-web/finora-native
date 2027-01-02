import { PaydayPicker } from '../components/PaydayPicker';
import { confirmDevice, hasDeviceLock } from '../services/deviceAuth';
import { convert, nowTime, parseAmount, paydayId, paydayLabel, todayISO } from '../utils/finance';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Image,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import Constants from 'expo-constants';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { CURRENCIES } from '../theme/colors';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { DonutSvg } from '../components/SvgCharts';
import { decryptBackup, encryptBackup, isEncryptedBackup, MIN_PASSPHRASE } from '../services/backupCrypto';
import { readCsv } from '../services/csv';
import { checkForUpdates } from '../services/updater';
import { resolveAmbientEffect } from '../services/weatherAmbient';
import type { ScreenName, Transaction } from '../types';

const SUGGESTED_GOALS = [
  { name: 'Emergency Fund', target: 100000, icon: 'shield-checkmark-outline', bg: '#ECFDF5', text: '#047857' },
  { name: 'New Phone / Laptop', target: 65000, icon: 'laptop-outline', bg: '#EFF6FF', text: '#1D4ED8' },
  { name: 'Goa / Himachal Trip', target: 35000, icon: 'airplane-outline', bg: '#FEF3C7', text: '#B45309' },
  { name: 'Tax & Insurance Reserve', target: 50000, icon: 'document-text-outline', bg: '#F3E8FF', text: '#6D28D9' },
];


interface ToolsScreenProps {
  onSelectTx: (tx: Transaction) => void;
  onOpenProfile?: () => void;
}

function badgeRadiusFor(shape: string, size: number): number {
  if (shape === 'Circle') return size / 2;
  if (shape === 'Square') return 6;
  if (shape === 'Rounded') return Math.round(size * 0.28);
  return Math.round(size * 0.34); // Squircle / default
}

export const ToolsScreen: React.FC<ToolsScreenProps> = ({ onSelectTx, onOpenProfile }) => {
  const { theme, cardRadius, isDark } = useTheme();
  const {
    root,
    profile,
    currency,
    phase2,
    navigate,
    updateRoot,
    updateProfile,
    fmtMoney,
    getAccountById,
    curOf,
    toMain,
    setCurrency,
    logSaved,
    getAccountStats,
    getTotals,
    getCategoryBreakdown,
    showToast,
    restoreRecovery,
    clearAllData,
    importBackupJson,
  } = useFinora();

  const screen = root.currentScreen;

  // Budget state
  const [budgetModal, setBudgetModal] = useState(false);
  const [budgetInput, setBudgetInput] = useState(String(profile.monthlyBudget));

  // Goals state
  const [goalsTab, setGoalsTab] = useState<'my' | 'suggested'>('my');
  const [newGoalModal, setNewGoalModal] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState('');
  const [contribGoalId, setContribGoalId] = useState<string | null>(null);
  const [contribAmt, setContribAmt] = useState('');

  // Net worth state
  const [assetModal, setAssetModal] = useState(false);
  const [assetName, setAssetName] = useState('');
  const [assetVal, setAssetVal] = useState('');
  const [loanModal, setLoanModal] = useState(false);
  const [loanName, setLoanName] = useState('');
  const [loanRem, setLoanRem] = useState('');
  const [loanEmi, setLoanEmi] = useState('');

  // Split bill state
  const [splitTotal, setSplitTotal] = useState('2400');
  const [splitTip, setSplitTip] = useState('10');
  const [splitPeople, setSplitPeople] = useState('4');

  // Lend/Borrow state
  const [lbModal, setLbModal] = useState(false);
  const [lbPerson, setLbPerson] = useState('');
  const [lbAmt, setLbAmt] = useState('');
  const [lbKind, setLbKind] = useState<'lent' | 'borrowed'>('lent');
  const [lbNote, setLbNote] = useState('');

  // Recurring state
  const [recModal, setRecModal] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recAmt, setRecAmt] = useState('');
  const [recCycle, setRecCycle] = useState('Monthly');

  // Converter state
  const [convAmt, setConvAmt] = useState('1000');
  const [convFrom, setConvFrom] = useState(profile.currencyCode || 'INR');
  const [convTo, setConvTo] = useState(profile.currencyCode === 'USD' ? 'INR' : 'USD');
  useEffect(() => {
    setConvFrom(profile.currencyCode || 'INR');
    setConvTo(profile.currencyCode === 'USD' ? 'INR' : 'USD');
  }, [profile.currencyCode]);
  const [convPickerSide, setConvPickerSide] = useState<'from' | 'to' | null>(null);

  // Backup state
  const [restoreJsonModal, setRestoreJsonModal] = useState(false);
  const [restoreJsonText, setRestoreJsonText] = useState('');
  const [csvImportModal, setCsvImportModal] = useState(false);
  const [csvText, setCsvText] = useState('');

  const [passModal, setPassModal] = useState(false);
  const [pass, setPass] = useState('');
  const [passAgain, setPassAgain] = useState('');
  const [restorePass, setRestorePass] = useState('');
  const [busy, setBusy] = useState(false);

  // Settings state
  const [currencySheet, setCurrencySheet] = useState(false);
  const [paydaySheet, setPaydaySheet] = useState(false);
  const [labelsSheet, setLabelsSheet] = useState(false);
  const [newLabelText, setNewLabelText] = useState('');
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const totals = getTotals();
  const breakdown = getCategoryBreakdown();

  const accountsBalance = useMemo(() => {
    return profile.accounts
      .filter((a) => !a.archived && a.countInTotal && !a.excluded)
      .reduce((sum, a) => sum + toMain((a.isOwed ? -1 : 1) * getAccountStats(a).balance, a.id), 0);
  }, [profile.accounts, getAccountStats, toMain]);

  const Header = ({ title, right }: { title: string; right?: React.ReactNode }) => (
    <View style={styles.subHeader}>
      <TouchableOpacity
        onPress={() => navigate('tools')}
        style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <Ionicons name="arrow-back" size={20} color={theme.textPrimary} />
      </TouchableOpacity>
      <Text style={[styles.subTitle, { color: theme.textPrimary }]} numberOfLines={1}>
        {title}
      </Text>
      <View style={{ minWidth: 38, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );

  // =========================================================================
  // 1. TOOLS HUB (HTML Demo Money & Tools 1-to-1)
  // =========================================================================
  const iconShapeRadius = badgeRadiusFor(phase2.iconStyle.shape, 38);
  if (screen === 'tools') {
    const items: { screen: ScreenName; title: string; sub: string; icon: keyof typeof Ionicons.glyphMap; tint?: string; bg?: string }[] = [
      { screen: 'budget', title: 'Monthly Budget', sub: 'Limits & safe daily spend', icon: 'pie-chart-outline' },
      { screen: 'goals', title: 'Savings Goals', sub: `${profile.goals.length} active targets`, icon: 'flag-outline' },
      { screen: 'networth', title: 'Net Worth', sub: `${profile.assets.length} assets · ${profile.loans.length} loans`, icon: 'trending-up-outline' },
      { screen: 'split', title: 'Bill Splitter', sub: 'Tip & group share calc', icon: 'people-outline' },
      { screen: 'lendborrow', title: 'Lend & Borrow', sub: `${profile.lendBorrow.filter((l) => !l.settled).length} open IOUs`, icon: 'swap-horizontal-outline' },
      { screen: 'recurring', title: 'Recurring Bills', sub: `${profile.recurring.length} scheduled`, icon: 'repeat-outline' },
      { screen: 'converter', title: 'Currency FX', sub: `${phase2.exchangeRates.length} saved pairs`, icon: 'globe-outline' },
      { screen: 'receipts', title: 'Receipt Gallery', sub: 'Attached bills & files', icon: 'receipt-outline' },
      { screen: 'backup', title: 'Data & Backup', sub: 'Encrypted JSON & CSV', icon: 'cloud-upload-outline' },
      { screen: 'seasons-festivals', title: 'Weather & Seasons', sub: phase2.ambient.enabled ? resolveAmbientEffect(phase2.ambient).pillText : 'Ambient off', icon: 'snow-outline' },
      { screen: 'widgets-gallery', title: 'Home Widgets', sub: `${Object.values(phase2.addedWidgets).filter(Boolean).length} of 10 active`, icon: 'apps-outline' },
      { screen: 'settings', title: 'Settings', sub: 'Theme, layout & legal', icon: 'settings-outline' },
    ];

    return (
      <ScrollView
        style={[styles.container, { backgroundColor: theme.bg }]}
        contentContainerStyle={{ padding: 18, paddingBottom: 112 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
          <View>
            <Text style={[styles.pageTitle, { color: theme.textPrimary, fontSize: 22 }]}>Money & Tools</Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 2 }}>
              Plan, analyze, and customize your finances
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => navigate('settings')}
            style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: 14 }]}
          >
            <Ionicons name="settings-outline" size={19} color={theme.textPrimary} />
          </TouchableOpacity>
        </View>

        <View style={styles.hubGrid}>
          {items.map((item) => (
            <TouchableOpacity
              key={item.screen}
              onPress={() => navigate(item.screen)}
              style={[
                styles.hubCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  borderRadius: cardRadius,
                },
              ]}
              activeOpacity={0.82}
            >
              <View
                style={[
                  styles.hubIconWrap,
                  {
                    backgroundColor: theme.brandSoft,
                    borderRadius: iconShapeRadius,
                    width: 38,
                    height: 38,
                  },
                ]}
              >
                <Ionicons name={item.icon} size={19} color={theme.brand} />
              </View>
              <Text style={[styles.hubTitle, { color: theme.textPrimary, fontSize: 13.5 }]} numberOfLines={1}>
                {item.title}
              </Text>
              <Text style={[styles.hubSub, { color: theme.textMuted, fontSize: 11 }]} numberOfLines={1}>
                {item.sub}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 2. MONTHLY BUDGET
  // =========================================================================
  if (screen === 'budget') {
    const budget = Math.max(1, totals.budgetLimit || 25000);
    const spent = totals.budgetSpent;
    const rem = Math.max(0, budget - spent);
    const pct = Math.min(100, Math.round((spent / budget) * 100));
    const safeDaily = Math.round(totals.dailySafe);
    const slices = breakdown.items.slice(0, 5).map((i) => ({ pct: i.pct, color: i.meta.hex }));

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Header
            title="Monthly Budget"
            right={
              <TouchableOpacity
                onPress={() => {
                  setBudgetInput(String(profile.monthlyBudget));
                  setBudgetModal(true);
                }}
                style={[styles.pillAction, { backgroundColor: theme.brandSoft }]}
              >
                <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 12 }}>Edit</Text>
              </TouchableOpacity>
            }
          />

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
              <View style={{ alignItems: 'center', justifyContent: 'center' }}>
                <DonutSvg slices={slices.length ? slices : [{ pct: pct, color: theme.brand }]} size={118} />
                <View style={styles.donutCenter}>
                  <Text style={{ fontSize: 18, fontWeight: '800', color: theme.textPrimary }}>{pct}%</Text>
                  <Text style={{ fontSize: 10, color: theme.textMuted }}>used</Text>
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.labelSmall, { color: theme.textMuted }]}>{totals.budgetLimit === profile.monthlyBudget ? 'Budget limit' : 'Weekly limit'}</Text>
                <Text style={[styles.bigNum, { color: theme.textPrimary }]}>{fmtMoney(budget)}</Text>
                <View style={{ height: 8 }} />
                <Text style={{ fontSize: 13, color: theme.textSecondary }}>
                  Spent: <Text style={{ fontWeight: '700', color: theme.danger }}>{fmtMoney(spent)}</Text>
                </Text>
                <Text style={{ fontSize: 13, color: theme.textSecondary, marginTop: 2 }}>
                  Left: <Text style={{ fontWeight: '700', color: theme.brand }}>{fmtMoney(rem)}</Text>
                </Text>
                <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 6 }}>
                  Safe daily spend: {fmtMoney(safeDaily)}/day
                </Text>
              </View>
            </View>
          </View>

          <Text style={[styles.sectionHead, { color: theme.textPrimary }]}>Category Breakdown</Text>
          {breakdown.items.length === 0 ? (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={{ color: theme.textMuted, textAlign: 'center' }}>No expenses logged in this period yet.</Text>
            </View>
          ) : (
            breakdown.items.map((item) => (
              <View
                key={item.name}
                style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={[styles.catBadge, { backgroundColor: item.meta.bg }]}>
                  <Ionicons name={item.meta.icon as keyof typeof Ionicons.glyphMap} size={18} color={item.meta.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{item.name}</Text>
                    <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{fmtMoney(item.amount)}</Text>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: theme.surfaceMuted }]}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${Math.min(100, item.pct)}%`, backgroundColor: item.meta.hex },
                      ]}
                    />
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>

        <BottomSheetModal visible={budgetModal} title="Edit Monthly Budget" onClose={() => setBudgetModal(false)}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Monthly Budget ({currency.symbol})</Text>
          <TextInput
            value={budgetInput}
            onChangeText={setBudgetInput}
            keyboardType="numeric"
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              const val = Math.max(100, parseAmount(budgetInput) || 0);
              if (!(parseAmount(budgetInput) > 0)) return showToast('Enter a valid amount');
              updateProfile((p) => ({ ...p, monthlyBudget: val }));
              setBudgetModal(false);
              showToast('Monthly budget updated');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Save Budget</Text>
          </TouchableOpacity>
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 3. SAVINGS GOALS
  // =========================================================================
  if (screen === 'goals') {
    const totalSaved = profile.goals.reduce((s, g) => s + g.saved, 0);
    const totalTarget = profile.goals.reduce((s, g) => s + g.target, 0);

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Header
            title="Savings Goals"
            right={
              <TouchableOpacity
                onPress={() => setNewGoalModal(true)}
                style={[styles.pillAction, { backgroundColor: theme.brand }]}
              >
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>+ New</Text>
              </TouchableOpacity>
            }
          />

          <View style={[styles.goalsHero, { backgroundColor: theme.brandDeep }]}>
            <Image
              source={require('../../assets/goals-banner.png')}
              style={styles.goalsBannerImg}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['rgba(9,67,48,0.2)', 'rgba(9,67,48,0.88)']}
              style={StyleSheet.absoluteFill}
            />
            <View style={{ padding: 18 }}>
              <Text style={{ color: '#A7F3D0', fontSize: 12, fontWeight: '700' }}>TOTAL SAVED</Text>
              <Text style={{ color: '#FFF', fontSize: 26, fontWeight: '800', marginTop: 2 }}>
                {fmtMoney(totalSaved)}
              </Text>
              <Text style={{ color: '#D1FAE5', fontSize: 12, marginTop: 2 }}>
                of {fmtMoney(totalTarget)} across {profile.goals.length} goals
              </Text>
            </View>
          </View>

          <View style={[styles.segmentWrap, { backgroundColor: theme.surfaceMuted }]}>
            {(['my', 'suggested'] as const).map((tab) => (
              <TouchableOpacity
                key={tab}
                onPress={() => setGoalsTab(tab)}
                style={[
                  styles.segmentBtn,
                  goalsTab === tab && { backgroundColor: theme.surface },
                ]}
              >
                <Text
                  style={{
                    fontWeight: '700',
                    color: goalsTab === tab ? theme.brand : theme.textSecondary,
                  }}
                >
                  {tab === 'my' ? 'My Goals' : 'Suggested'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {goalsTab === 'my' ? (
            profile.goals.map((g) => {
              const pct = Math.min(100, Math.round((g.saved / Math.max(1, g.target)) * 100));
              return (
                <View key={g.id} style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={[styles.catBadge, { backgroundColor: g.bg }]}>
                      <Ionicons name={g.icon as keyof typeof Ionicons.glyphMap} size={20} color={g.text} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 15, fontWeight: '700', color: theme.textPrimary }}>{g.name}</Text>
                      <Text style={{ fontSize: 12, color: theme.textSecondary }}>
                        {fmtMoney(g.saved)} / {fmtMoney(g.target)} ({pct}%)
                      </Text>
                    </View>
                    <TouchableOpacity
                      onPress={() => {
                        setContribGoalId(g.id);
                        setContribAmt('1000');
                      }}
                      style={[styles.pillAction, { backgroundColor: theme.brandSoft }]}
                    >
                      <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 12 }}>+ Add</Text>
                    </TouchableOpacity>
                  </View>
                  <View style={[styles.progressTrack, { backgroundColor: theme.surfaceMuted, marginTop: 12 }]}>
                    <View style={[styles.progressFill, { width: `${pct}%`, backgroundColor: theme.brand }]} />
                  </View>
                </View>
              );
            })
          ) : (
            SUGGESTED_GOALS.map((sg) => (
              <View key={sg.name} style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <View style={[styles.catBadge, { backgroundColor: sg.bg }]}>
                  <Ionicons name={sg.icon as keyof typeof Ionicons.glyphMap} size={20} color={sg.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{sg.name}</Text>
                  <Text style={{ fontSize: 12, color: theme.textMuted }}>Target {fmtMoney(sg.target)}</Text>
                </View>
                <TouchableOpacity
                  onPress={() => {
                    updateProfile((p) => ({
                      ...p,
                      goals: [
                        ...p.goals,
                        { id: 'g_' + Date.now(), name: sg.name, saved: 0, target: sg.target, icon: sg.icon, bg: sg.bg, text: sg.text },
                      ],
                    }));
                    setGoalsTab('my');
                    showToast(`Added "${sg.name}"`);
                  }}
                  style={[styles.pillAction, { backgroundColor: theme.brandSoft }]}
                >
                  <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 12 }}>Use</Text>
                </TouchableOpacity>
              </View>
            ))
          )}
        </ScrollView>

        <BottomSheetModal visible={newGoalModal} title="New Savings Goal" onClose={() => setNewGoalModal(false)}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Goal Name</Text>
          <TextInput
            value={goalName}
            onChangeText={setGoalName}
            placeholder="e.g. MacBook Air"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Target Amount ({currency.symbol})</Text>
          <TextInput
            value={goalTarget}
            onChangeText={setGoalTarget}
            keyboardType="numeric"
            placeholder="50000"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!goalName.trim()) return showToast('Enter a goal name');
              const tgt = Math.max(100, parseAmount(goalTarget) || 10000);
              if (goalTarget.trim() && !(parseAmount(goalTarget) > 0)) return showToast('Enter a valid amount');
              updateProfile((p) => ({
                ...p,
                goals: [
                  ...p.goals,
                  { id: 'g_' + Date.now(), name: goalName.trim(), saved: 0, target: tgt, icon: 'trophy-outline', bg: '#ECFDF5', text: '#0F7653' },
                ],
              }));
              setGoalName('');
              setGoalTarget('');
              setNewGoalModal(false);
              showToast('Goal created');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Create Goal</Text>
          </TouchableOpacity>
        </BottomSheetModal>

        <BottomSheetModal visible={!!contribGoalId} title="Add Contribution" onClose={() => setContribGoalId(null)}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Amount ({currency.symbol})</Text>
          <TextInput
            value={contribAmt}
            onChangeText={setContribAmt}
            keyboardType="numeric"
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              const amt = parseAmount(contribAmt) || 0;
              if (amt <= 0) return showToast('Enter a valid amount');
              updateProfile((p) => ({
                ...p,
                goals: p.goals.map((g) => (g.id === contribGoalId ? { ...g, saved: g.saved + amt } : g)),
              }));
              setContribGoalId(null);
              showToast(`Added ${fmtMoney(amt)} to goal`);
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Confirm Contribution</Text>
          </TouchableOpacity>
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 4. NET WORTH & LOANS
  // =========================================================================
  if (screen === 'networth') {
    const assetsTotal = profile.assets.reduce((s, a) => s + a.value, 0);
    const loansTotal = profile.loans.reduce((s, l) => s + l.remaining, 0);
    const netWorth = accountsBalance + assetsTotal - loansTotal;

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Header title="Net Worth & Loans" />

          <LinearGradient colors={['#0F7653', '#094330']} style={styles.heroCard}>
            <Text style={{ color: '#A7F3D0', fontSize: 12, fontWeight: '700' }}>ESTIMATED NET WORTH</Text>
            <Text style={{ color: '#FFF', fontSize: 28, fontWeight: '800', marginTop: 4 }}>{fmtMoney(netWorth)}</Text>
            <View style={{ flexDirection: 'row', gap: 16, marginTop: 12 }}>
              <View>
                <Text style={{ color: '#D1FAE5', fontSize: 11 }}>Accounts + Assets</Text>
                <Text style={{ color: '#FFF', fontWeight: '700' }}>{fmtMoney(accountsBalance + assetsTotal)}</Text>
              </View>
              <View>
                <Text style={{ color: '#FECDD3', fontSize: 11 }}>Loans & Debt</Text>
                <Text style={{ color: '#FFF', fontWeight: '700' }}>-{fmtMoney(loansTotal)}</Text>
              </View>
            </View>
          </LinearGradient>

          <View style={styles.sectionRow}>
            <Text style={[styles.sectionHead, { color: theme.textPrimary, marginTop: 0 }]}>Assets</Text>
            <TouchableOpacity onPress={() => setAssetModal(true)}>
              <Text style={{ color: theme.brand, fontWeight: '700' }}>+ Add Asset</Text>
            </TouchableOpacity>
          </View>
          {profile.assets.map((a) => (
            <View key={a.id} style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{a.name}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>{a.category || 'Asset'}</Text>
              </View>
              <Text style={{ fontWeight: '700', color: theme.brand }}>{fmtMoney(a.value)}</Text>
              <TouchableOpacity
                onPress={() => updateProfile((p) => ({ ...p, assets: p.assets.filter((x) => x.id !== a.id) }))}
                style={{ marginLeft: 10 }}
              >
                <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          ))}

          <View style={[styles.sectionRow, { marginTop: 18 }]}>
            <Text style={[styles.sectionHead, { color: theme.textPrimary, marginTop: 0 }]}>Loans & EMIs</Text>
            <TouchableOpacity onPress={() => setLoanModal(true)}>
              <Text style={{ color: theme.danger, fontWeight: '700' }}>+ Add Loan</Text>
            </TouchableOpacity>
          </View>
          {profile.loans.map((l) => (
            <View key={l.id} style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{l.name}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>EMI: {fmtMoney(l.emi)}/mo</Text>
              </View>
              <Text style={{ fontWeight: '700', color: theme.danger }}>{fmtMoney(l.remaining)}</Text>
              <TouchableOpacity
                onPress={() => updateProfile((p) => ({ ...p, loans: p.loans.filter((x) => x.id !== l.id) }))}
                style={{ marginLeft: 10 }}
              >
                <Ionicons name="trash-outline" size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        <BottomSheetModal visible={assetModal} title="Add Asset" onClose={() => setAssetModal(false)}>
          <TextInput
            value={assetName}
            onChangeText={setAssetName}
            placeholder="Asset name (e.g. Mutual Funds, Gold)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={assetVal}
            onChangeText={setAssetVal}
            keyboardType="numeric"
            placeholder="Current value"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!assetName.trim()) return;
              if (assetVal.trim() && Number.isNaN(parseAmount(assetVal))) return showToast('Enter a valid amount');
              updateProfile((p) => ({
                ...p,
                assets: [...p.assets, { id: 'as_' + Date.now(), name: assetName.trim(), value: parseAmount(assetVal) || 0, category: 'Investment' }],
              }));
              setAssetName('');
              setAssetVal('');
              setAssetModal(false);
              showToast('Asset added');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Save Asset</Text>
          </TouchableOpacity>
        </BottomSheetModal>

        <BottomSheetModal visible={loanModal} title="Add Loan" onClose={() => setLoanModal(false)}>
          <TextInput
            value={loanName}
            onChangeText={setLoanName}
            placeholder="Loan name (e.g. Education Loan)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={loanRem}
            onChangeText={setLoanRem}
            keyboardType="numeric"
            placeholder="Remaining principal"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={loanEmi}
            onChangeText={setLoanEmi}
            keyboardType="numeric"
            placeholder="Monthly EMI"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!loanName.trim()) return;
              if (loanEmi.trim() && Number.isNaN(parseAmount(loanEmi))) return showToast('Enter a valid EMI');
              if (loanRem.trim() && Number.isNaN(parseAmount(loanRem))) return showToast('Enter a valid amount');
              updateProfile((p) => ({
                ...p,
                loans: [...p.loans, { id: 'ln_' + Date.now(), name: loanName.trim(), remaining: parseAmount(loanRem) || 0, emi: parseAmount(loanEmi) || 0 }],
              }));
              setLoanName('');
              setLoanRem('');
              setLoanEmi('');
              setLoanModal(false);
              showToast('Loan added');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Save Loan</Text>
          </TouchableOpacity>
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 5. SPLIT BILL
  // =========================================================================
  if (screen === 'split') {
    const base = parseAmount(splitTotal) || 0;
    const tip = splitTip.trim() ? parseAmount(splitTip) : 0;
    const tipPct = tip >= 0 ? tip : 0;
    const people = Math.max(1, parseInt(splitPeople, 10) || 1);
    const splitValid = base > 0 && tip >= 0 && /^\s*[1-9]\d*\s*$/.test(splitPeople);
    const grand = base + (base * tipPct) / 100;
    const perPerson = grand / people;

    return (
      <ScrollView style={[styles.container, { backgroundColor: theme.bg }]} contentContainerStyle={{ padding: 16 }}>
        <Header title="Split Bill" />
        <LinearGradient colors={['#0F7653', '#094330']} style={styles.heroCard}>
          <Text style={{ color: '#A7F3D0', fontSize: 12, fontWeight: '700' }}>EACH PERSON PAYS</Text>
          <Text style={{ color: '#FFF', fontSize: 32, fontWeight: '800', marginTop: 4 }}>{fmtMoney(perPerson)}</Text>
          <Text style={{ color: '#D1FAE5', fontSize: 12, marginTop: 4 }}>
            Total with tip: {fmtMoney(grand)} ({people} people)
          </Text>
        </LinearGradient>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Total Bill ({currency.symbol})</Text>
          <TextInput
            value={splitTotal}
            onChangeText={setSplitTotal}
            keyboardType="numeric"
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Tip (%)</Text>
          <TextInput
            value={splitTip}
            onChangeText={setSplitTip}
            keyboardType="numeric"
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Number of People</Text>
          <TextInput
            value={splitPeople}
            onChangeText={setSplitPeople}
            keyboardType="numeric"
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!splitValid || !(perPerson > 0)) return showToast('Enter a valid bill, tip and number of people');
              const defAcc = profile.accounts.find((a) => !a.archived)?.id || profile.accounts[0]?.id || 'acc-bank';
              updateProfile((p) => ({
                ...p,
                transactions: [
                  {
                    id: 'tx_' + Date.now(),
                    title: `Split Bill (${people} ways)`,
                    category: 'Food',
                    type: 'expense',
                    // the bill is typed in the profile currency; store it in the account's
                    amount: convert(
                      Math.round(perPerson * 100) / 100,
                      currency.rateToINR,
                      (CURRENCIES.find((c) => c.code === curOf(defAcc)) || currency).rateToINR
                    ),
                    accountId: defAcc,
                    description: `Total ${fmtMoney(grand)} split by ${people}`,
                    date: todayISO(),
                    time: nowTime(),
                    attachmentName: '',
                    labels: ['Split'],
                  },
                  ...p.transactions,
                ],
              }));
              showToast('Logged your share as expense');
              navigate('home');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Log My Share ({fmtMoney(perPerson)})</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // =========================================================================
  // 6. LEND & BORROW
  // =========================================================================
  if (screen === 'lendborrow') {
    const lentOpen = profile.lendBorrow.filter((x) => x.kind === 'lent' && !x.settled).reduce((s, x) => s + x.amount, 0);
    const borrowedOpen = profile.lendBorrow.filter((x) => x.kind === 'borrowed' && !x.settled).reduce((s, x) => s + x.amount, 0);

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Header
            title="Lend & Borrow"
            right={
              <TouchableOpacity onPress={() => setLbModal(true)} style={[styles.pillAction, { backgroundColor: theme.brand }]}>
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>+ Add</Text>
              </TouchableOpacity>
            }
          />
          <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            <View style={[styles.statBox, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>OWED TO YOU</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: theme.brand, marginTop: 2 }}>{fmtMoney(lentOpen)}</Text>
            </View>
            <View style={[styles.statBox, { backgroundColor: theme.dangerSoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.danger }}>YOU OWE</Text>
              <Text style={{ fontSize: 18, fontWeight: '800', color: theme.danger, marginTop: 2 }}>{fmtMoney(borrowedOpen)}</Text>
            </View>
          </View>

          {profile.lendBorrow.map((item) => (
            <View key={item.id} style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border, opacity: item.settled ? 0.6 : 1 }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary, textDecorationLine: item.settled ? 'line-through' : 'none' }}>
                  {item.person}
                </Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {item.kind === 'lent' ? 'You lent' : 'You borrowed'} · {item.note || 'IOU'}
                </Text>
              </View>
              <Text style={{ fontWeight: '800', color: item.kind === 'lent' ? theme.brand : theme.danger, marginRight: 10 }}>
                {fmtMoney(item.amount)}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  updateProfile((p) => ({
                    ...p,
                    lendBorrow: p.lendBorrow.map((x) => (x.id === item.id ? { ...x, settled: !x.settled } : x)),
                  }))
                }
                style={[styles.pillAction, { backgroundColor: item.settled ? theme.surfaceMuted : theme.brandSoft }]}
              >
                <Text style={{ fontSize: 11, fontWeight: '700', color: item.settled ? theme.textMuted : theme.brand }}>
                  {item.settled ? 'Settled' : 'Settle'}
                </Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        <BottomSheetModal visible={lbModal} title="Add IOU Entry" onClose={() => setLbModal(false)}>
          <View style={[styles.segmentWrap, { backgroundColor: theme.surfaceMuted, marginBottom: 12 }]}>
            {(['lent', 'borrowed'] as const).map((k) => (
              <TouchableOpacity
                key={k}
                onPress={() => setLbKind(k)}
                style={[styles.segmentBtn, lbKind === k && { backgroundColor: theme.surface }]}
              >
                <Text style={{ fontWeight: '700', color: lbKind === k ? theme.brand : theme.textSecondary }}>
                  {k === 'lent' ? 'I Lent' : 'I Borrowed'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
          <TextInput
            value={lbPerson}
            onChangeText={setLbPerson}
            placeholder="Person name"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={lbAmt}
            onChangeText={setLbAmt}
            keyboardType="numeric"
            placeholder="Amount"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={lbNote}
            onChangeText={setLbNote}
            placeholder="Note (optional)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!lbPerson.trim()) return;
              if (lbAmt.trim() && Number.isNaN(parseAmount(lbAmt))) return showToast('Enter a valid amount');
              updateProfile((p) => ({
                ...p,
                lendBorrow: [
                  { id: 'lb_' + Date.now(), person: lbPerson.trim(), amount: parseAmount(lbAmt) || 0, kind: lbKind, note: lbNote.trim(), settled: false },
                  ...p.lendBorrow,
                ],
              }));
              setLbPerson('');
              setLbAmt('');
              setLbNote('');
              setLbModal(false);
              showToast('IOU recorded');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Save Entry</Text>
          </TouchableOpacity>
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 7. RECURRING BILLS
  // =========================================================================
  if (screen === 'recurring') {
    const monthlySum = profile.recurring
      .filter((r) => (r.type || 'expense') === 'expense' && r.category !== 'Transfer')
      .reduce((s, r) => s + toMain(r.amount, r.accountId), 0);
    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Header
            title="Recurring Bills"
            right={
              <TouchableOpacity onPress={() => setRecModal(true)} style={[styles.pillAction, { backgroundColor: theme.brand }]}>
                <Text style={{ color: '#FFF', fontWeight: '700', fontSize: 12 }}>+ Add</Text>
              </TouchableOpacity>
            }
          />
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.labelSmall, { color: theme.textMuted }]}>TOTAL RECURRING COMMITMENTS</Text>
            <Text style={[styles.bigNum, { color: theme.textPrimary }]}>{fmtMoney(monthlySum)}</Text>
          </View>
          {profile.recurring.map((r) => (
            <View key={r.id} style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{r.title}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {r.cycle} · {getAccountById(r.accountId).name}
                </Text>
              </View>
              <Text style={{ fontWeight: '700', color: theme.textPrimary, marginRight: 10 }}>{fmtMoney(r.amount, curOf(r.accountId))}</Text>
              <TouchableOpacity
                onPress={() => {
                  const problem = logSaved(r, `Recurring (${r.cycle})`, ['Recurring']);
                  showToast(problem || `Logged ${r.title}`);
                }}
                style={[styles.pillAction, { backgroundColor: theme.brandSoft }]}
              >
                <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 11 }}>Log Now</Text>
              </TouchableOpacity>
            </View>
          ))}
        </ScrollView>

        <BottomSheetModal visible={recModal} title="Add Recurring Bill" onClose={() => setRecModal(false)}>
          <TextInput
            value={recTitle}
            onChangeText={setRecTitle}
            placeholder="Bill title (e.g. Wi-Fi, Rent)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={recAmt}
            onChangeText={setRecAmt}
            keyboardType="numeric"
            placeholder={`Amount (${curOf(profile.accounts.find((a) => !a.archived)?.id || '')})`}
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TextInput
            value={recCycle}
            onChangeText={setRecCycle}
            placeholder="Cycle (Monthly / Weekly / Yearly)"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              if (!recTitle.trim()) return;
              if (recAmt.trim() && Number.isNaN(parseAmount(recAmt))) return showToast('Enter a valid amount');
              updateProfile((p) => ({
                ...p,
                recurring: [
                  ...p.recurring,
                  {
                    id: 'rec_' + Date.now(),
                    title: recTitle.trim(),
                    amount: parseAmount(recAmt) || 0,
                    category: 'Bills',
                    accountId: p.accounts.find((a) => !a.archived)?.id || profile.accounts[0]?.id || 'acc-bank',
                    cycle: recCycle.trim() || 'Monthly',
                  },
                ],
              }));
              setRecTitle('');
              setRecAmt('');
              setRecModal(false);
              showToast('Recurring bill added');
            }}
            style={[styles.primaryBtn, { backgroundColor: theme.brand }]}
          >
            <Text style={styles.primaryBtnText}>Save Bill</Text>
          </TouchableOpacity>
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 8. CURRENCY CONVERTER
  // =========================================================================
  if (screen === 'converter') {
    const fromMeta = CURRENCIES.find((c) => c.code === convFrom) || CURRENCIES[0];
    const toMeta = CURRENCIES.find((c) => c.code === convTo) || CURRENCIES[1];
    const numAmt = parseAmount(convAmt) || 0;
    const converted = (numAmt * fromMeta.rateToINR) / toMeta.rateToINR;

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Header title="Currency Converter" />
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Amount</Text>
            <TextInput
              value={convAmt}
              onChangeText={setConvAmt}
              keyboardType="numeric"
              style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border, fontSize: 20, fontWeight: '700' }]}
            />

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginVertical: 10 }}>
              <TouchableOpacity
                onPress={() => setConvPickerSide('from')}
                style={[styles.pickerBtn, { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.border }]}
              >
                <Text style={{ fontWeight: '800', color: theme.textPrimary }}>
                  {fromMeta.symbol} {fromMeta.code}
                </Text>
                <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => {
                  setConvFrom(convTo);
                  setConvTo(convFrom);
                }}
                style={[styles.swapBtn, { backgroundColor: theme.brandSoft }]}
              >
                <Ionicons name="swap-horizontal" size={20} color={theme.brand} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setConvPickerSide('to')}
                style={[styles.pickerBtn, { flex: 1, backgroundColor: theme.inputBg, borderColor: theme.border }]}
              >
                <Text style={{ fontWeight: '800', color: theme.textPrimary }}>
                  {toMeta.symbol} {toMeta.code}
                </Text>
                <Ionicons name="chevron-down" size={16} color={theme.textMuted} />
              </TouchableOpacity>
            </View>

            <View style={[styles.convResult, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 12, color: theme.brand, fontWeight: '700' }}>CONVERTED AMOUNT</Text>
              <Text style={{ fontSize: 28, fontWeight: '800', color: theme.brandDark, marginTop: 4 }}>
                {toMeta.symbol}
                {converted.toLocaleString(undefined, { maximumFractionDigits: 2 })}
              </Text>
              <Text style={{ fontSize: 12, color: theme.textSecondary, marginTop: 4 }}>
                1 {fromMeta.code} ≈ {(fromMeta.rateToINR / toMeta.rateToINR).toFixed(4)} {toMeta.code}
              </Text>
            </View>
          </View>
        </ScrollView>

        <BottomSheetModal
          visible={!!convPickerSide}
          title="Select Currency"
          onClose={() => setConvPickerSide(null)}
        >
          {CURRENCIES.map((c) => (
            <TouchableOpacity
              key={c.code}
              onPress={() => {
                if (convPickerSide === 'from') setConvFrom(c.code);
                if (convPickerSide === 'to') setConvTo(c.code);
                setConvPickerSide(null);
              }}
              style={[styles.sheetRow, { borderBottomColor: theme.border }]}
            >
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
                {c.symbol} {c.name} ({c.code})
              </Text>
            </TouchableOpacity>
          ))}
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 9. RECEIPTS VAULT
  // =========================================================================
  if (screen === 'receipts') {
    const withReceipts = profile.transactions.filter((t) => !!t.attachmentName);
    return (
      <ScrollView style={[styles.container, { backgroundColor: theme.bg }]} contentContainerStyle={{ padding: 16 }}>
        <Header title="Receipts Vault" />
        {withReceipts.length === 0 ? (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, alignItems: 'center', paddingVertical: 32 }]}>
            <Ionicons name="receipt-outline" size={38} color={theme.textMuted} />
            <Text style={{ fontWeight: '700', color: theme.textPrimary, marginTop: 10 }}>No receipts attached yet</Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 4, textAlign: 'center' }}>
              Attach a photo or PDF when adding a transaction to see it here.
            </Text>
          </View>
        ) : (
          withReceipts.map((tx) => (
            <TouchableOpacity
              key={tx.id}
              onPress={() => onSelectTx(tx)}
              style={[styles.rowCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={[styles.catBadge, { backgroundColor: theme.brandSoft }]}>
                <Ionicons name="document-attach-outline" size={20} color={theme.brand} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{tx.attachmentName}</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>
                  {tx.title} · {tx.date}
                </Text>
              </View>
              <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{fmtMoney(tx.amount, curOf(tx.accountId))}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    );
  }

  // =========================================================================
  // 10. DATA & BACKUP
  // =========================================================================
  if (screen === 'backup') {
    const shareBackup = async (contents: string) => {
      try {
        const uri = `${FileSystem.documentDirectory}finora-backup-${Date.now()}.json`;
        await FileSystem.writeAsStringAsync(uri, contents);
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export Finora Backup' });
        } else {
          showToast('Backup saved locally');
        }
      } catch {
        showToast('Could not export backup');
      }
    };

    const exportJson = () => {
      if (root.backupSettings.encrypt) return setPassModal(true);
      shareBackup(JSON.stringify(root, null, 2));
    };

    const exportEncrypted = async () => {
      if (busy) return;
      if (pass.length < MIN_PASSPHRASE) return showToast(`Use at least ${MIN_PASSPHRASE} characters`);
      if (pass !== passAgain) return showToast('Passphrases do not match');
      setBusy(true);
      try {
        const contents = await encryptBackup(JSON.stringify(root), pass);
        setPassModal(false);
        setPass('');
        setPassAgain('');
        await shareBackup(contents);
      } catch {
        showToast('Could not encrypt backup');
      }
      setBusy(false);
    };

    const restoreJson = async () => {
      if (busy) return;
      if (root.backupSettings.deviceAuth && !(await confirmDevice('Restore backup'))) return;
      setBusy(true);
      let json = restoreJsonText;
      try {
        if (isEncryptedBackup(json)) json = await decryptBackup(json, restorePass);
      } catch {
        setBusy(false);
        return showToast('Wrong passphrase or damaged backup');
      }
      const ok = await importBackupJson(json);
      setBusy(false);
      if (!ok) return showToast('Backup not restored. Your data is unchanged.');
      setRestoreJsonText('');
      setRestorePass('');
      setRestoreJsonModal(false);
      showToast('Backup restored successfully');
    };

    const handleImportCsv = () => {
      const { items, skipped } = readCsv(csvText, todayISO());
      const fallback = profile.accounts.find((a) => !a.archived) || profile.accounts[0];
      const byName = (name: string) => profile.accounts.find((a) => !a.archived && a.name.toLowerCase() === name.toLowerCase());
      const rate = (code: string) => CURRENCIES.find((c) => c.code === code)?.rateToINR;
      const added: Transaction[] = [];
      let missed = skipped;
      items.forEach((row, idx) => {
        const from = byName(row.account);
        const to = byName(row.toAccount);
        // A transfer needs both of its accounts; other rows can go to the default one
        if (row.type === 'transfer' && (!from || !to || from.id === to.id)) return void missed++;
        const acc = from || fallback;
        const source = rate(row.currency);
        const target = rate(curOf(acc.id));
        added.push({
          id: `tx_csv_${Date.now()}_${idx}`,
          title: row.title,
          category: row.category,
          type: row.type,
          amount: source && target ? convert(row.amount, source, target) : row.amount,
          accountId: acc.id,
          toAccountId: row.type === 'transfer' ? to!.id : null,
          description: row.description,
          date: row.date,
          time: row.time,
          attachmentName: '',
          labels: row.labels,
        });
      });
      if (added.length === 0) return showToast('No valid rows found (Title,Amount,Category,Date)');
      updateProfile((p) => ({ ...p, transactions: [...added, ...p.transactions] }));
      setCsvText('');
      setCsvImportModal(false);
      showToast(`Imported ${added.length} transactions${missed ? `, skipped ${missed}` : ''}`);
    };

    return (
      <View style={[styles.container, { backgroundColor: theme.bg }]}>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
          <Header title="Data & Backup" />

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionHead, { color: theme.textPrimary, marginTop: 0 }]}>Backup & Restore</Text>
            <TouchableOpacity onPress={exportJson} style={[styles.actionRow, { borderBottomColor: theme.border }]}>
              <Ionicons name="download-outline" size={20} color={theme.brand} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Export JSON Backup</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Save all profiles, accounts & transactions</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setRestoreJsonModal(true)} style={[styles.actionRow, { borderBottomColor: theme.border }]}>
              <Ionicons name="cloud-download-outline" size={20} color={theme.brand} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Restore from JSON</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Paste exported JSON backup content</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={async () => {
                if (root.backupSettings.deviceAuth && !(await confirmDevice('Restore recovery copy'))) return;
                const ok = await restoreRecovery();
                showToast(ok ? 'Restored automatic recovery snapshot' : 'No recovery snapshot available');
              }}
              style={[styles.actionRow, { borderBottomColor: theme.border }]}
            >
              <Ionicons name="refresh-outline" size={20} color={theme.brand} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Restore Automatic Recovery</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Roll back to last local recovery snapshot</Text>
              </View>
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setCsvImportModal(true)} style={[styles.actionRow, { borderBottomWidth: 0 }]}>
              <Ionicons name="document-text-outline" size={20} color={theme.brand} />
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Import CSV Rows</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Format: Title,Amount,Category,YYYY-MM-DD</Text>
              </View>
            </TouchableOpacity>
          </View>

          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.sectionHead, { color: theme.textPrimary, marginTop: 0 }]}>Backup Security</Text>
            <View style={[styles.switchRow, { borderBottomColor: theme.border }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Encrypt Backups</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Protect exported snapshots</Text>
              </View>
              <Switch
                value={root.backupSettings.encrypt}
                onValueChange={(v) => updateRoot((r) => ({ ...r, backupSettings: { ...r.backupSettings, encrypt: v } }))}
                trackColor={{ true: theme.brand }}
              />
            </View>
            <View style={[styles.switchRow, { borderBottomWidth: 0 }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontWeight: '700', color: theme.textPrimary }}>Require Device Auth</Text>
                <Text style={{ fontSize: 12, color: theme.textMuted }}>Ask biometrics before restoring</Text>
              </View>
              <Switch
                value={root.backupSettings.deviceAuth}
                onValueChange={async (v) => {
                  if (!v && !(await confirmDevice('Turn off restore protection'))) return;
                  updateRoot((r) => ({ ...r, backupSettings: { ...r.backupSettings, deviceAuth: v } }));
                }}
                trackColor={{ true: theme.brand }}
              />
            </View>
          </View>

          <TouchableOpacity
            onPress={() =>
              Alert.alert('Clear all data?', 'This will reset all local Finora profiles and transactions.', [
                { text: 'Cancel', style: 'cancel' },
                {
                  text: 'Reset',
                  style: 'destructive',
                  onPress: async () => {
                    const ok = await clearAllData();
                    showToast(ok ? 'Data reset to defaults' : 'Could not save a recovery copy, so nothing was cleared');
                  },
                },
              ])
            }
            style={[styles.dangerBtn, { backgroundColor: theme.dangerSoft }]}
          >
            <Ionicons name="trash-outline" size={18} color={theme.danger} />
            <Text style={{ color: theme.danger, fontWeight: '700' }}>Clear All Local Data</Text>
          </TouchableOpacity>
        </ScrollView>

        <BottomSheetModal visible={passModal} title="Encrypt Backup" onClose={() => { setPassModal(false); setPass(''); setPassAgain(''); }}>
          <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>
            You need this passphrase to restore. It can't be recovered if you forget it.
          </Text>
          <TextInput value={pass} onChangeText={setPass} secureTextEntry autoCapitalize="none" placeholder="Passphrase" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]} />
          <TextInput value={passAgain} onChangeText={setPassAgain} secureTextEntry autoCapitalize="none" placeholder="Repeat passphrase" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]} />
          <TouchableOpacity onPress={exportEncrypted} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
            <Text style={styles.primaryBtnText}>{busy ? 'Encrypting…' : 'Encrypt & Export'}</Text>
          </TouchableOpacity>
        </BottomSheetModal>

        <BottomSheetModal visible={restoreJsonModal} title="Restore JSON Backup" onClose={() => { setRestoreJsonModal(false); setRestorePass(''); }}>
          <TextInput
            value={restoreJsonText}
            onChangeText={setRestoreJsonText}
            multiline
            numberOfLines={6}
            placeholder="Paste Finora backup JSON here..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { height: 120, textAlignVertical: 'top', backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          {isEncryptedBackup(restoreJsonText) && (
            <TextInput value={restorePass} onChangeText={setRestorePass} secureTextEntry autoCapitalize="none" placeholder="Backup passphrase" placeholderTextColor={theme.textMuted} style={[styles.input, { backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]} />
          )}
          <TouchableOpacity onPress={restoreJson} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
            <Text style={styles.primaryBtnText}>{busy ? 'Working…' : 'Restore Now'}</Text>
          </TouchableOpacity>
        </BottomSheetModal>

        <BottomSheetModal visible={csvImportModal} title="Import CSV" onClose={() => setCsvImportModal(false)}>
          <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 8 }}>
            Paste a Finora CSV export, or lines of Title,Amount,Category,YYYY-MM-DD
          </Text>
          <TextInput
            value={csvText}
            onChangeText={setCsvText}
            multiline
            numberOfLines={6}
            placeholder="Coffee,180,Food,2026-12-31"
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { height: 120, textAlignVertical: 'top', backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity onPress={handleImportCsv} style={[styles.primaryBtn, { backgroundColor: theme.brand }]}>
            <Text style={styles.primaryBtnText}>Import Rows</Text>
          </TouchableOpacity>
        </BottomSheetModal>
      </View>
    );
  }

  // =========================================================================
  // 11. SETTINGS (100% HTML DEMO PARITY — NO PRO SYSTEM, SHAPED ICON BADGES)
  // =========================================================================
  const appVersion = Constants.expoConfig?.version || '2.0.0';
  const buildNumber = String(Constants.expoConfig?.android?.versionCode || 20000);
  const ambientInfo = resolveAmbientEffect(phase2.ambient);
  const rowBadgeRadius = badgeRadiusFor(phase2.iconStyle.shape, 36);

  const SettingsNavRow = ({
    icon,
    title,
    sub,
    target,
    badge,
    onPress,
    last = false,
  }: {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    sub: string;
    target?: ScreenName;
    badge?: string;
    onPress?: () => void;
    last?: boolean;
  }) => (
    <TouchableOpacity
      onPress={onPress || (() => target && navigate(target))}
      style={[
        styles.actionRow,
        { paddingHorizontal: 14 },
        last ? { borderBottomWidth: 0 } : { borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
      ]}
      activeOpacity={0.78}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: rowBadgeRadius,
          backgroundColor: theme.brandSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={18} color={theme.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>{title}</Text>
          {!!badge && (
            <View style={{ paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6, backgroundColor: theme.brandSoft }}>
              <Text style={{ fontSize: 9.5, fontWeight: '800', color: theme.brand }}>{badge}</Text>
            </View>
          )}
        </View>
        <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }} numberOfLines={1}>
          {sub}
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
    </TouchableOpacity>
  );

  const SectionLabel = ({ text }: { text: string }) => (
    <Text
      style={{
        fontSize: 12,
        fontWeight: '800',
        color: theme.textMuted,
        marginBottom: 8,
        marginTop: 6,
        marginLeft: 4,
        letterSpacing: 0.2,
      }}
    >
      {text}
    </Text>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <Header title="Settings" />

        {/* Profile Summary Card */}
        <TouchableOpacity
          onPress={() => (onOpenProfile ? onOpenProfile() : setCurrencySheet(true))}
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: cardRadius,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              padding: 14,
            },
          ]}
          activeOpacity={0.85}
        >
          <LinearGradient
            colors={[theme.brand, theme.brandDark || '#0A5C40']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
              {profile.name.slice(0, 2).toUpperCase()}
            </Text>
          </LinearGradient>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>{profile.name}</Text>
            <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 1 }}>
              Currency: {currency.code} · {phase2.formats.language}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </TouchableOpacity>

        {/* 1. Appearance & Customization */}
        <SectionLabel text="Appearance & Customization" />
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: cardRadius,
              padding: 0,
              overflow: 'hidden',
            },
          ]}
        >
          <SettingsNavRow
            icon="color-palette-outline"
            title="Customize"
            sub="Theme, colors, corners, AMOLED black & 48 app icons"
            target="customize"
          />
          <SettingsNavRow
            icon="snow-outline"
            title="Seasons, Festivals & Weather"
            sub={phase2.ambient.enabled ? `${ambientInfo.emoji} ${ambientInfo.subtitle}` : 'Ambient animations off'}
            target="seasons-festivals"
          />
          <SettingsNavRow
            icon="apps-outline"
            title="Widgets"
            sub={`${Object.values(phase2.addedWidgets).filter(Boolean).length} of 10 Home Screen widgets active`}
            target="widgets-gallery"
          />
          <SettingsNavRow
            icon="sparkles-outline"
            title="Formats & Suggestions"
            sub={`${phase2.formats.language} · ${phase2.formats.shortAmounts ? 'Short amounts' : 'Full amounts'} · Autofill`}
            target="formats"
          />
          <SettingsNavRow
            icon="menu-outline"
            title="Navigation Bar"
            sub={phase2.navBar.customEnabled ? `${phase2.navBar.style} · ${phase2.navBar.destinations.length} tabs` : 'Default Material You bar'}
            target="nav-bar"
          />
          <SettingsNavRow
            icon="home-outline"
            title="Home Layout"
            sub={`${phase2.homeLayout.balanceStyle} balance · ${phase2.homeLayout.overviewStyle} overview`}
            target="home-layout"
          />
          <SettingsNavRow
            icon="flash-outline"
            title="Profile Shortcuts"
            sub={`${phase2.profileShortcuts.length} active shortcuts in Profile menu`}
            target="profile-shortcuts"
          />
          <SettingsNavRow
            icon="shapes-outline"
            title="Icons & Visuals"
            sub={`${phase2.iconStyle.shape} · ${phase2.iconStyle.filled ? 'Filled' : 'Outlined'} · W${phase2.iconStyle.weight}`}
            target="icon-style"
          />
          <SettingsNavRow
            icon="list-outline"
            title="Transaction Row Layout"
            sub={phase2.txRowLayout.compactRows ? 'Compact rows · metadata chips' : 'Standard rows · metadata chips'}
            target="tx-row-layout"
          />
          <SettingsNavRow
            icon="reorder-three-outline"
            title="Reorder Accounts"
            sub={`${profile.accounts.filter((a) => !a.archived).length} active accounts`}
            target="reorder-accounts"
            last
          />
        </View>

        {/* 2. Money & Tools */}
        <SectionLabel text="Money & Tools" />
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: cardRadius,
              padding: 0,
              overflow: 'hidden',
            },
          ]}
        >
          <SettingsNavRow
            icon="cash-outline"
            title="Default Currency"
            sub={`${currency.name} (${currency.code})`}
            onPress={() => setCurrencySheet(true)}
          />
          <SettingsNavRow
            icon="calendar-outline"
            title="Payday Cycle"
            sub={paydayLabel(paydayId(profile.paydayMode))}
            onPress={() => setPaydaySheet(true)}
          />
          <SettingsNavRow
            icon="pricetags-outline"
            title="Manage Labels"
            sub={`${profile.labels.length} tags configured`}
            onPress={() => setLabelsSheet(true)}
          />
          <SettingsNavRow
            icon="swap-horizontal-outline"
            title="Exchange Rates"
            sub={`${phase2.exchangeRates.length} custom currency pairs`}
            target="exchange-rates"
          />
          <SettingsNavRow
            icon="desktop-outline"
            title="Desktop Web Companion"
            sub="Manage transactions from your browser over Wi-Fi"
            badge="Beta"
            target="web-companion"
            last
          />
        </View>

        {/* 3. Security, Backup & Privacy */}
        <SectionLabel text="Security, Backup & Privacy" />
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: cardRadius,
              padding: 0,
              overflow: 'hidden',
            },
          ]}
        >
          <SettingsNavRow
            icon="lock-closed-outline"
            title="Security & Reminders"
            sub={`PIN ${phase2.security.pinEnabled ? 'On' : 'Off'} · ${phase2.security.reminderLead}`}
            target="security-reminders"
          />
          <SettingsNavRow
            icon="cloud-upload-outline"
            title="Data & Backup"
            sub="Encrypted snapshots, JSON export, CSV & recovery"
            target="backup"
          />
          <View
            style={[
              styles.switchRow,
              { paddingHorizontal: 14, borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>Daily Reminder</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Evening nudge to log expenses</Text>
            </View>
            <Switch
              value={root.prefs.dailyReminder}
              onValueChange={(v) => updateRoot((r) => ({ ...r, prefs: { ...r.prefs, dailyReminder: v } }))}
              trackColor={{ true: theme.brand }}
            />
          </View>
          <View style={[styles.switchRow, { paddingHorizontal: 14, borderBottomWidth: 0 }]}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>App Lock</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>Lock Finora when backgrounded</Text>
            </View>
            <Switch
              value={root.prefs.appLock}
              onValueChange={async (v) => {
                if (v && !(await hasDeviceLock())) return showToast('Set up a screen lock on your phone first');
                if (!(await confirmDevice(v ? 'Turn on App Lock' : 'Turn off App Lock'))) return;
                updateRoot((r) => ({ ...r, prefs: { ...r.prefs, appLock: v } }));
              }}
              trackColor={{ true: theme.brand }}
            />
          </View>
        </View>

        {/* 4. Labs, Support & Community */}
        <SectionLabel text="Labs, Support & Community" />
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: cardRadius,
              padding: 0,
              overflow: 'hidden',
            },
          ]}
        >
          <SettingsNavRow
            icon="flask-outline"
            title="Finora Labs"
            sub="Widget privacy mask & background opacity"
            badge="Beta"
            target="labs"
          />
          <SettingsNavRow
            icon="cloud-download-outline"
            title={checkingUpdate ? 'Checking for updates...' : 'Check for Updates'}
            sub="SSE Differential Updater"
            onPress={async () => {
              setCheckingUpdate(true);
              const res = await checkForUpdates();
              setCheckingUpdate(false);
              if (res) showToast(`Update v${res.version} available!`);
              else showToast('Finora is up to date');
            }}
          />
          <SettingsNavRow
            icon="chatbubble-ellipses-outline"
            title="Feedback & Beta"
            sub="Help shape Finora or join beta testing"
            target="feedback-beta"
          />
          <SettingsNavRow
            icon="share-social-outline"
            title="Share Finora"
            sub="Invite friends to track finances privately"
            onPress={() => Share.share({ message: 'Manage your finances cleanly offline with Finora!' })}
          />
          <SettingsNavRow
            icon="grid-outline"
            title="More SSE Apps"
            sub="FocusFlow, SSE Vault, SSE To-Do, SSE Connect"
            target="more-apps"
            last
          />
        </View>

        {/* 5. About, Changelog & Legal (Dedicated In-App Pages) */}
        <SectionLabel text="About & Legal" />
        <View
          style={[
            styles.card,
            {
              backgroundColor: theme.surface,
              borderColor: theme.border,
              borderRadius: cardRadius,
              padding: 0,
              overflow: 'hidden',
            },
          ]}
        >
          <SettingsNavRow
            icon="sparkles-outline"
            title="Changelog"
            sub="Release history & Phase 2 highlights"
            target="changelog"
          />
          <SettingsNavRow
            icon="shield-checkmark-outline"
            title="Privacy Policy"
            sub="100% local-first privacy commitment"
            target="privacy-policy"
          />
          <SettingsNavRow
            icon="document-text-outline"
            title="Legal & Info"
            sub="Terms of Use & Open-Source Licenses"
            target="legal-info"
          />
          <View
            style={[
              styles.actionRow,
              { paddingHorizontal: 14, borderBottomColor: theme.border, borderBottomWidth: StyleSheet.hairlineWidth },
            ]}
          >
            <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>Version</Text>
            <Text style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: '700' }}>v{appVersion}</Text>
          </View>
          <View style={[styles.actionRow, { paddingHorizontal: 14, borderBottomWidth: 0 }]}>
            <Text style={{ flex: 1, fontSize: 13.5, fontWeight: '700', color: theme.textPrimary }}>Build Number</Text>
            <Text style={{ fontSize: 12.5, color: theme.textMuted, fontWeight: '700' }}>{buildNumber}</Text>
          </View>
        </View>
      </ScrollView>

      <BottomSheetModal visible={currencySheet} title="Select Default Currency" onClose={() => setCurrencySheet(false)}>
        {CURRENCIES.map((c) => (
          <TouchableOpacity
            key={c.code}
            onPress={() => {
              setCurrency(c.code);
              setCurrencySheet(false);
              showToast(`Currency set to ${c.code}`);
            }}
            style={[styles.sheetRow, { borderBottomColor: theme.border }]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>
              {c.symbol} {c.name} ({c.code})
            </Text>
            {profile.currencyCode === c.code && <Ionicons name="checkmark" size={20} color={theme.brand} />}
          </TouchableOpacity>
        ))}
      </BottomSheetModal>

      <BottomSheetModal visible={paydaySheet} title="Select Payday Cycle" onClose={() => setPaydaySheet(false)}>
        <PaydayPicker
          value={profile.paydayMode}
          onPick={(m) => {
            updateProfile((p) => ({ ...p, paydayMode: m }));
            setPaydaySheet(false);
            showToast('Payday cycle updated');
          }}
        />
      </BottomSheetModal>

      <BottomSheetModal visible={labelsSheet} title="Manage Labels" onClose={() => setLabelsSheet(false)}>
        <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
          <TextInput
            value={newLabelText}
            onChangeText={setNewLabelText}
            placeholder="New label name..."
            placeholderTextColor={theme.textMuted}
            style={[styles.input, { flex: 1, marginBottom: 0, backgroundColor: theme.inputBg, color: theme.textPrimary, borderColor: theme.border }]}
          />
          <TouchableOpacity
            onPress={() => {
              const t = newLabelText.trim();
              if (!t) return;
              if (!profile.labels.includes(t)) {
                updateProfile((p) => ({ ...p, labels: [...p.labels, t] }));
              }
              setNewLabelText('');
            }}
            style={[styles.pillAction, { backgroundColor: theme.brand, justifyContent: 'center', paddingHorizontal: 16 }]}
          >
            <Text style={{ color: '#FFF', fontWeight: '700' }}>Add</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {profile.labels.map((lb) => (
            <TouchableOpacity
              key={lb}
              onPress={() => updateProfile((p) => ({ ...p, labels: p.labels.filter((x) => x !== lb) }))}
              style={[styles.labelChip, { backgroundColor: theme.brandSoft }]}
            >
              <Text style={{ color: theme.brand, fontWeight: '700', fontSize: 12 }}>#{lb}</Text>
              <Ionicons name="close" size={14} color={theme.brand} />
            </TouchableOpacity>
          ))}
        </View>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  pageTitle: { fontSize: 24, fontWeight: '800' },
  pageSub: { fontSize: 13, marginTop: 4, marginBottom: 16 },
  hubGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  hubCard: { width: '48%', padding: 14, borderRadius: 18, borderWidth: 1 },
  hubIconWrap: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  hubTitle: { fontSize: 15, fontWeight: '700' },
  hubSub: { fontSize: 11, marginTop: 2 },
  subHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  subTitle: { fontSize: 19, fontWeight: '800', flex: 1, textAlign: 'center', marginHorizontal: 8 },
  pillAction: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
  card: { padding: 16, borderRadius: 20, borderWidth: 1, marginBottom: 14 },
  rowCard: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, borderWidth: 1, marginBottom: 10 },
  heroCard: { padding: 20, borderRadius: 22, marginBottom: 16 },
  goalsHero: { borderRadius: 22, overflow: 'hidden', marginBottom: 14, minHeight: 128, justifyContent: 'flex-end' },
  goalsBannerImg: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  donutCenter: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  labelSmall: { fontSize: 11, fontWeight: '700', letterSpacing: 0.4 },
  bigNum: { fontSize: 24, fontWeight: '800', marginTop: 2 },
  sectionHead: { fontSize: 15, fontWeight: '800', marginTop: 8, marginBottom: 10 },
  sectionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  catBadge: { width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  progressTrack: { height: 7, borderRadius: 999, overflow: 'hidden', marginTop: 6 },
  progressFill: { height: '100%', borderRadius: 999 },
  segmentWrap: { flexDirection: 'row', padding: 4, borderRadius: 14, marginBottom: 14 },
  segmentBtn: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  fieldLabel: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1.5, borderRadius: 14, paddingHorizontal: 14, paddingVertical: 12, minHeight: 48, fontSize: 15, marginBottom: 12 },
  primaryBtn: { paddingVertical: 14, borderRadius: 14, alignItems: 'center', marginTop: 4 },
  primaryBtnText: { color: '#FFF', fontWeight: '800', fontSize: 15 },
  statBox: { flex: 1, padding: 14, borderRadius: 16 },
  pickerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14, borderWidth: 1 },
  swapBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  convResult: { padding: 16, borderRadius: 16, marginTop: 10 },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, borderBottomWidth: 1 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 13, borderBottomWidth: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderBottomWidth: 1 },
  dangerBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 14, borderRadius: 16, marginTop: 4 },
  labelChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 999 },
});
