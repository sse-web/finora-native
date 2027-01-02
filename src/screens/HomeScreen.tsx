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
import { HomeHeroCard } from '../components/home/HomeHeroCard';
import { HomeOverviewBento } from '../components/home/HomeOverviewBento';
import type { HomeWidgetsConfig, ScreenName, Transaction } from '../types';

interface HomeScreenProps {
  onOpenProfile: () => void;
  onSelectTx: (tx: Transaction) => void;
}

type WidgetKey = keyof HomeWidgetsConfig;

// Exact HTML demo Overview cards (no extra non-demo cards)
const OVERVIEW_WIDGET_META: {
  key: WidgetKey;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  defaultOn: boolean;
}[] = [
  { key: 'accountsCard', label: 'Accounts', icon: 'business-outline', defaultOn: true },
  { key: 'reportsCard', label: 'Reports', icon: 'pie-chart-outline', defaultOn: true },
  { key: 'budgetsCard', label: 'Budgets', icon: 'wallet-outline', defaultOn: true },
  { key: 'assetsCard', label: 'Assets', icon: 'diamond-outline', defaultOn: true },
  { key: 'billSplitter', label: 'Bill splitter', icon: 'cut-outline', defaultOn: true },
  { key: 'lendBorrow', label: 'Lend & borrow', icon: 'people-outline', defaultOn: true },
  { key: 'loansCard', label: 'Loans', icon: 'calculator-outline', defaultOn: true },
  { key: 'goals', label: 'Goals', icon: 'flag-outline', defaultOn: true },
  { key: 'labels', label: 'Labels', icon: 'pricetag-outline', defaultOn: true },
  { key: 'analyticsCard', label: 'Analytics', icon: 'bar-chart-outline', defaultOn: true },
  { key: 'recurringCard', label: 'Recurring', icon: 'repeat-outline', defaultOn: true },
  { key: 'categoriesCard', label: 'Categories', icon: 'shapes-outline', defaultOn: true },
  { key: 'weekVsLast', label: 'This week vs last', icon: 'swap-vertical-outline', defaultOn: true },
  { key: 'last30Days', label: 'Last 30 days', icon: 'trending-up-outline', defaultOn: true },
  { key: 'placesCard', label: 'Places', icon: 'location-outline', defaultOn: true },
  { key: 'peopleCard', label: 'People', icon: 'person-outline', defaultOn: true },
  { key: 'habits', label: 'Spending habits', icon: 'pulse-outline', defaultOn: true },
  { key: 'templates', label: 'Templates', icon: 'layers-outline', defaultOn: true },
  { key: 'calendar', label: 'Calendar', icon: 'calendar-outline', defaultOn: true },
  { key: 'trendCard', label: 'Trend', icon: 'trending-down-outline', defaultOn: true },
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
    getCategoryBreakdown,
    getAccountStats,
    getAccountById,
    fmtMoney,
    fmtShort,
    curOf,
    toMain,
    logSaved,
    showToast,
  } = useFinora();

  const [monthModal, setMonthModal] = useState(false);
  const [balanceSheet, setBalanceSheet] = useState(false);
  const [balanceTab, setBalanceTab] = useState<'account' | 'currency'>('account');
  const [customizeOpen, setCustomizeOpen] = useState(false);
  const [repeatedMap, setRepeatedMap] = useState<Record<string, string>>({});

  const totals = getTotals();
  const filteredTx = getFilteredTx();
  const bd = getCategoryBreakdown();
  const masked = (val: string) => (root.hideBalance ? '••••••' : val);

  const iconSource = getAppIcon(appIconId).source;
  const ambientInfo = useMemo(() => resolveAmbientEffect(phase2.ambient), [phase2.ambient]);

  const monthOptions = useMemo(() => getMonthOptions(profile.transactions), [profile.transactions]);
  const currentMonthLabel = useMemo(() => {
    const hit = monthOptions.find((m) => m.id === root.selectedMonth);
    return hit ? hit.label : root.selectedMonth;
  }, [monthOptions, root.selectedMonth]);
  const monthShort = currentMonthLabel.slice(0, 3);

  const isWidgetOn = (key: WidgetKey): boolean => {
    const cur = root.homeWidgets[key];
    if (typeof cur === 'boolean') return cur;
    return OVERVIEW_WIDGET_META.find((m) => m.key === key)?.defaultOn ?? false;
  };

  const toggleWidget = (key: WidgetKey) => {
    const next = !isWidgetOn(key);
    updateRoot((r) => ({ ...r, homeWidgets: { ...r.homeWidgets, [key]: next } }));
  };

  const yesterdayTx = useMemo(() => {
    const y = yesterdayISO();
    return profile.transactions.filter((t) => t.date === y).slice(0, 2);
  }, [profile.transactions]);

  const periodAnalytics = useMemo(() => {
    const now = Date.now();
    const dayMs = 86400000;
    let thisWeek = 0;
    let last30 = 0;
    let lastMonthExp = 0;
    const prevDate = new Date();
    prevDate.setMonth(prevDate.getMonth() - 1);
    const prevPrefix = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}`;
    for (const tx of profile.transactions) {
      if (tx.type !== 'expense') continue;
      const amt = toMain(tx.amount, tx.accountId);
      if ((tx.date || '').startsWith(prevPrefix)) lastMonthExp += amt;
      const ts = new Date(tx.date).getTime();
      if (Number.isNaN(ts)) continue;
      const diff = (now - ts) / dayMs;
      if (diff >= 0 && diff <= 7) thisWeek += amt;
      if (diff >= 0 && diff <= 30) last30 += amt;
    }
    const vsLastMonthPct =
      lastMonthExp > 0 ? Math.round(((totals.totalOut - lastMonthExp) / lastMonthExp) * 100) : 0;
    const projectedMonthEnd = totals.totalOut > 0 ? -Math.round(totals.avgDaily * totals.monthDays) : 0;
    return { thisWeek, last30, lastMonthExp, vsLastMonthPct, projectedMonthEnd };
  }, [profile.transactions, toMain, totals.totalOut, totals.avgDaily, totals.monthDays]);

  const activeAccounts = useMemo(
    () => profile.accounts.filter((a) => !a.archived),
    [profile.accounts]
  );
  const includedAccounts = useMemo(
    () => activeAccounts.filter((a) => a.countInTotal && !a.excluded),
    [activeAccounts]
  );

  const currencyBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    for (const acc of activeAccounts) {
      if (acc.excluded || !acc.countInTotal) continue;
      const code = acc.currencyCode || profile.currencyCode;
      const st = getAccountStats(acc);
      const signed = acc.isOwed ? -st.balance : st.balance;
      map[code] = (map[code] || 0) + signed;
    }
    return Object.entries(map);
  }, [activeAccounts, profile.currencyCode, getAccountStats]);

  const repeatTransaction = (tx: Transaction) => {
    const existingNewId = repeatedMap[tx.id];
    if (existingNewId) {
      // Undo repeat
      updateProfile((p) => ({
        ...p,
        transactions: p.transactions.filter((t) => t.id !== existingNewId),
      }));
      setRepeatedMap((prev) => {
        const next = { ...prev };
        delete next[tx.id];
        return next;
      });
      showToast('Repeated entry undone');
      return;
    }
    const newId = 'tx-' + Date.now();
    const clone: Transaction = {
      ...tx,
      id: newId,
      date: todayISO(),
      time: nowTime(),
    };
    updateProfile((p) => ({ ...p, transactions: [clone, ...p.transactions] }));
    setRepeatedMap((prev) => ({ ...prev, [tx.id]: newId }));
    showToast(`Repeated "${tx.title}" for today`);
  };

  const openLendCount = profile.lendBorrow.filter((x) => !x.settled).length;
  const overSpendAmt = totals.totalOut > totals.totalIn ? totals.totalOut - totals.totalIn : 0;
  const getStartedDismissed = !!root.prefs.getStartedDismissed;
  const widgetPromoDismissed = !!root.prefs.widgetPromoDismissed;
  const topCat = bd.items[0] || null;

  const getStartedItems: { icon: keyof typeof Ionicons.glyphMap; label: string; screen: ScreenName }[] = [
    { icon: 'wallet-outline', label: 'Set a monthly budget', screen: 'budget' },
    { icon: 'flag-outline', label: 'Add a savings goal', screen: 'goals' },
    { icon: 'calendar-outline', label: 'Add a bill or subscription', screen: 'recurring' },
    { icon: 'people-outline', label: 'Track money you lent or borrowed', screen: 'lendborrow' },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 118, gap: 16 }}
    >
      {/* 1. Top Bar (Exact HTML Demo) */}
      <View style={styles.topBar}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Image source={iconSource} style={styles.brandLogo} />
          <Text style={{ fontSize: 19, fontWeight: '900', color: theme.textPrimary, letterSpacing: -0.3 }}>
            Finora
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => navigate('changelog')}
            style={[styles.newPill, { backgroundColor: theme.brandSoft }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>New</Text>
          </Pressable>

          <Pressable
            onPress={() => setCustomizeOpen(true)}
            style={[styles.iconBoxBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="grid-outline" size={16} color={theme.textPrimary} />
          </Pressable>

          <Pressable onPress={onOpenProfile} style={[styles.avatarBtn, { backgroundColor: theme.brand }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
              {profile.name.slice(0, 2).toUpperCase()}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 2. Greeting + Live Weather/Season Pill + Inline Status Sentence */}
      <View style={{ paddingHorizontal: 2 }}>
        <View style={styles.rowBetween}>
          <Text style={{ fontSize: 19, fontWeight: '800', color: theme.textPrimary, flex: 1 }} numberOfLines={1}>
            {getGreeting()}, {profile.name.split(' ')[0]}.
          </Text>
          <Pressable
            onPress={() => navigate('seasons-festivals')}
            style={[
              styles.ambientPill,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
              },
            ]}
          >
            <Text style={{ fontSize: 12 }}>{ambientInfo.emoji}</Text>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }} numberOfLines={1}>
              {phase2.ambient.enabled ? ambientInfo.pillText : 'Off'}
            </Text>
          </Pressable>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 5, marginTop: 4 }}>
          <Text style={{ fontSize: 12.5, color: theme.textMuted }}>You have</Text>
          <Pressable onPress={() => navigate('backup')} style={styles.inlineLink}>
            <Ionicons name="cloud-outline" size={13} color={theme.brand} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.brand }}>backup,</Text>
          </Pressable>
          <Pressable onPress={() => navigate('security-reminders')} style={styles.inlineLink}>
            <Ionicons name="notifications-outline" size={13} color={theme.brand} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.brand }}>notification</Text>
          </Pressable>
          <Text style={{ fontSize: 12.5, color: theme.textMuted }}>and</Text>
          <Pressable onPress={() => navigate('customize')} style={styles.inlineLink}>
            <Ionicons name="color-palette-outline" size={13} color={theme.brand} />
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.brand }}>theme</Text>
          </Pressable>
        </View>
      </View>

      {/* 3. Hero Total Balance Card (Bold / Frosted / Colourful) */}
      <HomeHeroCard
        balanceStyle={phase2.homeLayout.balanceStyle}
        cardRadius={cardRadius}
        monthLabel={currentMonthLabel}
        totalBalanceStr={masked(fmtMoney(totals.totalBalance))}
        inStr={masked(fmtMoney(totals.totalIn))}
        outStr={masked(fmtMoney(totals.totalOut))}
        keptStr={masked(fmtMoney(totals.kept))}
        overByStr={overSpendAmt > 0 ? masked(fmtShort(overSpendAmt)) : null}
        savingsRate={totals.savingsRate}
        outPctLabel={totals.totalOut > 0 ? '↗ 100%' : '→ 0%'}
        vsLastMonthPct={periodAnalytics.vsLastMonthPct}
        includedAccountsCount={includedAccounts.length}
        totalAccountsCount={activeAccounts.length}
        hideBalance={root.hideBalance}
        onPressBalance={() => setBalanceSheet(true)}
        onPressPeriod={() => setMonthModal(true)}
        onToggleHide={() => updateRoot((r) => ({ ...r, hideBalance: !r.hideBalance }))}
      />

      {/* 4. Repeat from yesterday (Exact HTML Demo list cards) */}
      {yesterdayTx.length > 0 && (
        <View>
          <Text style={[styles.sectionLabel, { color: theme.textPrimary }]}>Repeat from yesterday</Text>
          <View style={{ gap: 8 }}>
            {yesterdayTx.map((tx) => {
              const done = !!repeatedMap[tx.id];
              return (
                <View
                  key={tx.id}
                  style={[
                    styles.repeatRowCard,
                    { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                    <Pressable
                      onPress={() => repeatTransaction(tx)}
                      style={[
                        styles.repeatBtn,
                        { backgroundColor: done ? theme.brand : theme.brandSoft },
                      ]}
                    >
                      <Ionicons
                        name={done ? 'checkmark' : 'refresh-outline'}
                        size={18}
                        color={done ? '#FFFFFF' : theme.brand}
                      />
                    </Pressable>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }} numberOfLines={1}>
                        {tx.title}
                      </Text>
                      <Text style={{ fontSize: 12, color: theme.textMuted }} numberOfLines={1}>
                        {getAccountById(tx.accountId).name}
                      </Text>
                    </View>
                  </View>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                    {masked(fmtMoney(tx.amount, curOf(tx.accountId)))}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      )}

      {/* 5. Get started checklist OR Home Screen Widget Promo (Exact HTML Demo) */}
      {!getStartedDismissed ? (
        <View>
          <View style={[styles.rowBetween, { marginBottom: 8, paddingHorizontal: 2 }]}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Get started</Text>
            <Pressable
              onPress={() => updateRoot((r) => ({ ...r, prefs: { ...r.prefs, getStartedDismissed: true } }))}
              hitSlop={8}
            >
              <Ionicons name="close" size={16} color={theme.textMuted} />
            </Pressable>
          </View>
          <View
            style={[
              styles.groupedCard,
              { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
            ]}
          >
            {getStartedItems.map((item, idx) => (
              <Pressable
                key={item.label}
                onPress={() => navigate(item.screen)}
                style={[
                  styles.getStartedRow,
                  idx < getStartedItems.length - 1 && { borderBottomWidth: 1, borderBottomColor: theme.border },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
                  <View style={[styles.gsIcon, { backgroundColor: theme.brandSoft }]}>
                    <Ionicons name={item.icon} size={16} color={theme.brand} />
                  </View>
                  <Text style={{ fontSize: 13, fontWeight: '600', color: theme.textPrimary }}>{item.label}</Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color={theme.textMuted} />
              </Pressable>
            ))}
          </View>
        </View>
      ) : !widgetPromoDismissed ? (
        <View
          style={[
            styles.widgetPromo,
            { backgroundColor: theme.brandSoft, borderColor: theme.border, borderRadius: cardRadius },
          ]}
        >
          <Pressable
            onPress={() => updateRoot((r) => ({ ...r, prefs: { ...r.prefs, widgetPromoDismissed: true } }))}
            style={styles.promoClose}
            hitSlop={8}
          >
            <Ionicons name="close" size={16} color={theme.textMuted} />
          </Pressable>
          <LinearGradient colors={[theme.brand, theme.brandDark]} style={styles.miniWidgetMock}>
            <View>
              <Text style={{ fontSize: 8, color: 'rgba(255,255,255,0.8)' }}>Balance</Text>
              <Text style={{ fontSize: 11, fontWeight: '800', color: '#FFFFFF' }}>
                {masked(fmtShort(totals.totalBalance))}
              </Text>
            </View>
            <View style={styles.miniWidgetPlus}>
              <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '800' }}>+</Text>
            </View>
          </LinearGradient>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary, lineHeight: 17 }}>
              See your balance on your Home Screen
            </Text>
            <Pressable
              onPress={() => navigate('widgets-gallery')}
              style={[styles.addWidgetBtn, { backgroundColor: theme.brand }]}
            >
              <Ionicons name="add" size={14} color="#FFFFFF" />
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#FFFFFF' }}>Add widget</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* 6. Overview Bento Grid (Exact HTML Demo Visual Cards) */}
      <View>
        <View style={[styles.rowBetween, { marginBottom: 10, paddingHorizontal: 2 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary }}>Overview</Text>
            <View style={[styles.styleChip, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 10, fontWeight: '700', color: theme.brand }}>
                {phase2.homeLayout.overviewStyle}
              </Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Pressable onPress={() => navigate('home-layout')}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>Layout</Text>
            </Pressable>
            <Pressable onPress={() => setCustomizeOpen(true)}>
              <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Customize</Text>
            </Pressable>
          </View>
        </View>

        <HomeOverviewBento
          overviewStyle={phase2.homeLayout.overviewStyle}
          cardRadius={cardRadius}
          profile={profile}
          totals={totals}
          monthLabel={currentMonthLabel}
          monthShort={monthShort}
          activeAccountsCount={activeAccounts.length}
          openLendCount={openLendCount}
          topCat={topCat}
          vsLastMonthPct={periodAnalytics.vsLastMonthPct}
          lastMonthExp={periodAnalytics.lastMonthExp}
          thisWeekExp={periodAnalytics.thisWeek}
          last30Exp={periodAnalytics.last30}
          projectedMonthEnd={periodAnalytics.projectedMonthEnd}
          isWidgetOn={isWidgetOn}
          masked={masked}
          fmtShort={fmtShort}
          curOf={curOf}
          navigate={navigate}
          onRunTemplate={(tp) => {
            const err = logSaved(tp, 'Logged from template', []);
            showToast(err || `Logged ${tp.title}`);
          }}
          onAddTemplate={() => navigate('recurring')}
        />
      </View>

      {/* 7. Recent Transactions (Exact HTML Demo pill "See all") */}
      <View>
        <View style={[styles.rowBetween, { marginBottom: 10, paddingHorizontal: 2 }]}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Recent transactions</Text>
          <Pressable
            onPress={() => navigate('search')}
            style={[styles.seeAllPill, { backgroundColor: theme.brandSoft }]}
          >
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brand }}>See all</Text>
          </Pressable>
        </View>

        {filteredTx.length === 0 ? (
          <View
            style={[
              styles.groupedCard,
              {
                backgroundColor: theme.surface,
                borderColor: theme.border,
                borderRadius: cardRadius,
                alignItems: 'center',
                paddingVertical: 24,
              },
            ]}
          >
            <Ionicons name="receipt-outline" size={26} color={theme.textMuted} />
            <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary, marginTop: 8 }}>
              No transactions this period
            </Text>
            <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
              Tap the + button below to add your first entry
            </Text>
          </View>
        ) : (
          <View>
            {filteredTx.slice(0, 5).map((tx) => (
              <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />
            ))}
          </View>
        )}
      </View>

      {/* Period Modal */}
      <BottomSheetModal visible={monthModal} title="Select Period" onClose={() => setMonthModal(false)}>
        {monthOptions.map((m) => (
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

      {/* Total Balance Breakdown Sheet */}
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

      {/* Customize Overview Cards Sheet */}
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
  brandLogo: { width: 36, height: 36, borderRadius: 12 },
  newPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  iconBoxBtn: { width: 36, height: 36, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  avatarBtn: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },
  ambientPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  inlineLink: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionLabel: { fontSize: 13, fontWeight: '700', marginBottom: 8, paddingHorizontal: 2 },
  repeatRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
    borderWidth: 1,
  },
  repeatBtn: { width: 40, height: 40, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  groupedCard: { borderWidth: 1, overflow: 'hidden' },
  getStartedRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  gsIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  widgetPromo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderWidth: 1,
    position: 'relative',
  },
  promoClose: { position: 'absolute', top: 10, right: 10, padding: 4 },
  miniWidgetMock: {
    width: 94,
    borderRadius: 16,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  miniWidgetPlus: {
    width: 24,
    height: 24,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addWidgetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    marginTop: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  styleChip: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999 },
  seeAllPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
  segBar: { flexDirection: 'row', padding: 4, borderRadius: 14, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
});
