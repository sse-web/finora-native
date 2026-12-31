import { getMonthOptions, nowTime, parseAmount, todayISO } from '../utils/finance';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { TxRow } from '../components/TxRow';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { CURRENCIES } from '../theme/colors';
import type { Transaction } from '../types';

interface HomeScreenProps {
  onOpenProfile: () => void;
  onSelectTx: (tx: Transaction) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({ onOpenProfile, onSelectTx }) => {
  const { theme } = useTheme();
  const {
    root, profile, currency, updateRoot, updateProfile, navigate,
    getTotals, getFilteredTx, getCategoryBreakdown, fmtMoney, fmtShort,
    openNewTx, showToast,
  } = useFinora();

  const [monthModal, setMonthModal] = useState(false);
  const [curModal, setCurModal] = useState(false);
  const [tplModal, setTplModal] = useState(false);
  const [tplTitle, setTplTitle] = useState('');
  const [tplAmt, setTplAmt] = useState('');

  const totals = getTotals();
  const periodTx = getFilteredTx();
  const recent = periodTx.slice(0, 4);
  const bd = getCategoryBreakdown();
  const topCat = bd.items[0];
  const openLB = (profile.lendBorrow || []).filter((x) => !x.settled);
  const w = root.homeWidgets;
  const activeAccs = profile.accounts.filter((a) => !a.archived);
  const initials = (profile.name || 'AK').split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase();

  const labelTotals: Record<string, number> = {};
  periodTx.forEach((tx) => (tx.labels || []).forEach((l) => {
    labelTotals[l] = (labelTotals[l] || 0) + (tx.type === 'expense' ? tx.amount : 0);
  }));
  const topLabels = Object.entries(labelTotals).sort((a, b) => b[1] - a[1]);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.headerRow}>
        <View>
          <Text style={{ fontSize: 12, color: theme.textMuted, fontWeight: '500' }}>Good Morning,</Text>
          <Text style={{ fontSize: 19, fontWeight: '800', color: theme.textPrimary }}>{profile.name} 👋</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={() => setCurModal(true)}
            style={[styles.curPill, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>{currency.code} · {currency.symbol}</Text>
          </Pressable>
          <Pressable onPress={onOpenProfile} style={[styles.avatar, { backgroundColor: theme.brand }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>{initials}</Text>
          </Pressable>
        </View>
      </View>

      {/* Balance Hero Card */}
      <LinearGradient colors={['#0B5D40', '#108057', '#169B6A']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.heroCard}>
        <View style={styles.heroTopRow}>
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#D1FAE5' }}>Total Balance</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Pressable onPress={() => setMonthModal(true)} style={styles.heroPillBtn}>
              <Text style={styles.heroPillText}>{root.selectedMonth.split(' ')[0]}</Text>
              <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={() => updateRoot((prev) => ({ ...prev, hideBalance: !prev.hideBalance }))}
              style={styles.heroIconBtn}
            >
              <Ionicons name={root.hideBalance ? 'eye-off-outline' : 'eye-outline'} size={15} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        <Text style={styles.heroBalance}>
          {root.hideBalance ? '••••••••' : fmtMoney(totals.totalBalance)}
        </Text>

        <View style={styles.heroBottomRow}>
          <View style={styles.heroPillBtn}>
            <Ionicons name={totals.kept >= 0 ? 'trending-up' : 'trending-down'} size={13} color="#D1FAE5" />
            <Text style={styles.heroPillText}>
              {totals.kept >= 0 ? `Saved ${fmtShort(totals.kept)}` : `Over by ${fmtShort(Math.abs(totals.kept))}`}
            </Text>
          </View>
          <Pressable onPress={() => navigate('accounts')}>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#D1FAE5' }}>{activeAccs.length} accounts</Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* In / Out / Kept */}
      <View style={styles.threeCol}>
        <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>In</Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }} numberOfLines={1}>
            {root.hideBalance ? '••••' : fmtShort(totals.totalIn)}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>Out</Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }} numberOfLines={1}>
            {root.hideBalance ? '••••' : fmtShort(totals.totalOut)}
          </Text>
        </View>
        <View style={[styles.statBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>Kept</Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: totals.kept >= 0 ? theme.brand : theme.danger, marginTop: 4 }} numberOfLines={1}>
            {root.hideBalance ? '••••' : fmtShort(totals.kept)}
          </Text>
        </View>
      </View>

