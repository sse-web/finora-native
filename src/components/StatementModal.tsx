import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { getAppIcon } from '../services/appIcon';
import { exportStatementPdf, type StatementPdfInput } from '../services/statementPdf';
import type { Transaction } from '../types';

interface StatementModalProps {
  visible: boolean;
  onClose: () => void;
  transactions: Transaction[];
  periodLabel: string;
  accountsLabel?: string;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function formatDisplayDate(iso: string): string {
  const parts = (iso || '').split('-');
  if (parts.length !== 3) return iso;
  return `${parts[1]}/${parts[2]}/${parts[0]}`;
}

function formatMonthLabel(iso: string): string {
  const parts = (iso || '').split('-');
  if (parts.length < 2) return iso;
  const m = parseInt(parts[1], 10) - 1;
  return `${MONTHS[m] || parts[1]} ${parts[0]}`;
}

function formatRange(txs: Transaction[], fallback: string): string {
  if (!txs.length) return fallback;
  const dates = txs.map((t) => t.date).filter(Boolean).sort();
  if (!dates.length) return fallback;
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split('-').map(Number);
    return `${SHORT_MONTHS[(m || 1) - 1]} ${d || 1}, ${y || 2026}`;
  };
  return dates[0] === dates[dates.length - 1]
    ? fmt(dates[0])
    : `${fmt(dates[0])} – ${fmt(dates[dates.length - 1])}`;
}

