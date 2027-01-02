import { getMonthOptions, nowTime, todayISO } from '../utils/finance';
import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { getAppIcon } from '../services/appIcon';
import { resolveAmbientEffect } from '../services/weatherAmbient';
import { TxRow } from '../components/TxRow';
import { BottomSheetModal } from '../components/BottomSheetModal';
import type { HomeWidgetsConfig, ScreenName, Transaction } from '../types';

interface HomeScreenProps {
  onOpenProfile: () => void;
  onSelectTx: (tx: Transaction) => void;
}

type WidgetKey = keyof HomeWidgetsConfig;

const OVERVIEW_WIDGET_META: { key: WidgetKey; label: string; icon: keyof typeof Ionicons.glyphMap; defaultOn: boolean }[] = [
  { key: 'safeDay', label: 'Safe to Spend', icon: 'shield-checkmark-outline', defaultOn: true },
  { key: 'netWorth', label: 'Net Worth', icon: 'trending-up-outline', defaultOn: true },
  { key: 'accountsCard', label: 'Accounts', icon: 'card-outline', defaultOn: true },
  { key: 'reportsCard', label: 'Reports', icon: 'pie-chart-outline', defaultOn: true },
  { key: 'budgetsCard', label: 'Budgets', icon: 'wallet-outline', defaultOn: true },
  { key: 'goals', label: 'Goals', icon: 'flag-outline', defaultOn: true },
  { key: 'lendBorrow', label: 'Lend & Borrow', icon: 'people-outline', defaultOn: true },
  { key: 'templates', label: 'Quick Templates', icon: 'flash-outline', defaultOn: true },
  { key: 'habits', label: 'Spending Habits', icon: 'pulse-outline', defaultOn: true },
  { key: 'calendar', label: 'Calendar', icon: 'calendar-outline', defaultOn: true },
  { key: 'labels', label: 'Labels', icon: 'pricetag-outline', defaultOn: true },
  { key: 'assetsCard', label: 'Assets', icon: 'diamond-outline', defaultOn: false },
  { key: 'loansCard', label: 'Loans & EMIs', icon: 'calculator-outline', defaultOn: false },
  { key: 'billSplitter', label: 'Bill Splitter', icon: 'git-branch-outline', defaultOn: false },
  { key: 'recurringCard', label: 'Recurring Bills', icon: 'repeat-outline', defaultOn: false },
  { key: 'analyticsCard', label: 'Analytics', icon: 'bar-chart-outline', defaultOn: false },
  { key: 'categoriesCard', label: 'Top Categories', icon: 'layers-outline', defaultOn: false },
  { key: 'weekVsLast', label: 'This Week vs Last', icon: 'swap-vertical-outline', defaultOn: false },
  { key: 'last30Days', label: 'Last 30 Days', icon: 'time-outline', defaultOn: false },
  { key: 'placesCard', label: 'Places', icon: 'location-outline', defaultOn: false },
  { key: 'peopleCard', label: 'People', icon: 'person-outline', defaultOn: false },
  { key: 'trendCard', label: 'Monthly Trend', icon: 'analytics-outline', defaultOn: false },
];

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function yesterdayISO(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onOpenProfile, onSelectTx }) => {
  const { theme, cardRadius, appIconId } = useTheme();
  const {
    root,
    profile,
    phase2,
    updateRoot,
    updateProfile,
    navigate,
    getTotals,
    getFilteredTx,
    getAccountStats,
    getCategoryBreakdown,
    fmtMoney,
    fmtShort,
    logSaved,
    showToast,
    curOf,
    toMain,
  } = useFinora();

  const [monthModal, setMonthModal] = useState(false);
  const [balanceSheet, setBalanceSheet] = useState(false);
  const [balanceTab, setBalanceTab] = useState<'account' | 'currency'>('account');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [lastRepeatedId, setLastRepeatedId] = useState<string | null>(null);

  const totals = getTotals();
  const filteredTx = getFilteredTx();
  const bd = getCategoryBreakdown();
  const activeAccounts = profile.accounts.filter((a) => !a.archived);
  const iconSource = getAppIcon(appIconId).source;
  const ambientInfo = useMemo(() => resolveAmbientEffect(phase2.ambient), [phase2.ambient]);
  const balanceStyle = phase2.homeLayout.balanceStyle;
  const overviewStyle = phase2.homeLayout.overviewStyle;
  const isFrostedHero = balanceStyle === 'Frosted';
  const heroColors: [string, string, string] =
    balanceStyle === 'Colourful'
      ? ['#0F7653', '#0D9488', '#0284C7']
      : isFrostedHero
      ? [theme.surface, theme.surfaceMuted, theme.surface]
      : [theme.brand, theme.brandDark, theme.brandDeep];
  const heroText = isFrostedHero ? theme.textPrimary : '#FFFFFF';
  const heroMuted = isFrostedHero ? theme.textSecondary : 'rgba(255,255,255,0.85)';
  const heroPillBg = isFrostedHero ? theme.brandSoft : 'rgba(255,255,255,0.18)';
  const heroStripBg = isFrostedHero ? theme.surfaceMuted : 'rgba(0,0,0,0.18)';

  const isWidgetOn = (key: WidgetKey): boolean => {
    const val = root.homeWidgets[key];
    if (typeof val === 'boolean') return val;
    return OVERVIEW_WIDGET_META.find((w) => w.key === key)?.defaultOn ?? false;
  };

  const toggleWidget = (key: WidgetKey) => {
    updateRoot((prev) => ({
      ...prev,
      homeWidgets: { ...prev.homeWidgets, [key]: !isWidgetOn(key) },
    }));
  };

  // Yesterday's transactions for 1-tap Repeat
  const yesterdayTx = useMemo(() => {
    const y = yesterdayISO();
    const list = profile.transactions.filter((t) => t.date === y && t.type === 'expense');
    if (list.length > 0) return list.slice(0, 3);
    return profile.transactions.filter((t) => t.type === 'expense').slice(0, 2);
  }, [profile.transactions]);

  const repeatTransaction = (tx: Transaction) => {
    const newId = 'tx-' + Date.now();
    const copy: Transaction = {
      ...tx,
      id: newId,
      date: todayISO(),
      time: nowTime(),
    };
    updateProfile((p) => ({ ...p, transactions: [copy, ...p.transactions] }));
    setLastRepeatedId(newId);
    showToast(`Repeated "${tx.title}" for today`);
  };

  const undoRepeat = () => {
    if (!lastRepeatedId) return;
    const idToRemove = lastRepeatedId;
    updateProfile((p) => ({
      ...p,
      transactions: p.transactions.filter((t) => t.id !== idToRemove),
    }));
    setLastRepeatedId(null);
    showToast('Undid repeated transaction');
  };

  // Currency breakdown for Total Balance sheet
  const currencyBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    for (const acc of activeAccounts) {
      if (acc.excluded || !acc.countInTotal) continue;
      const code = acc.currencyCode || profile.currencyCode;
      const st = getAccountStats(acc);
      const signed = acc.isOwed ? -st.balance : st.balance;
      map.set(code, (map.get(code) || 0) + signed);
    }
    return Array.from(map.entries());
  }, [activeAccounts, getAccountStats, profile.currencyCode]);

  // Weekly & 30-day comparisons for Bento cards
  const periodAnalytics = useMemo(() => {
    const now = new Date();
    const msDay = 86400000;
    let thisWeek = 0;
    let lastWeek = 0;
    let last30 = 0;
    for (const tx of profile.transactions) {
      if (tx.type !== 'expense') continue;
      const d = new Date(tx.date);
      const diffDays = Math.floor((now.getTime() - d.getTime()) / msDay);
      const amt = toMain(tx.amount, tx.accountId);
      if (diffDays >= 0 && diffDays < 7) thisWeek += amt;
      else if (diffDays >= 7 && diffDays < 14) lastWeek += amt;
      if (diffDays >= 0 && diffDays < 30) last30 += amt;
    }
    return { thisWeek, lastWeek, last30 };
  }, [profile.transactions, toMain]);

  const overBudgetBy = Math.max(0, totals.budgetSpent - totals.budgetLimit);
  const masked = (s: string) => (root.hideBalance ? '••••••' : s);

  const getStartedSteps = [
    { label: 'Add your accounts', done: activeAccounts.length >= 2, onPress: () => navigate('accounts') },
    { label: 'Log your first transaction', done: profile.transactions.length > 0, onPress: () => navigate('add-tx') },
    { label: 'Set a monthly budget', done: profile.monthlyBudget > 0, onPress: () => navigate('budget') },
  ];
  const getStartedDismissed = Boolean(root.prefs.getStartedDismissed);
  const widgetPromoDismissed = Boolean(root.prefs.widgetPromoDismissed);

  const openCount = profile.lendBorrow.filter((x) => !x.settled).length;

  const renderBentoCard = (
    key: WidgetKey,
    title: string,
    value: string,
    sub: string,
    icon: keyof typeof Ionicons.glyphMap,
    target: ScreenName,
    accent?: string
  ) => {
    if (!isWidgetOn(key)) return null;
    return (
      <Pressable
        key={key}
        onPress={() => navigate(target)}
        style={[
          styles.bentoCard,
          {
            width: overviewStyle === 'Classic' ? '100%' : '48.3%',
            paddingVertical: overviewStyle === 'Detailed' ? 16 : 14,
            backgroundColor: theme.surface,
            borderColor: theme.border,
            borderRadius: cardRadius,
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={[styles.bentoIcon, { backgroundColor: theme.brandSoft }]}>
            <Ionicons name={icon} size={16} color={accent || theme.brand} />
          </View>
          <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
        </View>
        <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 10 }} numberOfLines={1}>
          {title}
        </Text>
        <Text
          style={{ fontSize: 16, fontWeight: '800', color: accent || theme.textPrimary, marginTop: 2 }}
          numberOfLines={1}
        >
          {value}
        </Text>
        <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }} numberOfLines={1}>
          {sub}
        </Text>
      </Pressable>
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 115, gap: 14 }}
    >
      {/* Top Bar: Dynamic Finora Logo + New + Customize + Profile Avatar */}
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={iconSource} style={styles.brandLogo} />
          <View>
            <Text style={{ fontSize: 19, fontWeight: '900', color: theme.textPrimary, letterSpacing: -0.3 }}>
              Finora
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => navigate('changelog')}
            style={[styles.newPill, { backgroundColor: theme.brandSoft }]}
          >
            <Ionicons name="sparkles" size={12} color={theme.brand} />
            <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brand }}>New</Text>
          </Pressable>

          <Pressable
            onPress={() => setCustomizeOpen(true)}
            style={[styles.iconCircle, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="grid-outline" size={17} color={theme.textPrimary} />
          </Pressable>

          <Pressable onPress={onOpenProfile} style={[styles.avatarBtn, { backgroundColor: theme.brand }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>
              {profile.name.slice(0, 2).toUpperCase()}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* Greeting + Live Weather / Season Pill + Status Links */}
      <View>
        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 20, fontWeight: '800', color: theme.textPrimary, flex: 1 }} numberOfLines={1}>
            {getGreeting()}, {profile.name.split(' ')[0]}
          </Text>
          <Pressable
            onPress={() => navigate('seasons-festivals')}
            style={[
              styles.newPill,
              {
                backgroundColor: phase2.ambient.enabled ? theme.brandSoft : theme.surfaceMuted,
                borderWidth: 1,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12 }}>{ambientInfo.emoji}</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }} numberOfLines={1}>
              {phase2.ambient.enabled ? ambientInfo.pillText : 'Ambient Off'}
            </Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 }}>
          <Pressable onPress={() => navigate('backup')} style={styles.inlineLink}>
            <Ionicons name="cloud-done-outline" size={13} color={theme.brand} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Backup</Text>
          </Pressable>
          <Pressable onPress={() => navigate('settings')} style={styles.inlineLink}>
            <Ionicons name="notifications-outline" size={13} color={theme.textSecondary} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textSecondary }}>
              {root.prefs.dailyReminder ? 'Reminders on' : 'Reminders'}
            </Text>
          </Pressable>
          <Pressable onPress={() => navigate('customize')} style={styles.inlineLink}>
            <Ionicons name="color-palette-outline" size={13} color={theme.textSecondary} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textSecondary }}>Theme & Icon</Text>
          </Pressable>
        </View>
      </View>

      {/* Hero Total Balance Card (Bold / Frosted / Colourful) */}
      <LinearGradient
        colors={heroColors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.heroCard,
          {
            borderRadius: Math.max(cardRadius, 20),
            borderWidth: isFrostedHero ? 1 : 0,
            borderColor: theme.border,
          },
        ]}
      >
        <View style={styles.rowBetween}>
          <Pressable onPress={() => setBalanceSheet(true)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ color: heroMuted, fontSize: 13, fontWeight: '700' }}>Total balance</Text>
            <Ionicons name="chevron-forward" size={14} color={heroMuted} />
          </Pressable>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Pressable onPress={() => setMonthModal(true)} style={[styles.heroPill, { backgroundColor: heroPillBg }]}>
              <Text style={{ color: isFrostedHero ? theme.brand : '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
                {root.selectedMonth}
              </Text>
              <Ionicons name="chevron-down" size={12} color={isFrostedHero ? theme.brand : '#FFFFFF'} />
            </Pressable>
            <Pressable
              onPress={() => updateRoot((r) => ({ ...r, hideBalance: !r.hideBalance }))}
              style={[styles.heroEye, { backgroundColor: heroPillBg }]}
            >
              <Ionicons
                name={root.hideBalance ? 'eye-off-outline' : 'eye-outline'}
                size={16}
                color={isFrostedHero ? theme.brand : '#FFFFFF'}
              />
            </Pressable>
          </View>
        </View>

        <Text style={[styles.heroBalance, { color: heroText }]}>{masked(fmtMoney(totals.totalBalance))}</Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
          {overBudgetBy > 0 ? (
            <View style={[styles.statusBadge, { backgroundColor: isFrostedHero ? theme.dangerSoft : 'rgba(244, 63, 94, 0.28)' }]}>
              <Ionicons name="alert-circle" size={12} color={isFrostedHero ? theme.danger : '#FECDD3'} />
              <Text style={{ color: isFrostedHero ? theme.danger : '#FFE4E6', fontSize: 11, fontWeight: '700' }}>
                Over by {masked(fmtShort(overBudgetBy))}
              </Text>
            </View>
          ) : (
            <View style={[styles.statusBadge, { backgroundColor: heroPillBg }]}>
              <Ionicons name="checkmark-circle" size={12} color={isFrostedHero ? theme.brand : '#A7F3D0'} />
              <Text style={{ color: isFrostedHero ? theme.brand : '#ECFDF5', fontSize: 11, fontWeight: '700' }}>
                {totals.budgetPct}% of budget · {masked(fmtShort(totals.dailySafe))}/day safe
              </Text>
            </View>
          )}
        </View>

        {/* In / Out / Kept Strip */}
        <View style={[styles.heroStrip, { backgroundColor: heroStripBg }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.heroStripLabel, { color: heroMuted }]}>In</Text>
            <Text style={[styles.heroStripVal, { color: heroText }]}>{masked(fmtShort(totals.totalIn))}</Text>
          </View>
          <View style={[styles.heroDivider, { backgroundColor: isFrostedHero ? theme.border : 'rgba(255,255,255,0.18)' }]} />
          <View style={{ flex: 1, paddingLeft: 10 }}>
            <Text style={[styles.heroStripLabel, { color: heroMuted }]}>Out</Text>
            <Text style={[styles.heroStripVal, { color: heroText }]}>{masked(fmtShort(totals.totalOut))}</Text>
          </View>
          <View style={[styles.heroDivider, { backgroundColor: isFrostedHero ? theme.border : 'rgba(255,255,255,0.18)' }]} />
          <View style={{ flex: 1, paddingLeft: 10 }}>
            <Text style={[styles.heroStripLabel, { color: heroMuted }]}>Kept</Text>
            <Text style={[styles.heroStripVal, { color: heroText }]}>{masked(fmtShort(totals.kept))}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Repeat from Yesterday (1-tap + Undo) */}
      {yesterdayTx.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={[styles.rowBetween, { marginBottom: 10 }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Ionicons name="refresh-circle-outline" size={18} color={theme.brand} />
              <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>Repeat from yesterday</Text>
            </View>
            {lastRepeatedId && (
              <Pressable onPress={undoRepeat} style={[styles.undoPill, { backgroundColor: theme.dangerSoft }]}>
                <Text style={{ fontSize: 11, fontWeight: '800', color: theme.danger }}>Undo</Text>
              </Pressable>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {yesterdayTx.map((tx) => (
              <Pressable
                key={tx.id}
                onPress={() => repeatTransaction(tx)}
                style={[styles.repeatChip, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}
              >
                <View>
                  <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                    {tx.title}
                  </Text>
                  <Text style={{ fontSize: 11, fontWeight: '800', color: theme.brand }}>
                    {masked(fmtShort(tx.amount, curOf(tx.accountId)))}
                  </Text>
                </View>
                <View style={[styles.plusMini, { backgroundColor: theme.brand }]}>
                  <Ionicons name="add" size={14} color="#FFFFFF" />
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Get Started Checklist -> Widget Promo Banner */}
      {!getStartedDismissed ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={[styles.rowBetween, { marginBottom: 10 }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Get started</Text>
            <Pressable
              onPress={() =>
                updateRoot((r) => ({ ...r, prefs: { ...r.prefs, getStartedDismissed: true } }))
              }
              hitSlop={8}
            >
              <Ionicons name="close" size={18} color={theme.textMuted} />
            </Pressable>
          </View>
          {getStartedSteps.map((st) => (
            <Pressable key={st.label} onPress={st.onPress} style={styles.checkRow}>
              <Ionicons
                name={st.done ? 'checkmark-circle' : 'ellipse-outline'}
                size={19}
                color={st.done ? theme.brand : theme.textMuted}
              />
              <Text
                style={{
                  flex: 1,
                  fontSize: 13,
                  fontWeight: '600',
                  color: st.done ? theme.textMuted : theme.textPrimary,
                  textDecorationLine: st.done ? 'line-through' : 'none',
                }}
              >
                {st.label}
              </Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
            </Pressable>
          ))}
        </View>
      ) : !widgetPromoDismissed ? (
        <View style={[styles.card, { backgroundColor: theme.brandSoft, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={styles.rowBetween}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <View style={[styles.bentoIcon, { backgroundColor: theme.brand }]}>
                <Ionicons name="apps-outline" size={16} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary }}>Home Screen Widgets</Text>
                <Text style={{ fontSize: 11, color: theme.textSecondary }}>
                  Customize your overview cards or switch Finora app icons anytime.
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() =>
                updateRoot((r) => ({ ...r, prefs: { ...r.prefs, widgetPromoDismissed: true } }))
              }
              hitSlop={8}
            >
              <Ionicons name="close" size={18} color={theme.textMuted} />
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Overview Bento Grid */}
      <View style={styles.rowBetween}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>Overview</Text>
        <Pressable onPress={() => setCustomizeOpen(true)}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Customize cards</Text>
        </Pressable>
      </View>

      <View style={styles.bentoGrid}>
        {renderBentoCard('safeDay', 'Safe to Spend', masked(fmtShort(totals.dailySafe)), `${totals.daysLeft}d left in cycle`, 'shield-checkmark-outline', 'budget', theme.brand)}
        {renderBentoCard('netWorth', 'Net Worth', masked(fmtShort(totals.netWorth)), `Assets ${masked(fmtShort(totals.assetsTotal))}`, 'trending-up-outline', 'networth')}
        {renderBentoCard('accountsCard', 'Accounts', `${activeAccounts.length} active`, masked(fmtShort(totals.totalBalance)), 'card-outline', 'accounts')}
        {renderBentoCard('reportsCard', 'Reports', `${totals.savingsRate}% saved`, `${totals.expenseCount} expenses`, 'pie-chart-outline', 'reports')}
        {renderBentoCard('budgetsCard', 'Budgets', `${totals.budgetPct}% used`, masked(fmtShort(totals.monthlyRemaining)) + ' left', 'wallet-outline', 'budget')}
        {renderBentoCard('goals', 'Goals', `${profile.goals.length} active`, 'Savings milestones', 'flag-outline', 'goals')}
        {renderBentoCard('lendBorrow', 'Lend & Borrow', `${openCount} open`, 'Track IOUs', 'people-outline', 'lendborrow')}
        {renderBentoCard('habits', 'Spending Habits', `${totals.habitsScore}/100`, 'Health score', 'pulse-outline', 'reports', theme.brand)}
        {renderBentoCard('calendar', 'Calendar', `${totals.activeDays.size} active days`, `of ${totals.monthDays} days`, 'calendar-outline', 'reports')}
        {renderBentoCard('labels', 'Labels', `${profile.labels.length} tags`, 'Filter by #tag', 'pricetag-outline', 'search')}
        {renderBentoCard('assetsCard', 'Assets', masked(fmtShort(totals.assetsTotal)), `${profile.assets.length} holdings`, 'diamond-outline', 'networth')}
        {renderBentoCard('loansCard', 'Loans & EMIs', masked(fmtShort(totals.loansTotal)), `${profile.loans.length} active`, 'calculator-outline', 'networth', theme.danger)}
        {renderBentoCard('billSplitter', 'Bill Splitter', 'Split evenly', 'Friends & trips', 'git-branch-outline', 'split')}
        {renderBentoCard('recurringCard', 'Recurring', `${profile.recurring.length} bills`, 'Subscriptions', 'repeat-outline', 'recurring')}
        {renderBentoCard('analyticsCard', 'Analytics', masked(fmtShort(totals.avgDaily)), 'Avg daily spend', 'bar-chart-outline', 'reports')}
        {renderBentoCard('categoriesCard', 'Top Category', bd.items[0]?.name || 'None', bd.items[0] ? `${bd.items[0].pct}% of spend` : 'No expenses', 'layers-outline', 'reports')}
        {renderBentoCard('weekVsLast', 'This Week vs Last', masked(fmtShort(periodAnalytics.thisWeek)), `Last wk ${masked(fmtShort(periodAnalytics.lastWeek))}`, 'swap-vertical-outline', 'reports')}
        {renderBentoCard('last30Days', 'Last 30 Days', masked(fmtShort(periodAnalytics.last30)), 'Rolling spend', 'time-outline', 'reports')}
        {renderBentoCard('placesCard', 'Places', `${bd.items.length} spots`, 'By merchant', 'location-outline', 'search')}
        {renderBentoCard('peopleCard', 'People', `${profile.lendBorrow.length} contacts`, 'Shared ledger', 'person-outline', 'lendborrow')}
        {renderBentoCard('trendCard', 'Monthly Trend', masked(fmtShort(totals.kept)), 'Net cashflow', 'analytics-outline', 'reports')}
      </View>

      {/* Quick Templates Strip */}
      {isWidgetOn('templates') && profile.templates.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary, marginBottom: 10 }}>
            1-Tap Templates
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {profile.templates.map((tpl) => (
              <Pressable
                key={tpl.id}
                onPress={() => {
                  const err = logSaved(tpl, 'Logged from template', []);
                  showToast(err || `Logged ${tpl.title}`);
                }}
                style={[styles.tplChip, { backgroundColor: theme.brandSoft }]}
              >
                <Ionicons name="flash" size={13} color={theme.brand} />
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>
                  {tpl.title} · {fmtShort(tpl.amount, curOf(tpl.accountId))}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {/* Recent Transactions */}
      <View style={styles.rowBetween}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>Recent transactions</Text>
        <Pressable onPress={() => navigate('search')}>
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>See all ›</Text>
        </Pressable>
      </View>

      {filteredTx.length === 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, alignItems: 'center', paddingVertical: 24 }]}>
          <Ionicons name="receipt-outline" size={28} color={theme.textMuted} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary, marginTop: 8 }}>
            No transactions this period
          </Text>
          <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
            Tap the + button below to add your first entry
          </Text>
        </View>
      ) : (
        <View style={{ gap: 10 }}>
          {filteredTx.slice(0, 6).map((tx) => (
            <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />
          ))}
        </View>
      )}

      {/* Period Modal */}
      <BottomSheetModal visible={monthModal} title="Select Period" onClose={() => setMonthModal(false)}>
        {getMonthOptions(profile.transactions).map((m) => (
          <Pressable
            key={m.id}
            onPress={() => {
              updateRoot((p) => ({ ...p, selectedMonth: m.id }));
              setMonthModal(false);
            }}
            style={[
              styles.sheetOpt,
              { backgroundColor: root.selectedMonth === m.id ? theme.brandSoft : theme.surfaceMuted },
            ]}
          >
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{m.label}</Text>
          </Pressable>
        ))}
      </BottomSheetModal>

      {/* Total Balance Breakdown Sheet (By account / By currency) */}
      <BottomSheetModal visible={balanceSheet} title="Total Balance Breakdown" onClose={() => setBalanceSheet(false)}>
        <View style={[styles.segBar, { backgroundColor: theme.surfaceMuted, marginBottom: 12 }]}>
          {(['account', 'currency'] as const).map((t) => (
            <Pressable
              key={t}
              onPress={() => setBalanceTab(t)}
              style={[styles.segBtn, balanceTab === t && { backgroundColor: theme.brand }]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: balanceTab === t ? '#FFFFFF' : theme.textSecondary }}>
                {t === 'account' ? 'By account' : 'By currency'}
              </Text>
            </Pressable>
          ))}
        </View>

        {balanceTab === 'account' ? (
          <View style={{ gap: 8 }}>
            {activeAccounts.map((acc) => {
              const st = getAccountStats(acc);
              const signed = acc.isOwed ? -st.balance : st.balance;
              return (
                <Pressable
                  key={acc.id}
                  onPress={() => {
                    updateProfile((p) => ({
                      ...p,
                      accounts: p.accounts.map((a) =>
                        a.id === acc.id ? { ...a, countInTotal: !a.countInTotal } : a
                      ),
                    }));
                  }}
                  style={[styles.sheetOpt, styles.rowBetween, { backgroundColor: theme.surfaceMuted, marginBottom: 0 }]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                    <Ionicons
                      name={acc.countInTotal ? 'checkbox' : 'square-outline'}
                      size={20}
                      color={acc.countInTotal ? theme.brand : theme.textMuted}
                    />
                    <View>
                      <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{acc.name}</Text>
                      <Text style={{ fontSize: 11, color: theme.textMuted }}>{acc.type}</Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: signed < 0 ? theme.danger : theme.textPrimary }}>
                    {fmtMoney(signed, acc.currencyCode)}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ gap: 8 }}>
            {currencyBreakdown.map(([code, amt]) => (
              <View key={code} style={[styles.sheetOpt, styles.rowBetween, { backgroundColor: theme.surfaceMuted, marginBottom: 0 }]}>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{code}</Text>
                <Text style={{ fontSize: 14, fontWeight: '800', color: theme.brand }}>{fmtMoney(amt, code)}</Text>
              </View>
            ))}
          </View>
        )}
      </BottomSheetModal>

      {/* Customize Overview Bento Cards Sheet */}
      <BottomSheetModal visible={customizeOpen} title="Customize Overview" onClose={() => setCustomizeOpen(false)}>
        <ScrollView style={{ maxHeight: 380 }}>
          {OVERVIEW_WIDGET_META.map((w) => (
            <View
              key={w.key}
              style={[styles.rowBetween, { paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: theme.border }]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Ionicons name={w.icon} size={18} color={theme.brand} />
                <Text style={{ fontSize: 14, fontWeight: '600', color: theme.textPrimary }}>{w.label}</Text>
              </View>
              <Switch
                value={isWidgetOn(w.key)}
                onValueChange={() => toggleWidget(w.key)}
                trackColor={{ false: theme.border, true: theme.brand }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
        </ScrollView>
      </BottomSheetModal>

    </ScrollView>
  );
};

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brandLogo: { width: 34, height: 34, borderRadius: 10 },
  newPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999 },
  iconCircle: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarBtn: { width: 36, height: 36, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  heroCard: { padding: 18 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.18)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  heroEye: { width: 30, height: 30, borderRadius: 15, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' },
  heroBalance: { color: '#FFFFFF', fontSize: 31, fontWeight: '900', marginTop: 8, letterSpacing: -0.5 },
  statusBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  heroStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 12,
    marginTop: 14,
  },
  heroStripLabel: { color: 'rgba(255,255,255,0.72)', fontSize: 10, fontWeight: '600' },
  heroStripVal: { color: '#FFFFFF', fontSize: 13, fontWeight: '800', marginTop: 2 },
  heroDivider: { width: 1, height: 24, backgroundColor: 'rgba(255,255,255,0.18)' },
  card: { padding: 14, borderWidth: 1 },
  undoPill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  repeatChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 14,
    borderWidth: 1,
  },
  plusMini: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  bentoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  bentoCard: { width: '48.3%', padding: 14, borderWidth: 1 },
  bentoIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tplChip: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
  segBar: { flexDirection: 'row', padding: 4, borderRadius: 14, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
