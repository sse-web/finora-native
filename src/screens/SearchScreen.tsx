import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { byNewest } from '../utils/finance';
import { CSV_HEADER, toCsv } from '../services/csv';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { TxRow } from '../components/TxRow';
import { BottomSheetModal } from '../components/BottomSheetModal';
import { StatementModal } from '../components/StatementModal';
import type { Transaction } from '../types';

type SortMode = 'date-desc' | 'date-asc' | 'amt-desc' | 'amt-asc';

export const SearchScreen: React.FC<{
  onSelectTx: (tx: Transaction) => void;
  onOpenProfile?: () => void;
}> = ({ onSelectTx, onOpenProfile }) => {
  const { theme, cardRadius } = useTheme();
  const { root, profile, fmtShort, toMain, curOf, getAccountById, showToast, navigate } = useFinora();

  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [sortMode, setSortMode] = useState<SortMode>('date-desc');
  const [exportOpen, setExportOpen] = useState(false);
  const [stmtOpen, setStmtOpen] = useState(false);
  const [csvFormat, setCsvFormat] = useState<'spreadsheets' | 'finora'>('spreadsheets');
  const [csvSep, setCsvSep] = useState<',' | ';'>(',');

  const list = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^#/, '');
    let items = profile.transactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      const labelsStr = (tx.labels || []).join(' ').toLowerCase();
      const accName = getAccountById(tx.accountId).name.toLowerCase();
      if (
        q &&
        !tx.title.toLowerCase().includes(q) &&
        !tx.category.toLowerCase().includes(q) &&
        !tx.description.toLowerCase().includes(q) &&
        !labelsStr.includes(q) &&
        !accName.includes(q)
      ) {
        return false;
      }
      return true;
    });

    items = [...items].sort(byNewest);
    if (sortMode === 'date-asc') items.reverse();
    else if (sortMode === 'amt-desc') {
      items = [...items].sort((a, b) => toMain(b.amount, b.accountId) - toMain(a.amount, a.accountId));
    } else if (sortMode === 'amt-asc') {
      items = [...items].sort((a, b) => toMain(a.amount, a.accountId) - toMain(b.amount, b.accountId));
    }
    return items;
  }, [profile.transactions, query, typeFilter, sortMode, getAccountById, toMain]);

  const { inc, exp } = useMemo(() => {
    let i = 0;
    let e = 0;
    list.forEach((t) => {
      if (t.type === 'income') i += toMain(t.amount, t.accountId);
      else if (t.type === 'expense') e += toMain(t.amount, t.accountId);
    });
    return { inc: i, exp: e };
  }, [list, toMain]);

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
      contentContainerStyle={{ padding: 18, paddingBottom: 112, gap: 12 }}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {/* 1. Top Search Bar + Export Square Button + Profile Avatar */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <View
          style={[
            styles.searchBar,
            { flex: 1, backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="search" size={18} color={theme.textMuted} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search title, category, #label..."
            placeholderTextColor={theme.textMuted}
            style={{ flex: 1, color: theme.textPrimary, fontSize: 14, paddingVertical: 4 }}
          />
          {query.length > 0 && (
            <Pressable onPress={() => setQuery('')} hitSlop={8}>
              <Ionicons name="close-circle" size={18} color={theme.textMuted} />
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={() => setExportOpen(true)}
          style={[
            styles.exportBtn,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
        >
          <Ionicons name="download-outline" size={19} color={theme.brand} />
        </Pressable>

        <Pressable
          onPress={() => (onOpenProfile ? onOpenProfile() : navigate('settings'))}
          style={[styles.avatarBtn, { backgroundColor: theme.brand }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12 }}>
            {profile.name.slice(0, 2).toUpperCase()}
          </Text>
        </Pressable>
      </View>

      {/* 2. 3-Column Summary Card (Income emerald, Expense red, Net Balance blue) */}
      <View
        style={[
          styles.summaryCard,
          { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
        ]}
      >
        <View style={styles.summaryCol}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>Income</Text>
          <Text
            style={{ fontSize: 15, fontWeight: '800', color: theme.brand, marginTop: 4 }}
            numberOfLines={1}
          >
            {root.hideBalance ? '••••' : fmtShort(inc)}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.summaryCol}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>Expense</Text>
          <Text
            style={{ fontSize: 15, fontWeight: '800', color: theme.danger, marginTop: 4 }}
            numberOfLines={1}
          >
            {root.hideBalance ? '••••' : fmtShort(exp)}
          </Text>
        </View>

        <View style={[styles.divider, { backgroundColor: theme.border }]} />

        <View style={styles.summaryCol}>
          <Text style={{ fontSize: 11, fontWeight: '600', color: theme.textMuted }}>Net Balance</Text>
          <Text
            style={{ fontSize: 15, fontWeight: '800', color: '#2563EB', marginTop: 4 }}
            numberOfLines={1}
          >
            {root.hideBalance ? '••••' : fmtShort(inc - exp)}
          </Text>
        </View>
      </View>

      {/* 3. Count & Sort Row */}
      <View style={styles.rowBetween}>
        <Text style={{ fontSize: 12.5, fontWeight: '700', color: theme.textSecondary }}>
          {list.length} {list.length === 1 ? 'transaction' : 'transactions'}
        </Text>
        <Pressable onPress={cycleSort} style={[styles.sortPill, { backgroundColor: theme.brandSoft }]}>
          <Ionicons name="swap-vertical" size={13} color={theme.brand} />
          <Text style={{ fontSize: 11.5, fontWeight: '700', color: theme.brand }}>{sortLabel}</Text>
        </Pressable>
      </View>

      {/* 4. Type Filter Pills */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {(['all', 'expense', 'income', 'transfer'] as const).map((t) => {
          const active = typeFilter === t;
          return (
            <Pressable
              key={t}
              onPress={() => setTypeFilter(t)}
              style={[
                styles.filterPill,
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
                  textTransform: 'capitalize',
                  color: active ? '#FFFFFF' : theme.textSecondary,
                }}
              >
                {t}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* 5. Results List */}
      {list.length === 0 ? (
        <View
          style={[
            styles.emptyBox,
            { backgroundColor: theme.surface, borderColor: theme.border, borderRadius: cardRadius },
          ]}
        >
          <View style={[styles.emptyIcon, { backgroundColor: theme.surfaceMuted }]}>
            <Ionicons name="search-outline" size={24} color={theme.textMuted} />
          </View>
          <Text style={{ fontSize: 14, fontWeight: '700', color: theme.textPrimary, marginTop: 10 }}>
            No matching transactions
          </Text>
          <Text style={{ fontSize: 12, color: theme.textMuted, marginTop: 3 }}>
            Try another keyword, #label, or filter
          </Text>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          {list.map((tx) => (
            <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />
          ))}
        </View>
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
            <Text style={{ fontSize: 11.5, color: theme.textSecondary }}>
              A4 statement preview & downloadable PDF ({list.length} records)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={theme.brand} />
        </Pressable>

        <View style={[styles.csvBox, { backgroundColor: theme.surfaceMuted }]}>
          <Text style={{ fontSize: 13, fontWeight: '800', color: theme.textPrimary, marginBottom: 8 }}>
            CSV File Options
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 10 }}>
            {(
              [
                { id: 'spreadsheets', label: 'For spreadsheets' },
                { id: 'finora', label: 'For Finora' },
              ] as const
            ).map((opt) => (
              <Pressable
                key={opt.id}
                onPress={() => setCsvFormat(opt.id)}
                style={[styles.optPill, { backgroundColor: csvFormat === opt.id ? theme.brand : theme.surface }]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: csvFormat === opt.id ? '#FFFFFF' : theme.textSecondary,
                  }}
                >
                  {opt.label}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.textMuted, marginBottom: 6 }}>
            Separator
          </Text>
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            {(
              [
                { id: ',', label: 'Comma (,)' },
                { id: ';', label: 'Semicolon (;)' },
              ] as const
            ).map((sep) => (
              <Pressable
                key={sep.id}
                onPress={() => setCsvSep(sep.id)}
                style={[styles.optPill, { backgroundColor: csvSep === sep.id ? theme.brand : theme.surface }]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: '700',
                    color: csvSep === sep.id ? '#FFFFFF' : theme.textSecondary,
                  }}
                >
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
    borderRadius: 16,
    borderWidth: 1.5,
  },
  exportBtn: {
    width: 48,
    height: 48,
    borderRadius: 16,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 10,
    borderWidth: 1,
  },
  summaryCol: { flex: 1, alignItems: 'center', paddingHorizontal: 4 },
  divider: { width: 1, height: 28, opacity: 0.7 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  filterPill: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyBox: { padding: 30, alignItems: 'center', borderWidth: 1 },
  emptyIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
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