      {/* Quick Actions */}
      <View style={styles.fourCol}>
        {[
          { label: 'Expense', icon: 'paper-plane-outline' as const, onPress: () => openNewTx('expense') },
          { label: 'Income', icon: 'download-outline' as const, onPress: () => openNewTx('income') },
          { label: 'Transfer', icon: 'swap-horizontal-outline' as const, onPress: () => openNewTx('transfer') },
          { label: 'Split Bill', icon: 'git-branch-outline' as const, onPress: () => navigate('split') },
        ].map((a) => (
          <Pressable key={a.label} onPress={a.onPress} style={styles.quickAction}>
            <View style={[styles.quickTile, { backgroundColor: theme.brandSoft, borderColor: theme.border }]}>
              <Ionicons name={a.icon} size={20} color={theme.brand} />
            </View>
            <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textSecondary, marginTop: 5 }}>{a.label}</Text>
          </Pressable>
        ))}
      </View>

      {/* Overview Bento Grid */}
      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Overview</Text>
          <Pressable onPress={() => navigate('settings')} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="options-outline" size={14} color={theme.brand} />
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.brand }}>Customize</Text>
          </Pressable>
        </View>

        <View style={styles.bentoGrid}>
          {w.safeDay && (
            <Pressable onPress={() => navigate('budget')} style={[styles.bentoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.bentoTop}>
                <Text style={[styles.bentoLabel, { color: theme.textMuted }]}>Safe / day</Text>
                <Ionicons name="sunny-outline" size={16} color={theme.brand} />
              </View>
              <Text style={[styles.bentoVal, { color: theme.brand }]}>{root.hideBalance ? '••••' : fmtShort(totals.dailySafe)}</Text>
              <View style={[styles.progressBg, { backgroundColor: theme.surfaceMuted }]}>
                <View style={[styles.progressFill, { width: `${totals.budgetPct}%`, backgroundColor: theme.brand }]} />
              </View>
              <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 5 }}>{totals.budgetPct}% of {fmtShort(profile.monthlyBudget)}</Text>
            </Pressable>
          )}

          {w.netWorth && (
            <Pressable onPress={() => navigate('networth')} style={[styles.bentoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.bentoTop}>
                <Text style={[styles.bentoLabel, { color: theme.textMuted }]}>Net worth</Text>
                <Ionicons name="trending-up-outline" size={16} color={theme.brand} />
              </View>
              <Text style={[styles.bentoVal, { color: theme.textPrimary }]}>{root.hideBalance ? '••••' : fmtShort(totals.netWorth)}</Text>
              <Text style={{ fontSize: 10, color: theme.brand, fontWeight: '600', marginTop: 8 }}>
                {profile.assets.length} assets · {profile.loans.length} loans
              </Text>
            </Pressable>
          )}

          {w.calendar && (
            <Pressable onPress={() => navigate('reports')} style={[styles.bentoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.bentoTop}>
                <Text style={[styles.bentoLabel, { color: theme.textMuted }]}>Calendar</Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: theme.brand }}>{totals.activeDays.size}/31 d</Text>
              </View>
              <View style={styles.heatGrid}>
                {Array.from({ length: 28 }).map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.heatDot,
                      { backgroundColor: totals.activeDays.has(idx + 4) ? theme.brand : theme.surfaceMuted },
                    ]}
                  />
                ))}
              </View>
              <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 6 }}>{periodTx.length} transactions</Text>
            </Pressable>
          )}

          {w.lendBorrow && (
            <Pressable onPress={() => navigate('lendborrow')} style={[styles.bentoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.bentoTop}>
                <Text style={[styles.bentoLabel, { color: theme.textMuted }]}>Lend & borrow</Text>
                <Ionicons name="people-outline" size={16} color={theme.brand} />
              </View>
              <Text style={[styles.bentoVal, { color: theme.textPrimary }]}>{openLB.length} open</Text>
              <Text style={{ fontSize: 10, color: theme.brand, fontWeight: '600', marginTop: 8 }}>+ Add entry →</Text>
            </Pressable>
          )}

          {w.goals && (
            <Pressable onPress={() => navigate('goals')} style={[styles.bentoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.bentoTop}>
                <Text style={[styles.bentoLabel, { color: theme.textMuted }]}>Goals</Text>
                <Ionicons name="flag-outline" size={16} color={theme.brand} />
              </View>
              <Text style={[styles.bentoVal, { color: theme.textPrimary }]}>{profile.goals.length} active</Text>
              <Text style={{ fontSize: 10, color: theme.brand, fontWeight: '600', marginTop: 8 }}>+ Add goal →</Text>
            </Pressable>
          )}

          {w.labels && (
            <Pressable onPress={() => navigate('search')} style={[styles.bentoCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.bentoTop}>
                <Text style={[styles.bentoLabel, { color: theme.textMuted }]}>Labels</Text>
                <Ionicons name="pricetag-outline" size={16} color={theme.brand} />
              </View>
              <Text style={[styles.bentoVal, { color: theme.textPrimary, fontSize: 14 }]} numberOfLines={1}>
                {topLabels.length ? `#${topLabels[0][0]}` : 'No labels'}
              </Text>
              <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 8 }}>
                {topLabels.length ? `${fmtShort(topLabels[0][1])} · ${topLabels.length} used` : 'Tag records'}
              </Text>
            </Pressable>
          )}
        </View>

        {w.habits && (
          <View style={[styles.habitsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <View style={[styles.scoreRing, { borderColor: theme.brand }]}>
                <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brand }}>{totals.habitsScore}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>Spending habits · {totals.habitsScore}/100</Text>
                <Text style={{ fontSize: 11, color: theme.textMuted }}>
                  Top: {topCat ? `${topCat.name} (${topCat.pct}%)` : 'None yet'}
                </Text>
              </View>
            </View>
            <Pressable onPress={() => navigate('reports')} style={[styles.smallPill, { backgroundColor: theme.brandSoft }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>Insights</Text>
            </Pressable>
          </View>
        )}

        {w.templates && (
          <View style={[styles.tplCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <View style={styles.sectionHeader}>
              <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>⚡ Quick Templates</Text>
              <Pressable onPress={() => navigate('recurring')}>
                <Text style={{ fontSize: 11, fontWeight: '600', color: theme.brand }}>Recurring ({profile.recurring.length}) →</Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {profile.templates.map((tpl) => (
                <Pressable
                  key={tpl.id}
                  onPress={() => {
                    updateProfile((p) => ({
                      ...p,
                      transactions: [
                        {
                          id: 'tx-' + Date.now(),
                          title: tpl.title,
                          category: tpl.category,
                          type: tpl.type,
                          amount: tpl.amount,
                          accountId: tpl.accountId,
                          description: 'From template',
                          date: todayISO(),
                          time: nowTime(),
                          attachmentName: '',
                          labels: [],
                        },
                        ...p.transactions,
                      ],
                    }));
                    showToast(`Logged ${tpl.title} (${fmtShort(tpl.amount)})`);
                  }}
                  style={[styles.tplChip, { backgroundColor: theme.brandSoft }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: '600', color: theme.brandDark }}>{tpl.title}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.brand }}>{fmtShort(tpl.amount)}</Text>
                </Pressable>
              ))}
              <Pressable onPress={() => setTplModal(true)} style={[styles.tplChip, { borderWidth: 1, borderStyle: 'dashed', borderColor: theme.border }]}>
                <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textSecondary }}>+ New</Text>
              </Pressable>
            </ScrollView>
          </View>
        )}
      </View>

      {/* Recent Transactions */}
      <View>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: theme.textPrimary }]}>Recent Transactions</Text>
          <Pressable onPress={() => navigate('search')}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>See All →</Text>
          </Pressable>
        </View>
        {recent.length ? (
          recent.map((tx) => <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />)
        ) : (
          <View style={[styles.emptyBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ fontSize: 12, color: theme.textMuted }}>No records in this period. Tap + to add one.</Text>
          </View>
        )}
      </View>

      {/* Period Picker Sheet */}
      <BottomSheetModal visible={monthModal} title="Select Period" onClose={() => setMonthModal(false)}>
        {getMonthOptions(profile.transactions).map((m) => (
          <Pressable
            key={m.id}
            onPress={() => {
              updateRoot((prev) => ({ ...prev, selectedMonth: m.id }));
              setMonthModal(false);
              showToast(`Period: ${m.label}`);
            }}
            style={[styles.sheetRow, { backgroundColor: root.selectedMonth === m.id ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{m.label}</Text>
            {root.selectedMonth === m.id && <Ionicons name="checkmark-circle" size={18} color={theme.brand} />}
          </Pressable>
        ))}
      </BottomSheetModal>

      {/* Currency Sheet */}
      <BottomSheetModal visible={curModal} title="Select Currency" onClose={() => setCurModal(false)}>
        {CURRENCIES.map((c) => (
          <Pressable
            key={c.code}
            onPress={() => {
              updateProfile((p) => ({ ...p, currencyCode: c.code }));
              setCurModal(false);
              showToast(`Currency: ${c.code}`);
            }}
            style={[styles.sheetRow, { backgroundColor: c.code === currency.code ? theme.brandSoft : theme.surfaceMuted }]}
          >
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{c.symbol}  {c.name} ({c.code})</Text>
            {c.code === currency.code && <Ionicons name="checkmark-circle" size={18} color={theme.brand} />}
          </Pressable>
        ))}
      </BottomSheetModal>

      {/* Add Template Sheet */}
      <BottomSheetModal visible={tplModal} title="New Quick Template" onClose={() => setTplModal(false)}>
        <TextInput
          value={tplTitle}
          onChangeText={setTplTitle}
          placeholder="e.g. Gym Shake"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary }]}
        />
        <TextInput
          value={tplAmt}
          onChangeText={setTplAmt}
          keyboardType="numeric"
          placeholder="Amount"
          placeholderTextColor={theme.textMuted}
          style={[styles.input, { backgroundColor: theme.surfaceMuted, borderColor: theme.border, color: theme.textPrimary, marginTop: 10 }]}
        />
        <Pressable
          onPress={() => {
            const amt = parseAmount(tplAmt) || 0;
            if (!tplTitle.trim() || amt <= 0) return;
            updateProfile((p) => ({
              ...p,
              templates: [...p.templates, { id: 'tpl-' + Date.now(), title: tplTitle.trim(), amount: amt, category: 'Food', accountId: p.accounts[0].id, type: 'expense' }],
            }));
            setTplTitle('');
            setTplAmt('');
            setTplModal(false);
            showToast('Template added');
          }}
          style={[styles.saveBtn, { backgroundColor: theme.brand }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Save Template</Text>
        </Pressable>
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  curPill: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  heroCard: { borderRadius: 26, padding: 20 },
  heroTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroPillBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  heroPillText: { fontSize: 11, fontWeight: '600', color: '#FFFFFF' },
  heroIconBtn: { backgroundColor: 'rgba(255,255,255,0.16)', padding: 6, borderRadius: 999 },
  heroBalance: { fontSize: 32, fontWeight: '800', color: '#FFFFFF', marginTop: 10, letterSpacing: -0.5 },
  heroBottomRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 16 },
  threeCol: { flexDirection: 'row', gap: 10 },
  statBox: { flex: 1, padding: 12, borderRadius: 16, borderWidth: 1 },
  fourCol: { flexDirection: 'row', justifyContent: 'space-between' },
  quickAction: { alignItems: 'center', width: '23%' },
  quickTile: { width: 52, height: 52, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700' },
  bentoGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  bentoCard: { width: '48%', padding: 14, borderRadius: 18, borderWidth: 1 },
  bentoTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bentoLabel: { fontSize: 11, fontWeight: '600' },
  bentoVal: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  progressBg: { height: 6, borderRadius: 999, marginTop: 8, overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: 999 },
  heatGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 3, marginTop: 8 },
  heatDot: { width: '12%', height: 7, borderRadius: 2 },
  habitsCard: { marginTop: 10, padding: 14, borderRadius: 18, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  scoreRing: { width: 42, height: 42, borderRadius: 21, borderWidth: 3.5, alignItems: 'center', justifyContent: 'center' },
  smallPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  tplCard: { marginTop: 10, padding: 14, borderRadius: 18, borderWidth: 1 },
  tplChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12 },
  emptyBox: { padding: 24, borderRadius: 18, borderWidth: 1, alignItems: 'center' },
  sheetRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14, borderRadius: 16, marginBottom: 8 },
  input: { borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14 },
  saveBtn: { marginTop: 14, paddingVertical: 14, borderRadius: 999, alignItems: 'center' },
});