function formatNow(): string {
  const now = new Date();
  const h = now.getHours();
  const hr12 = h % 12 || 12;
  const min = String(now.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  return `${SHORT_MONTHS[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()} ${hr12}:${min} ${ampm}`;
}

export const StatementModal: React.FC<StatementModalProps> = ({
  visible,
  onClose,
  transactions,
  periodLabel,
  accountsLabel = 'All accounts',
}) => {
  const insets = useSafeAreaInsets();
  const { appIconId } = useTheme();
  const { profile, fmtMoney, fmtShort, toMain, curOf, getAccountById, showToast } = useFinora();
  const [exporting, setExporting] = useState(false);

  const iconSource = getAppIcon(appIconId).source;

  const statementData = useMemo<StatementPdfInput>(() => {
    let totalIn = 0;
    let totalOut = 0;
    const rows = transactions.map((tx) => {
      const mainAmt = toMain(tx.amount, tx.accountId);
      if (tx.type === 'income') totalIn += mainAmt;
      else if (tx.type === 'expense') totalOut += mainAmt;
      const prefix = tx.type === 'income' ? '+' : tx.type === 'expense' ? '-' : '';
      return {
        id: tx.id,
        date: formatDisplayDate(tx.date),
        monthKey: (tx.date || '').slice(0, 7) || 'other',
        monthLabel: formatMonthLabel(tx.date),
        description: tx.title || tx.category,
        category: tx.category,
        account: getAccountById(tx.accountId).name,
        amountDisplay: `${prefix}${fmtMoney(tx.amount, curOf(tx.accountId))}`,
        type: tx.type,
        rawIn: tx.type === 'income' ? mainAmt : 0,
        rawOut: tx.type === 'expense' ? mainAmt : 0,
      };
    });

    return {
      profileName: profile.name,
      accountsLabel,
      periodLabel,
      dateRangeLabel: formatRange(transactions, periodLabel),
      generatedOn: formatNow(),
      totalIn: fmtMoney(totalIn),
      totalOut: fmtMoney(totalOut),
      netAmount: fmtMoney(totalIn - totalOut),
      transactions: rows,
      formatShort: fmtShort,
    };
  }, [transactions, profile.name, accountsLabel, periodLabel, toMain, fmtMoney, fmtShort, curOf, getAccountById]);

  const grouped = useMemo(() => {
    const map = new Map<string, { label: string; inc: number; exp: number; rows: StatementPdfInput['transactions'] }>();
    for (const r of statementData.transactions) {
      const cur = map.get(r.monthKey) || { label: r.monthLabel, inc: 0, exp: 0, rows: [] };
      cur.inc += r.rawIn;
      cur.exp += r.rawOut;
      cur.rows.push(r);
      map.set(r.monthKey, cur);
    }
    return Array.from(map.entries());
  }, [statementData.transactions]);

  const handleExportPdf = async () => {
    setExporting(true);
    try {
      await exportStatementPdf(statementData, iconSource);
      showToast('PDF statement exported');
    } catch {
      showToast('Could not generate PDF');
    } finally {
      setExporting(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <View style={[styles.backdrop, { paddingTop: Math.max(insets.top, 14) }]}>
        {/* Dark Top Header matching 62703.jpg */}
        <View style={styles.topBar}>
          <Pressable onPress={onClose} style={styles.iconBtn} hitSlop={10}>
            <Ionicons name="close" size={24} color="#F8FAFC" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.topTitle}>Statement</Text>
            <Text style={styles.topSub} numberOfLines={1}>
              {transactions.length} {transactions.length === 1 ? 'transaction' : 'transactions'} • {statementData.dateRangeLabel}
            </Text>
          </View>
          <Pressable onPress={handleExportPdf} disabled={exporting} style={styles.iconBtn} hitSlop={10}>
            {exporting ? (
              <ActivityIndicator color="#F8FAFC" size="small" />
            ) : (
              <Ionicons name="download-outline" size={24} color="#F8FAFC" />
            )}
          </Pressable>
        </View>

        {/* White A4 Paper Preview */}
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: 12, paddingBottom: Math.max(insets.bottom + 24, 36) }}
        >
          <View style={styles.paper}>
            {/* Paper Header */}
            <View style={styles.paperHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Image source={iconSource} style={styles.paperLogo} />
                <Text style={styles.paperBrand}>Finora</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.paperDocTitle}>Statement</Text>
                <Text style={styles.paperPeriod}>{statementData.periodLabel}</Text>
              </View>
            </View>

            <View style={styles.paperDivider} />

            {/* Meta Row */}
            <View style={styles.metaRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Profile</Text>
                <Text style={styles.metaVal} numberOfLines={1}>{statementData.profileName}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.metaLabel}>Accounts</Text>
                <Text style={styles.metaVal} numberOfLines={1}>{statementData.accountsLabel}</Text>
              </View>
              <View style={{ flex: 1.2, alignItems: 'flex-end' }}>
                <Text style={styles.metaLabel}>Generated on</Text>
                <Text style={[styles.metaVal, { textAlign: 'right' }]} numberOfLines={1}>{statementData.generatedOn}</Text>
              </View>
            </View>

            {/* 4-Column Summary Strip */}
            <View style={styles.summaryStrip}>
              <View style={{ flex: 1 }}>
                <Text style={styles.sumLabel}>Income</Text>
                <Text style={[styles.sumVal, { color: '#0F7653' }]} numberOfLines={1}>{statementData.totalIn}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sumLabel}>Expense</Text>
                <Text style={[styles.sumVal, { color: '#DC2626' }]} numberOfLines={1}>{statementData.totalOut}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.sumLabel}>Net</Text>
                <Text style={[styles.sumVal, { color: '#0F172A' }]} numberOfLines={1}>{statementData.netAmount}</Text>
              </View>
              <View style={{ width: 64, alignItems: 'flex-end' }}>
                <Text style={styles.sumLabel}>Count</Text>
                <Text style={[styles.sumVal, { color: '#0F172A' }]}>{transactions.length}</Text>
              </View>
            </View>

            {/* Month-Grouped Tables */}
            {grouped.length === 0 ? (
              <View style={{ paddingVertical: 48, alignItems: 'center' }}>
                <Text style={{ fontSize: 12, color: '#64748B' }}>No transactions in this period.</Text>
              </View>
            ) : (
              grouped.map(([key, grp]) => (
                <View key={key} style={{ marginTop: 14 }}>
                  <View style={styles.monthHead}>
                    <Text style={styles.monthTitle}>{grp.label}</Text>
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#0F7653' }}>{fmtShort(grp.inc)}</Text>
                      <Text style={{ fontSize: 10, fontWeight: '700', color: '#DC2626' }}>
                        -{fmtShort(grp.exp).replace(/^-/, '')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.tableHead}>
                    <Text style={[styles.th, { flex: 1.05 }]}>Date</Text>
                    <Text style={[styles.th, { flex: 1.5 }]}>Description</Text>
                    <Text style={[styles.th, { flex: 1.05 }]}>Category</Text>
                    <Text style={[styles.th, { flex: 0.95 }]}>Account</Text>
                    <Text style={[styles.th, { flex: 1.1, textAlign: 'right' }]}>Amount</Text>
                  </View>

                  {grp.rows.map((r) => (
                    <View key={r.id} style={styles.tableRow}>
                      <Text style={[styles.td, { flex: 1.05 }]} numberOfLines={1}>{r.date}</Text>
                      <Text style={[styles.td, { flex: 1.5, fontWeight: '600' }]} numberOfLines={1}>{r.description}</Text>
                      <Text style={[styles.td, { flex: 1.05 }]} numberOfLines={1}>{r.category}</Text>
                      <Text style={[styles.td, { flex: 0.95 }]} numberOfLines={1}>{r.account}</Text>
                      <Text
                        style={[
                          styles.td,
                          {
                            flex: 1.1,
                            textAlign: 'right',
                            fontWeight: '700',
                            color: r.type === 'income' ? '#0F7653' : r.type === 'expense' ? '#DC2626' : '#475569',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {r.amountDisplay}
                      </Text>
                    </View>
                  ))}
                </View>
              ))
            )}

            {/* Paper Footer */}
            <View style={styles.paperFooter}>
              <Text style={styles.footerText}>
                A personal record made with Finora. Not a bank statement or a tax document.
              </Text>
              <Text style={styles.footerText}>Page 1 of 1</Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#161D1A' },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 14,
    backgroundColor: '#161D1A',
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '800' },
  topSub: { color: '#94A3B8', fontSize: 12, marginTop: 2 },
  paper: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    padding: 16,
    minHeight: 540,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  paperHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  paperLogo: { width: 28, height: 28, borderRadius: 7 },
  paperBrand: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  paperDocTitle: { fontSize: 16, fontWeight: '800', color: '#0F172A' },
  paperPeriod: { fontSize: 10, color: '#64748B', marginTop: 1 },
  paperDivider: { height: 1.5, backgroundColor: '#0F172A', marginVertical: 10 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 },
  metaLabel: { fontSize: 9, color: '#64748B', marginBottom: 2 },
  metaVal: { fontSize: 11, fontWeight: '700', color: '#0F172A' },
  summaryStrip: {
    flexDirection: 'row',
    backgroundColor: '#F6F8F7',
    borderRadius: 8,
    padding: 10,
    gap: 6,
  },
  sumLabel: { fontSize: 9, color: '#64748B', marginBottom: 2 },
  sumVal: { fontSize: 12, fontWeight: '800' },
  monthHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  monthTitle: { fontSize: 11, fontWeight: '800', color: '#0F172A' },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F4',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  th: { fontSize: 9, fontWeight: '800', color: '#334155' },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    alignItems: 'center',
  },
  td: { fontSize: 9.5, color: '#1E293B' },
  paperFooter: {
    marginTop: 48,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  footerText: { fontSize: 8.5, color: '#94A3B8', flexShrink: 1 },
});
