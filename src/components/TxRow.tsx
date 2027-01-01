import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useFinora } from '../context/FinoraContext';
import type { Transaction } from '../types';

interface TxRowProps {
  tx: Transaction;
  onPress: () => void;
}

export const TxRow: React.FC<TxRowProps> = ({ tx, onPress }) => {
  const { theme } = useTheme();
  const { root, getCatMeta, getAccountById, fmtMoney, curOf } = useFinora();
  const meta = getCatMeta(tx.type === 'transfer' ? 'Transfer' : tx.category);
  const acc = getAccountById(tx.accountId);
  const toAcc = tx.toAccountId ? getAccountById(tx.toAccountId) : null;
  const isInc = tx.type === 'income';
  const isTr = tx.type === 'transfer';
  const sub =
    isTr && toAcc ? `${acc.name} → ${toAcc.name} · ${tx.date}` : `${tx.category} · ${acc.name} · ${tx.date}`;

  return (
    <Pressable
      onPress={onPress}
      style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <View style={styles.left}>
        <View style={[styles.iconBox, { backgroundColor: meta.bg }]}>
          <Ionicons name={meta.icon as keyof typeof Ionicons.glyphMap} size={20} color={meta.text} />
        </View>
        <View style={styles.info}>
          <View style={styles.titleRow}>
            <Text style={[styles.title, { color: theme.textPrimary }]} numberOfLines={1}>
              {tx.title}
            </Text>
            {tx.attachmentName ? (
              <Ionicons name="attach" size={14} color={theme.brand} />
            ) : null}
          </View>
          <Text style={[styles.sub, { color: theme.textMuted }]} numberOfLines={1}>
            {sub}
          </Text>
        </View>
      </View>
      <Text
        style={[
          styles.amount,
          { color: isInc ? theme.success : isTr ? theme.brand : theme.textPrimary },
        ]}
      >
        {root.hideBalance
          ? '••••'
          : `${isInc ? '+' : isTr ? '⇄ ' : '-'}${fmtMoney(tx.amount, curOf(tx.accountId))}`}
      </Text>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 13,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 8,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 11,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  info: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  title: {
    fontSize: 14,
    fontWeight: '600',
  },
  sub: {
    fontSize: 11,
    marginTop: 2,
  },
  amount: {
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
});
