import { byNewest } from '../utils/finance';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import { TxRow } from '../components/TxRow';
import type { Transaction } from '../types';

export const SearchScreen: React.FC<{ onSelectTx: (tx: Transaction) => void }> = ({ onSelectTx }) => {
  const { theme } = useTheme();
  const { profile, fmtShort, toMain } = useFinora();
  const [query, setQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income' | 'transfer'>('all');
  const [sortMode, setSortMode] = useState<'date-desc' | 'date-asc' | 'amt-desc'>('date-desc');

  const q = query.trim().toLowerCase().replace(/^#/, '');
  let list = profile.transactions.filter((tx) => {
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    const labelsStr = (tx.labels || []).join(' ').toLowerCase();
    if (q && !tx.title.toLowerCase().includes(q) && !tx.category.toLowerCase().includes(q) && !tx.description.toLowerCase().includes(q) && !labelsStr.includes(q)) {
      return false;
    }
    return true;
  });

  list = [...list].sort(byNewest);
  if (sortMode === 'date-asc') list.reverse();
  else if (sortMode === 'amt-desc') list = [...list].sort((a, b) => toMain(b.amount, b.accountId) - toMain(a.amount, a.accountId));

  let inc = 0;
  let exp = 0;
  list.forEach((t) => {
    if (t.type === 'income') inc += toMain(t.amount, t.accountId);
    else if (t.type === 'expense') exp += toMain(t.amount, t.accountId);
  });

  return (
    <ScrollView style={{ flex: 1, backgroundColor: theme.bg }} contentContainerStyle={{ padding: 18, paddingBottom: 110, gap: 12 }}>
      <View style={[styles.searchBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Ionicons name="search" size={18} color={theme.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search title, category or #label..."
          placeholderTextColor={theme.textMuted}
          style={{ flex: 1, color: theme.textPrimary, fontSize: 14 }}
        />
      </View>

      <View style={[styles.strip, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.stripCol}><Text style={{ fontSize: 11, color: theme.textMuted }}>Income</Text><Text style={{ fontSize: 14, fontWeight: '800', color: theme.brand }}>{fmtShort(inc)}</Text></View>
        <View style={styles.stripCol}><Text style={{ fontSize: 11, color: theme.textMuted }}>Expense</Text><Text style={{ fontSize: 14, fontWeight: '800', color: theme.danger }}>{fmtShort(exp)}</Text></View>
        <View style={styles.stripCol}><Text style={{ fontSize: 11, color: theme.textMuted }}>Net</Text><Text style={{ fontSize: 14, fontWeight: '800', color: theme.textPrimary }}>{fmtShort(inc - exp)}</Text></View>
      </View>

      <View style={{ flexDirection: 'row', gap: 8 }}>
        {(['all', 'expense', 'income', 'transfer'] as const).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTypeFilter(t)}
            style={[styles.pill, { backgroundColor: typeFilter === t ? theme.brand : theme.surface, borderColor: theme.border }]}
          >
            <Text style={{ fontSize: 12, fontWeight: '700', textTransform: 'capitalize', color: typeFilter === t ? '#FFFFFF' : theme.textSecondary }}>{t}</Text>
          </Pressable>
        ))}
      </View>

      <View style={styles.rowBetween}>
        <Text style={{ fontSize: 12, fontWeight: '700', color: theme.textSecondary }}>{list.length} transactions</Text>
        <Pressable
          onPress={() => setSortMode(sortMode === 'date-desc' ? 'date-asc' : sortMode === 'date-asc' ? 'amt-desc' : 'date-desc')}
          style={[styles.sortPill, { backgroundColor: theme.brandSoft }]}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: theme.brand }}>
            {sortMode === 'date-desc' ? 'Date (new-old)' : sortMode === 'date-asc' ? 'Date (old-new)' : 'Amount (high-low)'}
          </Text>
        </Pressable>
      </View>

      {list.map((tx) => <TxRow key={tx.id} tx={tx} onPress={() => onSelectTx(tx)} />)}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 14, paddingVertical: 11, borderRadius: 999, borderWidth: 1 },
  strip: { flexDirection: 'row', padding: 14, borderRadius: 18, borderWidth: 1 },
  stripCol: { flex: 1, alignItems: 'center' },
  pill: { paddingHorizontal: 14, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sortPill: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999 },
});
