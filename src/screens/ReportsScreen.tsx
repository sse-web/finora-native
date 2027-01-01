import { getMonthOptions } from '../utils/finance';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { CSV_HEADER, toCsv } from '../services/csv';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { BarOrLineChartSvg, DonutSvg } from '../components/SvgCharts';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { StatementModal } from '../components/StatementModal';

export const ReportsScreen: React.FC = () => {
  const { theme, cardRadius } = useTheme();
  const {
    root,
    profile,
    updateRoot,
    navigate,
    getTotals,
    getCategoryBreakdown,
    getFilteredTx,
    fmtMoney,
    fmtShort,
    showToast,
    curOf,
    getAccountById,
  } = useFinora();
  const [chartMode, setChartMode] = useState<'bar' | 'line'>('bar');
  const [monthModal, setMonthModal] = useState(false);
  const [stmtModal, setStmtModal] = useState(false);

  const totals = getTotals();
  const bd = getCategoryBreakdown();
  const topCat = bd.items[0];
  const filteredTx = getFilteredTx();

  const exportCsv = async () => {
    try {
      const nameOf = (id?: string | null) => (id ? getAccountById(id).name : '');
      const csv = toCsv([
        CSV_HEADER,
        ...filteredTx.map((t) => [
          t.date,
          t.title,
          t.category,
          t.type,
          String(t.amount),
          curOf(t.accountId),
          nameOf(t.accountId),
          nameOf(t.toAccountId),
          t.time,
          t.description,
          (t.labels || []).join(';'),
        ]),
      ]);
      const uri = `${FileSystem.cacheDirectory || ''}finora_statement.csv`;
      await FileSystem.writeAsStringAsync(uri, csv);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Export Finora Statement' });
      }
      showToast('Statement CSV ready');
    } catch {
      showToast('Could not export CSV');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 14 }}
    >
      <View style={styles.header}>
        <View>
          <Text style={{ fontSize: 22, fontWeight: '800', color: theme.textPrimary }}>Reports</Text>
          <Pressable onPress={() => setMonthModal(true)} style={[styles.monthPill, { backgroundColor: theme.brand }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{root.selectedMonth}</Text>
            <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Pressable onPress={exportCsv} style={[styles.iconPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="document-text-outline" size={16} color={theme.textPrimary} />
          </Pressable>
          <Pressable onPress={() => setStmtModal(true)} style={[styles.stmtBtn, { backgroundColor: theme.brandSoft }]}>
            <Ionicons name="receipt-outline" size={15} color={theme.brand} />
            <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Statement</Text>
          </Pressable>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.card, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>Income</Text>
          <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }}>
            {root.hideBalance ? '••••••' : fmtMoney(totals.totalIn)}
          </Text>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>
            Net: {root.hideBalance ? '••••' : fmtShort(totals.kept)}
          </Text>
        </View>
        <View style={[styles.card, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.danger }}>Expense</Text>
          <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }}>
            {root.hideBalance ? '••••••' : fmtMoney(totals.totalOut)}
          </Text>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>{totals.expenseCount} expenses</Text>
        </View>
      </View>

      <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Quick Insights</Text>
      <View style={styles.grid2}>
        {[
          { label: 'Savings Rate', val: `${totals.savingsRate}%`, sub: `${fmtShort(totals.kept)} kept`, color: theme.brand },
          { label: 'Avg. Daily', val: fmtShort(totals.avgDaily), sub: `across ${totals.days} days`, color: theme.textPrimary },
          { label: 'Avg. Transaction', val: fmtShort(totals.avgTx), sub: `${totals.expenseCount} expenses`, color: theme.textPrimary },
          { label: 'Peak Spending', val: totals.peakDay, sub: fmtShort(totals.peakAmt), color: theme.danger },
        ].map((q) => (
          <View
            key={q.label}
            style={[styles.card, { width: '48.2%', backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}
          >
            <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>{q.label}</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: q.color, marginTop: 4 }}>
              {root.hideBalance && q.label !== 'Savings Rate' ? '••••' : q.val}
            </Text>
            <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>{q.sub}</Text>
          </View>
        ))}
      </View>

      {topCat && (
        <View style={[styles.card, styles.header, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Top Category</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{topCat.name}</Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.danger }}>
            {root.hideBalance ? '••••' : `${fmtMoney(topCat.amount)} (${topCat.pct}%)`}
          </Text>
        </View>
      )}

      {totals.largestExp && (
        <View style={[styles.card, styles.header, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Largest Expense</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }} numberOfLines={1}>
              {totals.largestExp.title}
            </Text>
            <Text style={{ fontSize: 10, color: theme.textMuted }}>
              {totals.largestExp.category} · {totals.largestExp.date}
            </Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.danger }}>
            {root.hideBalance ? '••••' : fmtMoney(totals.largestExp.amount, curOf(totals.largestExp.accountId))}
          </Text>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <View style={[styles.header, { marginBottom: 10 }]}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Income vs Expense</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable
              onPress={() => setChartMode('bar')}
              style={[styles.togglePill, { backgroundColor: chartMode === 'bar' ? theme.brand : theme.surfaceMuted }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: chartMode === 'bar' ? '#FFFFFF' : theme.textSecondary }}>Bar</Text>
            </Pressable>
            <Pressable
              onPress={() => setChartMode('line')}
              style={[styles.togglePill, { backgroundColor: chartMode === 'line' ? theme.brand : theme.surfaceMuted }]}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: chartMode === 'line' ? '#FFFFFF' : theme.textSecondary }}>Line</Text>
            </Pressable>
          </View>
        </View>
        <BarOrLineChartSvg mode={chartMode} {...totals.chart} />
      </View>

      {bd.items.length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginBottom: 12 }}>
            Spending by Category
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <DonutSvg
              slices={bd.items.slice(0, 6).map((it) => ({ pct: it.pct, color: it.meta.hex }))}
              size={112}
            />
            <View style={{ flex: 1, gap: 6 }}>
              {bd.items.slice(0, 5).map((it) => (
                <View key={it.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: it.meta.hex }} />
                  <Text style={{ flex: 1, fontSize: 12, fontWeight: '600', color: theme.textPrimary }} numberOfLines={1}>
                    {it.name}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textSecondary }}>{it.pct}%</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      )}

      <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>Financial Reports</Text>
      {[
        { title: 'Statement & PDF Export', sub: 'A4 statement preview with one-tap PDF download', icon: 'document-outline', onPress: () => setStmtModal(true) },
        { title: 'Budget Performance', sub: 'Track budget vs actual spending', icon: 'pie-chart-outline', onPress: () => navigate('budget') },
        { title: 'Goal Progress', sub: 'Financial goals tracking with milestones', icon: 'flag-outline', onPress: () => navigate('goals') },
        { title: 'Net Worth Summary', sub: 'Accounts + Assets minus Loans', icon: 'trending-up-outline', onPress: () => navigate('networth') },
        { title: 'Recurring & Bills', sub: 'Scheduled subscriptions and bills', icon: 'repeat-outline', onPress: () => navigate('recurring') },
        { title: 'Lend & Borrow Ledger', sub: 'Track who owes you and what you owe', icon: 'people-outline', onPress: () => navigate('lendborrow') },
      ].map((r) => (
        <Pressable
          key={r.title}
          onPress={r.onPress}
          style={[styles.card, styles.header, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
            <View style={[styles.repIcon, { backgroundColor: theme.brandSoft }]}>
              <Ionicons name={r.icon as keyof typeof Ionicons.glyphMap} size={18} color={theme.brand} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{r.title}</Text>
              <Text style={{ fontSize: 11, color: theme.textMuted }}>{r.sub}</Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </Pressable>
      ))}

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

      <StatementModal
        visible={stmtModal}
        onClose={() => setStmtModal(false)}
        transactions={filteredTx}
        periodLabel={root.selectedMonth}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthPill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginTop: 4 },
  iconPill: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stmtBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  card: { padding: 14, borderWidth: 1 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  togglePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  repIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
});
