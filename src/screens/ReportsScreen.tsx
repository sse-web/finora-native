import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { getMonthOptions } from '../utils/finance';
import { CSV_HEADER, toCsv } from '../services/csv';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { BarOrLineChartSvg, DonutSvg } from '../components/SvgCharts';
import { StatementModal } from '../components/StatementModal';

function compactMonthLabel(label: string): string {
  if (!label || label.toLowerCase().includes('all')) return 'All Time';
  const parts = label.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0].slice(0, 3)} ${parts[1].slice(-2)}`;
  }
  return label;
}

export const ReportsScreen: React.FC = () => {
  const { theme, cardRadius, isDark } = useTheme();
  const {
    root,
    profile,
    updateRoot,
    navigate,
    getTotals,
    getCategoryBreakdown,
    getFilteredTx,
    getCatMeta,
    toMain,
    fmtMoney,
    fmtShort,
    showToast,
    curOf,
    getAccountById,
  } = useFinora();

  const [chartMode, setChartMode] = useState<'bar' | 'line'>('bar');
  const [catTab, setCatTab] = useState<'expense' | 'income'>('expense');
  const [stmtModal, setStmtModal] = useState(false);

  const totals = getTotals();
  const expenseBd = getCategoryBreakdown();
  const filteredTx = getFilteredTx();
  const monthOptions = useMemo(() => getMonthOptions(profile.transactions), [profile.transactions]);

  const incomeBd = useMemo(() => {
    const map: Record<string, number> = {};
    let total = 0;
    filteredTx.forEach((tx) => {
      if (tx.type !== 'income') return;
      const amt = toMain(tx.amount, tx.accountId);
      map[tx.category] = (map[tx.category] || 0) + amt;
      total += amt;
    });
    const items = Object.entries(map)
      .map(([name, amount]) => ({
        name,
        amount,
        pct: total > 0 ? Math.round((amount / total) * 100) : 0,
        meta: getCatMeta(name),
      }))
      .sort((a, b) => b.amount - a.amount);
    return { total, items };
  }, [filteredTx, toMain, getCatMeta]);

  const activeBd = catTab === 'expense' ? expenseBd : incomeBd;
  const topCat = expenseBd.items[0];
  const dangerSoft = isDark ? 'rgba(239, 68, 68, 0.14)' : '#FEF2F2';
  const masked = (val: string) => (root.hideBalance ? '••••••' : val);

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

  const financialReports = [
    {
      title: 'Statement & PDF Export',
      sub: 'A4 statement preview with one-tap PDF download',
      icon: 'document-text-outline' as const,
      tint: theme.brand,
      tintBg: theme.brandSoft,
      onPress: () => setStmtModal(true),
    },
    {
      title: 'Budget Performance',
      sub: 'Track budget vs actual spending',
      icon: 'pie-chart-outline' as const,
      tint: '#2563EB',
      tintBg: isDark ? 'rgba(37,99,235,0.16)' : '#EFF6FF',
      onPress: () => navigate('budget'),
    },
    {
      title: 'Goal Progress',
      sub: 'Financial goals tracking with milestones',
      icon: 'flag-outline' as const,
      tint: '#7C3AED',
      tintBg: isDark ? 'rgba(124,58,237,0.16)' : '#F5F3FF',
      onPress: () => navigate('goals'),
    },
    {
      title: 'Net Worth Summary',
      sub: 'Accounts + Assets minus Loans',
      icon: 'trending-up-outline' as const,
      tint: '#0D9488',
      tintBg: isDark ? 'rgba(13,148,136,0.16)' : '#F0FDFA',
      onPress: () => navigate('networth'),
    },
    {
      title: 'Recurring & Bills',
      sub: 'Scheduled subscriptions and bills',
      icon: 'repeat-outline' as const,
      tint: '#D97706',
      tintBg: isDark ? 'rgba(217,119,6,0.16)' : '#FFFBEB',
      onPress: () => navigate('recurring'),
    },
    {
      title: 'Lend & Borrow Ledger',
      sub: 'Track who owes you and what you owe',
      icon: 'people-outline' as const,
      tint: '#E11D48',
      tintBg: isDark ? 'rgba(225,29,72,0.16)' : '#FFF1F2',
      onPress: () => navigate('lendborrow'),
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 112, gap: 14 }}
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Header: Title + CSV Quick Export + Solid Emerald Statement Pill */}
      <View style={styles.header}>
        <Text style={{ fontSize: 22, fontWeight: '800', color: theme.textPrimary, letterSpacing: -0.3 }}>
          Reports
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Pressable
            onPress={exportCsv}
            style={[styles.csvIconBtn, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Ionicons name="download-outline" size={16} color={theme.textPrimary} />
          </Pressable>
          <Pressable
            onPress={() => setStmtModal(true)}
            style={[styles.stmtBtn, { backgroundColor: theme.brand }]}
          >
            <Ionicons name="receipt-outline" size={14} color="#FFFFFF" />
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#FFFFFF' }}>Statement</Text>
          </Pressable>
        </View>
      </View>

      {/* 2. Horizontal Month Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
      >
        {monthOptions.map((m) => {
          const active = root.selectedMonth === m.id;
          return (
            <Pressable
              key={m.id}
              onPress={() => updateRoot((p) => ({ ...p, selectedMonth: m.id }))}
              style={[
                styles.monthChip,
                {
                  backgroundColor: active ? theme.brand : theme.surface,
                  borderColor: active ? theme.brand : theme.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: '700',
                  color: active ? '#FFFFFF' : theme.textSecondary,
                }}
              >
                {compactMonthLabel(m.label)}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 3. Summary Card: Total balance + Kept + Tinted Income / Expense Inner Tiles */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <View style={[styles.header, { marginBottom: 12 }]}>
          <View>
            <Text style={{ fontSize: 12, fontWeight: '600', color: theme.textMuted }}>Total balance</Text>
            <Text style={{ fontSize: 22, fontWeight: '800', color: theme.textPrimary, marginTop: 2 }}>
              {masked(fmtMoney(totals.totalBalance))}
            </Text>
          </View>
          <View
            style={[
              styles.keptBadge,
              { backgroundColor: totals.kept >= 0 ? theme.brandSoft : dangerSoft },
            ]}
          >
            <Text
              style={{
                fontSize: 11,
                fontWeight: '800',
                color: totals.kept >= 0 ? theme.brand : theme.danger,
              }}
            >
              {totals.kept >= 0 ? '+' : ''}
              {root.hideBalance ? '••••' : fmtShort(totals.kept)} kept
            </Text>
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={[styles.innerTile, { backgroundColor: theme.brandSoft }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.dot, { backgroundColor: theme.brand }]} />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brand }}>Income</Text>
            </View>
            <Text
              style={{ fontSize: 16, fontWeight: '800', color: theme.brand, marginTop: 6 }}
              numberOfLines={1}
            >
              {masked(fmtMoney(totals.totalIn))}
            </Text>
          </View>

          <View style={[styles.innerTile, { backgroundColor: dangerSoft }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.dot, { backgroundColor: theme.danger }]} />
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.danger }}>Expense</Text>
            </View>
            <Text
              style={{ fontSize: 16, fontWeight: '800', color: theme.danger, marginTop: 6 }}
              numberOfLines={1}
            >
              {masked(fmtMoney(totals.totalOut))}
            </Text>
          </View>
        </View>
      </View>

      {/* 4. Quick Insights (with Transaction Count Pill) */}
      <View style={styles.header}>
        <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary }}>Quick Insights</Text>
        <View style={[styles.countPill, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textSecondary }}>
            {filteredTx.length} {filteredTx.length === 1 ? 'Transaction' : 'Transactions'}
          </Text>
        </View>
      </View>

      <View style={styles.grid2}>
        {[
          {
            label: 'Savings Rate',
            val: `${totals.savingsRate}%`,
            sub: `${root.hideBalance ? '••••' : fmtShort(totals.kept)} kept`,
            color: theme.brand,
          },
          {
            label: 'Avg. Daily',
            val: root.hideBalance ? '••••' : fmtShort(totals.avgDaily),
            sub: `across ${totals.days} days`,
            color: theme.textPrimary,
          },
          {
            label: 'Average Transaction',
            val: root.hideBalance ? '••••' : fmtShort(totals.avgTx),
            sub: `${totals.expenseCount} expenses`,
            color: theme.textPrimary,
          },
          {
            label: 'Peak Spending',
            val: totals.peakDay || '—',
            sub: root.hideBalance ? '••••' : fmtShort(totals.peakAmt),
            color: theme.danger,
          },
        ].map((q) => (
          <View
            key={q.label}
            style={[
              styles.insightCard,
              { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
            ]}
          >
            <Text style={{ fontSize: 11, color: theme.textMuted, fontWeight: '600' }}>{q.label}</Text>
            <Text
              style={{ fontSize: 17, fontWeight: '800', color: q.color, marginTop: 6 }}
              numberOfLines={1}
            >
              {q.val}
            </Text>
            <Text style={{ fontSize: 10.5, color: theme.textMuted, marginTop: 2 }} numberOfLines={1}>
              {q.sub}
            </Text>
          </View>
        ))}
      </View>

      {(topCat || totals.largestExp) && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {topCat && (
            <View
              style={[
                styles.miniHighlight,
                { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
              ]}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: theme.textMuted }}>Top Category</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary, marginTop: 3 }} numberOfLines={1}>
                {topCat.name}
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.danger, marginTop: 2 }}>
                {root.hideBalance ? '••••' : `${fmtShort(topCat.amount)} · ${topCat.pct}%`}
              </Text>
            </View>
          )}
          {totals.largestExp && (
            <View
              style={[
                styles.miniHighlight,
                { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
              ]}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '600', color: theme.textMuted }}>Largest Expense</Text>
              <Text style={{ fontSize: 13.5, fontWeight: '800', color: theme.textPrimary, marginTop: 3 }} numberOfLines={1}>
                {totals.largestExp.title}
              </Text>
              <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.danger, marginTop: 2 }}>
                {root.hideBalance ? '••••' : fmtShort(totals.largestExp.amount, curOf(totals.largestExp.accountId))}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 5. Bar / Line Chart Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <View style={[styles.header, { marginBottom: 12 }]}>
          <View>
            <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>Cashflow Trend</Text>
            <Text style={{ fontSize: 11, color: theme.textMuted }}>Income vs Expense</Text>
          </View>
          <View style={[styles.segTrack, { backgroundColor: theme.surfaceMuted }]}>
            {(['bar', 'line'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => setChartMode(m)}
                style={[
                  styles.segPill,
                  chartMode === m && { backgroundColor: theme.brand },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'capitalize',
                    color: chartMode === m ? '#FFFFFF' : theme.textSecondary,
                  }}
                >
                  {m}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
        <BarOrLineChartSvg mode={chartMode} {...totals.chart} />
      </View>

      {/* 6. Category Breakdown Card (Expense / Income Toggle + Donut + List) */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <View style={[styles.header, { marginBottom: 14 }]}>
          <Text style={{ fontSize: 14.5, fontWeight: '800', color: theme.textPrimary }}>
            Category Breakdown
          </Text>
          <View style={[styles.segTrack, { backgroundColor: theme.surfaceMuted }]}>
            {(['expense', 'income'] as const).map((t) => (
              <Pressable
                key={t}
                onPress={() => setCatTab(t)}
                style={[
                  styles.segPill,
                  catTab === t && { backgroundColor: t === 'expense' ? theme.danger : theme.brand },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    textTransform: 'capitalize',
                    color: catTab === t ? '#FFFFFF' : theme.textSecondary,
                  }}
                >
                  {t}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {activeBd.items.length === 0 ? (
          <View style={{ paddingVertical: 18, alignItems: 'center' }}>
            <Text style={{ fontSize: 12.5, color: theme.textMuted }}>
              No {catTab} records in this period
            </Text>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
            <DonutSvg
              slices={activeBd.items.slice(0, 6).map((it) => ({ pct: it.pct, color: it.meta.hex }))}
              size={114}
            />
            <View style={{ flex: 1, gap: 8 }}>
              {activeBd.items.slice(0, 5).map((it) => (
                <View key={it.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: it.meta.hex }} />
                  <Text
                    style={{ flex: 1, fontSize: 12.5, fontWeight: '600', color: theme.textPrimary }}
                    numberOfLines={1}
                  >
                    {it.name}
                  </Text>
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.textMuted }}>
                    {root.hideBalance ? '••' : fmtShort(it.amount)}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: '800', color: theme.textPrimary, minWidth: 34, textAlign: 'right' }}>
                    {it.pct}%
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}
      </View>

      {/* 7. Financial Reports Grouped List */}
      <Text style={{ fontSize: 15, fontWeight: '800', color: theme.textPrimary, marginTop: 2 }}>
        Financial Reports
      </Text>
      <View
        style={[
          styles.groupedCard,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        {financialReports.map((r, idx) => (
          <Pressable
            key={r.title}
            onPress={r.onPress}
            style={[
              styles.reportRow,
              idx < financialReports.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border },
            ]}
          >
            <View style={[styles.repIcon, { backgroundColor: r.tintBg }]}>
              <Ionicons name={r.icon} size={18} color={r.tint} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary }}>{r.title}</Text>
              <Text style={{ fontSize: 11.5, color: theme.textMuted, marginTop: 1 }}>{r.sub}</Text>
            </View>
            <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
          </Pressable>
        ))}
      </View>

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
  csvIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stmtBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
  },
  monthChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  card: { padding: 16, borderWidth: 1 },
  keptBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  innerTile: { flex: 1, padding: 12, borderRadius: 14 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 10 },
  insightCard: { width: '48.3%', padding: 14, borderWidth: 1 },
  miniHighlight: { flex: 1, padding: 12, borderWidth: 1 },
  segTrack: { flexDirection: 'row', padding: 3, borderRadius: 999, gap: 2 },
  segPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
  groupedCard: { borderWidth: 1, overflow: 'hidden' },
  reportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  repIcon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});
