import React, { useMemo, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { useFinora } from '../../context/FinoraContext';
import { byNewest, parseAmount, todayISO } from '../../utils/finance';
import { BottomSheetModal } from '../BottomSheetModal';
import { TxRow } from '../TxRow';
import { AccountCardFull } from './AccountCardFull';
import type { Account, Transaction } from '../../types';

interface AccountDetailViewProps {
  account: Account;
  onEdit: (acc: Account) => void;
  onSelectTx: (tx: Transaction) => void;
}

type TxGroupTab = 'daily' | 'weekly' | 'monthly' | 'yearly';

export const AccountDetailView: React.FC<AccountDetailViewProps> = ({
  account,
  onEdit,
  onSelectTx,
}) => {
  const insets = useSafeAreaInsets();
  const { theme, cardRadius } = useTheme();
  const {
    root,
    profile,
    updateProfile,
    navigate,
    goBack,
    openNewTx,
    getAccountStats,
    getAccountColor,
    getCatMeta,
    fmtMoney,
    showToast,
    curOf,
  } = useFinora();

  const [subFilter, setSubFilter] = useState<'all' | string>('all');
  const [catMode, setCatMode] = useState<'bar' | 'donut'>('bar');
  const [txGroup, setTxGroup] = useState<TxGroupTab>('monthly');
  const [emiModal, setEmiModal] = useState(false);
  const [emiTitle, setEmiTitle] = useState('');
  const [emiTotal, setEmiTotal] = useState('');
  const [emiMonths, setEmiMonths] = useState('6');

  const masked = (s: string) => (root.hideBalance ? '••••••' : s);

  const subAccounts = useMemo(
    () => profile.accounts.filter((a) => !a.archived && a.parentId === account.id),
    [profile.accounts, account.id]
  );

  const displayAcc = useMemo(() => {
    if (subFilter === 'all') return account;
    return profile.accounts.find((a) => a.id === subFilter) || account;
  }, [subFilter, account, profile.accounts]);

  const filterIds = useMemo(() => {
    if (subFilter === 'all') return [account.id, ...subAccounts.map((s) => s.id)];
    return [subFilter];
  }, [subFilter, account.id, subAccounts]);

  const txs = useMemo(() => {
    const all = profile.transactions
      .filter((t) => filterIds.includes(t.accountId) || (t.toAccountId && filterIds.includes(t.toAccountId)))
      .sort(byNewest);

    const now = Date.now();
    const dayMs = 86400000;
    const today = todayISO();
    const monthPrefix = today.slice(0, 7);
    const yearPrefix = today.slice(0, 4);

    if (txGroup === 'daily') return all.filter((t) => t.date === today);
    if (txGroup === 'weekly') {
      return all.filter((t) => {
        const ts = new Date(t.date).getTime();
        return !Number.isNaN(ts) && (now - ts) / dayMs <= 7;
      });
    }
    if (txGroup === 'monthly') return all.filter((t) => (t.date || '').startsWith(monthPrefix));
    return all.filter((t) => (t.date || '').startsWith(yearPrefix));
  }, [profile.transactions, filterIds, txGroup]);

  const allAccountTxs = useMemo(
    () =>
      profile.transactions
        .filter((t) => filterIds.includes(t.accountId) || (t.toAccountId && filterIds.includes(t.toAccountId)))
        .sort(byNewest),
    [profile.transactions, filterIds]
  );

  const combinedStats = useMemo(() => {
    if (subFilter !== 'all' || subAccounts.length === 0) {
      return getAccountStats(displayAcc);
    }
    let inc = 0;
    let exp = 0;
    let balance = 0;
    for (const a of [account, ...subAccounts]) {
      const s = getAccountStats(a);
      inc += s.inc;
      exp += s.exp;
      balance += a.isOwed ? -s.balance : s.balance;
    }
    return { inc, exp, balance: account.isOwed ? -balance : balance };
  }, [subFilter, subAccounts, account, displayAcc, getAccountStats]);

  const catBreakdown = useMemo(() => {
    const map: Record<string, number> = {};
    let totalExp = 0;
    for (const t of allAccountTxs) {
      if (t.type !== 'expense') continue;
      map[t.category] = (map[t.category] || 0) + t.amount;
      totalExp += t.amount;
    }
    const rows = Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .map(([name, amount]) => ({
        name,
        amount,
        pct: totalExp > 0 ? Math.round((amount / totalExp) * 100) : 0,
        meta: getCatMeta(name),
      }));
    return { totalExp, rows };
  }, [allAccountTxs, getCatMeta]);

  const col = getAccountColor(displayAcc.colorId);
  const pts = [5, 4, 3, 2, 1, 0].map(
    (w) => getAccountStats(displayAcc, w ? todayISO(new Date(Date.now() - w * 7 * 86400000)) : undefined).balance
  );
  const isLastActive = !displayAcc.archived && profile.accounts.filter((a) => !a.archived).length <= 1;

  const archive = () => {
    if (isLastActive) return showToast('Keep at least 1 account');
    updateProfile((p) => ({
      ...p,
      accounts: p.accounts.map((a) => (a.id === displayAcc.id ? { ...a, archived: true } : a)),
    }));
    navigate('accounts');
    showToast(`${displayAcc.name} archived`);
  };

  const remove = () => {
    if (isLastActive) return showToast('Keep at least 1 account');
    if (allAccountTxs.length > 0) {
      return Alert.alert(
        'Account has transactions',
        `${displayAcc.name} has ${allAccountTxs.length} transactions. Archive it to keep your history, or delete those transactions first.`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Archive', onPress: archive },
        ]
      );
    }
    Alert.alert('Delete account?', `${displayAcc.name} and its saved templates and recurring bills will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const uses = (x: { accountId: string; toAccountId?: string | null }) =>
            x.accountId === displayAcc.id || x.toAccountId === displayAcc.id;
          updateProfile((p) => ({
            ...p,
            accounts: p.accounts.filter((a) => a.id !== displayAcc.id),
            templates: p.templates.filter((x) => !uses(x)),
            recurring: p.recurring.filter((x) => !uses(x)),
          }));
          navigate('accounts');
          showToast('Account deleted');
        },
      },
    ]);
  };

  const code = curOf(displayAcc.id);
  const shownList = txs.length > 0 ? txs : allAccountTxs;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: 16, paddingBottom: Math.max(insets.bottom + 108, 120), gap: 14 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <Pressable
              onPress={goBack}
              style={[styles.backBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Ionicons name="arrow-back" size={18} color={theme.textPrimary} />
            </Pressable>
            <View>
              <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary }}>
                {displayAcc.name}
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted }}>
                {displayAcc.holder || profile.name} · {displayAcc.type}
              </Text>
            </View>
          </View>
        </View>

        {/* Sub-account filter chips */}
        {subAccounts.length > 0 && (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            <Pressable
              onPress={() => setSubFilter('all')}
              style={[
                styles.filterChip,
                {
                  backgroundColor: subFilter === 'all' ? theme.brand : theme.surface,
                  borderColor: subFilter === 'all' ? theme.brand : theme.border,
                },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: '700', color: subFilter === 'all' ? '#FFF' : theme.textPrimary }}>
                ✓ All
              </Text>
            </Pressable>
            {[account, ...subAccounts].map((sa) => {
              const active = subFilter === sa.id;
              return (
                <Pressable
                  key={sa.id}
                  onPress={() => setSubFilter(sa.id)}
                  style={[
                    styles.filterChip,
                    {
                      backgroundColor: active ? theme.brand : theme.surface,
                      borderColor: active ? theme.brand : theme.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={sa.icon as keyof typeof Ionicons.glyphMap}
                    size={13}
                    color={active ? '#FFF' : theme.brand}
                  />
                  <Text style={{ fontSize: 12, fontWeight: '700', color: active ? '#FFF' : theme.textPrimary }}>
                    {sa.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Hero Account Card */}
        <AccountCardFull
          account={displayAcc}
          holderFallback={profile.name}
          colorHex={col.hex}
          colorHex2={col.hex2}
          balanceStr={masked(fmtMoney(displayAcc.isOwed ? Math.abs(combinedStats.balance) : combinedStats.balance, code))}
          inStr={masked(fmtMoney(combinedStats.inc, code))}
          outStr={masked(fmtMoney(combinedStats.exp, code))}
          statusLabel={displayAcc.isOwed ? (combinedStats.balance < 0 ? 'In credit' : 'Owed') : 'Available'}
          subCount={subFilter === 'all' ? subAccounts.length : 0}
          points={pts}
        />

        {/* 2-Column Income / Expense Stat Cards */}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <View style={[styles.statIcon, { backgroundColor: theme.brandSoft }]}>
              <Ionicons name="trending-up" size={16} color={theme.brand} />
            </View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 8 }}>Income</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary, marginTop: 2 }}>
              {masked(fmtMoney(combinedStats.inc, code))}
            </Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <View style={[styles.statIcon, { backgroundColor: theme.dangerSoft }]}>
              <Ionicons name="trending-down" size={16} color={theme.danger} />
            </View>
            <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginTop: 8 }}>Expense</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: theme.textPrimary, marginTop: 2 }}>
              {masked(fmtMoney(combinedStats.exp, code))}
            </Text>
          </View>
        </View>

        {/* Categories Breakdown Card */}
        {catBreakdown.rows.length > 0 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <View style={styles.header}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Categories</Text>
              <View style={[styles.modeToggle, { backgroundColor: theme.surfaceMuted }]}>
                <Pressable
                  onPress={() => setCatMode('bar')}
                  style={[styles.modeBtn, catMode === 'bar' && { backgroundColor: theme.brand }]}
                >
                  <Ionicons name="bar-chart-outline" size={14} color={catMode === 'bar' ? '#FFF' : theme.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() => setCatMode('donut')}
                  style={[styles.modeBtn, catMode === 'donut' && { backgroundColor: theme.brand }]}
                >
                  <Ionicons name="pie-chart-outline" size={14} color={catMode === 'donut' ? '#FFF' : theme.textMuted} />
                </Pressable>
              </View>
            </View>

            <Text style={{ fontSize: 20, fontWeight: '800', color: theme.textPrimary, marginTop: 6 }}>
              {masked(fmtMoney(catBreakdown.totalExp, code))}
            </Text>

            {catMode === 'bar' ? (
              <View style={styles.stackedBar}>
                {catBreakdown.rows.map((r) => (
                  <View
                    key={r.name}
                    style={{
                      flex: Math.max(r.pct, 6),
                      backgroundColor: r.meta.hex,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {r.pct >= 14 && (
                      <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>{r.pct}%</Text>
                    )}
                  </View>
                ))}
              </View>
            ) : (
              <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                <View style={[styles.donutCircle, { borderColor: catBreakdown.rows[0].meta.hex }]}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
                    {catBreakdown.rows[0].pct}%
                  </Text>
                  <Text style={{ fontSize: 10, color: theme.textMuted }} numberOfLines={1}>
                    {catBreakdown.rows[0].name}
                  </Text>
                </View>
              </View>
            )}

            <View style={{ gap: 8, marginTop: 12 }}>
              {catBreakdown.rows.map((r) => (
                <View key={r.name} style={styles.header}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: r.meta.hex }} />
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textPrimary }}>{r.name}</Text>
                  </View>
                  <Text style={{ fontSize: 12.5, fontWeight: '800', color: theme.textPrimary }}>
                    {masked(fmtMoney(r.amount, code))}{' '}
                    <Text style={{ fontWeight: '600', color: theme.textMuted }}>{r.pct}%</Text>
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Credit Card Instalments / EMI Plans */}
        {displayAcc.type === 'Credit card' && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
            <View style={styles.header}>
              <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Instalment / EMI Plans</Text>
              <Pressable onPress={() => setEmiModal(true)}>
                <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>+ Add EMI</Text>
              </Pressable>
            </View>
            {(displayAcc.instalments || []).length === 0 ? (
              <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 8 }}>No active EMIs on this card.</Text>
            ) : (
              (displayAcc.instalments || []).map((emi) => (
                <View key={emi.id} style={[styles.emiRow, { backgroundColor: theme.surfaceMuted }]}>
                  <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>{emi.title}</Text>
                  <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>
                    {masked(fmtMoney(emi.total / emi.months, code))}/mo · {emi.paidMonths}/{emi.months} paid
                  </Text>
                </View>
              ))
            )}
          </View>
        )}

        {/* Transactions Section with Daily / Weekly / Monthly / Yearly tabs */}
        <View>
          <View style={[styles.header, { marginBottom: 8 }]}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Transactions</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textMuted }}>{shownList.length}</Text>
          </View>

          <View style={{ flexDirection: 'row', gap: 6, marginBottom: 12 }}>
            {(['daily', 'weekly', 'monthly', 'yearly'] as TxGroupTab[]).map((g) => {
              const active = txGroup === g;
              return (
                <Pressable
                  key={g}
                  onPress={() => setTxGroup(g)}
                  style={[
                    styles.groupTab,
                    {
                      backgroundColor: active ? theme.brand : theme.surface,
                      borderColor: active ? theme.brand : theme.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 11.5,
                      fontWeight: '700',
                      textTransform: 'capitalize',
                      color: active ? '#FFFFFF' : theme.textSecondary,
                    }}
                  >
                    {g}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {shownList.length === 0 ? (
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius, alignItems: 'center', paddingVertical: 22 }]}>
              <Text style={{ fontSize: 12.5, color: theme.textMuted }}>No transactions in this account yet.</Text>
            </View>
          ) : (
            shownList.map((tx) => <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />)
          )}
        </View>
      </ScrollView>

      {/* Floating Bottom Action Navbar (Delete, Archive, Edit + Add Transaction FAB) */}
      <View
        pointerEvents="box-none"
        style={[styles.floatingDockWrap, { bottom: Math.max(insets.bottom + 14, 20) }]}
      >
        <View
          style={[
            styles.floatingPill,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Pressable
            onPress={remove}
            accessibilityLabel="Delete account"
            style={[styles.dockBtn, { backgroundColor: theme.dangerSoft }]}
          >
            <Ionicons name="trash-outline" size={20} color={theme.danger} />
          </Pressable>
          <Pressable
            onPress={archive}
            accessibilityLabel="Archive account"
            style={[styles.dockBtn, { backgroundColor: theme.surfaceMuted }]}
          >
            <Ionicons name="archive-outline" size={20} color={theme.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => onEdit(displayAcc)}
            accessibilityLabel="Edit account"
            style={[styles.dockBtn, { backgroundColor: theme.brandSoft }]}
          >
            <Ionicons name="create-outline" size={20} color={theme.brand} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => openNewTx('expense', displayAcc.id)}
          accessibilityLabel="Add transaction to this account"
          style={[styles.dockFab, { backgroundColor: theme.brand }]}
        >
          <Ionicons name="add" size={26} color="#FFFFFF" />
        </Pressable>
      </View>

      {/* EMI Modal */}
      <BottomSheetModal visible={emiModal} title="Add Instalment Plan" onClose={() => setEmiModal(false)}>
        <TextInput
          value={emiTitle}
          onChangeText={setEmiTitle}
          placeholder="Purchase name"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary }]}
        />
        <TextInput
          value={emiTotal}
          onChangeText={setEmiTotal}
          keyboardType="numeric"
          placeholder="Total amount"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary, marginTop: 10 }]}
        />
        <TextInput
          value={emiMonths}
          onChangeText={setEmiMonths}
          keyboardType="numeric"
          placeholder="Months"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.inputBg, borderColor: theme.border, color: theme.textPrimary, marginTop: 10 }]}
        />
        <Pressable
          onPress={() => {
            const tot = parseAmount(emiTotal) || 0;
            const mo = parseInt(emiMonths, 10) || 6;
            if (!emiTitle.trim() || tot <= 0) return;
            updateProfile((p) => ({
              ...p,
              accounts: p.accounts.map((a) =>
                a.id === displayAcc.id
                  ? {
                      ...a,
                      instalments: [
                        { id: 'emi-' + Date.now(), title: emiTitle.trim(), total: tot, months: mo, paidMonths: 0 },
                        ...(a.instalments || []),
                      ],
                    }
                  : a
              ),
            }));
            setEmiTitle('');
            setEmiTotal('');
            setEmiModal(false);
            showToast('Instalment added');
          }}
          style={[styles.primaryBtn, { backgroundColor: theme.brand, marginTop: 12 }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save EMI</Text>
        </Pressable>
      </BottomSheetModal>
    </View>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: { width: 38, height: 38, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    borderWidth: 1,
  },
  statCard: { flex: 1, padding: 14, borderWidth: 1 },
  statIcon: { width: 32, height: 32, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  card: { padding: 15, borderWidth: 1 },
  modeToggle: { flexDirection: 'row', padding: 3, borderRadius: 10, gap: 2 },
  modeBtn: { paddingHorizontal: 8, paddingVertical: 5, borderRadius: 8 },
  stackedBar: { flexDirection: 'row', height: 24, borderRadius: 10, overflow: 'hidden', marginTop: 10 },
  donutCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 10,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
  },
  emiRow: { padding: 12, borderRadius: 14, marginTop: 8 },
  groupTab: { flex: 1, paddingVertical: 8, borderRadius: 12, borderWidth: 1, alignItems: 'center' },
  floatingDockWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  floatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
  },
  dockBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dockFab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
    shadowColor: '#0F7653',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },
  input: {
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 46,
    fontSize: 14,
  },
  primaryBtn: { paddingVertical: 14, borderRadius: 999, alignItems: 'center' },
});
