import { byNewest } from '../utils/finance';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { CSV_HEADER, toCsv } from '../services/csv';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { TxRow } from '../components/TxRow';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { StatementModal } from '../components/StatementModal';
import type { Transaction } from '../types';

type SortMode = 'date-desc' | 'date-asc' | 'amt-desc' | 'amt-asc';

export const SearchScreen: React.FC<{ onSelectTx: (tx: Transaction) => void }> = ({ onSelectTx }) => {
  const { theme, cardRadius } = useTheme();
  const { root, profile, fmtShort, toMain, curOf, getAccountById, showToast } = useFinora();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('date-desc');
  const [exportOpen, setExportOpen] = useState(false);
  const [stmtOpen, setStmtOpen] = useState(false);
  const [csvFormat, setCsvFormat] = useState<'spreadsheets' | 'finora'>('spreadsheets');
  const [csvSep, setCsvSep] = useState<',' | ';'>(',');

  const q = query.trim().toLowerCase().replace(/^#/, '');
  let list = profile.transactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    const labelsStr = (tx.labels || []).join(' ').toLowerCase();
    if (
      q &&
      !tx.title.toLowerCase().includes(q) &&
      !tx.category.toLowerCase().includes(q) &&
      !tx.description.toLowerCase().includes(q) &&
      !labelsStr.includes(q)
    ) {
      return false;
    }
    return true;
  });

  list = [...list].sort(byNewest);
  if (sortMode === 'date-asc') list.reverse();
  else if (sortMode === 'amt-desc') list = [...list].sort((a, b) => toMain(b.amount, b.accountId) - toMain(a.amount, a.accountId));
  else if (sortMode === 'amt-asc') list = [...list].sort((a, b) => toMain(a.amount, a.accountId) - toMain(b.amount, b.accountId));

  let inc = 0;
  let exp = 0;
  list.forEach((t) => {
    if (t.type === 'income') inc += toMain(t.amount, t.accountId);
    else if (t.type === 'expense') exp += toMain(t.amount, t.accountId);
  });

  const cycleSort = () => {
    const order: SortMode[] = ['date-desc', 'date-asc', 'amt-desc', 'amt-asc'];
    const idx = order.indexOf(sortMode);
    setSortMode(order[(idx + 1) % order.length]);
  };

  const sortLabel =
    sortMode === 'date-desc'
      ? 'Date (new-old)'
      : sortMode === 'date-asc'
      ? 'Date (old-new)'
      : sortMode === 'amt-desc'
      ? 'Amount (high-low)'
      : 'Amount (low-high)';

  const handleExportCsv = async () => {
    try {
      const nameOf = (id?: string | null) => (id ? getAccountById(id).name : '');
      const rawCsv = toCsv([
        CSV_HEADER,
        ...list.map((t) => [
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
          (t.labels || []).join('|'),
        ]),
      ]);
      const finalCsv = csvSep === ';' ? rawCsv.replace(/,/g, ';') : rawCsv;
      const fname = csvFormat === 'finora' ? 'finora_import_ready.csv' : 'finora_transactions.csv';
      const uri = `${FileSystem.cacheDirectory || ''}${fname}`;
      await FileSystem.writeAsStringAsync(uri, finalCsv);
      setExportOpen(false);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Export CSV' });
      }
      showToast(`Exported ${list.length} transactions as CSV`);
    } catch {
      showToast('Could not export CSV');
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.bg }}
      contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 12 }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={[styles.searchBar, { flex: 1, backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search title, category or #label..."
            placeholderTextColor={theme.textMuted}
            style={{ flex: 1, color: theme.textPrimary, fontSize: 14, paddingVertical: 2 }}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>
        <Pressable
          onPress={() => setExportOpen(true)}
          style={[styles.exportIconBtn, { backgroundColor: theme.brandSoft, borderColor: theme.border }]}
        >
          <Ionicons name="download-outline" size={20} color={theme.brand} />
        </Pressable>
      </View>

      <View style={[styles.strip, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
        <View style={styles.stripCol}>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>Income</Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.brand }}>
            {root.hideBalance ? '••••' : fmtShort(inc)}
          </Text>
        </View>
        <View style={styles.stripCol}>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>Expense</Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.danger }}>
            {root.hideBalance ? '••••' : fmtShort(exp)}
          </Text>
        </View>
        <View style={styles.stripCol}>
          <Text style={{ fontSize: 11, color: theme.textMuted }}>Net Balance</Text>
          <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>
            {root.hideBalance ? '••••' : fmtShort(inc - exp)}
          </Text>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'expense', 'income', 'transfer'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTypeFilter(t)}
            style={[styles.pill, { backgroundColor: typeFilter === t ? theme.brand : theme.surface, borderColor: theme.border }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', textTransform: 'capitalize', color: typeFilter === t ? '#FFFFFF' : theme.textSecondary }}>
              {t}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.rowBetween}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>
          {list.length} {list.length === 1 ? 'transaction' : 'transactions'}
        </Text>
        <Pressable onPress={cycleSort} style={[styles.sortPill, { backgroundColor: theme.brandSoft }]}>
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>{sortLabel}</Text>
        </Pressable>
      </View>

      {list.length === 0 ? (
        <View style={[styles.emptyBox, { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius }]}>
          <Ionicons name="search-outline" size={28} color={theme.textMuted} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: theme.textPrimary, marginTop: 8 }}>No matching transactions</Text>
          <Text style={{ fontSize: 11, color: theme.textMuted, marginTop: 2 }}>Try a different keyword or filter</Text>
        </View>
      ) : (
        list.map((tx) => <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />)
      )}

      {/* Export Sheet: PDF Statement vs CSV File */}
      <BottomSheetModal visible={exportOpen} title="Export Transactions" onClose={() => setExportOpen(false)}>
        <Pressable
          onPress={() => {
            setExportOpen(false);
            setStmtOpen(true);
          }}
          style={[styles.exportCard, { backgroundColor: theme.brandSoft, borderColor: theme.brand }]}
        >
          <View style={[styles.expIcon, { backgroundColor: theme.brand }]}>
            <Ionicons name="document-text-outline" size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>PDF Statement</Text>
            <Text style={{ fontSize: 11, color: theme.textSecondary }}>
              A4 statement preview & downloadable PDF ({list.length} records)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.brand} />
        </Pressable>

        <View style={[styles.csvBox, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary, marginBottom: 8 }}>CSV File Options</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {([
              { id: 'spreadsheets', label: 'For spreadsheets' },
              { id: 'finora', label: 'For Finora' },
            ] as const).map((opt) => (
              <Pressable
                key={opt.id}
                onPress={() => setCsvFormat(opt.id)}
                style={[styles.optPill, { backgroundColor: csvFormat === opt.id ? theme.brand : theme.surface }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: csvFormat === opt.id ? '#FFFFFF' : theme.textSecondary }}>
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginBottom: 6 }}>Separator</Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {([
              { id: ',', label: 'Comma (,)' },
              { id: ';', label: 'Semicolon (;)' },
            ] as const).map((sep) => (
              <Pressable
                key={sep.id}
                onPress={() => setCsvSep(sep.id)}
                style={[styles.optPill, { backgroundColor: csvSep === sep.id ? theme.brand : theme.surface }]}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: csvSep === sep.id ? '#FFFFFF' : theme.textSecondary }}>
                  {sep.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Pressable onPress={handleExportCsv} style={[styles.csvBtn, { backgroundColor: theme.brand }]}>
            <Ionicons name="share-outline" size={17} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 13 }}>Export CSV File</Text>
          </Pressable>
        </View>
      </BottomSheetModal>

      <StatementModal
        visible={stmtOpen}
        onClose={() => setStmtOpen(false)}
        transactions={list}
        periodLabel={query.trim() ? `Filtered: "${query.trim()}"` : 'All Filtered Records'}
      />
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    minHeight: 48,
    borderRadius: 999,
    borderWidth: 1.5,
  },
  exportIconBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  strip: { flexDirection: 'row', padding: 14, borderWidth: 1 },
  stripCol: { flex: 1, alignItems: 'center' },
  pill: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sortPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999 },
  emptyBox: { padding: 28, alignItems: 'center', borderWidth: 1 },
  exportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 12,
  },
  expIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  csvBox: { padding: 14, borderRadius: 16 },
  optPill: { flex: 1, paddingVertical: 9, borderRadius: 11, alignItems: 'center' },
  csvBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    borderRadius: 999,
  },
});
