import { getMonthOptions } from '../utils/finance';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { CSV_HEADER, toCsv } from '../services/csv';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { BarOrLineChartSvg } from '../components/SvgCharts';
import { BottomSheetModal } from '../components/BottomSheetModal';

export const ReportsScreen: React.FC = () => {
  const { theme } = useTheme();
  const { root, profile, updateRoot, navigate, getTotals, getCategoryBreakdown, getFilteredTx, fmtMoney, fmtShort, showToast, curOf, getAccountById } = useFinora();
  const [chartMode, setChartMode] = useState<'bar' | 'line'>('bar');
  const [monthModal, setMonthModal] = useState(false);
  const [stmtModal, setStmtModal] = useState(false);

  const totals = getTotals();
  const bd = getCategoryBreakdown();
  const topCat = bd.items[0];

  const exportCsv = async () => {
    try {
      const nameOf = (id?: string | null) => (id ? getAccountById(id).name : '');
      const csv = toCsv([
        CSV_HEADER,
        ...getFilteredTx().map((t) => [
          t.date, t.title, t.category, t.type, String(t.amount), curOf(t.accountId),
          nameOf(t.accountId), nameOf(t.toAccountId), t.time, t.description, (t.labels || []).join(';'),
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
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 14 }}>
      <View style={styles.header}>
        <View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: theme.textPrimary }}>Reports</Text>
          <Pressable onPress={() => setMonthModal(true)} style={[styles.monthPill, { backgroundColor: theme.brand }]}>
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>{root.selectedMonth}</Text>
            <Ionicons name="chevron-down" size={12} color="#FFFFFF" />
          </Pressable>
        </View>
        <Pressable onPress={() => setStmtModal(true)} style={[styles.stmtBtn, { backgroundColor: theme.brandSoft }]}>
          <Ionicons name="download-outline" size={15} color={theme.brand} />
          <Text style={{ fontSize: 12, fontWeight: '700', color: theme.brand }}>Statement</Text>
        </Pressable>
      </View>

      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={[styles.card, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>Income</Text>
          <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }}>{fmtMoney(totals.totalIn)}</Text>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>Net: {fmtShort(totals.kept)}</Text>
        </View>
        <View style={[styles.card, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.danger }}>Expense</Text>
          <Text style={{ fontSize: 17, fontWeight: '800', color: theme.textPrimary, marginTop: 4 }}>{fmtMoney(totals.totalOut)}</Text>
          <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>{totals.expenseCount} expenses</Text>
        </View>
      </View>

      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Quick Insights</Text>
      <View style={styles.grid2}>
        {[
          { label: 'Savings Rate', val: `${totals.savingsRate}%`, sub: `${fmtShort(totals.kept)} kept`, color: theme.brand },
          { label: 'Avg. Daily', val: fmtShort(totals.avgDaily), sub: 'across 31 days', color: theme.textPrimary },
          { label: 'Avg. Transaction', val: fmtShort(totals.avgTx), sub: `${totals.expenseCount} expenses`, color: theme.textPrimary },
          { label: 'Peak Day', val: totals.peakDay, sub: fmtShort(totals.peakAmt), color: theme.danger },
        ].map((q) => (
          <View key={q.label} style={[styles.card, { width: '48%', backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>{q.label}</Text>
            <Text style={{ fontSize: 16, fontWeight: '800', color: q.color, marginTop: 4 }}>{q.val}</Text>
            <Text style={{ fontSize: 10, color: theme.textMuted, marginTop: 2 }}>{q.sub}</Text>
          </View>
        ))}
      </View>

      {topCat && (
        <View style={[styles.card, styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Top Category</Text>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{topCat.name}</Text>
          </View>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.danger }}>{fmtMoney(topCat.amount)} ({topCat.pct}%)</Text>
        </View>
      )}

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={[styles.header, { marginBottom: 10 }]}>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Income vs Expense</Text>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Pressable onPress={() => setChartMode('bar')} style={[styles.togglePill, { backgroundColor: chartMode === 'bar' ? theme.brand : theme.surfaceMuted }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: chartMode === 'bar' ? '#FFFFFF' : theme.textSecondary }}>Bar</Text>
            </Pressable>
            <Pressable onPress={() => setChartMode('line')} style={[styles.togglePill, { backgroundColor: chartMode === 'line' ? theme.brand : theme.surfaceMuted }]}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: chartMode === 'line' ? '#FFFFFF' : theme.textSecondary }}>Line</Text>
            </Pressable>
          </View>
        </View>
        <BarOrLineChartSvg mode={chartMode} income={totals.totalIn} expense={totals.totalOut} />
      </View>

      <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>Financial Reports</Text>
      {[
        { title: 'Budget Performance', sub: 'Track budget vs actual spending', onPress: () => navigate('budget') },
        { title: 'Goal Progress', sub: 'Financial goals tracking with milestones', onPress: () => navigate('goals') },
        { title: 'Net Worth Summary', sub: 'Accounts + Assets minus Loans', onPress: () => navigate('networth') },
        { title: 'Statement & CSV Export', sub: 'All period transactions with totals', onPress: () => setStmtModal(true) },
      ].map((r) => (
        <Pressable key={r.title} onPress={r.onPress} style={[styles.card, styles.header, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View>
            <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{r.title}</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>{r.sub}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.textMuted} />
        </Pressable>
      ))}

      <BottomSheetModal visible={monthModal} title="Select Period" onClose={() => setMonthModal(false)}>
        {getMonthOptions(profile.transactions).map((m) => (
          <Pressable key={m.id} onPress={() => { updateRoot((p) => ({ ...p, selectedMonth: m.id })); setMonthModal(false); }} style={[styles.sheetOpt, { backgroundColor: root.selectedMonth === m.id ? theme.brandSoft : theme.surfaceMuted }]}>
            <Text style={{ fontWeight: '700', color: theme.textPrimary }}>{m.label}</Text>
          </Pressable>
        ))}
      </BottomSheetModal>

      <BottomSheetModal visible={stmtModal} title="Statement Preview" onClose={() => setStmtModal(false)}>
        <Text style={{ fontSize: 12, color: theme.textMuted, marginBottom: 10 }}>
          Profile: {profile.name} · {root.selectedMonth}
        </Text>
        <View style={[styles.sheetOpt, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary }}>
            In: {fmtMoney(totals.totalIn)} · Out: {fmtMoney(totals.totalOut)} · Net: {fmtMoney(totals.kept)}
          </Text>
        </View>
        {getFilteredTx().slice(0, 8).map((tx) => (
          <View key={tx.id} style={{ flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 6 }}>
            <Text style={{ fontSize: 12, color: theme.textPrimary }}>{tx.date} · {tx.title}</Text>
            <Text style={{ fontSize: 12, fontWeight: '700', color: tx.type === 'income' ? theme.brand : theme.textPrimary }}>{fmtMoney(tx.amount, curOf(tx.accountId))}</Text>
          </View>
        ))}
        <Pressable onPress={exportCsv} style={[styles.exportBtn, { backgroundColor: theme.brand }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Share / Export CSV</Text>
        </Pressable>
      </BottomSheetModal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monthPill: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, marginTop: 4 },
  stmtBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  card: { padding: 14, borderRadius: 18, borderWidth: 1 },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  togglePill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  sheetOpt: { padding: 14, borderRadius: 14, marginBottom: 8 },
  exportBtn: { marginTop: 14, paddingVertical: 14, borderRadius: 999, alignItems: 'center' },
});
